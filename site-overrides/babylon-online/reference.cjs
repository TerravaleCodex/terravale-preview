// Recover the reviewed directory and readers from the checksum-pinned release.
// Execute the source catalogue at build time. Export public rules only.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const out=path.resolve(process.argv[2]),root=path.dirname(out);
const file=name=>path.join(root,'js/core/'+name+'.js');
const source=name=>fs.readFileSync(file(name),'utf8');
global.window={};
for(const name of ['class-source-text','spell-catalogue','feat-definitions','tv5e-authored-class-data','tv5e-core-classes','srd-level-tables','srd-subclass-features','srd-class-mechanics','srd-class-choices','class-definitions','content-catalogue'])require(file(name));
const entries=window.LivingCodexCatalogue.entries.filter(r=>r.visibility==='public'&&['class','feat','ancestry'].includes(r.type));
const classes=entries.filter(r=>r.type==='class');
const spells=window.LivingCodexSpellCatalogue;
const lists={'2014':spells.list('2014'),'2024':spells.list('2024'),tv5e:spells.oracleReferences()};
for(const c of classes){
 for(const p of c.class_data.paths){
  entries.push({type:'subclass',name:p.name,id:c.id+'::'+p.id,parent_class_id:c.id,parent_class_name:c.name,
   edition:c.edition,description:p.description||'',path:p});
 }
}
assert.equal(classes.length,56);assert.equal(new Set(entries.map(r=>r.id)).size,entries.length);
assert.equal(lists['2014'].length+lists['2024'].length,658);
const data={entries,lists};
const browser=source('codex-browser')
 .replace('const peers=list.filter', "remember({href:url(item),name:item.name,detail:label+' · '+title(item.edition)});const peers=list.filter")
 .replace(/^const shelves=.*/m,"const shelves={all:['Everything','globe'],class:['Classes','book'],subclass:['Subclasses','scroll'],ancestry:['Ancestries','runes'],feat:['Feats','star'],spells:['Spells','runes']};")
 .replace(",custom:'Custom'","")
 .replace(/^  const save=item.*/m,"  const save='';")
 .replace(/\$\{k==='spells'\?'<a href=.*?<\/aside>/,"</aside>")
 .replace("if(advanced)body+=api.library();","if(advanced)body+='<p>Select Spells to use the filters.</p>';")
 .replace("const local=ctx.getPublicEntries().filter(r=>r.type==='spell'&&r.visibility==='public'&&r.spell_data);","const local=[];");
const spell=source('spell-ui').split('\n').filter(s=>s.startsWith('const levelText=')||s.startsWith('function detail(')).join('\n');
const text=source('spell-ui').split('function rulesText(value){')[1].split('\n}')[0];
const ui=fs.readFileSync('reference-ui.txt','utf8')
 .replace('/*DATA*/',()=>JSON.stringify(data))
 .replace('/*CLASS*/',()=>source('class-reader'))
 .replace('/*SPELL*/',()=> 'function rulesText(value){'+text+'\n}\n'+spell)
 .replace('/*BROWSER*/',()=>browser);
assert(!/TerravaleOfflineDatabase|babylonStorage|localStorage|Advanced spell browser/.test(ui));
fs.writeFileSync(out+'/reference.js',ui);
const styles=['v56-reader','codex-browser'].map(n=>fs.readFileSync(path.join(root,'css/core',n+'.css'),'utf8')).join('\n');
fs.appendFileSync(out+'/online.css','\n'+styles+'\n'+fs.readFileSync('reference.css','utf8'));
console.log('Reference build:',entries.length,'public records and',Object.values(lists).flat().length,'spells');
