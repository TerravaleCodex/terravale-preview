import {readRules} from './workshop.mjs';
export function setupCodex({remember,social,el,node,button,press,run,api,status,identity,show,allowed,leave}){
 const root=el('community'),nav=el('openCodex');
 const line=()=>node('div',null,'controls');
 const fresh=()=>({view:'Browse',query:'',tags:[],kind:'',creator:null,collection:null,folder:null});
 let currentView=directory;
 let data,state=fresh(),works=[],byRelease=new Map(),history=[];
 let book,drawReference;
 const reset=()=>{
  book=null;drawReference=null;press(el('openRules'),false);
  currentView=directory;root.hidden=true;root.replaceChildren();press(nav,false);
  data=null;works=[];byRelease.clear();history=[];state=fresh();
 };
 const name=id=>data.cards[id]?.alias?data.cards[id].alias+' · '+id:id;
 const groups=r=>data.folders.filter(f=>data.meta[r.work]?.collections.includes(f.id));
 const tags=r=>data.meta[r.work]?.tags||[];
 const lower=s=>s.toLowerCase();
 const files=()=>[...new Map(Object.values(data.files).flatMap(f=>f.folders).map(f=>[lower(f),f])).values()].sort();
 const input=(label,max=100)=>{
  const field=node('input');field.placeholder=label;field.maxLength=max;field.setAttribute('aria-label',label);return field;
 };
 async function checked(path,payload){
  const result=await api(path,payload);
  if(result.profile.tvuid!==identity())throw Object.assign(Error(),{denied:true,publicMessage:'Account changed. Sign in again.'});
  return result;
 }
 async function update(payload={cmd:'list'}){
  data=await checked('library',payload);
  byRelease=new Map(data.entries.map(r=>[r.release,r]));
  const latest=new Map();
  for(const r of data.entries)if(!latest.has(r.work)||latest.get(r.work).version<r.version)latest.set(r.work,r);
  works=[...latest.values()].sort((a,b)=>a.title.localeCompare(b.title));
 }
 function go(next){
  const before=state,restore=currentView;
  history.push({draw:()=>{state=before;restore()},y:scrollY});
  state={...fresh(),...next};directory();root.scrollIntoView({block:'start'});
 }
 function back(){
  const prior=history.pop();
  if(prior){prior.draw();window.scrollTo(0,prior.y)}else directory();
 }
 function header(title,sub){
  const head=node('div',null,'line'),actions=line();
  if(history.length)actions.append(button('← Back',back));
  actions.append(button('All creations',()=>{history=[];state=fresh();directory()}));
  head.append(node('h2',title),actions);
  root.replaceChildren(node('small',sub),head);
 }
 function profile(){
  const card=data.cards[identity()]||{};
  header('Creator profile',identity());
  const alias=input('Public creator name',48),bio=node('textarea');
  alias.value=card.alias||'';bio.value=card.bio||'';bio.maxLength=600;bio.rows=4;
  bio.placeholder='About your work';bio.setAttribute('aria-label',bio.placeholder);
  const save=button('Save profile',()=>run(async()=>{
   await update({cmd:'card',alias:alias.value.trim(),bio:bio.value.trim(),stamp:card.stamp||0});
   state={...fresh(),creator:identity()};directory();status('Creator profile saved.');
  }),'primary');
  root.append(node('p','Once you publish, signed-in members can see this name and bio alongside your TvUID. Leave both blank to use your TvUID alone.'),alias,bio,save);
 }
 function ownerLink(id){return button(name(id),()=>go({creator:id}),'byline')}
 function collectionLink(f){return button(f.title+' · '+f.owner,()=>go({creator:f.owner,collection:f.id}))}
 function directory(){
  currentView=directory;
  const {creator,collection,view}=state;
  const group=data.folders.find(f=>f.id===collection);
  header(group?.title||(creator?name(creator):'Community Codex'),collection?'Collection':creator?'Creator':'Babylon Online');
  const tabs=line();
  if(creator){
   if(group)tabs.append(ownerLink(creator));
   else{
    if(data.cards[creator]?.bio)root.append(node('p',data.cards[creator].bio,'prose'));
    for(const f of data.folders.filter(f=>f.owner===creator))tabs.append(collectionLink(f));
   }
   if(creator!==identity()&&creator!=='TV-DEMO')tabs.append(button('Friends & following',()=>social(creator)));
   if(creator===identity())tabs.append(button('Edit profile',()=>{history.push({draw:directory,y:scrollY});profile()}));
  }else{
   for(const v of ['Browse','Creators','Collections','Saved'])tabs.append(press(button(v,()=>{state={...fresh(),view:v};history=[];directory()}),view===v));
   tabs.append(button('My profile',()=>go({creator:identity()})),button('Refresh',()=>run(async()=>{await update();directory();status('Codex refreshed.')})));
  }
  root.append(tabs);
  const search=input('Search by title, creator, tag or collection');
  search.type='search';search.value=state.query;
  const browsing=['Browse','Saved'].includes(view);
  const filters=node('details'),summary=node('summary'),options=line(),count=node('p'),results=node('div',null,'directory');
  const change=fn=>{fn();draw()};
  const toggleKind=kind=>change(()=>state.kind=state.kind===kind?'':kind);
  function draw(){
   results.replaceChildren();
   const words=lower(state.query.trim()).split(/\s+/);
   const matches=text=>words.every(w=>lower(text).includes(w));
   if(browsing){
    summary.textContent=['Filter',state.kind,...state.tags,state.folder].filter(Boolean).join(' · ');
    options.replaceChildren(button('Clear filters',()=>change(()=>{state.tags=[];state.kind='';state.folder=null})));
    if(view==='Saved')for(const f of files())options.append(press(button('▤ '+f,()=>change(()=>state.folder=state.folder===f?null:f)),state.folder===f));
    const types=line(),labels=line();
    for(const k of [...new Set(works.map(r=>r.kind))].sort())types.append(press(button(k,()=>toggleKind(k)),state.kind===k));
    for(const t of data.catalog)labels.append(press(button(t,()=>change(()=>state.tags=state.tags.includes(t)?state.tags.filter(x=>x!==t):[...state.tags,t])),state.tags.includes(t)));
    filters.replaceChildren(summary,options,node('h3','Content type'),types,node('h3','Match all tags'),labels);
    for(const r of works){
     const file=data.files[r.work],assigned=groups(r),labels=tags(r);
     if(creator&&creator!==r.owner||collection&&!assigned.some(f=>f.id===collection)||view==='Saved'&&!file)continue;
     if(state.folder&&!file?.folders.some(f=>lower(f)===lower(state.folder)))continue;
     if(state.kind&&r.kind!==state.kind||!state.tags.every(t=>labels.includes(t)))continue;
     if(!matches([r.title,r.kind,name(r.owner),...labels,...assigned.map(f=>f.title),...(file?.folders||[])].join(' ')))continue;
     const card=node('article'),title=button(r.title,()=>read(r),'bookTitle');
     card.append(node('small',r.kind+' · v'+r.version+(file?' · ★ Saved':'')),title,ownerLink(r.owner));
     if(labels.length)card.append(node('p',labels.join(' · ')));
     if(view==='Saved'&&file.folders.length)card.append(node('p','Private · '+file.folders.join(' · ')));
     for(const f of assigned)card.append(collectionLink(f));
     results.append(card);
    }
   }else if(view==='Collections'){
    for(const f of data.folders){
     if(!matches(f.title+' '+name(f.owner)))continue;
     const card=node('article');
     card.append(node('small',works.filter(r=>groups(r).some(x=>x.id===f.id)).length+' creations'),button(f.title,()=>go({creator:f.owner,collection:f.id}),'bookTitle'),ownerLink(f.owner));
     results.append(card);
    }
   }else{
    for(const id of [...new Set(works.map(r=>r.owner))]){
     const bio=data.cards[id]?.bio||'';
     if(!matches(name(id)+' '+bio))continue;
     const card=node('article');
     card.append(node('small',works.filter(r=>r.owner===id).length+' creations'),button(name(id),()=>go({creator:id}),'bookTitle'),node('p',bio.slice(0,140)));
     results.append(card);
    }
   }
   count.textContent=results.children.length?results.children.length+' results':view==='Saved'?'No saved creations match. Open a creation to save it.':'No matching publications.';
  }
  search.oninput=()=>{state.query=search.value;draw()};
  root.append(search);if(browsing)root.append(filters);
  root.append(count,results);draw();
 }
 function read(r,prior=directory){
  if(!r)return;
  run(async()=>{
   const {doc}=await checked('forge',{cmd:'read',work:r.work,release:r.release});
   history.push({draw:prior,y:scrollY});detail(r,doc);root.scrollIntoView({block:'start'});
  });
 }
 function detail(r,doc){
  const redraw=()=>detail(r,doc);
  currentView=redraw;
  header(r.title,r.kind+' · Version '+r.version);
  const bar=line(),versions=line(),file=data.files[r.work];
  bar.append(ownerLink(r.owner));
  for(const f of groups(r))bar.append(collectionLink(f));
  for(const tag of tags(r))bar.append(button(tag,()=>go({tags:[tag]})));
  for(const v of data.entries.filter(v=>v.work===r.work))versions.append(press(button('v'+v.version,()=>{if(r!==v)read(v,redraw)}),r===v));
  const save=(keep,folders)=>run(async()=>{
   await update({cmd:'file',work:r.work,folders,keep,stamp:file?.stamp||null});
   redraw();status(keep?'Saved to your private library.':'Removed from your library.');
  });
  bar.append(button(file?'★ Unsave':'☆ Save',()=>{
   if(!file||!file.folders.length||confirm('Remove this creation from all your private folders?'))save(!file,[]);
  },'primary'));
  root.append(bar);
  const organize=node('details'),chosen=new Set(file?.folders||[]),row=line(),entry=input('New private folder',60);
  for(const f of files()){
   const title=[...chosen].find(t=>lower(t)===lower(f))||f;
   const chip=button(title,()=>{if(chosen.has(title))chosen.delete(title);else chosen.add(title);press(chip,chosen.has(title))});
   row.append(press(chip,chosen.has(title)));
  }
  organize.append(node('summary',file?.folders.length?'Private folders · '+file.folders.join(' · '):'Save to private folders'),row,entry,button('Save folders',()=>{
   if(entry.value.trim())chosen.add(entry.value.trim());save(true,[...chosen]);
  }));
  root.append(organize,node('p','Saves follow the latest publication. Campaign versions stay pinned.'),versions);
  const body=node('article');body.append(readRules(node,r.kind,doc.rules));root.append(body);
  for(const [key,prefix] of [[r.origin,'Branched from'],...doc.deps.map(id=>[id,'Requires'])]){
   const v=byRelease.get(key);
   if(v)root.append(button(prefix+' · '+v.title+' v'+v.version,()=>read(v,redraw)));
  }
 }
 const enter=id=>run(async()=>{
  await update();leave();book=null;drawReference=null;history=[];state=fresh();
  for(const id of ['hero','room','forge','hub','reviews','characters'])show(id,false);
  for(const b of el('areas').querySelectorAll('button'))press(b,b===nav);
  root.hidden=false;directory();
  const r=byRelease.get(id);
  if(r){
   const {doc}=await checked('forge',{cmd:'read',work:r.work,release:id});
   history.push({draw:directory,y:scrollY});detail(r,doc);
  }
  status('Community Codex · Published creations');
 });
 async function reference(){
  const path=location.hash;
  if(book?.isConnected&&drawReference){drawReference(path);return}
  reset();leave();
  for(const id of ['hero','room','forge','hub','reviews','characters'])show(id,false);
  for(const b of el('areas').querySelectorAll('button'))press(b,b===el('openRules'));
  const owner=identity(),host=node('div');book=host;host.id='reference';
  const target=node('div');target.id='pageRoot';host.append(target);
  root.hidden=false;root.replaceChildren(host);status('Opening rules…');
  try{
   const url=new URL('./reference.js',import.meta.url);url.search=new URL(import.meta.url).search;
   const {mountReference}=await import(url.href);
   if(book!==host||!host.isConnected||identity()!==owner)return;
   drawReference=mountReference(host,owner,remember);drawReference(location.hash);status('');
  }catch{
   if(book===host){book=null;root.replaceChildren(button('Retry rules',reference));status('Could not open the rules library.')}
  }
 }
 nav.onclick=()=>{if(allowed()){
  if(location.hash.startsWith('#/public-codex'))globalThis.history.pushState(null,'','#/community');
  enter();
 }};
 return {reset,openRelease:enter,reference};
}
