const abilities=['STR','DEX','CON','INT','WIS','CHA'];
const skills=[
 ['Athletics'],['Acrobatics','Sleight of Hand','Stealth'],[],
 ['Arcana','History','Investigation','Nature','Religion'],
 ['Animal Handling','Insight','Medicine','Perception','Survival'],
 ['Deception','Intimidation','Performance','Persuasion']
];
const signed=n=>n<0?String(n):'+'+n;
export function checks({scores,level,saves,skills:trained=[]}){
 const bonus=2+Math.floor((level-1)/4);
 return abilities.map((name,i)=>{
  const value=scores[i],mod=Math.floor((value-10)/2);
  return {name,value,mod,save:Array.isArray(saves)?mod+(saves.includes(name)?bonus:0):null,
    skills:skills[i].map(skill=>({skill,bonus:mod+(trained.includes(skill)?bonus:0),trained:trained.includes(skill)}))};
 });
}
export function roll(mod,mode,random=Math.random){
 const die=()=>1+Math.floor(random()*20);
 const dice=mode==='Normal'?[die()]:[die(),die()];
 const kept=mode==='Disadvantage'?Math.min(...dice):Math.max(...dice);
 return {dice,kept,total:kept+mod};
}
export function checkPanel(node,button,build){
 const panel=node('div',null,'checkPanel'),grid=node('div',null,'checkGrid');
 const output=node('output','Select a check to roll.','rollResult');
 output.setAttribute('aria-live','polite');
 const tools=node('div',null,'rollTools'),mode=node('select');
 mode.setAttribute('aria-label','Roll mode');
 for(const label of ['Normal','Advantage','Disadvantage'])mode.append(new Option(label,label));
 tools.append(node('small','Private rolls'),mode,output);
 const make=(label,title,mod)=>{
  const b=button(label,()=>{
   const {dice,kept,total}=roll(mod,mode.value);
   output.textContent=title+' · '+(dice.length>1?'['+dice.join(', ')+'] → ':'')+kept+' '+signed(mod)+' = '+total;
  });
  b.type='button';b.setAttribute('aria-label','Roll '+title+' '+signed(mod));return b;
 };
 for(const a of checks(build)){
  const col=node('div',null,'checkColumn');
  const test=make(a.name+' '+a.value,a.name+' check',a.mod);
  test.append(node('strong',signed(a.mod)));
  col.append(test);
  if(a.save!==null)col.append(make('Save '+signed(a.save),a.name+' save',a.save));
  for(const s of a.skills){
   const b=make(s.skill+' '+signed(s.bonus),s.skill,s.bonus);
   if(s.trained){b.className='trained';b.title='Proficient'}
   col.append(b);
  }
  grid.append(col);
 }
 panel.append(tools,grid);return panel;
}
export function health({hp,temp=0,maxHp}){
 const ratio=(hp+temp)/maxHp;
 const colour=ratio>=2?'#b889ff':ratio>1?'#6bb9ff':ratio>.75?'#63d99f':ratio>.5?'#f1d36a':ratio>.25?'#f6a05d':'#f6737a';
 return {colour,label:hp+' / '+maxHp+' HP'+(temp?' · +'+temp+' temp':''),value:Math.min(hp+temp,maxHp)};
}
export function vitalBar(node,c){
 const {colour,label,value}=health(c);
 const line=node('div',null,'vitals'),meter=node('meter'),text=node('strong',label);
 meter.min=0;meter.max=c.maxHp;meter.value=value;
 meter.setAttribute('aria-label','Hit points');meter.setAttribute('aria-valuetext',label);
 meter.style.setProperty('--hp',colour);text.style.setProperty('--hp',colour);
 line.append(text,meter);return line;
}
export function flash(el,before,after){
 const change=after.hp+after.temp-before.hp-before.temp;
 if(!change||!el?.animate||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 el.animate([{backgroundColor:change<0?'#eb374750':'#49d19945'},{backgroundColor:'transparent'}],{duration:540});
}
