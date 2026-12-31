import {decode} from './workshop.mjs';

const stats=['STR','DEX','CON','INT','WIS','CHA'];
const long=['STRENGTH','DEXTERITY','CONSTITUTION','INTELLIGENCE','WISDOM','CHARISMA'];
function savingThrows(text){
 if(!text)return null;
 const names=text.trim().toUpperCase().split(/\s*(?:,|\/|&|\band\b)\s*/i)
  .map(s=>stats[long.indexOf(s)]||s);
 return names.every(s=>stats.includes(s))&&new Set(names).size===names.length?names:null;
}
// Read only the rules frozen into this build or explicitly offered by its campaign.
export function progression(text,level,scores){
 const {values,features}=decode('Class',text||'');
 const die=Number(values['Hit die']?.slice(1))||null;
 const saves=savingThrows(values['Saving throws']);
 const ability=values['Spellcasting ability'],index=stats.indexOf(ability);
 const bonus=2+Math.floor((level-1)/4);
 const attack=bonus+Math.floor((scores?.[index]-10)/2);
 const casting=index>=0&&Number.isFinite(attack)&&values['Spellcasting progression']!=='None'
  ?ability+' · Spell save DC '+(8+attack)+' · Spell attack '+(attack>=0?'+':'')+attack:'';
 const unlocked=[],future=[];
 for(const f of features){
  const entry={level:+f.level,name:f.name,description:f.text};
  (+f.level<=level?unlocked:future).push(entry);
 }
 return {die,saves,casting,unlocked,future};
}

export function effectiveBuild(build){
 if(!build?.customRules)return build;
 const rules=progression(build.customRules,build.level,build.scores);
 const features=[...(build.features||[])];
 for(const f of rules.unlocked){
  if(!features.some(g=>+g.level===f.level&&g.name===f.name&&g.description===f.description))features.push(f);
 }
 return {...build,features,saves:build.saves?.length?build.saves:rules.saves??build.saves,forgeCasting:rules.casting};
}
