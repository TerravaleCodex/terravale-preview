export function setupForge({el,node,button,press,run,api,status,show,identity}){
 const panel=el('forge'), list=el('forgeList'), page=el('forgePage');
 let entries=[],canDemo=false,dirty=false,scope='Mine',current=null;
 const allowed=()=>!dirty||confirm('Discard unsaved changes to this draft?');
 const reset=()=>{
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
  el('scopes').replaceChildren(...['Mine','Published'].map(x=>press(button(x,()=>{scope=x;drawList()}),scope===x)));
  const q=el('forgeSearch').value.trim().toLowerCase(), seen=new Set();
  list.replaceChildren();
  for(const r of entries){
   if(scope==='Mine'?!r.mine:!r.release)continue;
   if(seen.has(r.work))continue;
   seen.add(r.work);
   if(!(label(r)+' '+r.kind).toLowerCase().includes(q))continue;
   const b=button(r.title,()=>open(r));
   b.append(node('span',r.kind+' · '+(r.release?'v'+r.version:'Draft')+' · '+r.owner));
   list.append(press(b,r.work===current));
  }
  if(!list.children.length)list.append(node('p',q?'No matches.':scope==='Mine'?'Your saved drafts and releases will appear here.':'No published entries yet.'));
 }
 async function refresh(){
  const data=await request({cmd:'list'});
  entries=data.entries;canDemo=data.canDemo;drawList();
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
  history(r.work,r.release);
  page.append(node('p','Published '+new Date(r.published).toLocaleDateString('en-GB')+(r.allow?' · Branching allowed':' · Branching disabled')));
  if(r.origin)goTo(r.origin,'Branched from ');
  page.append(node('div',d.rules,'rulesText'));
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
  const mark=()=>{dirty=true;publish.disabled=true};
  if(!r){
   const kinds=['Class','Subclass','Ancestry','Spell','Item','Feat','Boon','Deity'];
   const redraw=()=>types.replaceChildren(...kinds.map(k=>{const b=press(button(k,()=>{kind=k;redraw();mark()}),kind===k);b.type='button';return b}));
   redraw();form.append(types);if(canDemo)form.append(demoLabel);
  }
  const title=node('input'),rules=node('textarea');
  title.id='workTitle';title.maxLength=100;title.required=true;title.value=doc.title;
  rules.id='workRules';rules.rows=8;rules.maxLength=24000;rules.required=true;rules.value=doc.rules;
  for(const [input,text] of [[title,'Title'],[rules,'Rules and description']]){
   const l=node('label',text);l.htmlFor=input.id;form.append(l,input);
  }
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
   const payload={cmd:'save',work,stamp:data?.stamp||0,doc:{title:title.value.trim(),rules:rules.value.trim(),deps:[...deps],allow:allow.checked}};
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
   show('characters',false);press(el('archive'),false);show('hero',false);show('reviews',false);show('hub',false);show('room',false);panel.hidden=false;
   press(el('openForge'),true);press(el('playDemo'),false);press(el('openHub'),false);
   heading('Choose an entry','Online Forge');
   page.append(node('p','Create a private draft or open a published entry to see its history and required versions.'));
   status('Forge · Rules are saved as text. Character automation is separate.');
  });
 };
 window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=true}});
 return {reset,allowed};
}
