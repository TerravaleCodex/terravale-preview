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
