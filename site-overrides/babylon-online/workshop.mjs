// Published versions and campaign comparisons share the existing plain-text rules contract.
const yes=['Yes','No'],stats=['STR','DEX','CON','INT','WIS','CHA'];
const fields={
 Class:['Hit die','Saving throws','Armour','Weapons','Tools','Skills','Spellcasting progression','Spellcasting ability','Ancestry restrictions'],
 Subclass:['Parent class','Prerequisites','Spellcasting ability','Additional spells'],
 Spell:['Spell level','School','Casting time','Range','Duration','Components','Materials','Concentration','Ritual','Eligible spell lists','At higher levels'],
 Ancestry:['Size','Walking speed','Other movement','Ability increases','Languages','Senses','Resistances'],
 Item:['Category','Rarity','Attunement','Weight','Value','Damage','Armour class','Charges','Recharge'],
 Feat:['Minimum level','Required class','Required ancestry','Other prerequisites','Ability increases','Limitations'],
 Boon:['Deity','Favour required','Prerequisites','Uses','Recharge','Limitations'],
 Deity:['Pantheon','Domains','Alignment','Symbol','Tenets','Favour','Boons']
};
const options={
 Ruleset:['Tv5e','5e 2014','5e 2024','Custom'],'Hit die':['d6','d8','d10','d12'],
 'Spellcasting ability':stats,'Spellcasting progression':['None','Full','Half','Third','Pact','Custom'],
 'Spell level':['Cantrip','1','2','3','4','5','6','7','8','9'],
 School:['Abjuration','Conjuration','Divination','Enchantment','Evocation','Illusion','Necromancy','Transmutation','Other'],
 Concentration:yes,Ritual:yes,Size:['Tiny','Small','Medium','Large','Huge','Gargantuan']
};
const names=kind=>['Ruleset',...(fields[kind]||[])];
const progression=kind=>kind==='Class'||kind==='Subclass';
export function encode(kind,{values,features,description}){
 const lines=names(kind).filter(k=>values[k]).map(k=>k+': '+values[k]);
 for(const f of features)lines.push('Level '+f.level+' · '+f.name+'\n  '+f.text.replaceAll('\n','\n  '));
 return lines.length?kind+' details\n'+lines.join('\n')+'\n\nDescription\n'+description:description;
}
export function decode(kind,text){
 const plain={values:{},features:[],description:text};
 const split=text.indexOf('\n\nDescription\n');
 if(split<0||!text.startsWith(kind+' details\n'))return plain;
 const result={values:{},features:[],description:text.slice(split+14)};
 for(const line of text.slice(0,split).split('\n').slice(1)){
  const match=progression(kind)&&line.match(/^Level ([1-9]|1[0-9]|20) · (.+)$/);
  if(match){result.features.push({level:match[1],name:match[2],text:null});continue}
  if(line.startsWith('  ')&&result.features.length){
   const f=result.features.at(-1);f.text=(f.text===null?'':f.text+'\n')+line.slice(2);continue;
  }
  const i=line.indexOf(': '),key=line.slice(0,i),value=line.slice(i+2);
  if(i<0||!names(kind).includes(key)||(options[key]&&!options[key].includes(value)))return plain;
  result.values[key]=value;
 }
 if(result.features.some(f=>!f.text)||!result.description||encode(kind,result)!==text)return plain;
 return result;
}
export function readRules(node,kind,text,includeFeatures=true){
 const data=decode(kind,text),body=node('div',null,'workReader'),grid=node('dl');
 for(const [key,value] of Object.entries(data.values)){
  const cell=node('div');cell.append(node('dt',key),node('dd',value));grid.append(cell);
 }
 if(grid.childElementCount)body.append(grid);
 body.append(node('div',data.description,'prose rulesText'));
 if(includeFeatures)for(const f of data.features)body.append(node('h3','Level '+f.level+' · '+f.name),node('div',f.text,'prose rulesText'));
 return body;
}
export function workshop({node,button,kind,source,mark}){
 const data=decode(kind,source),box=node('div',null,'workEditor'),grid=node('div',null,'workGrid');
 const inputs=new Map(),rows=new Map(),stack=node('div');
 function control(parent,key,value='',type='text'){
  const label=node('label',key),choices=options[key],input=node(choices?'select':type==='area'?'textarea':'input');
  if(choices){
   input.append(new Option('—',''));
   for(const v of choices)input.append(new Option(v,v));
  }else if(type==='area')input.rows=4;
  else input.type=type;
  if(key==='Eligible spell lists')input.placeholder='Class or subclass names, separated by commas';
  if(key==='Saving throws')input.placeholder='STR, CON';
  input.value=value;label.append(input);parent.append(label);return input;
 }
 for(const name of names(kind))inputs.set(name,control(grid,name,data.values[name]));
 box.append(node('h3',kind+' details'),grid);
 if(kind==='Spell')box.append(node('p','For casting, set a spell level and list the eligible classes or subclasses. A DM must pin the published version to the campaign.'));
 function action(label,fn){const b=button(label,fn);b.type='button';return b}
 function add(f){
  const row=node('div',null,'workFeature'),pair=node('div',null,'workGrid');
  const level=control(pair,'Level',f.level,'number'),name=control(pair,'Feature name',f.name);
  level.min=1;level.max=20;row.append(pair);
  const text=control(row,'Feature rules',f.text,'area');
  for(const input of [level,name,text])input.required=true;
  rows.set(row,{level,name,text});
  row.append(action('Remove feature',()=>{
   if((name.value||text.value)&&!confirm('Remove this feature from the draft?'))return;
   row.remove();rows.delete(row);mark();
  }));
  stack.append(row);return name;
 }
 if(progression(kind)){
  for(const f of data.features)add(f);
  box.append(node('h3','Level progression'),stack,action('Add feature',()=>{add({level:'1',name:'',text:''}).focus();mark()}));
 }
 const get=()=>({
  values:Object.fromEntries([...inputs].map(([k,v])=>[k,v.value.trim()])),
  features:[...rows.values()].map(r=>({level:String(Number(r.level.value)),name:r.name.value.trim(),text:r.text.value.trim()})).sort((a,b)=>a.level-b.level)
 });
 return {box,description:data.description,get};
}
