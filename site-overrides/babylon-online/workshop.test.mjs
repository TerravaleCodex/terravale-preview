import assert from 'node:assert/strict';
import {encode,decode} from './workshop.mjs';
for(const kind of ['Class','Subclass','Spell','Ancestry','Deity','Boon','Feat','Item']){
 const features=['Class','Subclass'].includes(kind)?[1,6,20].map(level=>({level:String(level),name:'Ward · '+level,text:'First line\n\nSecond line\nLevel 2 · Ignore'})):[];
 const data={features,values:{Ruleset:'Tv5e'},description:'A rule.\n\nDescription\nKeep this part too.'};
 assert.deepEqual(decode(kind,encode(kind,data)),data);
 const legacy=kind+' details\nUnknown: die\n\nDescription\nold text';
 assert.equal(decode(kind,legacy).description,legacy);
 assert.equal(encode(kind,decode(kind,'Freeform')), 'Freeform');
}
console.log('Forge text compatibility passed');

import {effectiveBuild,progression} from './progression.mjs';
const customRules=encode('Class',{values:{'Hit die':'d10','Saving throws':'Strength and Dexterity','Spellcasting ability':'INT'},
 features:[{level:'6',name:'Shield',text:'Protect'}],description:'Rules'});
const old={customRules,level:5,die:6,maxHp:29,scores:[14,12,10,18,10,8],features:[]};
assert.equal(progression(customRules,5,old.scores).die,10);
assert.equal(effectiveBuild(old).features.length,0);
const next=effectiveBuild({...old,level:6});
assert.equal(next.features.length,1);
assert.equal(effectiveBuild(next).features.length,1);
assert.equal(next.die,6);
assert.equal(next.maxHp,29);
assert.equal(next.forgeCasting,'INT · Spell save DC 15 · Spell attack +7');
assert.deepEqual(next.saves,['STR','DEX']);
assert.deepEqual(effectiveBuild({...old,saves:['WIS']}).saves,['WIS']);
assert.equal(progression(customRules.replace('Strength and Dexterity','STR or DEX'),6).saves,null);
assert.equal(progression('Hit die: d10',1).die,null);
assert.equal(old.features.length,0);
console.log('Pinned Forge character progression passed');
