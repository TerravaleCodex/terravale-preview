import {castingSettings} from './casting.mjs';
import {collectionPicker} from './collections.mjs';
import {textChanges} from './compare.mjs';
export function setupReviews({el,node,button,run,api,status,identity,back}){
 const panel=el('reviews');
 let casting,groups=[],table=null,records=[],pins=[],dm=false;
 const find=id=>records.find(x=>x.release===id);
 const version=id=>'v'+find(id).version;
 const title=id=>find(id).title+' · '+version(id)+' · '+find(id).owner;
 const reset=()=>{panel.hidden=true;panel.replaceChildren();groups=[];records=[];pins=[];table=null};
 const request=async(path,body)=>{
  const data=await api(path,body);
  if(identity()!==data.profile.tvuid)throw Object.assign(Error(),{denied:true,publicMessage:'Account changed. Refresh to continue.'});
  return data;
 };
 const read=async release=>(await request('forge',{cmd:'read',release,work:find(release).work})).doc;
 async function load(c,body={cmd:'list'}){
  const next=await request('pins',{campaign:c.id,...body});
  const batch=next.dm?await request('collections',{cmd:'list',campaign:c.id}):null;
  const library=await request('forge',{cmd:'list'});
  casting=next.casting;groups=batch?.groups||[];table=c;records=library.entries.filter(x=>x.release);pins=next.pins;dm=next.dm;
  el('hub').hidden=true;panel.hidden=false;
  render();
 }
 function open(c){run(async()=>{await load(c);status('Campaign rules · '+c.name)})}
 const messages={pin:'Version pinned.',approve:'Campaign default updated. Existing players keep their versions until they accept.',keep:'You kept your current version.',accept:'Your version was updated.',rollback:'Previous campaign default and player choices restored.'};
 function change(cmd,id,pin){
  const warnings={
   approve:'Make '+title(id)+' the default for new players? Current players will receive a review request.',
   rollback:'Restore '+title(id)+' and the player choices saved before this update? Players who joined later will use the restored default.',
   accept:'Use '+title(id)+' for your membership?'
  };
  if(warnings[cmd]&&!confirm(warnings[cmd]))return;
  run(async()=>{
   const body={cmd,work:find(id).work,release:id};
   if(pin)body.stamp=pin.stamp;
   await load(table,body);status(messages[cmd]);
  });
 }
 function inspect(id,pin,cmd){
  run(async()=>{
   const from=pin?.chosen;
   const next=await read(id), prior=from&&from!==id?await read(from):null;
   const texts=prior?textChanges(node,prior.rules,next.rules):[node('div',next.rules,'rulesText')];
   const grid=node('div',null,'compare');
   const column=(heading,release,doc,text,other)=>{
    const side=node('article');
    side.append(node('small',heading),node('h3',title(release)),text,node('small','Required versions'));
    if(!doc.deps.length)side.append(node('p','None'));
    for(const dep of doc.deps){
     const changed=other&&!other.deps.includes(dep);
     side.append(node('p',(changed?(doc===next?'Added · ':'Removed · '):'')+title(dep)));
    }
    side.append(node('p',doc.allow?'Branching allowed':'Branching disabled'));
    grid.append(side);
   };
   if(prior)column(dm?'Campaign default':'Your current version',from,prior,texts[0],next);
   column(cmd==='rollback'?'Restore point':prior?'Proposed version':'Published version',id,next,texts.at(-1),prior);
   const action=node('div',null,'controls');
   if(cmd){
    const label={pin:'Pin this version',approve:'Approve for campaign',rollback:'Restore snapshot',accept:'Accept update'}[cmd];
    action.append(button(label,()=>change(cmd,id,pin),'primary'));
    if(cmd==='accept'&&pin.decision==='pending')action.append(button('Keep my version',()=>change('keep',id,pin)));
   }
   action.append(button('Back to rules',render),button('Refresh rules',()=>open(table)));
   panel.replaceChildren(node('h2',table.name),grid,action);
   status(prior?'Compare rules and required versions before deciding.':'Viewing the saved release.');
   panel.scrollIntoView({block:'start'});
  });
 }
 function render(){
  const header=node('div',null,'line');
  header.append(node('h2',table.name),button('Refresh rules',()=>open(table)),button('Back to campaigns',back));
  panel.replaceChildren(header,node('p',dm?'Choose published versions for this campaign. Approving an update invites each current player to review it.':'Your choice applies to your membership in this campaign. Character sheets are unchanged.'));
  if(casting)panel.append(castingSettings({node,button,setting:casting,dm,save:payload=>run(async()=>{
   await load(table,payload);
   status(casting?.mode===payload.mode?'Spellcasting rules saved.':'Save unconfirmed. Refresh campaign rules.');
  })}));
  if(dm)panel.append(collectionPicker({node,button,groups,find,read,run,status,apply:async payload=>{
   const result=await request('collections',{campaign:table.id,...payload});
   await load(table);
   status('Collection review saved · '+result.changed+' pins changed. Existing character sheets are unchanged.');
  }}));
  if(!pins.length)panel.append(node('p','No rules pinned yet.'));
  for(const p of pins){
   const card=node('article'),row=node('div',null,'controls');
   card.append(node('small',find(p.chosen).kind+' · '+(dm?'Campaign default':'Your version')),node('h3',title(p.chosen)));
   row.append(button('Read '+version(p.chosen),()=>inspect(p.chosen,p)));
   if(dm){
    const newer=records.filter(r=>r.work===p.work&&r.version>find(p.active).version).sort((a,b)=>b.version-a.version);
    for(const r of newer)row.append(button('Compare v'+r.version,()=>inspect(r.release,p,'approve')));
    if(p.rollback)row.append(button('Review rollback to '+version(p.rollback),()=>inspect(p.rollback,p,'rollback')));
    for(const m of p.players)card.append(node('p',m.who+' · '+version(m.chosen)+' · '+m.decision));
   }else if(p.active!==p.chosen){
    card.append(node('p',p.decision==='kept'?'You kept this version. You can reconsider.':'Your DM approved an update.'));
    row.append(button('Review '+version(p.active),()=>inspect(p.active,p,'accept'),'primary'));
   }
   card.append(row);panel.append(card);
  }
  if(dm){
   const available=records.filter(r=>!pins.some(p=>p.work===r.work));
   const filter=node('input'),options=node('div',null,'depList');
   filter.placeholder='Search title, type or TvUID';filter.setAttribute('aria-label','Find a published version');
   const fill=()=>{
    options.replaceChildren();
    for(const r of available){
     const label=r.kind+' · '+title(r.release);
     if(label.toLowerCase().includes(filter.value.toLowerCase()))options.append(button(label,()=>inspect(r.release,null,'pin')));
    }
    if(!options.children.length)options.append(node('p',available.length?'No matching versions.':'No more published works to add. Publish an entry in Forge first.'));
   };
   panel.append(node('h3','Add from Forge'),filter,options);filter.oninput=fill;fill();
  }
 }
 return {open,load,reset,check:rows=>{
  if(table&&!rows.some(r=>r.id===table.id&&r.role!=='invited')){reset();el('hub').hidden=false}
 }};
}
