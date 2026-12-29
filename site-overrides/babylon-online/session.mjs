export function createSession({node,button,press,run,status,vitality,field,details,request,read,list,back,panel}){
 let active=null;
 function start(table,party,preferred){
  const heading=node('div',null,'line'),actions=node('div',null,'controls');
  const grid=node('div',null,'columns'),roster=node('nav'),sheet=node('article');
  roster.setAttribute('aria-label','Approved characters');
  const amounts=new Map();
  let rows=[],current=null,selected=preferred,meter;
  const state={refresh};
  active=state;
  const choose=id=>{selected=id;draw(rows)};
  const updateVitals=(el,c)=>el.replaceChildren(...vitality(c).childNodes);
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
     item.append(node('span',r.job+' · Level '+r.level+(r.mine?' · Yours':'')),vitality(r));
     return item;
    }));
   }
   rows=next;
   rows.forEach((r,i)=>{
    const item=roster.children[i];press(item,r.id===selected);
    updateVitals(item.querySelector('.vitals'),r);
   });
   const keep=same(current,c)&&JSON.stringify(current.approved)===JSON.stringify(c.approved);
   current=c;
   if(keep){updateVitals(meter,c);return}
   const top=node('div',null,'line');
   meter=vitality(c);meter.setAttribute('aria-live','polite');
   top.append(node('h2',c.name),meter);
   sheet.replaceChildren(top);
   if(!c.approved){
    sheet.append(node('p',c.job+' · Level '+c.level),node('p','Only the player and DM can manage this sheet.'));return;
   }
   const bar=node('div',null,'controls');
   const [label,amount]=field('Amount',amounts.get(c.id)??1,'number',9999);
   amount.min=0;amount.oninput=()=>amounts.set(c.id,amount.value);
   bar.append(label);
   for(const [cmd,text] of [['damage','Damage'],['heal','Heal'],['temp','Set temp HP']]){
    bar.append(button(text,()=>{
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
   sheet.append(bar,info,button('Open character sheet',()=>run(()=>read(c.id))));
  }
  async function refresh(valid=()=>true){
   const data=await request({cmd:'list'},table.id,valid);
   if(active!==state||!valid())return;
   if(JSON.stringify(rows)!==JSON.stringify(data.party))draw(data.party);
   status('Session Room · Up to date');
  }
  heading.append(node('h2',table.name),actions);
  actions.append(button('Refresh room',()=>run(()=>refresh())),button('Characters',()=>run(()=>list(table))),button('Back to campaigns',back));
  const empty=node('p','No approved characters yet. Open Characters to submit a build or review a submission.');
  grid.classList.add('liveParty');grid.append(roster,sheet);
  panel.replaceChildren(node('small','Session Room · '+table.rules),heading,empty,grid);
  draw(party);status('Session Room · Up to date');
 }
 return {start,reset:()=>{active=null},visible:()=>!!active,sync:valid=>active?.refresh(valid)};
}
