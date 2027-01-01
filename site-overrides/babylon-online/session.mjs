import {roomTabs,dicePage,abilityCards} from './room-tabs.mjs';
import {flash} from './sheet-tools.mjs';
import {kitPanel} from './kit.mjs';
export function createSession({node,button,press,run,status,vitality,field,details,request,read,list,back,panel,identity}){
 let active=null;
 function start(table,initial,preferred){
  const heading=node('div',null,'line'),actions=node('div',null,'controls');
  const grid=node('div',null,'columns'),roster=node('nav'),sheet=node('article');
  roster.setAttribute('aria-label','Approved characters');
  const amounts=new Map();
  let rows=[],current=null,selected=preferred,meter;
  const state={refresh};
  active=state;
  const choose=id=>{
   if(id===selected)return;
   if([...sheet.querySelectorAll('.kit')].some(k=>k.hasDraft())&&!confirm('Discard the unsaved item?'))return;
   selected=id;draw(rows);sheet.scrollTop=0;
  };
  const updateVitals=(el,c)=>el.replaceChildren(...vitality(c).childNodes);
  const board=node('div',null,'battleBoard'),left=node('div'),tracker=node('div',null,'turnBar');
  const chat=node('article',null,'partyChat'),log=node('div',null,'chatLog'),form=node('form'),input=node('textarea');
  log.setAttribute('role','log');log.setAttribute('aria-label','Party messages');
  input.placeholder='Message the party…';input.maxLength=1000;input.required=true;input.rows=2;
  input.setAttribute('aria-label','Message the party');
  const send=node('button','Send','primary');
  form.append(input,send);
  chat.append(node('h2','Party chat'),node('small','Last 100 messages · Visible to campaign members'),log,form);
  let battle,lastMessages,operation=null;
  const action=(cmd,marker)=>run(async()=>{
   if(cmd==='finish'&&!confirm('End this encounter and clear initiative?'))return;
   const payload={cmd,revision:battle.revision};
   if(marker)payload.marker=marker;
   try{
    const data=await request(payload,table.id,()=>active===state,'session');
    if(active===state)render(data);
   }catch(e){
    if(e.conflict&&active===state)await refresh();
    throw e;
   }
  });
  input.oninput=()=>{operation=null};
  input.onkeydown=e=>{
   if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();if(!send.disabled)form.requestSubmit()}
  };
  form.onsubmit=e=>{
   e.preventDefault();
   const text=input.value.trim();
   if(!text)return;
   run(async()=>{
    operation??=crypto.randomUUID();
    const id=operation;
    const data=await request({cmd:'chat',operation:id,text},table.id,()=>active===state,'session');
    if(active!==state)return;
    if(operation===id){input.value='';operation=null}
    render(data);log.scrollTop=log.scrollHeight;input.focus({preventScroll:true});
   });
  };
  function render({party,battle:next,messages,dm}){
   const order=new Map(next.order.map((v,i)=>[v.id,i]));
   party.sort((a,b)=>(order.get(a.id)??Infinity)-(order.get(b.id)??Infinity));
   const change=JSON.stringify(next)!==JSON.stringify(battle);
   if(!sheet.querySelector('dialog[open],input:focus,textarea:focus,select:focus')&&![...sheet.querySelectorAll('.kit')].some(k=>k.hasDraft())&&dm&&next.active&&battle?.active!==next.active&&(battle||!preferred))selected=next.active;
   battle=next;
   if(change||JSON.stringify(rows)!==JSON.stringify(party)){
    draw(party);
    tracker.replaceChildren();
    const turn=rows.find(r=>r.id===battle.active);
    if(turn){
     const line=node('div',null,'line'),buttons=node('div',null,'controls');
     const following=rows[(order.get(turn.id)+1)%order.size];
     line.append(node('strong','Round '+battle.round+' · '+turn.name),node('small','Next · '+following.name));
     if(dm)line.append(button('End encounter',()=>action('finish')));
     for(const marker of ['Action','Bonus action','Movement','Reaction']){
      const used=battle.spent.includes(marker);
      const b=press(button((used?'✓ ':'○ ')+marker,()=>action('toggle',marker)),used);
      b.disabled=!(dm||turn.mine);buttons.append(b);
     }
     if(dm||turn.mine)buttons.append(button('End turn',()=>action('advance'),'primary'));
     tracker.append(line,buttons);
    }else if(rows.length){
     tracker.append(node('small',dm?'Roll d20 + DEX for all approved characters.':'Waiting for the DM to roll initiative.'));
     if(dm)tracker.append(button('Roll initiative',()=>action('start'),'primary'));
    }
   }
   const key=JSON.stringify(messages);
   if(lastMessages!==key){
    const follow=!lastMessages||log.scrollHeight-log.scrollTop-log.clientHeight<45;
    lastMessages=key;
    const items=messages.map(m=>{
     const item=node('div'),stamp=new Date(m.at);
     item.append(node('small',(m.dm?'DM · ':'')+m.author+' · '+stamp.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})),node('p',m.text));
     return item;
    });
    log.replaceChildren(...items);
    if(follow)log.scrollTop=log.scrollHeight;
   }
  }
  function draw(next){
   const c=next.find(r=>r.id===selected)||next.find(r=>r.mine)||next[0];
   if(!c){
    rows=[];current=null;selected=null;
    grid.hidden=true;empty.hidden=false;roster.replaceChildren();sheet.replaceChildren();return;
   }
   grid.hidden=false;empty.hidden=true;
   selected=c.id;
   const same=(a,b)=>a&&b&&a.id===b.id&&a.name===b.name&&a.job===b.job&&a.level===b.level&&a.mine===b.mine;
   if(rows.length!==next.length||next.some((r,i)=>!same(rows[i],r))){
    roster.replaceChildren(...next.map(r=>{
     const item=button(r.name,()=>choose(r.id));
     item.append(node('small'),node('span',r.job+' · Level '+r.level+(r.mine?' · Yours':'')),vitality(r));
     return item;
    }));
   }
   rows=next;
   rows.forEach((r,i)=>{
    const item=roster.children[i];press(item,r.id===selected);
    const roll=battle.order.find(v=>v.id===r.id);
    item.classList.toggle('acting',battle.active===r.id);
    const badge=item.querySelector('small');
    badge.hidden=!battle.active;
    badge.textContent=roll?(battle.active===r.id?'Active turn · ':'Initiative ')+roll.total:'Joining next encounter';
    updateVitals(item.querySelector('.vitals'),r);
   });
   const keep=same(current,c)&&JSON.stringify(current.approved)===JSON.stringify(c.approved);
   if(keep)flash(meter,current,c);
   current=c;
   if(keep){updateVitals(meter,c);return}
   const top=node('div',null,'line');
   meter=vitality(c);meter.setAttribute('aria-live','polite');
   top.append(node('h2',c.name),meter);
   sheet.classList.remove('rs-sheet');sheet.replaceChildren(top);
   if(!c.approved){
    sheet.append(node('p',c.job+' · Level '+c.level),node('p','Only the player and DM can manage this sheet.'));return;
   }
   const bar=node('div',null,'controls');
   const [label,amount]=field('Amount',amounts.get(c.id)??1,'number',9999);
   amount.min=0;amount.oninput=()=>amounts.set(c.id,amount.value);
   bar.append(label);
   for(const [cmd,text] of [['damage','Damage'],['heal','Heal'],['temp','Set temp HP']]){
    bar.append(button(text,()=>{
     amount.min=cmd==='temp'?0:1;
     if(!amount.reportValidity())return;
     const value=+amount.value,target=current;
     run(async()=>{
      const saved=await request({cmd,id:target.id,stamp:target.stamp,amount:value},table.id);
      if(active!==state)return;
      draw(rows.map(r=>r.id===target.id?{...r,hp:saved.hp,temp:saved.temp,stamp:saved.stamp}:r));
      status(target.name+' · '+text+' saved.');
     });
    },cmd));
   }
   const info=details(c.approved);
   info.querySelector('h3').remove();
   const stats=node('div'),abilities=node('div',null,'rs-list');
   const checks=abilityCards(info.querySelector('.checkPanel'),node);
   for(const fold of [...info.querySelectorAll('details')]){
    if(!checks.contains(fold)&&fold.querySelector('summary').textContent!=='Backstory')abilities.append(fold);
   }
   stats.append(bar,checks,info);
   if(!abilities.childElementCount)abilities.append(node('p','No abilities or feats recorded.'));
   const kit=key=>kitPanel({node,button,press,run,status,request,owner:identity(),character:c.name,insert},table.id,c.id,key);
   const insert=text=>{
    const draft=input.value+(input.value?'\n':'')+text;
    if(draft.length>1000){status('There is not enough space in the current chat draft.');return}
    input.value=draft;operation=null;input.focus();
   };
   const dice=dicePage(node,button,c.name,insert);
   top.append(button('Open sheet ↗',()=>run(()=>read(c.id))));
   roomTabs({node,button,sheet,name:c.name,key:[identity(),table.id,c.id],sections:[
    ['Health & stats',stats],['Spells',kit('Spells')],['Inventory',kit('Inventory')],['Abilities & feats',abilities],['Dice',dice]
   ]});
  }
  async function refresh(valid=()=>true){
   const data=await request({cmd:'sync'},table.id,valid,'session');
   if(active!==state||!valid())return;
   render(data);
   await sheet.querySelector('.kit:not([hidden])')?.poll(valid);
   status('Session Room · Up to date');
  }
  heading.append(node('h2',table.name),actions);
  actions.append(button('Refresh room',()=>run(()=>refresh())),button('Characters',()=>run(()=>list(table))),button('Back to campaigns',back));
  const empty=node('p','No approved characters yet. Open Characters to submit a build or review a submission.');
  grid.classList.add('liveParty');grid.append(roster,sheet);
  left.append(empty,grid,tracker);board.append(left,chat);
  panel.replaceChildren(node('small','Session Room · '+table.rules),heading,board);
  window.scrollTo(0,0);render(initial);status('Session Room · Up to date');
 }
 return {start,reset:()=>{active=null},visible:()=>!!active,sync:valid=>active?.refresh(valid)};
}
