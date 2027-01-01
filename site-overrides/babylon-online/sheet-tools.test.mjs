import {strict as assert} from 'node:assert';
import {checks,health,roll} from './sheet-tools.mjs';
const b={level:5,skills:['Stealth','Perception'],saves:['DEX'],scores:[9,16,12,10,15,8]};
const stats=checks(b);
assert.equal(stats[0].mod,-1);
assert.equal(stats[1].save,6);
assert.equal(stats[4].save,2);
assert.equal(stats[1].skills[2].bonus,6);
assert.equal(stats[4].skills[3].bonus,5);
assert.equal(stats.flatMap(a=>a.skills).length,18);
assert.equal(checks({...b,saves:undefined})[1].save,null);
assert.equal(checks({...b,level:17})[1].save,9);
for(const [mode,total] of [['Normal',-1],['Advantage',18],['Disadvantage',-1]]){
 const rng=[0,.999];
 assert.equal(roll(-2,mode,()=>rng.shift()).total,total);
}
assert.deepEqual(health({hp:18,temp:7,maxHp:20}),{value:20,label:'18 / 20 HP · +7 temp',colour:'#6bb9ff'});
assert.equal(health({hp:20,temp:20,maxHp:20}).colour,'#b889ff');
assert.equal(health({hp:0,maxHp:20}).value,0);
assert.equal(new Set([2,8,14,18,24,40].map(n=>health({hp:0,temp:n,maxHp:20}).colour)).size,6);
console.log('Sheet checks passed');
// Exercise the same check buttons as the character, demo and session views.
import {checkPanel,vitalBar} from './sheet-tools.mjs';
function node(tag,text,cls){
 return {tag,textContent:text,className:cls,children:[],style:{setProperty(k,v){this[k]=v}},
  append(...args){this.children.push(...args)},setAttribute(k,v){this[k]=v}};
}
function button(label,onclick){return {...node('button',label),onclick}}
globalThis.Option=class {constructor(label,value){this.label=label;this.value=value}};
const [tools,grid]=checkPanel(node,button,b).children;
assert.equal(grid.children.length,6);
const stealth=grid.children[1].children.at(-1);
assert.equal(stealth['aria-label'],'Roll Stealth +6');
tools.children[1].value='Advantage';
stealth.onclick();
assert.match(tools.children[2].textContent,/Stealth · \[\d+, \d+\] → \d+ \+6 = \d+/);
assert.equal(checkPanel(node,button,{...b,saves:null}).children[1].children[2].children.length,1);
const meter=vitalBar(node,{hp:8,maxHp:20,temp:5}).children[1];
assert.equal(meter.value,13);
assert.equal(meter['aria-valuetext'],'8 / 20 HP · +5 temp');
console.log('Roll controls and meter passed');

import {formula} from './equipment.mjs';
assert.deepEqual(formula('12d100 - 30'),[12,100,-30]);
assert.deepEqual(formula('1d20+4'),[1,20,4]);
for(const invalid of ['13d4','1d5','0d6','2d6+31','2d6 + foo','1d20-31'])assert.equal(formula(invalid),null);
console.log('Item roll limits passed');
