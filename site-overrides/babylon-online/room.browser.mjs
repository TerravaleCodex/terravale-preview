import {drawOverview} from './overview.mjs';
// Build-only browser regression fixture. No connection to production services.
import {setupCharacters} from './characters.mjs';
import {vitalBar} from './sheet-tools.mjs';
import {diceResult} from './room-tabs.mjs';
const assert=(condition,message)=>{if(!condition)throw Error(message)};
async function test(){
 const root=document.getElementById('host').attachShadow({mode:'open'});
 root.append(document.querySelector('style').cloneNode(true));
 const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n};
 const main=node('main'),panel=node('section');panel.id='characters';main.append(panel);root.append(main);
 const el=id=>root.getElementById(id)||node('button');
 const press=(b,on)=>{b.setAttribute('aria-pressed',String(on));return b};
 const button=(label,click,cls)=>{const b=node('button',label,cls);b.onclick=click;return b};
 const noop=()=>{},tick=()=>new Promise(resolve=>setTimeout(resolve,15));
 let done,active=1,dm=true;
 const profile={tvuid:'fixture'};
 const actor=id=>{
  const name='Character '+id;
  const approved={name,level:5,ancestry:'Elf',job:'Bard',scores:[8,18,14,10,12,16],saves:['DEX'],skills:['Performance'],features:[{name:'Inspiration',level:1,description:'Test'}],maxHp:35,die:8};
  return {profile,id,name,hp:20,maxHp:35,temp:3,job:'Bard',level:5,mine:id===1,approved:dm||id===1?approved:null};
 };
 let customRules,submitted,prepared=false,cast=false,eligible=true;
 const api=async(route,body)=>{
  if(route==='characters'&&body.cmd==='list')return {profile,characters:[]};
  if(route==='characters'&&body.cmd==='options')return {profile,options:[
   {kind:'ancestry',title:'Elf',id:'elf',version:'core'},
   ...Array.from({length:7},(_,i)=>({kind:'class',title:'Other '+i,id:'other'+i,version:'core',requires:[],paths:[],die:6})),
   {kind:'class',title:'Test',id:'test-class',version:'v2',requires:[],paths:[],text:customRules}
  ]};
  if(route==='characters'&&body.cmd==='save'){
   submitted=body.build;
   return {profile,id:body.id,rules:body.rules,state:'draft',mine:true,draft:{...body.build,job:'Test',ancestry:'Elf',classVersion:'v2',ancestryVersion:'core',maxHp:46,customRules,features:[]}};
  }
  if(route==='session'&&body.cmd==='sync')return {profile,party:[actor(1),actor(2)],battle:{active,order:[{id:1,total:19},{id:2,total:15}],round:1,spent:[]},messages:[],dm};
  if(route==='pins'&&body.cmd==='list')return {profile,pins:[{chosen:'ring1',active:'ring2'},{chosen:'spell1'}]};
  if(route==='forge'&&body.cmd==='list')return {profile,entries:[
   {kind:'Item',title:'Marked ring',release:'ring1',version:1,owner:'Creator'},
   {kind:'Item',title:'Marked ring',release:'ring2',version:2,owner:'Creator'},
   {kind:'Spell',title:'Ward',release:'spell1',version:1,owner:'Creator'}]};
  if(route==='forge'&&body.cmd==='read')return {profile,doc:{rules:body.release==='ring1'?'Kept version':'Prevent damage'}};
  if(route==='kit'){
   if(body.cmd==='learn'){assert(body.key==='forge:spell1','learn pinned spell');prepared=true}
   if(body.cmd==='cast'){assert(prepared&&body.key==='forge:spell1'&&body.level===2&&body.revision===2,'upcast prepared spell');cast=true}
   const options=[{id:'a',name:'Light',level:0,edition:'5e'},{id:'b',name:'Healing Word',level:1,edition:'5e'}];
   const ward={id:'forge:spell1',name:'Ward',level:1,edition:'Forge v1',forge:true,description:'Prevent damage',classes:['Bard']};
   if(eligible)options.push(ward);
   return {profile,revision:cast?3:prepared?2:1,gear:{ring:{name:'Ring',quantity:1,equipped:false,notes:'Moonstone'}},options,job:'Bard',mode:'Spell points',points:14,
    spells:prepared?{[ward.id]:ward}:{},caps:[4,2],spent:cast?{points:3,2:1}:{},last_cast:cast?{name:'Ward',level:2}:null};
  }
  if(route==='characters'&&body.cmd==='read')return actor(body.id);
  throw Error('Unexpected fixture request '+route+' '+body.cmd);
 };
 const handlers=setupCharacters({node,button,el,press,api,show:noop,status:noop,identity:()=>profile.tvuid,hideCodex:noop,back:noop,vitality:c=>vitalBar(node,c),run:f=>done=f()});
 const table={id:'test',name:'Session',rules:'Tv5e'};
 const find=s=>panel.querySelector(s);
 const click=label=>{
  const b=[...panel.querySelectorAll('button')].find(b=>b.textContent===label&&!b.closest('[hidden]'));
  assert(b,'Missing button '+label);b.click();
 };
 handlers.enter(table);await done;
 assert(find('.rs-stats')?.children.length===6,'six ability cards');
 find('.rs-stats summary').click();find('.ri-skills button').click();
 assert(find('.rollResult').textContent.includes('STR check'),'ability check');
 assert(find('.partyChat').getBoundingClientRect().height>250,'chat height');
 assert(find('.rs-view').clientHeight>100,'sheet height');
 click('Inventory');await tick();assert(find('.kit:not([hidden])').textContent.includes('Ring'),'inventory '+find('.kit:not([hidden])').textContent);
 click('Campaign items');await done;
 assert(!find('.pinnedKit').textContent.includes('v2'),'honour kept version');
 click('Marked ring · v1 · Creator');await done;
 assert(find('.pinnedKit').textContent.includes('Kept version'),'pinned item read');
 find('.gearCard summary').click();click('+ Quick roll');
 find('[aria-label="Action name"]').value='Strike';find('[aria-label="Dice formula"]').value='2d6+3';
 click('Save roll');click('Strike · 2d6+3');
 assert(find('.gearCard output').textContent.includes('2d6+3')&&!find('.partyChat textarea').value,'private item roll');
 click('Insert into chat');
 assert(find('.partyChat textarea').value.includes('Ring · Strike'),'draft item roll');
 find('.partyChat textarea').value='';
 click('Spells');await tick();
 click('Cantrips');assert(find('.kit:not([hidden]) .kitResults').textContent.includes('Light')&&!find('.kit:not([hidden]) .kitResults').textContent.includes('Healing Word'),'spell level filter');
 click('Campaign spells');await done;click('Ward · v1 · Creator');await done;
 assert(find('.kit:not([hidden])').textContent.includes('Prevent damage'),'campaign spell preview');
 click('Add to ready spells');await done;click('Cast L2 · 3 SP');await done;
 assert(find('.kit:not([hidden])').textContent.includes('11 / 14')&&find('.kit:not([hidden])').textContent.includes('Last cast · Ward'),'spell cost and history');
 eligible=false;await find('.kit:not([hidden])').poll(()=>true);
 assert(find('.kit:not([hidden])').textContent.includes('Unavailable for this build')&&!find('.kit:not([hidden])').textContent.includes('Cast L2'),'superseded version cannot cast');
 click('Abilities & feats');assert(find('.rs-list').textContent.includes('Inspiration'),'abilities');
 click('Dice');click('d20');click('Insert into chat');assert(find('.partyChat textarea').value.includes('1d20'),'private draft');
 click('Tabs');const check=find('.rs-options>div:nth-child(2) input');check.click();click('Save tabs');await tick();
 assert(find('.rs-tabs button:nth-child(2)').hidden,'tab preference');
 click('Tabs');click('Reset');click('Save tabs');await tick();
 assert(!find('.rs-tabs button:nth-child(2)').hidden,'reset tabs');
 click('Open sheet ↗');await done;assert(find('.rs-tabs')&&!find('.battleBoard'),'full sheet');
 click('Inventory');await tick();assert(find('.gearCard').textContent.includes('Strike · 2d6+3'),'same item roll on full sheet');
 click('Campaign items');await done;click('Marked ring · v1 · Creator');await done;click('Copy to item form');
 assert(find('[aria-label="Item name"]').value==='Marked ring'&&find('[aria-label="Stats or special ability"]').value.includes('Kept version'),'review before adding');
 click('Clear item');
 handlers.enter(table);await done;active=2;await handlers.session.sync();
 assert(find('.rs-sheet h2').textContent==='Character 2','DM follows turn');
 dm=false;handlers.enter(table);await done;assert(find('.rs-sheet h2').textContent==='Character 1','player remains on own character');
 assert(diceResult(3,6,-1,()=>0).total===2,'dice modifier');
 await checkCasting({root,node,button,profile,noop});
 customRules=await checkForge({root,node,button,press,noop,profile});
 handlers.open(table);await done;click('New character');await done;
 find('[aria-label="Character name"]').value='Example';
 click('Elf');
 const search=find('[aria-label="Find class"]');search.value='test';search.dispatchEvent(new Event('input',{bubbles:true}));
 assert(search.parentElement.querySelectorAll('button:not([hidden])').length===1,'filter class options');
 click('Test · Forge v2');
 const setLevel=n=>{const field=find('[aria-label="Level"]');field.value=n;field.dispatchEvent(new Event('input',{bubbles:true}))};
 assert(panel.textContent.includes('Starting HP 11')&&find('.levelPreview').textContent.includes('0 unlocked'),'Forge hit die and locked feature');
 setLevel(6);
 assert(panel.textContent.includes('Starting HP 46')&&find('.levelPreview').textContent.includes('1 unlocked'),'builder scales HP and features');
 click('Save private draft');await done;
 assert(submitted.die===10&&submitted.classId==='test-class','save matching Forge version and hit die');
 assert(find('[aria-label="Roll STR save +5"]')&&panel.textContent.includes('Level 6 · Ward'),'derived save and level feature');
 assert(panel.textContent.includes('Spell save DC 12'),'spellcasting modifier');
 handlers.reset();
 const recent=checkCodex(root);
 const view=node('div');root.append(view);
 let entered,selected;
 const options={el:()=>view,node,button,listing:[{...table,role:'dm',dm:'DM',members:[{name:'Player One',tvuid:'TV-002',joined:true},{name:'Pending',joined:false}]},{id:'private',name:'Invitation',role:'invited'}],
  room:{characters:[actor(1)],dm:false},recent,heroes:{enter:c=>entered=c.id},select:id=>selected=id,demo:(key,id)=>selected=id};
 drawOverview(options);
 assert(view.querySelectorAll('option').length===2&&!view.textContent.includes('Pending'),'joined roster and campaigns only');
 assert(view.textContent.includes('Bard')&&view.textContent.includes('Player One'),'recent rules and roster');
 view.querySelector('.hero button').click();assert(entered==='test','enter correct campaign');
 const picker=view.querySelector('select');picker.value='demo';picker.onchange();
 drawOverview({...options,highlighted:selected});
 view.querySelector('.overviewGrid>div:last-child .overviewRow').click();assert(selected===1,'demo character');
}
test().then(()=>document.body.textContent='ROOM_BROWSER_PASS').catch(e=>document.body.textContent='ROOM_BROWSER_FAIL '+e.stack);

import {mountReference} from 'reference-fixture';
function checkCodex(root){
 const host=document.createElement('div'),target=document.createElement('div');
 target.id='pageRoot';host.append(target);root.append(host);
 const recent=[];const render=mountReference(host,'test',item=>recent.push(item));
 render('#/public-codex/class');
 const find=selector=>target.querySelector(selector);
 const search=find('.bx-search input');
 search.value='Bard';search.dispatchEvent(new Event('input',{bubbles:true}));
 assert(target.querySelectorAll('.bx-open').length===1,'Bard search');
 render(find('.bx-open').getAttribute('href'));
 find('[data-v56-class-level="6"]').click();
 assert(!find('[data-v56-panel="6"]').hidden,'native class level tabs');
 render('#/public-codex/spells');
 const filter=find('[data-bx-facet="0"]');
 filter.value='Cantrip';filter.dispatchEvent(new Event('change',{bubbles:true}));
 assert(find('.bx-open').textContent.includes('Cantrip'),'cantrip filter');
 render(find('.bx-open').getAttribute('href'));
 assert(find('.v542-description')?.textContent.length>0,'spell description');
 assert(recent.some(r=>r.href.startsWith('#/public-codex/spells/')),'recent spell link');
 host.remove();return recent;
}

import {setupForge} from './forge.mjs';
import {readRules} from './workshop.mjs';
async function checkForge({root,node,button,press,noop,profile}){
 const panel=node('section');panel.id='forge';root.append(panel);
 for(const [tag,id] of Object.entries({input:'forgeSearch',article:'forgePage',nav:'forgeList',div:'scopes',button:'openForge',aside:'newWork'})){
  const n=node(tag);n.id=id;panel.append(n);
 }
 const el=id=>root.getElementById(id)||node('button');
 let pending,saved;
 const api=async(route,p)=>{
  if(route==='organise')return {profile,catalog:[],folders:[],saved:[],meta:{}};
  if(p.cmd==='save'){saved=p;return {profile}}
  if(p.cmd==='list')return {profile,entries:saved?[{work:saved.work,kind:saved.kind,mine:true,owner:profile.tvuid,title:saved.doc.title}]:[]};
  if(p.cmd==='read')return {profile,draft:true,stamp:1,doc:saved.doc};
  throw Error('Unexpected Forge operation '+p.cmd);
 };
 const forge=setupForge({el,node,button,press,api,hideCodex:noop,show:noop,status:noop,identity:()=>profile.tvuid,run:fn=>pending=fn()});
 el('openForge').click();await pending;el('newWork').click();
 const page=el('forgePage'),click=text=>[...page.querySelectorAll('button')].find(b=>b.textContent===text).click();
 const fill=(key,value)=>{
  const field=[...page.querySelectorAll('label')].find(l=>l.firstChild.textContent===key).querySelector('input,textarea,select');
  field.value=value;field.dispatchEvent(new Event('input',{bubbles:true}));
 };
 el('workTitle').value='Test';el('workRules').value='Keep <b>literal</b>';
 fill('Hit die','d10');fill('Saving throws','STR, CON');fill('Spellcasting ability','INT');click('Add feature');fill('Level','6');fill('Feature name','Ward');fill('Feature rules','First\nSecond');
 click('Save draft');await pending;
 assert(saved.doc.rules.includes('Hit die: d10')&&page.querySelector('.workFeature textarea').value==='First\nSecond','Forge feature roundtrip');
 assert(el('workRules').value==='Keep <b>literal</b>'&&page.querySelector('button[disabled]')===null,'draft restored');
 const classRules=saved.doc.rules;
 const article=readRules(node,'Class',saved.doc.rules);
 assert(article.querySelector('dd').textContent==='d10'&&!article.querySelector('b'),'safe rule display');
 el('newWork').click();click('Spell');fill('Spell level','Cantrip');fill('Ritual','Yes');
 el('workTitle').value='Spell';el('workRules').value='Spell text';
 click('Save draft');await pending;assert(saved.kind==='Class','illegal ritual blocked');
 fill('Ritual','No');click('Save draft');await pending;
 assert(saved.kind==='Spell'&&saved.doc.rules.includes('Spell level: Cantrip'),'spell saved');
 forge.reset();panel.remove();return classRules;
}

import {setupReviews} from './reviews.mjs';
async function checkCasting({root,node,button,profile,noop}){
 const panel=node('section');panel.id='reviews';root.append(panel);
 const el=id=>id==='reviews'?panel:node('div');
 let pending,dm=true,casting={mode:'default',stamp:4,rules:'Tv5e'};
 const api=async(route,payload)=>{
  if(route==='pins'){
   if(payload.cmd==='casting'){
    assert(payload.stamp===4&&payload.mode==='slots'&&payload.campaign==='table','save selected mode and revision');
    casting={...casting,mode:payload.mode,stamp:5};
   }
   return {profile,pins:[],dm,casting};
  }
  if(route==='collections')return {profile,groups:[]};
  if(route==='forge')return {profile,entries:[]};
  throw Error('Unexpected rules request');
 };
 const reviews=setupReviews({el,node,button,run:f=>pending=f(),api,status:noop,identity:()=>profile.tvuid,back:noop});
 const table={id:'table',name:'Campaign'};
 await reviews.load(table);
 const find=q=>panel.querySelector('.castingSettings '+q);
 assert(find('strong').textContent==='Spell points'&&find('button').disabled,'Tv5e default');
 find('input[value=slots]').click();find('button').click();await pending;
 assert(find('strong').textContent==='Spell slots'&&find('input[value=slots]').checked,'DM saved override');
 dm=false;await reviews.load(table);
 assert(!find('form')&&find('strong').textContent==='Spell slots','player cannot edit');
 reviews.reset();panel.remove();
}
