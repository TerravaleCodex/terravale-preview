export function mount(){
 const template=document.getElementById('by-online-template');
 const bar=document.querySelector('#babylon-bar .top-right');
 const host=document.getElementById('by-online');
 const root=host.attachShadow({mode:'open'});
 const styles=document.createElement('link');styles.rel='stylesheet';styles.href='./online/online.css'+new URL(import.meta.url).search;
 root.append(styles,template.content.cloneNode(true));
 const get=id=>root.getElementById(id);
 const main=root.querySelector('main'),head=root.querySelector('header');
 const controls={bell:get('bell'),bellCount:get('bellCount')};
 const tools=document.createElement('div');tools.id='by-connection';
 bar.append(tools);
 const actions=tools.attachShadow({mode:'open'});

 actions.append(styles.cloneNode(),controls.bell);
 const logout=get('logout');get('identity').append(logout);head.remove();
 const overview=document.createElement('div');overview.id='onlineOverview';get('hub').prepend(overview);
 get('hub').querySelector('p').remove();
 const heading=document.createElement('h1'),over=document.createElement('small');
 over.textContent='Dashboard  /  Online';
 const welcome=document.createElement('div');welcome.className='welcome';
 const greeting=document.createElement('div');greeting.append(over,heading);
 welcome.append(greeting,get('account'));main.prepend(welcome);
 get('areas').prepend(get('openHub'));
 get('openHub').textContent='Campaigns';
 get('playDemo').textContent='Demo party';

 

 const appearance=document.createElement('button');
 appearance.type='button';appearance.title='Change appearance';
 bar.prepend(appearance);
 function theme(light){
  document.body.classList.toggle('light',light);
  host.classList.toggle('light',light);
  appearance.textContent=light?'Aetherglass':'Imperial';
  appearance.setAttribute('aria-label','Appearance · '+appearance.textContent);
 }
 theme(sessionStorage.getItem('by.theme')==='aetherglass');
 appearance.onclick=()=>{
  theme(!host.classList.contains('light'));
  sessionStorage.setItem('by.theme',host.classList.contains('light')?'aetherglass':'imperial');
 };
 const spaces=document.querySelector('.by-spaces');
 const frame=document.createElement('iframe');frame.hidden=true;frame.title='Babylon account connection';
 frame.src='./online/connection.html'+new URL(import.meta.url).search;
 const routes={'#/public-codex':'openRules','#/community':'openCodex','#/studio':'openForge','#/campaigns':'openHub','#/characters':'archive','#/':'openHub'};
 const rules=document.createElement('button');rules.id='openRules';rules.textContent='Rules Codex';
 get('openCodex').before(rules);
 const route=key=>key.startsWith('#/public-codex/')?'openRules':routes[key];
 const home=()=>window.scrollTo(0,0);
 const navigate=key=>{
  if(!spaces.hidden){get(route(key)||'openHub').click();home()}
 };
 document.getElementById('babylon-spaces').addEventListener('click',event=>{
  const link=event.target.closest('a');
  if(!link||event.ctrlKey||event.metaKey||event.shiftKey)return;
  event.preventDefault();
  const key=link.getAttribute('href');
  if(location.hash===key)navigate(key);
  else location.hash=key;
 });
 window.addEventListener('hashchange',()=>navigate(location.hash));
 function identity(profile){
  spaces.hidden=!profile;
  heading.textContent=profile?'Welcome, '+profile.name:'Babylon';
  over.textContent=profile?'Dashboard':'Sign in';
 }
 identity(null);
 return {root,controls,activate:home,identity,connection:()=>frame.contentWindow.babylonNetwork,
  connect(start){
   frame.onload=()=>start().then(()=>{
    if(!spaces.hidden&&route(location.hash)&&location.hash!=='#/')navigate(location.hash);
   });
   document.body.append(frame);
  }
 };
}
