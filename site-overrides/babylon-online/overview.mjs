export function drawOverview({el,node,button,listing,highlighted,room,recent,heroes,reviews,inbox,select,demo}){
 const view=el('onlineOverview'),rows=listing.filter(c=>c.role!=='invited');
 const table=rows.find(c=>c.id===highlighted)||(highlighted==='demo'?null:rows[0]);
 const grid=node('div',null,'overviewGrid'),left=node('div'),hero=node('div',null,'hero'),
  side=node('div'),summary=node('article'),roster=node('article'),actions=node('div',null,'controls'),shortcuts=node('div',null,'controls shortcuts');
 const picker=node('select');picker.setAttribute('aria-label','Switch online campaign');
 for(const c of rows)picker.append(new Option(c.name,c.id));
 picker.append(new Option('The Wayfarers’ Table · Demo','demo'));
 picker.value=table?.id||'demo';
 picker.onchange=()=>select(picker.value);
 const members=table?table.members.filter(m=>m.joined):room.characters;
 const dm=table?table.role==='dm':room.dm;
 hero.append(node('small',(table?'Active campaign':'Demo campaign')+'   /   '+(table?.rules||'Tv5e')),
  node('h2',table?.name||'The Wayfarers’ Table · Demo'),
  node('p',(dm?'Dungeon Master':'Player')+'  ·  '+members.length+(table?' joined players':' on the roster')));
 actions.append(button('Enter room',()=>table?heroes.enter(table):demo('session'),'primary'),
  button(table?'Campaign rules':'Character sheets',()=>table?reviews.open(table):demo('sheet')));
 hero.append(actions);
 shortcuts.append(button('My characters',()=>el('archive').click()),button('Friends',()=>inbox.open('Friends')),
  button('Notifications',()=>inbox.open()),button('New campaign',()=>{
   el('newTable').open=true;el('newName').focus();el('newTable').scrollIntoView({block:'center'});
  }));
 const role=dm?'Dungeon Master':'Player';
 summary.append(node('small',role+' · '+(table?'Campaign':'Demo')),
  node('h3',dm?'The table is yours to shape.':'Your place at the table'),
  node('p',table?'DM · '+table.dm+' · '+table.rules:'The Wayfarers’ Table · Demo'),
  node('p',table?members.length+' joined · '+(table.members.length-members.length)+' invited':members.length+' in the campaign roster'));
 const links=node('div',null,'controls');
 links.append(button(table?'Campaign characters':'Character sheets',()=>table?heroes.open(table):demo('sheet'),'primary'),
  button('Session Room',()=>table?heroes.enter(table):demo('session')));
 summary.append(links);
 roster.append(node('small','Your table'),node('h3','At a glance'));
 function row(parent,name,detail,open){
  const line=open?button('',open):node('div');
  line.className='overviewRow';
  const label=node('div');
  label.append(node('strong',name),node('span',detail));
  line.append(node('b',Array.from(name)[0]||'·'),label);
  if(open)line.append(node('i','›'));
  parent.append(line);
 }
 for(const m of members){
  if(table)row(roster,m.name,m.tvuid);
  else row(roster,m.name,m.job+' · Level '+m.level,()=>demo('sheet',m.id));
 }
 if(!members.length)roster.append(node('p','No players have joined yet.'));
 const activity=node('article');
 activity.append(node('small','Your recent activity'),node('h3','Recently explored'));
 for(const item of recent)row(activity,item.name,item.detail,()=>{location.hash=item.href});
 if(!recent.length)activity.append(node('p','Rules you open during this visit will appear here.'),button('Browse Codex',()=>el('openRules').click(),'primary'));
 side.append(summary,roster);
 left.append(hero,shortcuts,activity);grid.append(left,side);
 const label=node('label','Switch campaign','campaignPicker');label.append(picker);
 view.replaceChildren(...(rows.length?[label]:[]),grid);
}
