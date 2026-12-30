import {roomTabs,dicePage,abilityCards} from './room-tabs.mjs';
import {checkPanel,vitalBar,flash} from './sheet-tools.mjs';
import {setupInbox} from './inbox.mjs';
import {setupCodex} from './codex.mjs';
import {setupCharacters} from './characters.mjs';
import {setupReviews} from './reviews.mjs';
import {setupForge} from './forge.mjs';
import {mount} from './shell.mjs';
const shell=mount();
const root=shell.root;
const network=()=>shell.connection();
const el=id=>shell.controls[id]||root.getElementById(id);
const show=(id,on)=>el(id).hidden=!on;
const status=message=>el('status').textContent=message;
const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n};
let profile,selected,owner,busy=false;
function clear(){
 shell.identity(null);
 inbox.reset();
 codex.reset();
 heroes.reset();
 reviews.reset();
 forge.reset();
 el('onlineOverview').replaceChildren();highlighted=null;shell.started=false;
 listing=[];creationKey=null;el('tables').replaceChildren();el('createTable').reset();el('newTable').open=false;
 sheetSections.clear();inHub=false;show('hub',false);show('areas',false);show('hero',true);
 el('confirmReset').close();pendingReset=null;
 epoch++;room=null;campaign=null;drafts.clear();amounts.clear();
 el('campaigns').replaceChildren();el('modes').replaceChildren();
 el('sheet').replaceChildren();el('party').replaceChildren();
 profile=null;show('account',false);el('display').textContent=el('tvuid').textContent=el('name').value='';
 show('room',false);selected=null;
}
async function run(action){
 if(busy)return;
 epoch++;busy=true;show('retry',false);
 const buttons=[...root.querySelectorAll('button:enabled')];
 buttons.forEach(b=>b.disabled=true);
 try{await action()}catch(e){
   if(e.recoverable&&room){status(e.publicMessage);return}
   if(!e.denied&&room&&!e.publicMessage){status('Save or connection unconfirmed. Refresh before repeating an action.');return}
   clear();status(e.publicMessage||'Couldn’t confirm the connection. Try again.');
   show('retry',true);
 }finally{busy=false;buttons.forEach(b=>b.disabled=false)}
}
function fail(publicMessage){throw Object.assign(Error(),{publicMessage})}
async function api(path,payload,valid=()=>true){
 const res=await network().send(path,payload);
 if(path==='inbox'&&[400,403,409,422].includes(res.status)){
  throw Object.assign(Error(),{publicMessage:res.status===409?'This request changed. Refresh notifications.':res.status===403?'Access denied.':'Check the TvUID or details. This action may be unavailable.'});
 }
 if(['kit','organise','library'].includes(path)&&[400,403,409,422].includes(res.status)){
  if(res.status===403&&path==='kit')heroes.reset();
  throw Object.assign(Error(),{recoverable:true,conflict:res.status===409,publicMessage:res.status===409?'Another save changed this record. Refresh before retrying.':res.status===403?'Access changed. Return to your campaigns.':'Check the selection, available resources and quantities.'});
 }
 if(path==='session'&&[400,403,409,422].includes(res.status)){
  if(!valid())return;
  if(res.status===403&&payload.cmd==='sync'){heroes.reset();show('hub',true);inHub=true}
  const publicMessage=res.status===409?'The turn changed. Your action was not repeated.':res.status===403?'Access changed or this action belongs to another player. Refresh the room.':'Check the message or encounter and try again.';
  throw Object.assign(Error(),{recoverable:true,conflict:res.status===409,publicMessage});
 }
 if(path==='characters'&&[400,403,409,412,422].includes(res.status)){
  if(!valid())return;
  if(res.status===403){heroes.reset();show('hub',true);inHub=true}
  const messages={403:'Access changed. Refresh campaigns.',409:'Another save changed this character. Refresh the sheet and check before trying again.',412:'The selected rules changed. Return the build or edit the draft using an available release.'};
  throw Object.assign(Error(),{recoverable:true,publicMessage:messages[res.status]||'Check the scores, ancestry, class, skills and subclass.'});
 }
 if(['collections','pins'].includes(path)&&[400,403,409,422].includes(res.status)){
  if(res.status===403){reviews.reset();show('hub',true)}
  throw Object.assign(Error(),{recoverable:true,publicMessage:res.status===403?'Access changed. Refresh campaigns.':'Rules or player choices changed. Refresh rules and review again.'});
 }
 if(path==='forge'&&[400,403,409,422].includes(res.status)){
  const publicMessage=res.status===409?'A newer draft exists. Copy any edits you want to keep, then reopen the entry.':res.status===403?'This entry is private or branching is disabled.':'Check the title, rules and required versions.';
  throw Object.assign(Error(),{recoverable:true,publicMessage});
 }
 if(path==='campaigns'&&[403,409,422].includes(res.status)){
  const reason=res.status===422?'Use another registered player’s TvUID, such as TV-002.':res.status===409&&payload.cmd==='invite'?'That player already has an invitation or membership.':'Membership changed. Refresh campaigns before trying again.';
  throw Object.assign(Error(),{recoverable:true,publicMessage:reason});
 }
 if(res.status===409&&path==='reset')throw Object.assign(Error(),{recoverable:true,publicMessage:'Someone changed the party. Nothing was reset. Refresh and review the changes first.'});
 if(res.status===409&&path!=='account')throw Object.assign(Error(),{recoverable:true,publicMessage:'This character changed. Refresh before trying again. Your action was not repeated.'});
 if(res.status===422)throw Object.assign(Error(),{recoverable:true,publicMessage:payload.kind==='assign'?'Enter another registered player’s TvUID.':'Invalid change. Check the value and refresh.'});
 if(res.status===409)fail('Your profile changed on another device. Refresh before editing again.');
 if(res.status===401||res.status===403)throw Object.assign(Error(),{denied:true,publicMessage:'Access unavailable. Refresh to return to your table or sign in again.'});
 if(!res.ok)fail('The server could not confirm the change. Refresh to check your party.');
 return res.json();
}
function displayProfile(current){
 profile=current;shell.identity(profile);
 el('display').textContent=current.name;
 el('tvuid').textContent=current.tvuid+(current.role==='owner'?' · Owner':'');
 show('account',true);show('identity',true);show('editor',false);
}
el('edit').onclick=()=>{
 el('name').value=profile.name;el('name').setCustomValidity('');
 show('editor',true);show('identity',false);el('name').select();
};
el('cancel').onclick=()=>{displayProfile(profile);el('edit').focus()};
el('name').oninput=()=>el('name').setCustomValidity('');
el('editor').onsubmit=e=>{
 e.preventDefault();
 const name=el('name').value.trim();
 if(!name){el('name').setCustomValidity('Enter a display name.');el('name').reportValidity();return}
 if(name===profile.name){displayProfile(profile);return}
 run(async()=>{
   status('Saving your name…');
   const result=await api('account',{name,revision:profile.revision});
   displayProfile(result.profile);status('Display name saved.');
 });
};
let room=null,campaign=null,mode='sheet',epoch=0,polling=false;
const drafts=new Map(),amounts=new Map();
const button=(label,click,cls)=>{const b=node('button',label,cls);b.onclick=click;return b};
function press(b,on){b.setAttribute('aria-pressed',String(on));return b}
let inHub=false,listing=[],creationKey=null;
const forge=setupForge({hideCodex:()=>codex.reset(),el,node,button,press,run,api,status,show,identity:()=>profile?.tvuid});
const reviews=setupReviews({el,node,button,run,api,status,identity:()=>profile?.tvuid,back:()=>manage({cmd:'list'})});
const heroes=setupCharacters({hideCodex:()=>codex.reset(),el,node,button,press,run,api,status,show,identity:()=>profile?.tvuid,vitality,back:()=>manage({cmd:'list'})});
const codex=setupCodex({social:id=>inbox.open('Friends',id),el,node,button,press,run,api,status,show,identity:()=>profile?.tvuid,allowed:()=>forge.allowed(),leave:()=>{heroes.reset();reviews.reset();forge.reset();inHub=false}});
for(const id of ['playDemo','openHub','openForge','logout','archive','openCodex','openRules'])el(id).addEventListener('click',event=>{
 if((id!=='archive'&&!heroes.allowed())||(id==='archive'&&!forge.allowed()))event.stopImmediatePropagation();
},true);
el('openRules').onclick=()=>{
 if(!profile||busy||!forge.allowed())return;
 if(!location.hash.startsWith('#/public-codex'))history.pushState(null,'','#/public-codex');
 codex.reference();
};
const inbox=setupInbox({el,node,button,press,api,identity:()=>profile?.tvuid,changed:()=>{
 clear();status('Account changed. Sign in again.');show('retry',true);
},navigate:e=>{
 if(busy||!forge.allowed()||!heroes.allowed())return;
 el('inbox').close();shell.activate();
 if(e.route==='work'){codex.openRelease(e.target);return}
 if(e.route==='send'){manage({cmd:'invite',campaign:e.campaign,tvuid:e.target});return}
 if(['invite','decline'].includes(e.route)){manage({cmd:e.route==='invite'?'accept':'decline',seat:e.target});return}
 manage({cmd:'list'},e);
}});
function switchArea(open){
 codex.reset();
 heroes.reset();press(el('archive'),false);
 reviews.reset();
 if(!el('forge').hidden)forge.reset();
 press(el('openForge'),false);
 inHub=open;
 show('areas',!!room);show('hub',open);show('room',!open&&!!room);
 show('hero',!open);press(el('playDemo'),!open);press(el('openHub'),open);
}
// Only render data supplied by the authenticated room/campaign services.
let highlighted=null;
function dashboard(){
 const view=el('onlineOverview'),rows=listing.filter(c=>c.role!=='invited');
 const table=rows.find(c=>c.id===highlighted)||(highlighted==='demo'?null:rows[0]);
 const grid=node('div',null,'overviewGrid'),left=node('div'),hero=node('div',null,'hero'),
  side=node('article'),actions=node('div',null,'controls'),shortcuts=node('div',null,'controls shortcuts');
 const picker=node('select');picker.setAttribute('aria-label','Switch online campaign');
 for(const c of rows)picker.append(new Option(c.name,c.id));
 picker.append(new Option('The Wayfarers’ Table · Demo','demo'));
 picker.value=table?.id||'demo';
 picker.onchange=()=>{highlighted=picker.value;dashboard()};
 const demo=(key,id)=>{
  if(busy)return;
  mode=key;selected=id||null;el('playDemo').click();
 };
 const members=table?table.members.filter(m=>m.joined):room.characters;
 const dm=table?table.role==='dm':room.dm;
 hero.append(node('small',(table?'Active campaign':'Demo campaign')+'   /   '+(table?.rules||'Tv5e')),
  node('h2',table?.name||'The Wayfarers’ Table · Demo'),
  node('p',(dm?'Dungeon Master':'Player')+'  ·  '+members.length+(table?' joined players':' on the roster')));
 actions.append(button('Enter room',()=>table?heroes.enter(table):demo('session'),'primary'),
  button(table?'Campaign rules':'Character sheets',()=>table?reviews.open(table):demo('sheet')));
 hero.append(actions);
 shortcuts.append(button('My characters',()=>el('archive').click()),button('Friends',()=>inbox.open('Friends')),
  button('Notifications',()=>inbox.open()),button('New campaign',()=>{
   el('newTable').open=true;el('newName').focus();el('newTable').scrollIntoView({block:'center'});
  }));
 side.append(node('small','Your table'),node('h3',table?'Players':'At a glance'));
 if(table){
  side.append(button('Campaign characters',()=>heroes.open(table),'primary'));
  for(const m of members)side.append(node('p',m.name+' · '+m.tvuid));
  if(!members.length)side.append(node('p','No players have joined yet.'));
 }else for(const c of members){
  const b=button(c.name,()=>demo('sheet',c.id));
  b.append(node('span',c.job+' · Level '+c.level));side.append(b);
 }
 left.append(hero,shortcuts);grid.append(left,side);
 view.replaceChildren(...(rows.length?[picker]:[]),grid);
}
function drawHub(data){
 listing=data.campaigns;
 dashboard();
 reviews.check(listing);heroes.check(listing);
 const roster=el('tables');
 roster.replaceChildren();
 const invites=listing.filter(x=>x.role==='invited');
 el('inviteCount').textContent=invites.length?invites.length+' pending':'';
 if(!listing.length)roster.append(node('p','No campaigns yet. Create one or give your TvUID to a DM to receive an invitation.'));
 for(const c of [...invites,...listing.filter(x=>x.role!=='invited')]){
  const card=node('article'),heading=node('div',null,'line');
  heading.append(node('h3',c.name),node('small',c.rules+' · '+({dm:'DM',player:'Player',invited:'Invited'})[c.role]));
  card.append(heading,node('p','DM · '+c.dm+' · '+c.dmId));
  const act=(label,cmd,seat,question)=>button(label,()=>{
   if(question&&!window.confirm(question))return;
   manage({cmd,seat});
  });
  if(c.role==='invited'){
   const options=node('div',null,'controls');
   options.append(act('Join campaign','accept',c.seat),act('Decline','decline',c.seat,'Decline the invitation to '+c.name+'?'));
   card.append(options);
  }else{
   card.append(button('Session Room',()=>heroes.enter(c),'primary'),button('Characters',()=>heroes.open(c)));
   const suffix=c.reviews?' · '+c.reviews+(c.role==='dm'?(c.reviews===1?' update':' updates'):' to review'):'';
   card.append(button('Campaign rules'+suffix,()=>reviews.open(c),c.reviews?'primary':''));
   const count=c.members.filter(m=>m.joined).length;
   card.append(node('small',count+' joined player'+(count===1?'':'s')));
   for(const m of c.members){
    const row=node('div',null,'line');
    row.append(node('span',m.name+' · '+m.tvuid+(m.joined?'':' · Invited')));
    if(c.role==='dm')row.append(m.joined?act('Remove','remove',m.seat,'Remove '+m.tvuid+' from '+c.name+'?'):act('Revoke','revoke',m.seat,'Revoke the invitation for '+m.tvuid+'?'));
    card.append(row);
   }
   if(c.role==='dm'){
    const form=node('form',null,'controls'),id=node('input');
    id.dataset.campaign=c.id;id.placeholder='TV-002';id.maxLength=21;id.required=true;id.setAttribute('aria-label','Invite by TvUID to '+c.name);
    form.append(id,node('button','Invite player'));
    form.onsubmit=e=>{e.preventDefault();manage({cmd:'invite',campaign:c.id,tvuid:id.value.trim().toUpperCase()})};
    card.append(form,button('Invite a friend',()=>inbox.open('Friends','',c)));
   }else card.append(act('Leave campaign','leave',c.seat,'Leave '+c.name+'? You’ll need a new invitation to return.'));
  }
  roster.append(card);
 }
}
const notices={list:'Campaigns up to date.',invite:'Invitation added to the player’s Babylon account.',accept:'Campaign joined.',decline:'Invitation declined.',revoke:'Invitation revoked.',remove:'Player removed.',leave:'You left the campaign.',create:'Campaign created.'};
function manage(body,destination){
 run(async()=>{
  status('Checking campaigns…');
  let result;
  try{result=await api('campaigns',body)}
  catch(e){
   if(!e.publicMessage)throw Object.assign(Error(),{recoverable:true,publicMessage:'Campaign change unconfirmed. Refresh campaigns before retrying.'});
   throw e;
  }
  if(result.profile.tvuid!==profile.tvuid)fail('Account changed. Refresh to continue.');
  if(body.cmd==='create'){el('createTable').reset();creationKey=null;el('newTable').open=false}
  drawHub(result);switchArea(true);status(notices[body.cmd]);inbox.poll();
  if(destination){
   const c=result.campaigns.find(r=>r.id===destination.target&&r.role!=='invited');
   if(!c){status('This campaign is no longer available.');return}
   if(destination.route==='rules')await reviews.load(c);
   else await heroes.list(c);
  }
 });
}
el('newName').oninput=()=>{el('newName').setCustomValidity('');creationKey=null};
el('createTable').onchange=()=>creationKey=null;
el('createTable').onsubmit=e=>{
 e.preventDefault();
 const name=el('newName').value.trim();
 if(!name){el('newName').setCustomValidity('Enter a campaign name.');el('newName').reportValidity();return}
 manage({cmd:'create',name,rules:el('createTable').elements.rules.value,operation:creationKey??=crypto.randomUUID()});
};
el('openHub').onclick=el('refreshHub').onclick=()=>{if(forge.allowed())manage({cmd:'list'})};
el('playDemo').onclick=()=>forge.allowed()&&run(async()=>{await loadParty();switchArea(false)});

const vitality=c=>vitalBar(node,c);
const sheetSections=new Map();
function section(sheet,id,title){
 const fold=node('details',null,'sheetFold');
 fold.append(node('summary',title));fold.open=sheetSections.get(id+title)||false;
 fold.ontoggle=()=>{if(fold.isConnected)sheetSections.set(id+title,fold.open)};
 sheet.append(fold);return fold;
}
let pendingReset=null;
el('reset').onclick=()=>{
 if(!room?.dm||busy||room.source!=='TV-DEMO')return;
 epoch++;
 pendingReset={campaign,versions:Object.fromEntries(room.characters.map(c=>[c.id,c.revision]))};
 el('confirmReset').showModal();
};
el('cancelReset').onclick=()=>el('confirmReset').close();
el('confirmReset').onclose=()=>{pendingReset=null};
el('applyReset').onclick=()=>{
 if(!pendingReset||pendingReset.campaign!==campaign||busy||!room?.dm)return;
 const snapshot=pendingReset;
 el('confirmReset').close();
 run(async()=>{
  status('Restoring the demo party…');
  await api('reset',snapshot);
  for(const id of Object.keys(snapshot.versions)){drafts.delete(id);amounts.delete(id)}
  await loadParty();status('Demo restored. Player assignments kept.');
 });
};
function render(){
 switchArea(false);
 el('room').classList.toggle('sessionMode',mode==='session');
 show('reset',room.dm&&room.source==='TV-DEMO');
 const rows=room.characters;
 const active=rows.find(c=>c.id===selected)||rows.find(c=>c.editable&&c.job==='Bard')||rows.find(c=>c.editable)||rows[0];
 selected=active.id;
 el('campaigns').replaceChildren(...room.rooms.map(r=>press(button(r.owner?'My table · DM':r.dm+' ('+r.tvuid+') · Player',()=>run(async()=>{
   if(campaign===r.id)return;
   const previous=campaign;campaign=r.id;selected=null;try{await loadParty()}catch(e){campaign=previous;throw e}
 })),r.id===campaign)));
 const tab=(label,key)=>press(button(label,()=>{if(!busy){mode=key;render()}}),mode===key);
 el('modes').replaceChildren(tab('Character sheet','sheet'),tab('Session Room','session'));
 el('party').replaceChildren(...rows.map(c=>{
   const b=press(button(c.name,()=>{if(!busy){selected=c.id;render();el('party').querySelector('[aria-pressed=true]').focus({preventScroll:true})}}),c===active);
   b.append(node('span',c.job+' · Level '+c.level+(!room.dm&&c.editable?' · Yours':'')));
   if(mode==='session')b.append(vitality(c));
   return b;
 }));
 const sheet=el('sheet'), c=active;sheet.classList.remove('rs-sheet');
 sheet.replaceChildren(node('small',c.job+' · Level '+c.level),node('h2',c.name),vitality(c));
 if(!c.editable){sheet.append(node('p','Only the assigned player and DM can edit this character.'));return}
 const s=c.stats,stats=node('div'),abilities=node('div',null,'rs-list');
 stats.append(node('p',[s.ancestry,'AC '+s.ac,s.speed+' ft'].join(' · ')));
 const fields=node('div',null,'controls'), amount=node('input');
 amount.type='number';amount.min=0;amount.max=9999;amount.value=amounts.get(c.id)??1;
 amount.setAttribute('aria-label','HP amount');amount.oninput=()=>amounts.set(c.id,amount.value);
 fields.append(amount);
 for(const [key,label] of [['damage','Damage'],['heal','Heal'],['temp','Set temp HP']]){
  const b=button(label,()=>{
   amount.min=key==='temp'?0:1;
   if(amount.reportValidity()&&amount.value!=='')change(c,key,String(amount.valueAsNumber),label);
  });
  b.disabled=key==='heal'&&c.hp===c.maxHp||key==='damage'&&c.hp+c.temp===0;fields.append(b);
 }
 amount.required=true;stats.append(fields);
 const scores=['str','dex','con','int','wis','cha'].map(key=>s[key]);
 if(scores.every(Number.isFinite))stats.append(abilityCards(checkPanel(node,button,{scores,level:c.level,skills:s.skills||[],saves:s.saves}),node));
 if(c.charges.length)abilities.append(node('h3','Class charges'));
 for(const r of c.charges){
   const line=node('div',null,'line'),b=button('Spend 1',()=>change(c,'charge',r.id,r.name),'primary');
   b.disabled=r.current<1;b.setAttribute('aria-label','Spend 1 '+r.name);
   line.append(node('span',r.name),node('strong',r.current+' / '+r.max),b);abilities.append(line);
 }
 {
   const inventory=node('div',null,'rs-list');
   if(!c.items.length)inventory.append(node('p','No items carried.'));
   for(const item of c.items){
    const row=node('div',null,'line');
    row.append(node('span',item.name+' × '+item.quantity),node('span',item.location==='equipped'?item.slot||'Equipped':'Backpack'));inventory.append(row);
   }
   const story=node('textarea'),draft=drafts.get(c.id);
   story.maxLength=1500;story.rows=5;story.value=draft?.text??c.story??'';
   story.setAttribute('aria-label','Backstory');
   story.oninput=()=>drafts.set(c.id,{text:story.value,base:drafts.get(c.id)?.base??c.story});
   const biography=section(stats,c.id,'Backstory');biography.append(story);
   if(draft&&draft.base!==c.story)biography.append(node('p','A newer version was saved. Compare it below before replacing it.'),node('blockquote',c.story));
   const actions=node('div',null,'controls');
   actions.append(button(draft&&draft.base!==c.story?'Replace saved story':'Save story',()=>change(c,'story',story.value,'Backstory')),button('Discard draft',()=>{drafts.delete(c.id);render()}));biography.append(actions);
   if(room.dm){
    const row=node('div',null,'controls');
    const access=section(stats,c.id,'Player access');access.append(node('p',c.player?'Assigned to '+c.player+'. Revoking removes control of this sheet.':'Assign this character to a registered player. They can see party HP and edit this sheet.'));
    if(c.player)row.append(button('Revoke access',()=>change(c,'assign','','Access revoked')));
    else{
     const id=node('input');id.placeholder='TV-002';id.required=true;id.maxLength=21;id.pattern='TV-[0-9]{3,18}';id.setAttribute('aria-label','Player TvUID');
     row.append(id,button('Assign player',()=>{id.value=id.value.trim().toUpperCase();if(id.reportValidity())change(c,'assign',id.value,'Player assigned')}));
    }
    access.append(row);
   }
   roomTabs({node,button,sheet,name:c.name,key:[profile.tvuid,campaign,c.id],sections:[
    ['Health & stats',stats],['Inventory',inventory],['Abilities & feats',c.charges.length?abilities:null],['Dice',dicePage(node,button,c.name)]
   ]});
 }
}
function change(c,kind,value,label){
 run(async()=>{
  status('Saving…');
  const base={character:c.id,revision:c.revision};
  if(kind==='charge')await api('charge',{...base,resource:value,operation:crypto.randomUUID()});
  else await api('sheet',{...base,kind,value});
  if(kind==='story')drafts.delete(c.id);
  await loadParty();
  const now=room.characters.find(r=>r.id===c.id);
  if(now&&selected===c.id)flash(el('sheet').querySelector('.vitals'),c,now);
  status(c.name+' · '+label+' saved');
 });
}
async function loadParty(){
 const current=await api('room',{campaign});
 if(profile&&current.profile.tvuid!==profile.tvuid)throw Object.assign(Error(),{denied:true,publicMessage:'Account changed. Refresh to continue.'});
 room=current;campaign=room.campaign;
 if(el('editor').hidden||!profile)displayProfile(current.profile);render();status('Online · Changes save to this campaign');
}
async function sync(){
 if(!el('community').hidden||(!el('characters').hidden&&!heroes.session.visible())||!el('forge').hidden||busy||polling||!room||document.hidden||el('confirmReset').open)return;
 const ticket=epoch;
 polling=true;
 try{
  if(heroes.session.visible()){
   await heroes.session.sync(()=>ticket===epoch&&!busy&&heroes.session.visible());
   return;
  }
  if(inHub){
   const fresh=await api('campaigns',{cmd:'list'});
   if(ticket!==epoch||busy||!inHub)return;
   if(fresh.profile.tvuid!==profile.tvuid){clear();show('retry',true);status('Account changed. Refresh to continue.');return}
   if(JSON.stringify(listing)!==JSON.stringify(fresh.campaigns)){
    const focus=root.activeElement;
    const key=focus?.dataset.campaign;
    drawHub(fresh);
    const restored=key&&[...el('tables').querySelectorAll('input')].find(i=>i.dataset.campaign===key);
    if(restored){restored.value=focus.value;restored.focus({preventScroll:true})}
    status('Campaigns updated.');
   }
   return;
  }
  const latest=await api('room',{campaign});
  if(ticket!==epoch||busy||!room)return;
  if(latest.profile.tvuid!==profile.tvuid){clear();status('Account changed. Refresh to continue.');show('retry',true);return}
  if(JSON.stringify(latest)===JSON.stringify(room)){if(el('status').textContent.startsWith('Sync interrupted'))status('Online · Party up to date');return}
  if(el('editor').hidden)displayProfile(latest.profile);
  const focused=root.activeElement;
  const keep=(el('sheet').querySelector('dialog[open]')||el('sheet').contains(focused)&&focused.matches('input,textarea,select'))&&latest.characters.some(c=>c.id===selected&&c.editable);
  if(keep){status('Party changed. Finish editing or refresh to see updates.');return}
  room=latest;render();status('Party updated');
 }catch(e){
  if(ticket!==epoch)return;
  if(e.recoverable){status(e.publicMessage);return}
  if(e.denied){clear();status(e.publicMessage);show('retry',true)}
  else status('Sync interrupted. Retrying automatically.');
 }finally{polling=false}
}
setInterval(()=>{if(!heroes.session.visible())sync()},15000);
setInterval(()=>{if(heroes.session.visible())return sync()},5000);
document.addEventListener('visibilitychange',sync);
async function start(){
 status('Checking your session…');
 const {user,error}=await network().session();
 if(error)fail('Sign-in is unavailable. Check the connection and try again.');
 if(owner!==user)clear();
 owner=user;
 show('logout',!!owner);show('gate',!owner);
 if(!owner){clear();status(new URLSearchParams(location.search).has('error')?'Sign-in didn’t finish. Try Discord again.':'');return}
 status('Loading your campaign…');await loadParty();inbox.start();

   if(!shell.started){
     const result=await api('campaigns',{cmd:'list'});
     if(result.profile.tvuid!==profile.tvuid)fail('Account changed. Refresh to continue.');
     drawHub(result);switchArea(true);status('');shell.started=true;
   }
}
for(const b of root.querySelectorAll('[data-provider]'))b.onclick=()=>run(async()=>{
 status('Opening sign-in…');
 sessionStorage.setItem('by.return','1');location.assign('./online/?signin=discord');
});
el('logout').onclick=()=>forge.allowed()&&run(async()=>{
 clear();owner=null;
 try{await network().logout()}catch{fail('Sign-out could not be confirmed.')}
 location.replace('./');
});
el('refresh').onclick=()=>run(start);
el('retry').onclick=()=>location.reload();
window.addEventListener('pageshow',event=>{if(event.persisted){clear();run(start)}});
shell.connect(()=>run(start));
