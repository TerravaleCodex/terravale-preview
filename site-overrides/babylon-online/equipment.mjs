import {readRules} from './workshop.mjs';
import {diceResult} from './room-tabs.mjs';

export function formula(value){
 const match=/^([1-9]|1[0-2])d(4|6|8|10|12|20|100)([+-](?:[0-9]|[12][0-9]|30))?$/i.exec(String(value).replace(/\s/g,''));
 if(!match)return null;
 return [+match[1],+match[2],Number(match[3]||0)];
}

export function itemRoll({node,button,insert,owner,campaign,id,character,key,item}){
 const group=node('div'),actions=node('div',null,'controls'),editor=node('form',null,'controls');
 const storage='by.item.roll.'+JSON.stringify([owner,campaign,id,key]);
 const label=node('input'),dice=node('input'),result=node('output');
 label.placeholder='Action name';label.maxLength=45;dice.placeholder='2d6+3';dice.maxLength=12;
 label.setAttribute('aria-label','Action name');dice.setAttribute('aria-label','Dice formula');
 result.setAttribute('aria-live','polite');
 let saved,last;
 try{saved=JSON.parse(sessionStorage.getItem(storage))}catch{}
 if(typeof saved?.name!=='string'||!formula(saved.dice))saved=null;
 const roll=button('',()=>{
  const {rolls,total}=diceResult(...formula(saved.dice));
  result.textContent=saved.name+' · '+saved.dice+' → ['+rolls.join(', ')+'] = '+total;
  last=character+' · '+item.name+' · '+result.textContent;
  share.hidden=!insert;
 },'primary');
 const edit=button('',()=>{editor.hidden=!editor.hidden;if(!editor.hidden)label.focus()});
 const share=button('Insert into chat',()=>insert?.(last));
 function refresh(){
  label.value=saved?.name||'';dice.value=saved?.dice||'';
  edit.textContent=saved?'Edit roll':'+ Quick roll';
  roll.hidden=remove.hidden=!saved;
  roll.textContent=saved?saved.name+' · '+saved.dice:'';
  result.textContent='';editor.hidden=share.hidden=true;
 }
 const remove=button('Remove roll',()=>{
  try{sessionStorage.removeItem(storage)}catch{}
  saved=null;refresh();
 });
 remove.type='button';
 editor.append(label,dice,node('button','Save roll'),remove,node('small','Saved for this browser tab'));
 editor.onsubmit=e=>{
  e.preventDefault();
  if(!label.value.trim()||!formula(dice.value)){
   share.hidden=true;result.textContent='Enter an action name and 1–12 dice, such as 1d20+4 or 2d6. Maximum modifier ±30.';return;
  }
  saved={name:label.value.trim(),dice:dice.value.trim()};
  refresh();
  try{sessionStorage.setItem(storage,JSON.stringify(saved))}catch{result.textContent='Roll available until you leave this view.'}
 };
 actions.append(roll,edit,share);group.append(actions,editor,result);refresh();return group;
}

export function pinnedPicker({node,button,run,request,campaign,kind,copy}){
 const box=node('div',null,'pinnedKit'),body=node('div');
 const load=(endpoint,payload)=>request(payload,campaign,()=>box.isConnected,endpoint);
 const open=button('Campaign '+kind.toLowerCase()+'s',()=>{
  if(!body.hidden){body.hidden=true;open.setAttribute('aria-expanded','false');return}
  run(async()=>{
   const pins=await load('pins',{cmd:'list'});
   if(!pins)return;
   const chosen=new Set(pins.pins.map(p=>p.chosen).filter(Boolean));
   const library=chosen.size?await load('forge',{cmd:'list'}):{entries:[]};
   if(!library)return;
   const records=library.entries.filter(r=>r.kind===kind&&chosen.has(r.release));
   const search=node('input'),list=node('div',null,'kitResults'),view=node('div');
   search.placeholder='Search campaign '+kind.toLowerCase()+'s';search.setAttribute('aria-label',search.placeholder);
   const show=r=>run(async()=>{
    const data=await load('forge',{cmd:'read',release:r.release,work:r.work});
    if(!data)return;
    view.replaceChildren(node('h3',r.title),node('small',r.owner+' · v'+r.version),readRules(node,kind,data.doc.rules));
    if(copy)view.append(button('Copy to item form',()=>copy(r,data.doc.rules),'primary'));
    else view.append(node('p','Reference only. Casting costs and effects are handled at the table.'));
   });
   search.oninput=()=>{
    const q=search.value.trim().toLowerCase();
    list.replaceChildren();view.replaceChildren();
    for(const r of records)if((r.title+' '+r.owner).toLowerCase().includes(q))list.append(button(r.title+' · v'+r.version+' · '+r.owner,()=>show(r)));
    if(!list.childElementCount)list.append(node('p','No matching campaign '+kind.toLowerCase()+'s.'));
   };
   body.replaceChildren(node('small',pins.dm?'Campaign defaults':'Your campaign versions'),search,list,view);
   search.oninput();body.hidden=false;open.setAttribute('aria-expanded','true');
  });
 });
 open.setAttribute('aria-expanded','false');body.hidden=true;box.append(open,body);return box;
}
