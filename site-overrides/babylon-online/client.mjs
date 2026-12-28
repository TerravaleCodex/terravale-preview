import {createAuthClient} from '@neon/auth';
const auth=createAuthClient('https://ep-young-mode-bg86754w.neonauth.c-9.eu-central-1.aws.neon.tech/terravale/auth');
const endpoint='https://br-wandering-queen-bg2v6gjp-babylondemo.compute.c-9.eu-central-1.aws.neon.tech/';
const callback=location.origin+'/terravale-preview/babylon/online/';
const el=id=>document.getElementById(id);
const show=(id,on)=>el(id).hidden=!on;
const status=message=>el('status').textContent=message;
const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n};
let profile,selected,owner,busy=false;
function clear(){
 el('sheet').replaceChildren();el('party').replaceChildren();
 profile=null;show('account',false);el('display').textContent=el('tvuid').textContent=el('name').value='';
 show('room',false);selected=null;
}
async function run(action){
 if(busy)return;
 busy=true;show('retry',false);
 const buttons=[...document.querySelectorAll('button:enabled')];
 buttons.forEach(b=>b.disabled=true);
 try{await action()}catch(e){
   clear();status(e.publicMessage||'Couldn’t confirm the connection. Refresh before spending another charge.');
   show('retry',true);
 }finally{busy=false;buttons.forEach(b=>b.disabled=false)}
}
function fail(publicMessage){throw Object.assign(Error(),{publicMessage})}
async function api(path,payload){
 const {data}=await auth.token();
 if(!data?.token)fail('Sign in again to open your campaign.');
 const res=await fetch(endpoint+path,{method:'POST',credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(20000),headers:{Authorization:'Bearer '+data.token,'Content-Type':'application/json'},body:JSON.stringify(payload)});
 if(res.status===409)fail(path==='account'?'Your profile changed on another device. Refresh before editing again.':'This character changed on another device. Refresh to see the latest charges.');
 if(res.status===401||res.status===403)fail('Your account could not be verified. Sign out and sign in again.');
 if(!res.ok)fail('The server could not confirm the change. Refresh to check your party.');
 return res.json();
}
function displayProfile(current){
 profile=current;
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
function draw(rows){
 const active=rows.find(c=>c.id===selected)||rows.find(c=>c.job==='Bard')||rows[0];
 selected=active.id;
 el('party').replaceChildren(...rows.map(c=>{
  const b=node('button',c.name);b.append(node('span',c.job+' · Level '+c.level));
  b.setAttribute('aria-pressed',String(c===active));b.onclick=()=>{if(!busy){selected=c.id;draw(rows);el('party').querySelector('[aria-pressed=true]').focus({preventScroll:true})}};
  return b;
 }));
 const sheet=el('sheet');
 sheet.replaceChildren(node('small',active.job+' · Level '+active.level),node('h2',active.name),node('p',active.hp+' / '+active.maxHp+' HP'),node('h3','Class charges'));
 if(!active.charges.length)sheet.append(node('p','No limited class charges for this character.'));
 for(const r of active.charges){
   const line=node('div',null,'line'),b=node('button','Spend 1','primary');
   b.disabled=r.current<1;b.setAttribute('aria-label','Spend 1 '+r.name);
   b.onclick=()=>run(async()=>{
    status('Saving '+r.name+'…');
    const {receipt}=await api('charge',{character:active.id,resource:r.id,revision:active.revision,operation:crypto.randomUUID()});
    await loadParty();
    status(active.name+' · '+r.name+' saved · '+receipt.remaining+' remaining');
   });
   line.append(node('span',r.name),node('strong',r.current+' / '+r.max),b);sheet.append(line);
 }
 show('room',true);
}
async function loadParty(){
 const {characters,profile:current}=await api('demo',{});
 displayProfile(current);
 draw(characters);status('Online · Changes save to this account');
}
async function start(){
 status('Checking your session…');
 const {data,error}=await auth.getSession();
 if(error)fail('Sign-in is unavailable. Check the connection and try again.');
 if(owner!==data?.user?.id)clear();
 owner=data?.user?.id;
 show('logout',!!owner);show('gate',!owner);
 if(!owner){clear();status(new URLSearchParams(location.search).has('error')?'Sign-in didn’t finish. Try Discord again.':'');return}
 status('Loading your campaign…');await loadParty();
}
for(const b of document.querySelectorAll('[data-provider]'))b.onclick=()=>run(async()=>{
 status('Opening sign-in…');
 const {error}=await auth.signIn.social({provider:b.dataset.provider,callbackURL:callback,errorCallbackURL:callback+'?error=sign-in'});
 if(error)fail('Discord sign-in couldn’t start. Try again.');
});
el('logout').onclick=()=>run(async()=>{clear();const {error}=await auth.signOut();if(error)fail('Sign-out could not be confirmed.');location.replace(callback)});
el('refresh').onclick=el('retry').onclick=()=>run(start);
window.addEventListener('pageshow',event=>{if(event.persisted){clear();run(start)}});
run(start);
