export function castingSettings({node,button,setting,dm,save}){
 const card=node('article',null,'castingSettings');
 const baseline=setting.rules==='Tv5e'?'Spell points':'Spell slots';
 const choices=[['default','Ruleset default',setting.rules+' · '+baseline],['slots','Spell slots','Spend one slot at the casting level.'],['points','Spell points','Spend points from a shared pool.']];
 const current=setting.mode==='default'?baseline:choices.find(([id])=>id===setting.mode)?.[1];
 card.append(node('small','Campaign rules · Spellcasting'),node('h3','Spellcasting system'),node('strong',current));
 if(dm){
  const form=node('form'),grid=node('div'),submit=node('button','Save spellcasting rules','primary');
  grid.setAttribute('role','radiogroup');grid.setAttribute('aria-label','Spellcasting system');
  submit.disabled=true;
  for(const [id,title,description] of choices){
   const label=node('label'),radio=node('input'),text=node('span');
   Object.assign(radio,{type:'radio',name:'casting',value:id,checked:setting.mode===id});
   radio.onchange=()=>{submit.disabled=id===setting.mode};
   text.append(node('strong',title),node('span',description));
   label.append(radio,text);grid.append(label);
  }
  form.append(grid,submit);
  form.onsubmit=e=>{
   e.preventDefault();
   const mode=form.elements.casting.value;
   if(mode&&mode!==setting.mode)save({cmd:'casting',mode,stamp:setting.stamp});
  };
  card.append(form);
 }
 card.append(node('p','Pact Magic stays separate. Characters who have spent resources switch when they next restore them.'));
 return card;
}
