import {progression,effectiveBuild} from './progression.mjs';
import {readRules} from './workshop.mjs';
import {roomTabs,dicePage,abilityCards} from './room-tabs.mjs';
import {checkPanel,flash} from './sheet-tools.mjs';
import {kitPanel} from './kit.mjs';
import {createSession} from './session.mjs';
import {buildChanges} from './compare.mjs';
export function setupCharacters({hideCodex,el,node,button,press,run,api,status,show,identity,vitality,back}){
 const panel=el('characters'),abilities=['STR','DEX','CON','INT','WIS','CHA'],editions=['Tv5e','5e 2014','5e 2024'];
 let table=null,dirty=false;
 const changed=()=>dirty||[...panel.querySelectorAll('.kit')].some(k=>k.hasDraft?.());
 const allowed=()=>!changed()||confirm('Discard unsaved character or inventory changes?');
 const reset=()=>{session.reset();dirty=false;table=null;panel.hidden=true;panel.replaceChildren()};
 const area=()=>{hideCodex();session.reset();for(const key of ['hero','hub','forge','reviews','room'])show(key,false);for(const key of ['openHub','openForge','playDemo','archive'])press(el(key),key===(table?'openHub':'archive'));panel.hidden=false};
 const request=async(payload,campaign=table?.id||null,valid=()=>true,endpoint='characters')=>{
  const data=await api(endpoint,endpoint==='forge'?payload:{campaign,...payload},valid);
  if(!valid())return;
  if(data.profile.tvuid!==identity())throw Object.assign(Error(),{denied:true,publicMessage:'Account changed. Sign in again.'});
  return data;
 };
 const line=()=>node('div',null,'controls');
 const signed=n=>n>=0?'+'+n:String(n);
 const mod=n=>Math.floor((n-10)/2);
 const pb=n=>2+Math.floor((n-1)/4);
 const action=(label,fn,cls)=>button(label,()=>{if(allowed())run(fn)},cls);
 const heading=(title,sub)=>{
  dirty=false;area();
  const h=node('div',null,'line');h.append(node('h2',title),action('Character list',()=>list(table)));
  panel.replaceChildren(node('small',sub),h);
 };
 const field=(title,value,type='text',max=80)=>{
  const label=node('label',title),input=node(type==='textarea'?'textarea':'input');
  if(type!=='textarea')input.type=type;
  input.value=value??'';input.required=type!=='textarea';
  if(type==='number'){input.min=1;input.max=max}else input.maxLength=max;
  input.setAttribute('aria-label',title);label.append(input);return [label,input];
 };
 const session=createSession({node,button,press,run,status,vitality,field,details,request,identity,read:id=>read(id),list,back,panel});
 const enter=(c,id)=>{if(allowed())run(async()=>{
  const data=await request({cmd:'sync'},c.id,()=>true,'session');
  table=c;dirty=false;area();session.start(c,data,id);
 })};
 const rows=(where,items,choose)=>{
  for(const c of items){
   const b=button(c.name,()=>run(()=>choose(c)));
   b.append(node('span',c.job+' · Level '+c.level+' · '+c.rules+' · '+c.owner+' · '+c.state));
   where.append(b);
  }
 };
 async function list(c){
  const data=await request({cmd:'list'},c?.id||null);table=c;dirty=false;area();
  const actions=line();
  actions.append(action('New character',()=>edit(null,null,c?.rules||'Tv5e'),'primary'));
  if(c){
   actions.append(button('Session Room',()=>enter(c)),action('Start from archive',async()=>{
    const archive=await request({cmd:'list'},null);
    const matches=archive.characters.filter(x=>x.rules===c.rules);
    heading('Copy a personal character',c.name);
    panel.append(node('p',matches.length?'A separate campaign draft will be created. Your personal character stays in the archive.':'No personal characters use '+c.rules+'.'));
    rows(panel,matches,async x=>edit(null,(await request({cmd:'read',id:x.id},null)).approved,c.rules));
   }),button('Back to campaigns',back));
  }
  actions.append(action('Refresh list',()=>list(c)));
  panel.replaceChildren(node('small',c?c.rules+' · Campaign characters':'Private archive'),node('h2',c?.name||'My characters'),actions);
  panel.append(node('p',c?'Drafts are private until submitted. Your DM reviews each new build.':'Your personal characters are private. You can copy one into a campaign with the same ruleset.'));
  rows(panel,data.characters,x=>read(x.id));
  if(!data.characters.length)panel.append(node('p','No characters here yet.'));
  status('Characters up to date.');
 }
 const open=c=>{if(allowed())run(()=>list(c))};
 const read=async id=>{display(await request({cmd:'read',id}));status('Sheet up to date.')};
 async function edit(x,base,rules){
  const {options}=await request({cmd:'options',rules});
  const classes=options.filter(o=>o.kind==='class'),races=options.filter(o=>o.kind==='ancestry');
  let cls=classes.find(o=>o.id===base?.classId),race=races.find(o=>o.id===base?.ancestryId),path=base?.path||'';
  const skills=new Set(cls?base?.skills:[]),id=x?.id||crypto.randomUUID();
  heading(x?'Edit character':'New character',table?.name||'Private archive');
  if(!table&&!x){
   const pick=line();
   for(const r of editions)pick.append(press(action(r,()=>edit(null,null,r)),r===rules));
   panel.append(pick);
  }
  const form=node('form'),grid=node('div',null,'builderGrid');
  const [nameLabel,name]=field('Character name',base?.name),[levelLabel,level]=field('Level',base?.level||1,'number',20);
  grid.append(nameLabel,levelLabel);
  const scores=node('div',null,'scoreGrid'),inputs=abilities.map((key,i)=>{
   const [l,n]=field(key,base?.scores?.[i]??[15,14,13,12,10,8][i],'number',30);scores.append(l);return n;
  });
  const raceList=line(),classList=line(),paths=line(),skillList=line(),info=node('div'),notice=node('p'),summary=node('p');
  const [dieLabel,die]=field('Forge class hit die',base?.die||8,'number',12);
  die.min=4;die.step=2;
  const [storyLabel,story]=field('Backstory',base?.story,'textarea',3000);
  const pickName=o=>o.title+(o.version.startsWith('v')?' · Forge '+o.version:'');
  const required=()=>Number(cls?.skills?.choose||0);
  const permitted=()=>!cls?.requires.length||(!race?.version.startsWith('v')&&cls.requires.includes(race?.title));
  const preview=node('div',null,'levelPreview'),casting=node('p');
  const choices=new Map();
  if(cls&&base?.die)choices.set(cls.id,base.die);
  die.oninput=()=>{if(cls)choices.set(cls.id,die.value)};
  function chooseClass(o){
   if(cls===o)return;
   cls=o;skills.clear();path='';
  }
  const calculate=()=>{
   const faces=Number(cls?.die||die.value),con=mod(+inputs[2].value);
   casting.textContent=progression(cls?.text,+level.value,inputs.map(n=>+n.value)).casting;
   if(!faces||!level.value||!inputs[2].value){summary.textContent='Complete your level, hit die and Constitution to calculate HP.';return}
   const hp=Math.max(1,faces+con)+Math.max(0,level.value-1)*Math.max(1,Math.floor(faces/2)+1+con);
   summary.textContent=cls?'Starting HP '+hp+' · d'+faces+' · Fixed average after level 1 · Proficiency +'+pb(level.value):'Choose a class to calculate HP.';
  };
  const choose=(label,selected,fn)=>{
   const b=press(button(label,()=>{dirty=true;fn();render()}),selected);b.type='button';return b;
  };
  function picker(label,list,items,selected){
   const box=node('div'),title=node('h3',label);box.append(title);
   if(items.length>6){
    const query=node('input'),count=node('small');
    query.type='search';query.placeholder='Find '+label.toLowerCase();query.setAttribute('aria-label',query.placeholder);
    query.oninput=e=>{e.stopPropagation();filter()};
    query.onkeydown=e=>{if(e.key==='Enter')e.preventDefault()};
    function filter(){
     const q=query.value.trim().toLowerCase();
     let found=0;
     for(const [i,b] of [...list.children].entries()){
      const match=b.textContent.toLowerCase().includes(q);
      b.hidden=!match&&items[i]!==selected();
      if(match)found++;
     }
     count.textContent=q?found+' matches':'';
    }
    list.refreshFilter=filter;
    box.append(query,count);
   }
   box.append(list);return box;
  }
  function render(){
   raceList.replaceChildren(...races.map(o=>choose(pickName(o),o===race,()=>race=o)));
   classList.replaceChildren(...classes.map(o=>choose(pickName(o),o===cls,()=>chooseClass(o))));
   raceList.refreshFilter?.();classList.refreshFilter?.();
   const rules=progression(cls?.text,+level.value);
   const fixed=cls?.die||rules.die;
   const keep=cls&&choices.has(cls.id);
   die.value=keep?choices.get(cls.id):fixed||8;
   dieLabel.hidden=!cls||!!cls.die||!!rules.die&&(!keep||Number(die.value)===rules.die);
   die.disabled=dieLabel.hidden;
   preview.replaceChildren();
   if(rules.die&&!dieLabel.hidden)preview.append(node('p','This class specifies d'+rules.die+'. Your saved hit die is shown below. Review it before saving.'));
   if(rules.saves)preview.append(node('p','Saving throw proficiencies · '+rules.saves.join(' · ')));
   if(rules.unlocked.length||rules.future.length){
    preview.append(node('h4','Class features · '+rules.unlocked.length+' unlocked'));
    for(const f of rules.unlocked){
     const d=node('details');d.append(node('summary','Level '+f.level+' · '+f.name),node('div',f.description,'rulesText'));preview.append(d);
    }
    if(rules.future.length){
     const upcoming=node('details');upcoming.append(node('summary','Later levels · '+rules.future.length));
     for(const f of rules.future)upcoming.append(node('p','Level '+f.level+' · '+f.name));
     preview.append(upcoming);
    }
   }
   const available=(cls?.paths||[]).filter(o=>+o.level<=+level.value);
   if(!available.some(o=>o.id===path))path='';
   paths.replaceChildren();
   if(available.length)paths.append(node('strong','Subclass'),...available.map(o=>choose(o.name,o.id===path,()=>path=o.id)));
   skillList.replaceChildren();
   if(required())skillList.append(node('strong','Skills · '+skills.size+' / '+required()),...cls.skills.from.map(s=>choose(s,skills.has(s),()=>{if(skills.has(s))skills.delete(s);else if(skills.size<required())skills.add(s)})));
   info.replaceChildren();
   for(const [o,kind] of [[cls,'Class'],[race,'Ancestry']])if(o?.text){
    const d=node('details');d.append(node('summary',pickName(o)+' · '+kind+' rules'),readRules(node,kind,o.text,false));info.append(d);
   }
   notice.textContent=!permitted()?'Requires '+cls.requires.join(' or '):'';
   calculate();
  }
  form.append(grid,node('h3','Ability scores'),scores,picker('Ancestry',raceList,races,()=>race),picker('Class',classList,classes,()=>cls),notice,info,preview,dieLabel,paths,skillList,summary,casting,storyLabel);
  const actions=line();actions.append(node('button',table?'Save private draft':'Save character','primary'));
  if(x){const cancel=action('Cancel editing',()=>read(x.id));cancel.type='button';actions.append(cancel)}
  const error=node('p');error.setAttribute('role','alert');form.append(error,actions);
  form.oninput=()=>{dirty=true;calculate()};level.oninput=render;
  form.onsubmit=e=>{
   e.preventDefault();
   if(!name.value.trim()||!race||!cls||!permitted()){error.textContent='Choose a name, eligible ancestry and class.';return}
   if(cls.paths.some(o=>+o.level<=+level.value)&&!path){error.textContent='Choose an unlocked subclass.';return}
   if(skills.size!==required()){error.textContent='Choose '+required()+' starting skills.';return}
   const build={name:name.value.trim(),level:+level.value,classId:cls.id,ancestryId:race.id,path,skills:[...skills],scores:inputs.map(n=>+n.value),die:Number(cls.die||die.value),story:story.value};
   run(async()=>{
    form.inert=true;
    try{
     const next=await request({cmd:'save',rules,id,stamp:x?.stamp||0,build});
     display(next);status(table?'Draft saved. Submit it when ready.':'Personal character saved.');
    }catch(err){error.textContent=err.publicMessage||'Save unconfirmed. Check your character list.';throw err}
    finally{form.inert=false}
   });
  };
  panel.append(form);render();
  if(base&&(!cls||!race))panel.insertBefore(node('p','A previous version is unavailable for new submissions. Choose the current release to propose a change. Your approved sheet stays intact.'),form);
  status('Building with '+rules);
 }
 function details(source){
  const b=effectiveBuild(source);
  const box=node('div');
  box.append(node('h3',b.name+' · Level '+b.level),node('p',b.ancestry+' ('+b.ancestryVersion+') · '+b.job+' ('+b.classVersion+')'+(b.pathName?' · '+b.pathName:'')));
  const grid=checkPanel(node,button,b);
  box.append(grid,node('p','Max HP '+b.maxHp+' · Hit die d'+b.die+' · Base AC '+(10+mod(b.scores[1]))+' · Initiative '+signed(mod(b.scores[1]))+' · Proficiency +'+pb(b.level)));
  if(b.skills.length)box.append(node('small','Proficient · '+b.skills.join(' · ')));
  if(b.forgeCasting)box.append(node('p',b.forgeCasting));
  if(b.customRules&&b.saves?.length)box.append(node('p','Saving throw proficiencies · '+b.saves.join(' · ')));
  function fold(label,body,kind){
   if(!body)return;
   const d=node('details');d.append(node('summary',label),kind?readRules(node,kind,body,false):node('div',body,'rulesText'));box.append(d);
  }
  fold('Backstory',b.story);fold('Ancestry · '+b.ancestry,b.ancestryRules,'Ancestry');fold('Class · '+b.job,b.customRules,'Class');
  for(const f of b.features)fold('Level '+f.level+' · '+f.name,f.description||'See class rules.');
  return box;
 }
 function display(x){
  const b=x.draft||x.approved;
  heading(b.name,x.rules+' · '+x.state);
  const act=(label,cmd,extra=()=>({}),style)=>button(label,()=>{
   const fields=extra();if(!fields)return;
   run(async()=>{const next=await request({cmd,id:x.id,stamp:x.stamp,...fields});display(next);status('Character saved · '+next.state)});
  },style);
  const actions=line();
  actions.append(action('Refresh sheet',()=>read(x.id)));
  if(table&&x.approved)actions.append(button('Session Room',()=>enter(table,x.id)));
  if(x.mine&&x.state!=='pending')actions.append(action(table?'Edit draft':'Edit character',()=>edit(x,b,x.rules)));
  if(x.mine&&['draft','returned'].includes(x.state))actions.append(act('Submit to DM','submit',undefined,'primary'));
  if(x.mine&&x.state==='pending')actions.append(act('Withdraw submission','withdraw'));
  panel.append(actions);
  if(x.feedback)panel.append(node('p','DM feedback · '+x.feedback));
  const sheet=node('article');
  if(x.approved){
   const hp=node('article'),bar=line(),[label,amount]=field('Amount',1,'number',9999);
   amount.min=0;bar.append(label);
   const meter=vitality({hp:x.hp,temp:x.temp,maxHp:x.approved.maxHp});
   meter.setAttribute('aria-live','polite');
   const adjust=(cmd,text)=>button(text,()=>{
    amount.min=cmd==='temp'?0:1;
    if(!amount.reportValidity())return;
    const value=+amount.value;
    run(async()=>{
     const next=await request({cmd,id:x.id,stamp:x.stamp,amount:value});
     if(next.id!==x.id||!next.approved||next.state!==x.state||next.mine!==x.mine||next.dm!==x.dm||
        JSON.stringify([x.approved,x.draft,x.feedback])!==JSON.stringify([next.approved,next.draft,next.feedback])){
      display(next);status('Sheet updated. Review the latest build.');return;
     }
     flash(meter,x,next);x=next;
     const updated=vitality({hp:x.hp,temp:x.temp,maxHp:x.approved.maxHp});
     meter.replaceChildren(...updated.childNodes);
     status(text+' saved · '+meter.textContent);
    });
   });
   for(const [cmd,text] of [['damage','Damage'],['heal','Heal'],['temp','Set temp HP']])bar.append(adjust(cmd,text));
   hp.append(node('small',table?'Approved · '+x.approved.name:'Health'),meter,bar);if(x.draft)panel.append(hp,kitPanel({node,button,press,run,status,request,owner:identity(),character:x.approved.name},table?.id||null,x.id));
   else{
    panel.append(sheet);sheet.append(hp);
    const stats=details(b),abilities=node('div',null,'rs-list');
    stats.querySelector('h3').remove();
    for(const fold of [...stats.querySelectorAll('details')]){
     if(fold.querySelector('summary').textContent!=='Backstory')abilities.append(fold);
    }
    abilityCards(stats.querySelector('.checkPanel'),node);
    const kit=key=>kitPanel({node,button,press,run,status,request,owner:identity(),character:x.approved.name},table?.id||null,x.id,key);
    roomTabs({node,button,sheet,name:b.name,key:[identity(),table?.id||null,x.id],sections:[
     ['Health & stats',stats],['Spells',kit('Spells')],['Inventory',kit('Inventory')],
     ['Abilities & feats',abilities.childElementCount?abilities:null],['Dice',dicePage(node,button,b.name)]
    ]});
   }
  }
  if(x.draft&&x.approved){
   const d=node('details');d.append(node('summary','Current approved build'),details(x.approved));panel.append(d);
   panel.append(buildChanges(node,effectiveBuild(x.approved),effectiveBuild(b)));
  }
  if(x.draft&&x.approved)panel.append(node('h3','Proposed build'));
  if(!x.approved||x.draft)panel.append(details(b));
  if(x.dm&&x.state==='pending'){
   const [label,note]=field('Changes requested','','textarea',600),buttons=line();
   buttons.append(act('Approve build','approve',()=>confirm('Approve '+b.name+' at level '+b.level+'?')?{}:null,'primary'),act('Return for changes','return',()=>{note.required=true;return note.reportValidity()&&note.value.trim()?{note:note.value.trim()}:null}));
   panel.append(label,buttons);
  }
  panel.scrollIntoView({block:'start'});
 }
 el('archive').onclick=()=>open(null);
 window.addEventListener('beforeunload',e=>{if(changed()){e.preventDefault();e.returnValue=true}});
 return {open,list,reset,allowed,enter,session,check:rows=>{if(table&&!rows.some(c=>c.id===table.id&&c.role!=='invited')){reset();show('hub',true)}}};
}
