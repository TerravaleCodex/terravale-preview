export function textChanges(node,before,after){
  const a=before.split(/(\s+)/),b=after.split(/(\s+)/);
  let lo=0,hi=0;
  while(lo<a.length&&lo<b.length&&a[lo]===b[lo])lo++;
  while(hi<a.length-lo&&hi<b.length-lo&&a[a.length-hi-1]===b[b.length-hi-1])hi++;
  return [a,b].map((tokens,i)=>{
   const n=node('div',null,'rulesText');
   const last=tokens.length-hi;
   n.append(tokens.slice(0,lo).join(''));
   if(last>lo)n.append(node(i?'ins':'del',tokens.slice(lo,last).join('')));
   n.append(tokens.slice(last).join(''));return n;
  });
 }

export function buildChanges(node,old,next){
 const section=node('section',null,'buildChanges');
 const rows=node('dl');
 const format=v=>Array.isArray(v)?v.join(', ')||'None':String(v??'')||'—';
 const row=(label,a,b)=>{
  if(format(a)===format(b))return;
  const value=node('dd');
  value.append(node('del',format(a)),' → ',node('ins',format(b)));
  rows.append(node('dt',label),value);
 };
 for(const [key,label] of Object.entries({name:'Name',job:'Class',classVersion:'Class version',ancestry:'Ancestry',ancestryVersion:'Ancestry version',pathName:'Subclass',level:'Level',die:'Hit die',maxHp:'Max HP',saves:'Save proficiencies',skills:'Skills'})){
  row(label,old[key],next[key]);
 }
 for(const [i,label] of ['STR','DEX','CON','INT','WIS','CHA'].entries())row(label,old.scores[i],next.scores[i]);
 for(const [key,kind] of [['class','Class'],['ancestry','Ancestry']]){
  if(old[key+'Id']!==next[key+'Id']&&old[key+'Version']===next[key+'Version']&&old[key==='class'?'job':key]===next[key==='class'?'job':key]){
   row(kind+' source','Current entry','Different entry with the same name and version');
  }
 }
 section.append(node('h3','Changes from the approved build'));
 if(rows.childElementCount)section.append(rows);
 function compare(label,a='',b=''){
  if((a||'')===(b||''))return;
  const fold=node('details'),grid=node('div',null,'compare');
  const texts=textChanges(node,a||'',b||'');
  for(const [i,title] of ['Approved','Proposed'].entries()){
   const side=node('article');
   side.append(node('small',title),([a,b][i]?texts[i]:node('p','None')));
   grid.append(side);
  }
  fold.append(node('summary',label+' · '+(!a?'added':!b?'removed':'changed')),grid);
  section.append(fold);
 }
 compare('Class rules',old.customRules,next.customRules);
 compare('Ancestry rules',old.ancestryRules,next.ancestryRules);
 const remaining=[...next.features];
 const feature=(f,a,b)=>compare('Level '+f.level+' · '+f.name,a&& (a.description||'See class rules.'),b&& (b.description||'See class rules.'));
 for(const f of old.features){
  const index=remaining.findIndex(g=>g.level===f.level&&g.name===f.name);
  feature(f,f,index<0?null:remaining.splice(index,1)[0]);
 }
 for(const f of remaining)feature(f,null,f);
 compare('Backstory',old.story,next.story);
 if(section.childElementCount===1)section.append(node('p','No visible build changes.'));
 return section;
}
