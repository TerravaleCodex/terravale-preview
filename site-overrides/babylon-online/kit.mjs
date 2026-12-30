export function kitPanel({node,button,press,run,status,request},campaign,id,fixed){
 const box=node('section',null,'kit'),tabs=node('div',null,'controls'),body=node('div');
 let tab=fixed||'',kit,query='',dirty=false;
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
  if(!kit||kit.revision!==next.revision||kit.job!==next.job||JSON.stringify(kit.caps)!==JSON.stringify(next.caps)){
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
  form.oninput=()=>dirty=true;
  form.onsubmit=e=>{e.preventDefault();if(name.value.trim())write('item',{name:name.value.trim(),notes:notes.value,quantity:+qty.value})};
  for(const equipped of [true,false]){
   const items=Object.entries(kit.gear).filter(([,i])=>(i.equipped===true)===equipped);
   body.append(node('h3',(equipped?'Equipped':'Backpack')+' · '+items.length));
   for(const [key,item] of items){
    const row=line();
    row.append(node('strong',item.name),button('−',()=>{if(item.quantity>1)write('quantity',{key,quantity:item.quantity-1})}),node('span',String(item.quantity)),button('+',()=>{if(item.quantity<999)write('quantity',{key,quantity:item.quantity+1})}),button(equipped?'Unequip':'Equip',()=>write('equip',{key})),button('Remove',()=>{if(confirm('Remove all '+item.name+'?'))write('remove',{key})}));
    body.append(row);if(item.notes)body.append(node('p',item.notes));
   }
  }
  body.append(form,node('small','Equipment stats and effects are tracked manually.'));
 }
 function spells(){
  const {spent,caps,spells,options,mode,points,last_cast}=kit;
  const left=points-(spent.points||0),costs=[0,2,3,5,6,7,9,10,11,13];
  if(!options.length)body.append(node('p','No matching core spell list for this class and level.'));
  if(!options.length&&!Object.keys(spells).length)return;
  const bar=line();
  bar.append(node('strong',mode+' · '+(points?left+' / '+points:caps.map((v,i)=>v?'L'+(i+1)+' '+Math.max(0,v-(spent[i+1]||0))+'/'+v:'').filter(Boolean).join(' · '))),
   button('Restore casting resources',()=>{if(confirm('Restore all casting resources for this character?'))write('recover')}));
  body.append(bar,node('small','Choose ready spells with your DM. Resolve targets and effects at the table.'));
  if(last_cast)body.append(node('p','Last cast · '+last_cast.name+' · '+(last_cast.level?'Level '+last_cast.level:'Cantrip')));
  const names=new Set();
  for(const [key,s] of Object.entries(spells).sort((a,b)=>a[1].level-b[1].level||a[1].name.localeCompare(b[1].name))){
   names.add(s.name);
   const row=node('div',null,'line'),detail=node('details'),actions=line();
   detail.append(node('summary',s.name+' · '+(s.level?'L'+s.level:'Cantrip')+' · '+s.edition),
    node('small',[s.castingTime,s.range,s.duration,s.components?.join?.(', '),s.concentration?'Concentration':'',s.ritual?'Ritual':''].filter(Boolean).join(' · ')),
    node('p',(s.description||'').replace(/[_*]+/g,'')),button('Remove from ready spells',()=>write('forget',{key})));
   if(s.classes.includes(kit.job)&&caps.length){
    for(let level=s.level;level<=(s.level?caps.length:0);level++){
     if(level&&!caps[level-1])continue;
     const cast=button(level?'Cast L'+level+(points?' · '+costs[level]+' SP':''):'Cast cantrip',()=>write('cast',{key,level}),'primary');
     cast.disabled=!!level&&(points?left<costs[level]||(level>=6&&!!spent[level]):(spent[level]||0)>=caps[level-1]);
     actions.append(cast);
    }
   }
   row.append(detail,actions);body.append(row);
  }
  const search=field('Find a spell to add',100),results=node('div',null,'kitResults');
  search.value=query;
  search.oninput=()=>{
   query=search.value;results.replaceChildren();
   for(const s of options.filter(o=>!names.has(o.name)&&o.name.toLowerCase().includes(query.trim().toLowerCase()))){
    results.append(button('+ '+s.name+' · '+(s.level?'L'+s.level:'Cantrip')+' · '+s.edition,()=>write('learn',{key:s.id})));
   }
   if(!results.childElementCount)results.append(node('p','No other matching spells.'));
  };
  if(options.length){body.append(search,results);search.oninput()}
 }
 function render(){
  drawTabs();body.replaceChildren();if(!tab||!kit)return;
  if(tab==='Inventory')inventory();else spells();
 }
 box.append(tabs,body);drawTabs();return box;
}
