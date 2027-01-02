import {readRules} from './workshop.mjs';
import {itemRoll,pinnedPicker} from './equipment.mjs';
export function kitPanel({node,button,press,run,status,request,owner,character,insert},campaign,id,fixed){
 const box=node('section',null,'kit'),tabs=node('div',null,'controls'),body=node('div');
 const expanded=new Set();
 let filter=null,tab=fixed||'',kit,query='',dirty=false;
 const line=()=>node('div',null,'controls');
 const ask=payload=>request({id,...payload},campaign,()=>box.isConnected,'kit');
 const field=(title,max,type='text')=>{
  const el=node('input');el.type=type;el.placeholder=title;el.setAttribute('aria-label',title);
  if(type==='number'){el.min=1;el.max=max;el.value=1}else el.maxLength=max;
  return el;
 };
 const write=(cmd,extra={})=>run(async()=>{
  if(dirty&&cmd!=='item'){status('Save the new item before changing other equipment.');return}
  const data=await ask({cmd,revision:kit.revision,...extra});
  if(!data)return;
  kit=data;dirty=false;render();
  status(cmd==='cast'?'Cast '+kit.last_cast.name+' · '+(extra.level?'Level '+extra.level:'Cantrip'):'Saved.');
 });
 async function load(valid=()=>true){
  const next=await ask({cmd:'read'});
  if(!next||!valid())return;
  if(!kit||kit.revision!==next.revision||kit.job!==next.job||kit.mode!==next.mode||kit.afterRestore!==next.afterRestore||kit.points!==next.points||JSON.stringify(kit.options)!==JSON.stringify(next.options)||JSON.stringify(kit.caps)!==JSON.stringify(next.caps)){
   if(dirty)return;
   kit=next;render();
  }
 }
 box.hasDraft=()=>dirty;
 let loading=false;
 box.poll=async valid=>{
  if(!tab||dirty||loading||box.hidden)return;
  loading=true;
  try{await load(valid)}finally{loading=false}
 };
 if(fixed)box.activate=()=>{
  if(!kit)body.textContent='Loading…';
  box.poll(()=>box.isConnected).catch(e=>{
   if(box.isConnected&&!kit)body.textContent=e.publicMessage||'Could not load this section. Refresh to retry.';
  });
 };
 function drawTabs(){
  if(fixed){
   tabs.replaceChildren(button('Refresh',()=>run(async()=>{
    if(dirty){status('Save the new item first.');return}
    await box.poll(()=>box.isConnected);
   })));
   return;
  }
  tabs.replaceChildren(...['Inventory','Spells'].map(t=>press(button(t,()=>run(async()=>{
   if(dirty&&!confirm('Discard the unsaved item?'))return;
   dirty=false;tab=t===tab?'':t;
   if(tab)await load();render();
  })),tab===t)));
  if(tab)tabs.append(button('Refresh',()=>run(async()=>{if(!dirty||confirm('Discard the unsaved item?')){dirty=false;kit=null;await load()}})));
 }
 function inventory(){
  const form=node('form',null,'controls'),name=field('Item name',80),qty=field('Quantity',999,'number'),notes=field('Stats or special ability',1000);
  name.required=qty.required=true;
  form.append(name,qty,notes,node('button','Add item','primary'));
  const clear=button('Clear item',()=>{name.value=notes.value='';qty.value=1;dirty=false;clear.hidden=true});
  clear.type='button';clear.hidden=true;form.append(clear);
  form.oninput=()=>{dirty=!!(name.value||notes.value||qty.value!=='1');clear.hidden=!dirty};
  form.onsubmit=e=>{e.preventDefault();if(name.value.trim())write('item',{name:name.value.trim(),notes:notes.value,quantity:+qty.value})};
  if(campaign)body.append(pinnedPicker({node,button,run,request,campaign,kind:'Item',copy:(r,text)=>{
   if(dirty&&!confirm('Replace the unsaved item fields?'))return;
   const source=r.owner+' · v'+r.version;
   const full=source+' · '+text.replace(/\s+/g,' ');
   name.value=r.title.slice(0,80);notes.value=full.length<=1000?full:source+' · See campaign items for full rules.';
   qty.value=1;form.oninput();name.focus();
   status((full.length>1000?'Rules exceed the notes limit. Only the source was copied. ':'')+(r.title.length>80?'Name shortened to 80 characters. ':'')+'Review the item, then choose Add item.');
  }}));
  for(const equipped of [true,false]){
   const items=Object.entries(kit.gear).filter(([,i])=>(i.equipped===true)===equipped);
   body.append(node('h3',(equipped?'Equipped':'Backpack')+' · '+items.length));
   for(const [key,item] of items){
    const row=line();
    const card=node('details',null,'gearCard');
    card.open=expanded.has(key);
    card.ontoggle=()=>{if(card.isConnected){if(card.open)expanded.add(key);else expanded.delete(key)}};
    card.append(node('summary',item.name+' × '+item.quantity));
    row.append(button('−',()=>{if(item.quantity>1)write('quantity',{key,quantity:item.quantity-1})}),node('span',String(item.quantity)),button('+',()=>{if(item.quantity<999)write('quantity',{key,quantity:item.quantity+1})}),button(equipped?'Unequip':'Equip',()=>write('equip',{key})),button('Remove',()=>{if(confirm('Remove all '+item.name+'?'))write('remove',{key})}));
    if(item.notes)card.append(node('p',item.notes));
    card.append(row,itemRoll({node,button,insert,owner,campaign,id,character,key,item}));body.append(card);
   }
  }
  body.append(form,node('small','Equipment stats and effects are tracked manually.'));
 }
 function spells(){
  const {spent,caps,spells,options,mode,points,last_cast}=kit;
  const left=points-(spent.points||0),costs=[0,2,3,5,6,7,9,10,11,13];
  const ready=new Set(Object.values(spells).map(s=>s.name));
  const eligible=new Set(options.map(s=>s.id));
  if(campaign)body.append(pinnedPicker({node,button,run,request,campaign,kind:'Spell',prepare:r=>{
   const key='forge:'+r.release;
   if(spells[key])return node('p','Already in ready spells.');
   if(!eligible.has(key))return node('p','Reference only for this character. Check the spell level, eligible class or subclass, ruleset and chosen version.');
   if(ready.has(r.title))return node('p','Remove the other version of this spell before adding this one.');
   return button('Add to ready spells',()=>write('learn',{key}),'primary');
  }}));
  if(!options.length)body.append(node('p','No eligible spells for this class and level.'));
  if(!options.length&&!Object.keys(spells).length)return;
  const bar=line();
  bar.append(node('strong',mode+' · '+(points?left+' / '+points:caps.map((v,i)=>v?'L'+(i+1)+' '+Math.max(0,v-(spent[i+1]||0))+'/'+v:'').filter(Boolean).join(' · '))),
   button('Restore casting resources',()=>{if(confirm('Restore all casting resources for this character?'))write('recover')}));
  body.append(bar,node('small','Choose ready spells with your DM. Resolve targets and effects at the table.'));
  if(kit.afterRestore&&kit.afterRestore!==mode)body.append(node('p',kit.afterRestore+' will apply after you restore casting resources.','castingPending'));
  if(last_cast)body.append(node('p','Last cast · '+last_cast.name+' · '+(last_cast.level?'Level '+last_cast.level:'Cantrip')));

  for(const [key,s] of Object.entries(spells).sort((a,b)=>a[1].level-b[1].level||a[1].name.localeCompare(b[1].name))){

   const row=node('div',null,'line'),detail=node('details'),actions=line();
   detail.append(node('summary',s.name+' · '+(s.level?'L'+s.level:'Cantrip')+' · '+s.edition),
    s.forge?readRules(node,'Spell',s.description):node('small',[s.castingTime,s.range,s.duration,s.components?.join?.(', '),s.concentration?'Concentration':'',s.ritual?'Ritual':''].filter(Boolean).join(' · ')),
    ...s.forge?[]:[node('p',(s.description||'').replace(/[_*]+/g,''))],button('Remove from ready spells',()=>write('forget',{key})));
   const track='spell:'+key;
   detail.open=expanded.has(track);
   detail.ontoggle=()=>{if(detail.isConnected){if(detail.open)expanded.add(track);else expanded.delete(track)}};
   if(s.forge&&!eligible.has(key))actions.append(node('small','Unavailable for this build or campaign version. Remove this spell to choose a replacement.'));
   else if((s.forge||s.classes.includes(kit.job))&&caps.length){
    for(let level=s.level;level<=(s.level?caps.length:0);level++){
     if(level&&!caps[level-1])continue;
     const cast=button(level?'Cast L'+level+(points?' · '+costs[level]+' SP':''):'Cast cantrip',()=>write('cast',{key,level}),'primary');
     cast.disabled=!!level&&(points?left<costs[level]||(level>=6&&!!spent[level]):(spent[level]||0)>=caps[level-1]);
     actions.append(cast);
    }
   }
   row.append(detail,actions);body.append(row);
  }
  const search=field('Find a spell to add',100),filters=line(),results=node('div',null,'kitResults');
  search.value=query;
  const levels=[...new Set(options.map(s=>s.level))].sort((a,b)=>a-b);
  if(!levels.includes(filter))filter=null;
  search.oninput=()=>{
   query=search.value;results.replaceChildren();
   filters.replaceChildren(...[null,...levels].map(n=>press(button(n===null?'All levels':n?'Level '+n:'Cantrips',()=>{filter=n;search.oninput()}),filter===n)));
   for(const s of options.filter(o=>(filter===null||filter===o.level)&&!ready.has(o.name)&&o.name.toLowerCase().includes(query.trim().toLowerCase()))){
    results.append(button('+ '+s.name+' · '+(s.level?'L'+s.level:'Cantrip')+' · '+s.edition,()=>write('learn',{key:s.id})));
   }
   if(!results.childElementCount)results.append(node('p','No other matching spells.'));
  };
  if(options.length){body.append(search,filters,results);search.oninput()}
 }
 function render(){
  drawTabs();body.replaceChildren();if(!tab||!kit)return;
  if(tab==='Inventory')inventory();else spells();
 }
 box.append(tabs,body);drawTabs();return box;
}
