// Read-only social atlas. The map follows live positions; history uses saved evidence.
window.GenesisMemory=(()=>{
 'use strict';
 const L=window.GenesisLegacy,D=window.GenesisDiscoveries;
 const day=t=>'День '+(1+Math.floor(t/120));
 const title={hauling:'Доставка запасов',research:'Исследования',cooking:'Кулинария',gardening:'Садоводство',crafting:'Ремесло',building:'Строительство',apple:'Тушёное яблоко'};
 const work={hauling:'доставил груз',research:'завершил опыт',cooking:'приготовил еду',gardening:'поработал в саду',crafting:'выполнил работу в мастерской',building:'завершил строительную работу',apple:'приготовил яблоко без наставника'};
 const subtitle={map:'Карта',learn:'Навыки',history:'Хроника'};
 const colors=['#8cebc1','#ffbd82','#b5bcff','#7fd9fa'];
 const society=w=>w.life.origin||w.life.community;
 const place=x=>x==='camp'?'Лагерь':'Аванпост '+x.slice(1);
 const listPeople=(w,ids)=>ids.map(id=>id==='A'?w.name||'A':id==='B'?w.peer.name||'B':id).join(' · ');
 const roster=w=>[['A',w],['B',w.peer],...w.life.population.members.map(c=>[c.id,c])];
 function node(tag,str,cls){
  const e=document.createElement(tag);
  if(str!=null)e.textContent=str;
  if(cls)e.className=cls;
  return e;
 }
 function button(text,fn,cls){
  const b=node('button',text,cls);b.type='button';b.onclick=fn;return b;
 }
 function selector(label,values,current,onchange){
  const n=node('select');n.setAttribute('aria-label',label);
  for(const [id,caption] of values){const x=node('option',caption);x.value=id;n.append(x)}
  n.value=current;n.onchange=()=>onchange(n.value);return n;
 }
 const hue=(w,g)=>colors[society(w).groups.findIndex(k=>k.id===g)]||'#dde6ea';
 const chain=x=>[x.steps[0].from,...x.steps.map(e=>e.to)].join(' → ');
 function pinMap(canvas,w,mini=false){
  const c=canvas.getContext('2d'),p=w.life.population,groups=society(w).groups;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  c.save();c.scale(canvas.width/360,canvas.height/280);
  const field=c.createLinearGradient(0,0,345,280);field.addColorStop(0,'#123a39');field.addColorStop(1,'#11252e');
  c.fillStyle=field;c.fillRect(0,0,360,280);
  const dot=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()};
  function line(a,b,color,width=1){
   c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();
  }
  for(let j=0;j<7;j++){
   c.lineWidth=1.2;c.beginPath();c.ellipse(15,256,100+18*j,42+15*j,-.45,0,2*Math.PI);c.strokeStyle='#30524f77';c.stroke();
   c.beginPath();c.ellipse(299,3,63+27*j,35+12*j,.35,0,2*Math.PI);c.stroke();
  }
  for(let i=0;i<116;i++)dot((41*i+13)%359,((i*107)%181*(i+31))%277,.8,'#7ec9a532');
  const camp=w.life.camp;
  for(const h of p.territories.outposts){
   c.setLineDash([2,5]);line(camp,h,'#9cb9ab69',1.6);c.setLineDash([]);
   dot(h.x,h.y,10,'#263832');c.fillStyle='#dfbb7c';
   c.fillRect(h.x-4,h.y-1,8,7);
   c.beginPath();c.moveTo(h.x-7,h.y);c.lineTo(h.x,h.y-7);c.lineTo(h.x+7,h.y);c.fill();
  }
  dot(camp.x,camp.y,12,'#1d2d26');dot(camp.x,camp.y,7,'#f4df9b');dot(camp.x,camp.y,3,'#d38057');
  const points=roster(w).map(([id,r])=>({id,x:r.x,y:r.y,group:L.where(w,id)}));
  const center=Object.fromEntries(groups.map(g=>{
   const all=points.filter(a=>a.group===g.id);
   return [g.id,{x:all.reduce((s,a)=>s+a.x,0)/all.length,y:all.reduce((s,a)=>s+a.y,0)/all.length}];
  }));
  for(const a of points)if(a.group){
   const b=center[a.group];line(a,b,hue(w,a.group)+'68',mini?5:1.8);
   dot(a.x,a.y,mini?30:21,hue(w,a.group)+'14');
  }
  for(const p of w.life.pacts.links){
   const a=center[p.left],b=center[p.right];if(!a||!b)continue;
   c.setLineDash(mini?[14,10]:[6,4]);line(a,b,'#ffdb8d',mini?7:3);c.setLineDash([]);
   for(const q of [a,b]){dot(q.x,q.y,5,'#ffdb8d');dot(q.x,q.y,2.7,'#282d2b')}
  }
  // Move labels away from clusters. The thin leader still reaches the exact position.
  const used=[];
  function label(t,a,col,r,station=false){
   const pad=station?28:15;
   let x=clamp(a.x,pad,360-pad),y=clamp(a.y,15,265);
   for(let i=0;i<64;i++){
    const angle=i*2.4,rad=Math.sqrt(i)*13;
    x=clamp(a.x+rad*Math.cos(angle),pad,360-pad);y=clamp(a.y+rad*Math.sin(angle),15,265);
    if(used.every(u=>Math.abs(u.x-x)>=pad+u.pad+3||Math.abs(u.y-y)>31))break;
   }
   used.push({x,y,pad});
   if(Math.hypot(x-a.x,y-a.y)>r){line(a,{x,y},col,1.3);dot(a.x,a.y,3,col)}
   c.font='bold '+(station?12:t.length>2?11:14)+'px sans-serif';
   c.textAlign='center';c.textBaseline='middle';
   if(station){
    c.strokeStyle='#112a2c';c.lineWidth=4;c.strokeText(t,x,y);c.fillStyle=col;
   }else{
    const half=Math.max(r,Math.min(32,c.measureText(t).width/2+4));
    c.fillStyle='#0b1a20';c.beginPath();c.ellipse(x,y,half+2,r+2,0,0,Math.PI*2);c.fill();
    c.fillStyle=col;c.beginPath();c.ellipse(x,y,half,r,0,0,Math.PI*2);c.fill();c.fillStyle='#132425';
   }
   c.fillText(t,x,y+.6);
  }
  for(const a of points){
   if(mini){dot(a.x,a.y,17,'#11252e');dot(a.x,a.y,13,hue(w,a.group))}
   else label(a.id,a,hue(w,a.group),13);
  }
  if(!mini){
   for(const h of [camp,...p.territories.outposts]){
    label(h===camp?'Лагерь':h.id,{x:h.x,y:h.y+(h.y>248?-20:20)},'#f4df9b',10,true);
   }
  }
  c.restore();
 }
 function mapBody(w,box,show){
  const map=node('canvas');map.width=720;map.height=560;map.id='socialMap';
  map.setAttribute('role','img');map.setAttribute('aria-label','Текущее положение жителей и связи групп');
  box.append(map);pinMap(map,w);
  const key=node('div',null,'mapGuide');
  key.append(node('span','●  Жители'),node('span','—  Группа'),node('span','┄  Союз'));box.append(key);
  const v=w.life;
  for(const p of v.pacts.links)box.append(node('div',p.left+'  ↔  '+p.right+'   ·   Союз с '+(1+Math.floor(p.since/120))+'-го дня','atlasAlliance'));
  for(const g of society(w).groups){
   const item=button('',()=>show('history',g.id),'atlasGroup'),id=node('b',g.id);
   id.style.color=hue(w,g.id);
   const middle=node('span');middle.append(node('b',g.members.join(' · ')),node('small',day(g.formed)+' · История группы'));
   item.append(id,middle,node('span','›'));box.append(item);
  }
  const solo=roster(w).filter(([id])=>!L.where(w,id)).map(([id])=>id);
  if(solo.length)box.append(node('p','Вне групп · '+solo.join(', '),'muted'));
  for(const post of v.population.territories.outposts){
   const local=v.population.members.filter(c=>L.home(w,c.id)===post.id);
   if(local.length)box.append(node('p',place(post.id)+' ('+post.id+') · '+local.map(c=>c.id).join(', '),'atlasResidents'));
  }
 }
 function learnBody(w,box,selected,select){
  const courses=L.stories(w);
  if(!courses.length){
   box.append(node('h3','Первые уроки впереди'),node('p','Когда младший житель увидит работу опытного соседа, здесь появятся их имена. Позже можно будет узнать, кто повторил приём и передал его дальше.','muted'));return;
  }
  const key=x=>x.skill+'-'+x.steps.at(-1).to;
  const x=courses.find(x=>key(x)===selected)||courses[0];
  box.append(selector('Выбрать историю обучения',courses.map(q=>[key(q),title[q.skill]+' · '+chain(q)]),key(x),select));
  const panel=node('section',null,'storyHero');
  panel.append(node('small',x.continues?'ДЕЛО ПРОДОЛЖАЕТСЯ':x.steps.length>1?'СМЕНА ПОКОЛЕНИЙ':'ОТ МАСТЕРА К УЧЕНИКУ','storyCaption'),
    node('h3',chain(x)),node('p',title[x.skill]));
  box.append(panel);
  const line=node('div',null,'mentors');
  function actor(id,g){
   const row=node('div',null,'mentorRow'),body=node('div');
   body.append(node('b',listPeople(w,[id])+' · '+(g?'Поколение '+g:'Основатель')));
   row.append(node('span',id,'mentorAvatar'),body);line.append(row);return body;
  }
  const head=x.steps[0],master=actor(head.from,head.older);
  master.append(node('small',head.source==='book'?'Один из авторов семейной книги':'Показал приём младшему жителю'));
  for(const e of x.steps){
   const body=actor(e.to,e.younger);
   body.append(node('p',day(e.at)+' · '+(e.source==='book'?'Взял рецепт из семейной книги':'Учился у '+e.from)+(e.group?' · '+e.group:'')));
   if(e.used!==null)body.append(node('p',day(e.used)+' · '+e.to+' '+work[e.skill],'usedSkill'));
   else body.append(node('small','Самостоятельная работа пока не зафиксирована'));
   if(e.left!==null)body.append(node('small',day(e.left)+' · Наставник '+e.from+' ушёл из жизни'));
   if(e.again!==null)body.append(node('p',day(e.again)+' · '+e.to+' продолжил дело после ухода '+e.from,'nextMaster'));
  }
  box.append(line);
 }
 const kinds={
  groups:['observed','formed','split','merge','join','leave','dissolved','pact','end','trade','birth','death'],
  choice:['plan','complete','truce','alliance','share','yield','quarrel','victory','capture','release','escape','return','withdraw'],
  move:['move','post'],find:['discovery']
 };
 const labels={observed:'Состав при переносе мира',formed:'Возникла группа',split:'Группа разделилась',merge:'Группы объединились',
  join:'Вступление в группу',leave:'Уход из группы',dissolved:'Группа распалась',birth:'Рождение',death:'Уход из жизни',
  plan:'Новая цель',complete:'Цель достигнута',move:'Переезд',post:'Основан аванпост',pact:'Заключён союз',trade:'Обмен запасами',
  end:'Союз распался',truce:'Примирение',alliance:'Решили объединиться',share:'Разделили порцию',yield:'Уступил дорогу',quarrel:'Ссора',
  victory:'Исход поединка',capture:'Временный плен',release:'Освобождение',escape:'Побег',return:'Добровольное возвращение',withdraw:'Отступление'};
 const reasons={conflict:'после ссоры',links:'связи ослабли',quiet:'обмен прекратился',apart:'состав изменился',cooperation:'совместная работа',trust:'доверие',away:'долго не виделись',missing:'потеря участника'};
 function report(w,e){
  const people=e.people.join(' · '),reason=reasons[e.reason]?' · '+reasons[e.reason]:'';
  if(e.kind==='discovery'){
   const d=D.find(w,e.key);
   return [D.title(d),listPeople(w,d.by)+(d.parts.length?' — '+d.parts.map(i=>types[i][0]).join(' + '):'')];
  }
  if(e.kind==='move')return ['Переезд · '+people,place(e.from)+' → '+place(e.dest)];
  if(e.kind==='post')return [place(e.dest),people+' основал аванпост'];
  if(e.kind==='plan'||e.kind==='complete')return [labels[e.kind]+' · '+people,window.GenesisLifePlans.goals[e.goal].label];
  if(e.kind==='birth')return [e.people[0]+' · Поколение '+e.g,'Родитель — '+e.people[1]];
  if(e.kind==='death')return [labels.death+' · '+e.people[0],'Поколение '+e.g];
  if(e.kind==='trade')return ['Обмен в лагере',e.people[0]+' принёс еду, '+e.people[1]+' — воду'];
  if(e.kind==='join'||e.kind==='leave')return [labels[e.kind]+' · '+e.member,people+reason];
  if(e.kind==='split'||e.kind==='merge')return [labels[e.kind],(e.groups[1]?e.groups[1]+' → '+e.groups[0]+' · ':'')+people];
  if(e.kind==='victory'&&e.winner)return [labels[e.kind],'Победитель · '+e.winner];
  return [labels[e.kind],people+reason];
 }
 function logBody(w,box,group,topic,choose,give){
  const v=w.life.legacy,controls=node('div',null,'memoryFilters');
  controls.append(selector('История группы',[['','Все группы'],...v.groups.map(x=>[x.id,x.id+(x.ended===null?'':' · архив')])],group,k=>choose(k,topic)),
   selector('Тема событий',[['','Все события'],['groups','Группы'],['choice','Решения'],['move','Переезды'],['find','Открытия']],topic,k=>choose(group,k)));
  box.append(controls);
  const g=v.groups.find(x=>x.id===group);
  if(g){
   const card=node('section',null,'groupRecord');
   card.append(node('b',g.id+' · '+day(g.formed)+(g.ended?' — '+day(g.ended):'')),
    node('p',(g.first===g.formed?'Первый состав':'При переносе')+' · '+g.original.join(', ')),
    node('p',(g.ended?'Последний состав':'Сейчас')+' · '+g.members.join(', ')));box.append(card);
  }
  const rows=v.events.filter(e=>(!topic||kinds[topic].includes(e.kind))&&(!group||e.groups.includes(group)));
  if(topic==='find'&&!group){
   const present=new Set(rows.map(x=>x.key));
   for(const d of w.life.discoveries.entries)if(!present.has(D.key(d)))rows.push({kind:'discovery',tick:d.tick,key:D.key(d),people:d.by,groups:[]});
   rows.sort((a,b)=>b.tick-a.tick);
  }
  if(!rows.length)box.append(node('p','Для этой подборки пока нет записей.','muted'));
  const list=node('div',null,'historyRows');
  for(const e of rows){
   const [what,detail]=report(w,e),line=node('div',null,'historyLine');
   line.dataset.event=e.kind;
   line.append(node('small',[day(e.tick),...e.groups].join(' · ')),node('b',what),node('span',detail));
   if(e.kind==='discovery')line.append(button('Подарить',()=>give(D.find(w,e.key)),'historyGift'));
   list.append(line);
  }
  box.append(list);
 }
 function attach(openSheet,placeGift){
  let active='map',stamp='',thumb='';
  function show(tab,g='',tag='',id=''){
   active=tab;
   const box=$('memoryBody');
   box.replaceChildren();box.dataset.page=active;
   for(const b of $('memoryTabs').children)b.setAttribute('aria-pressed',String(b.dataset.page===active));
   if(tab==='map')mapBody(s,box,show);
   else if(tab==='learn')learnBody(s,box,id,x=>show('learn','','',x));
   else logBody(s,box,g,tag,(g,k)=>show('history',g,k),placeGift);
   $('sheet').scrollTop=0;stamp=signature(s);
  }
  function signature(w){
   const v=w.life.legacy,org=society(w);
   return [v.events[0]?.tick,v.links[0]?.at,v.links.length,v.links.filter(x=>x.used).length,org.groups.map(g=>g.id).join(),w.life.pacts.trades].join('/');
  }
  for(const [k,v] of Object.entries(subtitle)){
   const b=button(v,()=>show(k));b.dataset.page=k;$('memoryTabs').append(b);
  }
  for(const [id,page] of [['memoryCard','map'],['memoryLog','history'],['memoryLearn','learn']]){
   $(id).onclick=()=>{openSheet('memory','Память сообщества');show(page)};
  }
  function render(w){
   const v=w.life?.legacy;if(!v)return;
   const hidden=society(w)?.joined==null;
   for(const id of ['memoryCard','memoryLog','memoryLearn'])$(id).hidden=hidden;
   if(hidden)return;
   if(!$('memoryCard').closest('[data-view]').hidden){
    const text=society(w).groups.map(g=>g.id).join(' · '),links=w.life.pacts.links;
    const action=v.links.find(e=>e.again!==null&&w.tick-e.again<=28)||v.links.find(e=>e.used!==null&&w.tick-e.used<=20)||v.links.find(e=>w.tick-e.at<=20);
    const str=action?(action.again? action.to+' продолжил дело '+action.from:action.used?action.to+' повторил приём '+action.from:action.to+' учится у '+action.from)+' · '+title[action.skill]:(links.length?'Союз '+links[0].left+' и '+links[0].right:text||'Знакомство')+' · '+(v.links.length?'Истории обучения':'Карта жителей');
    if($('memorySub').textContent!==str)$('memorySub').textContent=str;
    if(thumb!==w||w.tick%3===0){pinMap($('mapThumb'),w,true);thumb=w}
   }
   if($('veil').hidden||$('memorySheet').hidden)return;
   if(active==='map'){
    if(stamp!==signature(w))show('map');
    else pinMap($('socialMap'),w);
   }
   // Reading a history is stable even at 8×; reselect the tab for a fresh view.
  }
  return {render};
 }
 return {attach};
})();
