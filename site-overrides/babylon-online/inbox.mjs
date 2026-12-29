export function setupInbox({el,node,button,press,api,identity,changed,navigate}){
 const bell=el('bell'),badge=el('bellCount'),dialog=el('inbox'),tabs=el('inboxTabs'),body=el('inboxBody'),note=el('inboxStatus');
 const row=()=>node('div',null,'controls');
 let data,view='Inbox',generation=0,loading=false,preset='',invite=null,filter='All';
 const categories=['Campaigns','Characters','Rules','Forge','Social','Babylon'];
 const label={request:'Request sent.',accept:'Friend added.',decline:'Request declined.',cancel:'Request cancelled.',block:'Blocked.',remove:'Friend removed.',follow:'Following creator.',unfollow:'Unfollowed.',publish:'Update saved.',withdraw:'Update withdrawn.'};
 function reset(){
  generation++;loading=false;data=null;preset='';invite=null;filter='All';dialog.close();
  body.replaceChildren();tabs.replaceChildren();note.textContent='';bell.hidden=true;badge.hidden=true;
 }
 function count(n){
  badge.hidden=!n;badge.textContent=n>99?'99+':String(n);
  bell.setAttribute('aria-label','Notifications · '+n+' unread');
 }
 async function request(payload,after){
  const who=identity();if(!who)return;
  const token=++generation,light=payload.cmd==='count';
  if(!light){loading=true;note.textContent='Updating…';body.inert=tabs.inert=true}
  try{
   const next=await api('inbox',payload);
   if(token!==generation||who!==identity())return;
   if(next.profile.tvuid!==who){changed();return}
   count(next.unread);
   if(!light){
    data=next;note.textContent=label[payload.cmd]||'';
    if(dialog.open){render();after?.()}
   }
  }catch(e){
   if(token!==generation)return;
   if(e.denied){changed();return}
   if(!light)note.textContent=e.publicMessage||'Could not confirm this action. Refresh before trying again.';
  }finally{
   if(token===generation&&!light){loading=false;body.inert=tabs.inert=false}
  }
 }
 function poll(){
  if(identity()&&!document.hidden&&!dialog.open&&!loading)request({cmd:'count'});
 }
 function open(section='Inbox',id='',campaign=null){
  view=section;preset=id;invite=campaign;filter='All';data=null;layout();
  body.replaceChildren();tabs.replaceChildren();dialog.showModal();request({cmd:'list'});
 }
 const more=button('View all notifications',()=>{view='Inbox';render();el('inboxClose').focus()},'primary');
 dialog.append(more);
 function layout(){
  const quick=view==='Unread';
  more.hidden=!quick;tabs.hidden=quick;
  dialog.classList.toggle('quick',quick);
  el('inboxHeading').textContent=quick?'Unread':'Notifications';
  if(quick){
   const box=bell.getBoundingClientRect();
   dialog.style.setProperty('--bell-top',Math.round(box.bottom+9)+'px');
   dialog.style.setProperty('--bell-right',Math.max(12,Math.round(innerWidth-box.right))+'px');
  }
 }
 bell.onclick=()=>open(matchMedia('(max-width: 760px)').matches?'Inbox':'Unread');
 dialog.addEventListener('click',e=>{
  if(e.target!==dialog)return;
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
 });
 el('inboxClose').onclick=()=>dialog.close();
 el('inboxRefresh').onclick=()=>{if(!loading&&view!=='Publish')request({cmd:'list'})};
 dialog.onclose=()=>{if(!dialog.open){generation++;loading=false;data=null;body.replaceChildren();tabs.replaceChildren();poll()}};
 setInterval(poll,30000);
 document.addEventListener('visibilitychange',poll);
 function contactButton(text,cmd,c){
  return button(text,()=>{
   if(['block','remove'].includes(cmd)&&!confirm(text+' '+c.tvuid+'?'))return;
   const p={cmd,tvuid:c.tvuid};
   if(!['block','request','unblock','follow'].includes(cmd))p.id=c.id;
   request(p);
  });
 }
 function relationship(c){
  const line=row();
  for(const [text,cmd] of ({received:[['Accept','accept'],['Decline','decline']],sent:[['Cancel request','cancel']],friend:[['Remove','remove']],follow:[['Unfollow','unfollow']],block:[['Unblock','unblock']]})[c.kind])line.append(contactButton(text,cmd,c));
  if(c.kind!=='block')line.append(contactButton('Block','block',c));
  return line;
 }
 function people(){
  if(!invite){
   const form=node('form',null,'controls'),id=node('input');
   id.placeholder='TvUID · TV-002';id.setAttribute('aria-label','Friend TvUID');id.value=preset;id.required=true;id.maxLength=21;
   const group=preset&&data.contacts.filter(c=>c.tvuid===preset);
   const act=cmd=>{const tvuid=id.value.trim().toUpperCase();if(!/^TV-[0-9]{3,18}$/.test(tvuid)){note.textContent='Enter a TvUID such as TV-002.';return}
    if(cmd==='block'&&!confirm('Block '+tvuid+' and remove friendship and follows?'))return;
    request({cmd,tvuid},()=>{preset=''});
   };
   form.onsubmit=e=>{e.preventDefault();act('request')};
   const block=button('Block',()=>act('block'));block.type='button';
   form.append(id,node('button','Add friend','primary'),block);body.append(form);
   if(preset&&!group.some(c=>['follow','block'].includes(c.kind)))body.append(contactButton('Follow '+preset,'follow',{tvuid:preset}));
   body.append(node('p','Blocking prevents friend requests and follows in both directions. Shared campaign access and chat are unchanged.'));
  }else body.append(node('h3','Invite to '+invite.name));
  for(const [kind,name] of Object.entries({received:'Requests',friend:'Friends',sent:'Sent requests',follow:'Following',block:'Blocked'})){
   if(invite&&kind!=='friend')continue;
   const contacts=data.contacts.filter(c=>c.kind===kind);
   if(!contacts.length&&kind!=='friend')continue;
   body.append(node('h3',name+' · '+contacts.length));
   for(const c of contacts){
    const line=node('div',null,'line');line.append(node('strong',c.tvuid));
    if(invite){
     if(invite.members.some(m=>m.tvuid===c.tvuid))line.append(node('span','Joined or invited'));
     else line.append(button('Invite',()=>{if(confirm('Invite '+c.tvuid+' to '+invite.name+'?'))navigate({route:'send',campaign:invite.id,target:c.tvuid})}));
    }else line.append(relationship(c));
    body.append(line);
   }
  }
 }
 function events(){
  const archived=view==='Archived',bar=row();
  if(view!=='Unread'){
   const select=node('select');select.setAttribute('aria-label','Filter notifications');
   for(const category of ['All',...categories])select.append(new Option(category==='All'?'All categories':category,category));
   select.value=filter;select.onchange=()=>{filter=select.value;render()};
   bar.append(select);body.append(bar);
  }
  if(!archived&&data.unread)body.append(button('Mark all as read',()=>request({cmd:'all'})));
  const items=data.events.filter(e=>e.archived===archived&&(view!=='Unread'||!e.read)&&(filter==='All'||filter===e.category));
  if(!items.length)body.append(node('p',view==='Unread'?'You’re all caught up.':'Nothing here yet.'));
  for(const e of items){
   const card=node('article',null,e.read?'seen':'unseen'),actions=row();
   card.append(node('small',[e.category,e.posted&&new Date(e.posted).toLocaleString('en-GB'),data.muted.includes(e.category)&&'Muted'].filter(Boolean).join(' · ')),node('h3',e.title),node('p',e.body));
   const act=(cmd,after)=>request({cmd,event:e.event},after);
   if(!archived){
    if(e.route==='social'){
     const c=data.contacts.find(c=>c.id===e.target);
     if(c?.kind==='received')card.append(relationship(c));
     else actions.append(button('Friends',()=>{view='Friends';render()}));
    }else if(e.route==='invite'){
     actions.append(button('Join campaign',()=>navigate(e),'primary'),button('Decline',()=>{if(confirm('Decline invitation to '+e.body+'?'))navigate({...e,route:'decline'})}));
    }else if(e.route!=='post'){
     const label={characters:'Open characters',rules:'Review rules',work:'Read release'}[e.route];
     actions.append(button(label,()=>act('read',()=>navigate(e)),'primary'));
    }
    actions.append(button(e.read?'Mark unread':'Mark read',()=>act(e.read?'unread':'read')));
   }
   actions.append(button(archived?'Restore':'Archive',()=>act(archived?'restore':'archive')));
   card.append(actions);body.append(card);
  }
 }
 function publish(){
  const form=node('form'),fields={},types=row();
  let category='Patch notes',operation=crypto.randomUUID();
  for(const k of ['Patch notes','Maintenance','Announcement','Known issue']){
   const b=press(button(k,()=>{category=k;for(const t of types.children)press(t,b===t)}),k===category);
   b.type='button';types.append(b);
  }
  form.append(node('p','Visible to all signed-in Babylon members. Dates use your local time.'),types);
  for(const [key,name] of Object.entries({title:'Title',body:'Message',starts:'Start · blank for now',ends:'Expiry · optional'})){
   const l=node('label',name),f=node(key==='body'?'textarea':'input');
   if(['starts','ends'].includes(key))f.type='datetime-local';
   else{f.required=true;f.maxLength=key==='body'?2000:100}
   fields[key]=f;l.append(f);form.append(l);
  }
  form.append(node('button','Review announcement','primary'));
  form.onsubmit=e=>{
   e.preventDefault();
   const {title,body,starts,ends}=fields;
   if(!title.value.trim()||!body.value.trim())return;
   if(ends.value&&+new Date(ends.value)<=Math.max(Date.now(),starts.value?+new Date(starts.value):0)){note.textContent='Expiry must be later than the start and current time.';return}
   if(!confirm('Publish to all Babylon members '+(starts.value?'from '+starts.value:'now')+'?\n\n'+category+' · '+title.value+'\n\n'+body.value))return;
   request({cmd:'publish',id:operation,category,title:title.value,body:body.value,starts:starts.value?new Date(starts.value).toISOString():null,ends:ends.value?new Date(ends.value).toISOString():null});
  };
  body.append(form);
  for(const p of data.posts){
   const item=node('article');
   item.append(node('small',p.category+' · '+new Date(p.starts).toLocaleString()),node('h3',p.title),node('p',p.body),button('Withdraw',()=>{if(confirm('Withdraw this update for everyone?'))request({cmd:'withdraw',id:p.id})}));
   body.append(item);
  }
 }
 function render(){
  layout();
  el('inboxRefresh').hidden=view==='Publish';
  const pos=body.scrollTop;body.replaceChildren();tabs.replaceChildren();
  if(!invite&&view!=='Unread')for(const t of ['Inbox','Archived','Friends','Settings',...(data.admin?['Publish']:[])])tabs.append(press(button(t,()=>{view=t;filter='All';body.scrollTop=0;preset='';note.textContent='';render()}),view===t));
  if(view==='Friends')people();
  else if(view==='Settings'){
   body.append(node('p','Muted categories still appear here. They do not add to the unread badge.'));
   for(const category of categories){
    const muted=data.muted.includes(category),l=node('div',null,'line');
    l.append(node('strong',category),button(muted?'Unmute':'Mute',()=>request({cmd:muted?'unmute':'mute',category})));body.append(l);
   }
  }else if(view==='Publish'&&data.admin)publish();
  else events();
  body.scrollTop=pos;
 }
 return {reset,open,poll,start:()=>{bell.hidden=false;poll()}};
}
