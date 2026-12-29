import {textChanges} from './compare.mjs';

export function collectionPicker({node,button,groups,find,read,run,status,apply}){
 const area=node('article',null,'collectionPicker');
 const controls=()=>node('div',null,'controls');
 const changed=g=>Object.keys({...g.reviewed,...g.latest}).filter(w=>g.reviewed[w]!==g.latest[w]);
 const groupsWithChanges=groups.filter(g=>g.revision&&changed(g).length);
 const search=node('input'),list=node('div',null,'depList');
 search.placeholder='Find a collection or creator TvUID';search.setAttribute('aria-label',search.placeholder);
 function browse(){
  area.replaceChildren(node('h3','Campaign collections'),search,list);
  function fill(){
   list.replaceChildren();
   const query=search.value.trim().toLowerCase();
   for(const g of [...groupsWithChanges,...groups.filter(g=>!groupsWithChanges.includes(g))]){
    if(!(g.title+' '+g.owner).toLowerCase().includes(query))continue;
    const count=Object.keys(g.entries).length,n=changed(g).length;
    const row=button(g.title+' · '+g.owner,()=>review(g));
    row.append(node('span',count+' '+(count===1?'entry':'entries')+(g.revision?n?' · '+n+' to review':' · Reviewed':' · New collection')));
    list.append(row);
   }
   if(!list.childElementCount)list.append(node('p',groups.length?'No matching collections.':'No published collections yet.'));
  }
  search.oninput=fill;fill();
 }
 function review(g){
  const works=Object.keys(g.entries),removed=Object.keys(g.reviewed).filter(w=>!g.entries[w]);
  const approved=w=>g.entries[w].active===g.entries[w].release;
  const picked=new Set(works.filter(w=>approved(w)&&g.picked.includes(w)));
  const heading=node('div',null,'line'),toolbar=controls(),rows=node('div'),counter=node('strong'),footer=controls();
  const flags=new Map(),message=node('p');
  const save=button('Review selection',()=>{
   const newPins=[...picked].filter(w=>!g.entries[w].active);
   const updates=[...picked].filter(w=>g.entries[w].active&&!approved(w));
   const prompt=[g.title+' · '+g.owner,newPins.length+' new pins · '+updates.length+' updates · '+(works.length-picked.size)+' excluded',
    'Existing pins on excluded or removed entries stay in place. Players review version changes individually.','Save this review?'].join('\n\n');
   if(!confirm(prompt))return;
   const payload={cmd:'apply',collection:g.id,revision:g.revision,entries:g.entries,picked:[...picked]};
   run(async()=>{
    area.inert=true;
    try{await apply(payload)}
    catch(e){message.textContent=e.publicMessage||'Save unconfirmed. Refresh campaign rules before retrying.';throw e}
    finally{area.inert=false}
   });
  },'primary');
  function update(){
   for(const [id,b] of flags)b.setAttribute('aria-pressed',String(picked.has(id)));
   counter.textContent=picked.size+' of '+works.length+' selected · '+[...picked].filter(w=>!approved(w)).length+' pin changes';
   save.disabled=!g.revision&&!picked.size;
  }
  heading.append(node('h3',g.title+' · '+g.owner),button('All collections',browse));
  toolbar.append(button('Select all',()=>{for(const w of works)picked.add(w);update()}),button('Clear selection',()=>{picked.clear();update()}),counter);
  area.replaceChildren(heading,node('p','Select the versions to approve. Excluded entries keep any existing campaign pin. New releases and additions require a fresh review.'),toolbar,rows);
  const sorted=works.sort((a,b)=>Number(approved(a))-Number(approved(b))||find(g.latest[a]).title.localeCompare(find(g.latest[b]).title));
  for(const w of sorted){
   const e=g.entries[w],next=find(e.release),prior=find(e.active);
   const item=node('div',null,'collectionEntry');
   const check=button(next.title,()=>{if(picked.has(w))picked.delete(w);else picked.add(w);update()},'pickWork');
   flags.set(w,check);
   const tracking=!g.revision?'':!g.reviewed[w]?' · Added':!g.picked.includes(w)?' · Previously excluded':'';
   const state=approved(w)?'Pinned v'+next.version:prior?'Update v'+prior.version+' → v'+next.version:'New pin · v'+next.version;
   const info=node('small',next.kind+' · '+state+tracking);
   const body=node('div'),inspect=button(prior&&!approved(w)?'Compare rules':'Read rules',()=>{
    if(body.childElementCount){body.hidden=!body.hidden;inspect.setAttribute('aria-expanded',String(!body.hidden));return}
    run(async()=>{
     const old=prior&&!approved(w)?await read(prior.release):null;
     const doc=await read(next.release);
     const diff=old?textChanges(node,old.rules,doc.rules):[node('div',doc.rules,'rulesText')];
     const columns=node('div',null,'compare');
     for(const [i,d] of (old?[old,doc]:[doc]).entries()){
      const col=node('article');
      col.append(node('small',d===old?'Campaign · v'+prior.version:'Published · v'+next.version),diff[i]);
      col.append(node('small','Required versions'));
      if(!d.deps.length)col.append(node('p','None'));
      for(const id of d.deps){
       const dep=find(id);
       col.append(node('p',dep?dep.title+' · v'+dep.version+' · '+dep.owner:'Unavailable version'));
      }
      columns.append(col);
     }
     body.append(columns);inspect.setAttribute('aria-expanded','true');
    });
   });
   inspect.setAttribute('aria-expanded','false');
   const row=node('div',null,'line');row.append(check,inspect);
   item.append(info,row,body);rows.append(item);
  }
  if(removed.length){
   rows.append(node('h3','Removed by creator'),node('p','These entries left the collection. Existing campaign pins are unaffected.'));
   for(const w of removed)rows.append(node('p',find(g.reviewed[w])?.title||'Former entry'));
  }
  footer.append(save,button('Cancel',browse));message.setAttribute('role','alert');
  area.append(node('p','Required versions are listed in each entry. This review only pins the selected works.'),message,footer);
  update();area.scrollIntoView({block:'start'});
 }
 browse();return area;
}
