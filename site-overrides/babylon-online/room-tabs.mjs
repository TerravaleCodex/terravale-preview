// Ported from Babylon V5.77.28. Preferences contain tab names only.
export function roomTabs({node,button,sheet,sections,key,name}){
 const tabs=node('div',null,'rs-tabs'),view=node('div',null,'rs-view');
 sheet.classList.add('rs-sheet');
 tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Character sections');
 sheet.append(tabs,view);
 const pages=new Map();
 const storageKey='by.presentation.'+JSON.stringify(key);
 let pref={};
 try{const saved=JSON.parse(sessionStorage.getItem(storageKey));if(saved&&Array.isArray(saved.hidden)&&Array.isArray(saved.order))pref=saved}catch{}
 const persist=()=>{try{sessionStorage.setItem(storageKey,JSON.stringify(pref))}catch{}};
 function select(active){
  for(const [b,page] of pages){
   const current=b===active;
   b.setAttribute('aria-pressed',String(current));page.hidden=!current;
   if(current)page.activate?.();
  }
  view.scrollTop=0;pref.last=active.textContent;persist();
 }
 for(const [label,page] of sections){
  if(!page)continue;
  const b=button(label,()=>select(b));b.type='button';
  pages.set(b,page);view.append(page);
 }
 const home=pages.keys().next().value;
 let hidden=pref.hidden||[];
 const configure=document.createElement('button');configure.type='button';configure.className='rs-config';configure.textContent='Tabs';configure.title='Choose visible tabs';
 const defaults=[...pages.keys()];
 let order=pref.order||[];
 function arrange(){
   const rank=b=>{const i=order.indexOf(b.textContent);return i<0?order.length+defaults.indexOf(b):i};
   for(const b of [...defaults].sort((a,b)=>rank(a)-rank(b))){
     b.hidden=b!==home&&hidden.includes(b.textContent);tabs.append(b);
   }
   tabs.append(configure);
   if(defaults.some(b=>b.hidden&&b.getAttribute('aria-pressed')==='true'))select(home);
 }
 arrange();
 configure.setAttribute('aria-haspopup','dialog');
 configure.onclick=()=>{
   const dlg=document.createElement('dialog');dlg.className='rs-wizard';dlg.setAttribute('aria-labelledby','rs-title');
   dlg.innerHTML='<small>BABYLON</small><h2 id="rs-title">Customise tabs</h2><p>Choose and order the tabs for this character. Health & stats stays available.</p><div class="rs-options"></div><footer><button>Reset</button><button>Cancel</button><button class="btn primary">Save tabs</button></footer>';
   dlg.querySelector('small').textContent=name;const list=dlg.querySelector('.rs-options');
   let draft=[...tabs.children].filter(b=>pages.has(b)).map(b=>({b,on:!b.hidden}));
   function draw(){
     list.replaceChildren();
     draft.forEach((row,i)=>{
       const line=document.createElement('div'),label=document.createElement('label'),input=document.createElement('input');
       input.type='checkbox';input.checked=row.on;input.disabled=row.b===home;input.onchange=()=>row.on=input.checked;
       label.append(input,row.b.textContent);line.append(label);
       for(const delta of [-1,1]){
         const btn=document.createElement('button');btn.textContent=delta<0?'↑':'↓';
         btn.setAttribute('aria-label','Move '+row.b.textContent+(delta<0?' up':' down'));btn.disabled=!draft[i+delta];
         btn.onclick=()=>{draft.splice(i,1);draft.splice(i+delta,0,row);draw();list.children[i+delta].querySelector('input:not(:disabled),button:not(:disabled)')?.focus()};
         line.append(btn);
       }
       list.append(line);
     });
   }
   const [reset,cancel,save]=dlg.querySelectorAll('footer button');
   reset.onclick=()=>{draft=defaults.map(b=>({b,on:true}));draw()};
   cancel.onclick=()=>dlg.close();
   save.onclick=()=>{
     order=draft.map(x=>x.b.textContent);hidden=draft.filter(x=>!x.on).map(x=>x.b.textContent);
     Object.assign(pref,{hidden,order});persist();arrange();dlg.close();
   };
   dlg.onclose=()=>dlg.remove();sheet.append(dlg);draw();dlg.showModal();
 };
 select([...pages.keys()].find(b=>!b.hidden&&b.textContent===pref.last)||home);
 return view;
}

export function diceResult(count,faces,modifier,random=Math.random){
 if(![4,6,8,10,12,20,100].includes(faces)||!Number.isInteger(count)||count<1||count>10||!Number.isInteger(modifier)||Math.abs(modifier)>999)throw RangeError('Invalid roll');
 const rolls=Array.from({length:count},()=>1+Math.floor(random()*faces));
 return {rolls,total:rolls.reduce((a,b)=>a+b,modifier)};
}
export function dicePage(node,button,name,insert){
 const box=node('div',null,'sr-dice-panel'),grid=node('div',null,'sr-dice-grid');
 const fields=node('div',null,'controls'),result=node('output','Choose a die to roll.','sr-last-roll');
 result.setAttribute('aria-live','polite');
 function field(label,min,max,value){
  const wrap=node('label',label),input=node('input');
  Object.assign(input,{type:'number',min,max,required:true,value});
  wrap.append(input);fields.append(wrap);return input;
 }
 const count=field('Number of dice',1,10,1),mod=field('Modifier',-999,999,0);
 let last='';
 const share=insert&&button('Insert into chat',()=>{if(last)insert(last)});
 if(share)share.hidden=true;
 for(const faces of [4,6,8,10,12,20,100]){
  const b=button('d'+faces,()=>{
   if(!count.reportValidity()||!mod.reportValidity())return;
   const n=count.valueAsNumber,m=mod.valueAsNumber;
   const {rolls,total}=diceResult(n,faces,m);
   last=name+' · '+n+'d'+faces+(m>0?' + '+m:m<0?' − '+Math.abs(m):'')+' · ['+rolls.join(', ')+'] = '+total;
   result.textContent=last;if(share)share.hidden=false;
  });
  b.setAttribute('aria-label','Roll d'+faces);grid.append(b);
 }
 box.append(node('small','Rolling as '+name),fields,grid,result);
 if(share)box.append(share);
 return box;
}

export function abilityCards(panel,node){
 const grid=panel.querySelector('.checkGrid');
 grid.className='rs-stats';
 for(const col of [...grid.children]){
  const card=node('details'),summary=node('summary'),test=col.firstElementChild;
  const [ability,value]=test.firstChild.textContent.split(' ');
  summary.append(node('small',ability),node('strong',value),document.createTextNode(test.querySelector('strong').textContent));
  test.textContent=ability+' check '+test.querySelector('strong').textContent;
  col.className='ri-skills';
  card.append(summary);col.replaceWith(card);card.append(col);
 }
 grid.before(node('h4','Ability checks & saves'));
 return panel;
}
