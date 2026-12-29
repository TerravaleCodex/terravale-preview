// Keep local routes and storage owned by the original dashboard.
export function mount(){
 const template=document.getElementById('by-online-template');
 if(!template)return null;
 const local=document.getElementById('pageRoot'),bar=document.querySelector('#babylon-bar .top-right');
 const host=document.createElement('div');host.id='by-online';
 local.before(host);
 const root=host.attachShadow({mode:'open'});
 const styles=document.createElement('link');styles.rel='stylesheet';styles.href='./online/online.css'+new URL(import.meta.url).search;
 root.append(styles,template.content.cloneNode(true));
 const get=id=>root.getElementById(id);
 const main=root.querySelector('main'),head=root.querySelector('header');
 const controls={bell:get('bell'),bellCount:get('bellCount')};
 const tools=document.createElement('div');tools.id='by-connection';
 bar.insertBefore(tools,bar.querySelector('#v513-account-root'));
 const actions=tools.attachShadow({mode:'open'});
 const toggle=document.createElement('button');toggle.id='switch';
 actions.append(styles.cloneNode(),controls.bell,toggle);
 const style=document.createElement('style');
 style.textContent=`
 body.by-cloud #pageRoot,body.by-cloud #babylon-bar #v513-account-root,body.by-cloud #by-storage{display:none!important}
 #babylon-bar .top-right #by-connection{display:flex!important;align-items:center;gap:6px;flex-shrink:0}
 #by-online{min-width:0;width:100%}
 @media(max-width:850px){#babylon-bar .top-right :is(.by-help,#by-palette,#by-search){display:none!important}}
 `;
 document.head.append(style);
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

 
 const home=()=>!location.hash||location.hash==='#/';
 let signed=false,preferred=sessionStorage.getItem('by.mode')!=='local',opened=false;
 function paint(){

  document.body.classList.toggle('by-cloud',opened);
  main.hidden=!opened;
  toggle.textContent=opened?'Local':signed?'Online':'Sign in';
  toggle.title=opened?'Open local saves in this browser':'Open Babylon Online';
  toggle.setAttribute('aria-label',toggle.title);
 }
 function activate(){
  preferred=true;sessionStorage.setItem('by.mode','online');
  if(!home())location.hash='/';
  opened=true;paint();window.scrollTo(0,0);
 }
 toggle.onclick=()=>{
  if(!opened){activate();return}
  preferred=false;sessionStorage.setItem('by.mode','local');opened=false;paint();
 };
 window.addEventListener('hashchange',()=>{opened=home()&&preferred&&signed;paint()});
 document.addEventListener('click',event=>{
  const link=event.target.closest?.('#babylon-spaces a');
  if(!link||!opened||!signed||event.ctrlKey||event.metaKey)return;
  const id={'#/public-codex':'openCodex','#/campaigns':'openHub','#/studio':'openForge','#/':'openHub'}[link.getAttribute('href')];
  if(id){event.preventDefault();event.stopImmediatePropagation();get(id).click();window.scrollTo(0,0)}
 },true);
 for(const type of ['keydown','click'])host.addEventListener(type,e=>e.stopPropagation());
 const frame=document.createElement('iframe');frame.hidden=true;frame.title='Babylon account connection';
 frame.src='./online/connection.html'+new URL(import.meta.url).search;
 paint();heading.textContent='Babylon Online';
 return {root,controls,activate,active:()=>opened,
  identity(profile){
   signed=!!profile;
   heading.textContent=signed?'Welcome, '+profile.name:'Babylon Online';
   if(!signed)this.started=false;
   paint();
  },
  ready(){if(preferred&&home()){opened=true;paint()}},
  connection:()=>frame.contentWindow.babylonNetwork,
  connect(start){frame.onload=start;document.body.append(frame)}
 };
}
