import {workshop,encode,readRules} from './workshop.mjs';
export function setupForge({hideCodex,el,node,button,press,run,api,status,show,identity}){
 const panel=el('forge'), list=el('forgeList'), page=el('forgePage');
 let entries=[],canDemo=false,dirty=false,scope='Mine',current=null;
 const allowed=()=>!dirty||confirm('Discard unsaved changes to this draft?');
 let index={catalog:[],folders:[],meta:{},saved:[]},tags=new Set(),folder=null;
 const organise=async payload=>{
  const data=await api('organise',payload);
  if(data.profile.tvuid!==identity())throw Object.assign(Error(),{denied:true,publicMessage:'Account changed. Sign in again.'});
  index=data;
 };
 const group=()=>node('div',null,'controls');
 const meta=r=>index.meta[r.work]||{tags:[],collections:[],stamp:0};
 const folders=r=>index.folders.filter(f=>meta(r).collections.includes(f.id));
 const filter=node('details'),summary=node('summary'),choices=group();
 filter.append(summary,choices);el('forgeSearch').after(filter);
 el('forgeSearch').placeholder='Name, tag, collection or TvUID';
 function browse(f){
  folder=f;scope='Published';tags.clear();el('forgeSearch').value='';drawList();
 }
 function filters(){
  summary.textContent=[...tags,folder?.title].filter(Boolean).join(' · ')||'Tags & collections';
  choices.replaceChildren(button('Clear filters',()=>{tags.clear();folder=null;drawList()}));
  for(const tag of index.catalog)choices.append(press(button(tag,()=>{if(tags.has(tag))tags.delete(tag);else tags.add(tag);drawList()}),tags.has(tag)));
  for(const f of index.folders)choices.append(press(button(f.title+' · '+f.owner,()=>browse(folder?.id===f.id?null:f)),folder?.id===f.id));
 }
 function badges(r){
  const bar=group(),saved=index.saved.includes(r.work);
  const star=button(saved?'★ Saved':'☆ Save',()=>run(async()=>{
   if(saved&&!confirm('Remove this creation from Saved and any private folders?'))return;
   await organise({cmd:'star',work:r.work,on:!saved});drawList();bar.replaceWith(badges(r));
  }));
  bar.append(star);
  for(const tag of meta(r).tags)bar.append(button(tag,()=>{browse(null);tags.add(tag);drawList()}));
  for(const f of folders(r))bar.append(button('▤ '+f.title,()=>browse(f)));
  return bar;
 }
 function manageTags(r){
  const box=node('details'),zone=group(),groups=group(),name=node('input'),entry=group();
  const data=meta(r),picked=new Set(data.tags),names=new Set(folders(r).map(f=>f.title));
  const staged=new Set(index.folders.filter(f=>f.owner===r.owner).map(f=>f.title));
  const redraw=()=>{
   for(const [options,target,where] of [[index.catalog,picked,zone],[staged,names,groups]]){
    where.replaceChildren(...[...options].map(t=>press(button(t,()=>{if(target.has(t))target.delete(t);else target.add(t);redraw()}),target.has(t))));
   }
  };
  name.placeholder='New collection name';name.maxLength=64;name.setAttribute('aria-label',name.placeholder);
  const add=()=>{
   const value=name.value.trim();if(!value)return;
   const title=[...staged].find(x=>x.toLowerCase()===value.toLowerCase())||value;
   staged.add(title);names.add(title);name.value='';redraw();
  };
  name.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();add()}};
  entry.append(name,button('Add collection',add));
  box.append(node('summary','Manage tags & collections'),node('p','Applies to all versions of this creation. Published rules stay unchanged.'),zone,node('h3','Your collections'),groups,entry,
   button('Save organisation',()=>run(async()=>{
    add();await organise({cmd:'save',work:r.work,stamp:data.stamp,tags:[...picked],collections:[...names]});
    if(folder&&!index.folders.some(f=>f.id===folder.id))folder=null;
    await display(r);status('Tags and collections saved.');
   }),'primary'));
  redraw();return box;
 }
 const reset=()=>{
  tags.clear();folder=null;index={catalog:[],folders:[],meta:{},saved:[]};filter.open=false;choices.replaceChildren();

  entries=[];canDemo=false;dirty=false;current=null;scope='Mine';
  list.replaceChildren();page.replaceChildren();el('forgeSearch').value='';panel.hidden=true;
 };
 const request=async payload=>{
  const data=await api('forge',payload);
  if(data.profile.tvuid!==identity())throw Object.assign(Error(),{denied:true,publicMessage:'Account changed. Sign in again.'});
  return data;
 };
 const label=r=>r.title+' · '+(r.release?'v'+r.version:'Draft')+' · '+r.owner;
 const release=id=>entries.find(x=>id&&x.release===id);
 const heading=(text,sub)=>{page.replaceChildren(node('small',sub),node('h2',text))};
 function drawList(){
  filters();el('scopes').replaceChildren(...['Mine','Published','Saved'].map(x=>press(button(x,()=>{scope=x;drawList()}),scope===x)));
  const q=el('forgeSearch').value.trim().toLowerCase(), seen=new Set();
  list.replaceChildren();
  for(const r of entries){
   if(scope==='Mine'?!r.mine:!r.release)continue;
   if(scope==='Saved'&&!index.saved.includes(r.work))continue;
   if(seen.has(r.work))continue;
   seen.add(r.work);
   if(folder&&!meta(r).collections.includes(folder.id)||![...tags].every(t=>meta(r).tags.includes(t)))continue;
   const haystack=[label(r),r.kind,...meta(r).tags,...folders(r).map(f=>f.title)].join(' ').toLowerCase();
   if(!q.split(/\s+/).every(word=>haystack.includes(word)))continue;
   const b=button(r.title,()=>open(r));
   b.append(node('span',r.kind+' · '+(r.release?'v'+r.version:'Draft')+' · '+r.owner));
   const labels=[...meta(r).tags,...folders(r).map(f=>f.title)];
   if(labels.length)b.append(node('small',labels.join(' · ')));
   list.append(press(b,r.work===current));
  }
  if(!list.children.length)list.append(node('p',q||tags.size||folder?'No matches.':scope==='Saved'?'Save a published creation to find it here.':scope==='Mine'?'Your saved drafts and releases will appear here.':'No published entries yet.'));
 }
 async function refresh(){
  const data=await request({cmd:'list'});
  await organise({cmd:'list'});entries=data.entries;canDemo=data.canDemo;drawList();
 }
 function history(work,selected){
  const row=node('div',null,'controls');
  for(const r of entries.filter(x=>x.work===work)){
   row.append(press(button(r.release?'v'+r.version:'Draft',()=>open(r)),r.release===selected));
  }
  page.append(row);
 }
 function goTo(id,prefix){
  const r=release(id);
  if(r)page.append(button(prefix+label(r),()=>open(r)));
 }
 async function display(r,edit=false){
  const data=await request({cmd:'read',work:r.work,release:edit?null:r.release});
  dirty=false;current=r.work;drawList();
  if(!r.release||edit){editor(r,data);return}
  const d=data.doc;
  heading(d.title,r.kind+' · '+r.owner+' · v'+r.version);
  history(r.work,r.release);page.append(badges(r));if(r.mine)page.append(manageTags(r));
  page.append(node('p','Published '+new Date(r.published).toLocaleDateString('en-GB')+(r.allow?' · Branching allowed':' · Branching disabled')));
  if(r.origin)goTo(r.origin,'Branched from ');
  page.append(readRules(node,r.kind,d.rules));
  if(d.deps.length)page.append(node('h3','Required versions'));
  for(const id of d.deps)goTo(id,'');
  const actions=node('div',null,'controls');
  if(r.mine){
   const draft=entries.find(x=>x.work===r.work&&!x.release);
   actions.append(button(draft?'Open draft':'Edit latest version',()=>open(draft||r,true)));
  }
  if(r.allow){
   const branch=demo=>run(async()=>{
    const work=crypto.randomUUID();
    await request({cmd:'branch',release:r.release,work,demo,stamp:0});
    scope='Mine';el('forgeSearch').value='';await refresh();await display(entries.find(x=>x.work===work));
    status('Independent draft created. The original stays unchanged.');
   });
   actions.append(button('Branch as draft',()=>branch(false)));
   if(canDemo)actions.append(button('Branch for TV-DEMO',()=>branch(true)));
  }
  page.append(actions);
 }
 function open(r,edit=false){if(allowed())run(async()=>{await display(r,edit);status('Forge · '+r.owner)})}
 function checkbox(text,checked){
  const label=node('label'),box=node('input');box.type='checkbox';box.checked=checked;label.append(box,document.createTextNode(' '+text));return [label,box];
 }
 function editor(r,data){
  const work=r?.work||crypto.randomUUID(),doc=data?.doc||{title:'',rules:'',allow:false,deps:[]};
  heading(r?'Edit draft':'New creation',r?r.kind+' · '+r.owner:'Private until published');
  if(r)history(work,null);
  if(r?.origin)goTo(r.origin,'Branched from ');
  const form=node('form'),types=node('div',null,'controls');
  let kind=r?.kind||'Class';
  const [demoLabel,demo]=checkbox('Create under TV-DEMO',false);
  const mark=()=>{dirty=true;publish.disabled=true;if(preview.open)update()};
  const drafts=new Map(),slot=node('div');
  const active=()=>drafts.get(kind);
  function switchKind(k){
   kind=k;
   if(!active())drafts.set(k,workshop({node,button,kind,source:doc.rules,mark}));
   slot.replaceChildren(active().box);
  }
  switchKind(kind);
  if(!r){
   const kinds=['Class','Subclass','Ancestry','Spell','Item','Feat','Boon','Deity'];
   const redraw=()=>types.replaceChildren(...kinds.map(k=>{const b=press(button(k,()=>{switchKind(k);redraw();mark();preview.open=false}),kind===k);b.type='button';return b}));
   redraw();form.append(types);if(canDemo)form.append(demoLabel);
  }
  const title=node('input'),rules=node('textarea');
  title.id='workTitle';title.maxLength=100;title.required=true;title.value=doc.title;
  rules.id='workRules';rules.rows=8;rules.maxLength=24000;rules.required=true;rules.value=active().description;
  for(const [input,text] of [[title,'Title'],[rules,'Rules and description']]){
   const l=node('label',text);l.htmlFor=input.id;form.append(l,input);if(input===title)form.append(slot);
  }
  const preview=node('details'),sample=node('div');
  preview.append(node('summary','Preview entry'),sample);
  const update=()=>{
   const text=encode(kind,{...active().get(),description:rules.value.trim()});
   sample.replaceChildren(node('h2',title.value||'Untitled'),readRules(node,kind,text),node('p',text.length+' / 24,000 characters'));
  };
  preview.ontoggle=()=>{if(preview.open)update()};
  form.append(preview);
  const [allowLabel,allow]=checkbox('Allow others to branch this version',doc.allow);
  form.append(allowLabel);
  const deps=new Set(doc.deps),details=node('details'),summary=node('summary'),search=node('input'),options=node('div',null,'depList');
  search.placeholder='Find a release by title or TvUID';search.setAttribute('aria-label','Search dependencies');
  const fill=()=>{
   summary.textContent='Required versions · '+deps.size;
   const q=search.value.toLowerCase();
   options.replaceChildren();
   for(const x of entries.filter(x=>x.release&&x.work!==work&&label(x).toLowerCase().includes(q))){
    const [line,box]=checkbox(label(x),deps.has(x.release));
    box.onchange=()=>{
     if(box.checked){
      for(const id of deps)if(release(id)?.work===x.work)deps.delete(id);
      deps.add(x.release);
     }else deps.delete(x.release);
     mark();fill();
    };
    options.append(line);
   }
   if(!options.children.length)options.append(node('p','No matching published versions.'));
  };
  search.oninput=fill;fill();details.append(summary,search,options);form.append(details);
  const actions=node('div',null,'controls'),save=node('button','Save draft','primary');
  const publish=button('Publish v'+((data?.latest||0)+1),()=>{
   if(dirty||!data?.draft||!confirm('Publish this saved version to all signed-in Babylon users as '+r.owner+'? Published rules cannot be edited or deleted.'))return;
   run(async()=>{
    const result=await request({cmd:'publish',work,stamp:data.stamp});
    await refresh();await display(release(result.release));status('Published v'+result.version+'.');
   });
  });
  publish.type='button';publish.disabled=!data?.draft;
  form.oninput=e=>{if(e.target!==search)mark()};
  actions.append(save,publish);form.append(actions);
  form.querySelectorAll('button').forEach(b=>{if(b!==save)b.type='button'});
  form.onsubmit=e=>{
   e.preventDefault();
   if(!title.value.trim()||!rules.value.trim()){status('Enter a title and rules.');return}
   if(deps.size>40){status('Choose up to 40 dependencies.');return}
   const dataFields=active().get();
   if(dataFields.features.some(x=>!x.name||!x.text)){status('Each feature needs a name and rules.');return}
   if(kind==='Spell'&&dataFields.values['Spell level']==='Cantrip'&&dataFields.values.Ritual==='Yes'){status('A cantrip cannot be cast as a ritual.');return}
   const content=encode(kind,{...dataFields,description:rules.value.trim()});
   if(content.length>24000){status('Shorten the entry by '+(content.length-24000)+' characters before saving.');return}
   if([...drafts].some(([k,d])=>k!==kind&&encode(k,{...d.get(),description:''}))&&!confirm('Only the selected '+kind+' will be saved. Discard fields entered under other types?'))return;
   const payload={cmd:'save',work,stamp:data?.stamp||0,doc:{title:title.value.trim(),rules:content,deps:[...deps],allow:allow.checked}};
   if(!r)Object.assign(payload,{kind,demo:demo.checked});
   run(async()=>{
    form.inert=true;
    try{
     await request(payload);dirty=false;scope='Mine';el('forgeSearch').value='';
     await refresh();await display(entries.find(x=>x.work===work&&!x.release));status('Private draft saved.');
    }finally{form.inert=false}
   });
  };
  page.append(form,node('p','Save changes before publishing. Each dependency keeps its selected version.'));
 }
 el('forgeSearch').oninput=drawList;
 el('newWork').onclick=()=>{if(allowed()){dirty=false;current=null;drawList();editor()}};
 el('openForge').onclick=()=>{
  if(!allowed())return;
  run(async()=>{
   await refresh();dirty=false;current=null;drawList();
   hideCodex();show('characters',false);press(el('archive'),false);show('hero',false);show('reviews',false);show('hub',false);show('room',false);panel.hidden=false;
   press(el('openForge'),true);press(el('playDemo'),false);press(el('openHub'),false);
   heading('Creator Studio','Forge');
   page.append(node('p','Create a private draft or open a published entry to see its history and required versions.'));
   status('Forge · Rules are saved as text. Character automation is separate.');
  });
 };
 window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=true}});
 return {reset,allowed};
}
