// The catalogue and the trade journal are read-only. The meadow commits gifts.
window.GenesisCollection=(()=>{
 'use strict';
 const api=window.GenesisDiscoveries;
 const day=t=>'День '+(1+Math.floor(t/120));
 const node=(tag,text,style)=>{
  const n=document.createElement(tag);
  if(text!==undefined)n.textContent=text;
  if(style)n.className=style;
  return n;
 };
 const authors=d=>d.by.map((id,i)=>id+(d.skills?' · '+d.skills[i]:'')).join(d.skills?'   /   ':' и ');
 const source=d=>d.parts.map(i=>types[i][0]).join(' + ');
 const chapters={family:'Редкая находка. По книге другие жители могут научиться готовить тушёное яблоко.',spear:'Во время спора житель может взять это копьё.'};
 function paintItem(c,kind,x,y,k){
  c.save();c.translate(x,y);c.scale(k,k);c.lineJoin='round';c.lineCap='round';
  const shape=(s,color,outline,width=1)=>{
   const path=new Path2D(s);
   if(color){c.fillStyle=color;c.fill(path)}
   if(outline){c.lineWidth=width;c.strokeStyle=outline;c.stroke(path)}
  };
  if(kind==='family'){
   c.rotate(-.18);
   shape('M-8 -10 L7 -10 Q9 -10 9 -8 V9 H-6 Q-9 9 -9 6 V-8Z','#844229','#512d23',1.6);
   shape('M8 5 H-6 Q-9 6 -6 8 H8Z','#fff4ce');
   shape('M-5 -9 V4 M-3 -7 H6 V2 H-3Z',null,'#f9c567',.85);
   shape('M1 -6 Q1 -3 5 -3 Q1 -2 1 1 Q1 -2 -2 -3 Q1 -3 1 -6','#fff8ac');
   shape('M2 6 H5 V12 L3 10 L2 12Z','#54ddbd','#1e7164',.65);
  }else if(kind==='spear'){
   shape('M-9 10 L7 -7',null,'#4e3225',3.7);
   shape('M-9 10 L7 -7',null,'#d68a4d',1.8);
   shape('M2 -6 L11 -11 L7 -2 L2 -6Z','#d1eee9','#2b4149',1.4);
   shape('M-1 -4 L4 1 M1 -6 L6 -1',null,'#f8ce84',1.5);
  }
  c.restore();
 }
 function thumb(d){
  const n=node('span',undefined,'designIcon');n.setAttribute('aria-hidden','true');
  const canvas=node('canvas');canvas.width=canvas.height=80;
  const c=canvas.getContext('2d');
  if(d.kind==='family'||d.kind==='spear')paintItem(c,d.kind,40,40,2.65);
  else if(d.parts.length||!window.glade.item(c,['pie','stew'].includes(d.kind)?d.kind:api.type(d),40,40,2.3)){
   n.textContent=api.icon(d);return n;
  }
  n.append(canvas);return n;
 }
 function inventory(w,kind,choose){
  const box=$('designList'),all=w.life.discoveries.entries,count=all.length;
  box.replaceChildren();box.dataset.count=count;
  box.hidden=kind!=='found'&&(kind!=='all'||!count);
  $('foundCount').textContent=count||'';
  if(box.hidden)return;
  const full=kind==='found',top=node('div',undefined,'line');
  if(!full){
   top.append(node('b','Недавние открытия'));
   const more=node('button','Все '+count+' ›');more.onclick=()=>$('foundTab').click();
   top.append(more);box.append(top);
  }else{
   $('pickerHint').textContent=count?'Выбери подарок и коснись поляны. Каждый раз появится новая копия.':'Когда жители что-нибудь изготовят, здесь появится первый подарок.';
   if(!count){
    const empty=node('div',undefined,'designEmpty');
    empty.append(node('b','Подсказка для первой встречи'),node('p','Оставь книгу и сковороду рядом с очагом. Вдвоём жители могут придумать новое блюдо.'));
    box.append(empty);return;
   }
  }
  const rows=node('div',undefined,'designRows');
  for(const d of full?all:all.slice(0,2)){
   const b=node('button',undefined,'designRow'),desc=node('span');
   b.dataset.design=api.key(d);
   if(d.kind==='family')desc.append(node('small','✦  ЛЕГЕНДАРНЫЙ ПОДАРОК','rare'));
   desc.append(node('b',api.title(d)));
   if(d.parts.length)desc.append(node('small',source(d)));
   if(full&&chapters[d.kind])desc.append(node('small',chapters[d.kind]));
   if(full||!d.parts.length)desc.append(node('small',day(d.tick)+'  ·  '+authors(d),'signature'));
   b.append(thumb(d),desc,node('span','＋','plusGift'));b.onclick=()=>choose(d);rows.append(b);
  }
  box.append(rows);
 }
 function inspect(w,box,o){
  const d=o.special&&api.find(w,o.special);
  if(d)box.prepend(node('p',chapters[d.kind]+' '+day(d.tick)+' · '+authors(d),'report'));
 }
 const people=j=>j.left+' и '+j.right;
 const ended={apart:'Изменился состав групп',quiet:'Давно не обменивались',conflict:'Между группами произошла ссора'};
 function caption(w){
  const v=w.life.pacts,notice=$('giftNotice'),card=$('tradeCard'),first=w.life.discoveries.entries[0];
  notice.hidden=!first||w.tick-first.tick>34;
  if(!notice.hidden){
   const label='✦  В подарках · '+api.title(first);
   if(notice.textContent!==label)notice.textContent=label;
  }
  card.hidden=!(v.job||v.log.length||v.links.length||(w.life.origin||w.life.community)?.groups?.length>1);
  if(!card.hidden){
   const t=v.job?v.job.a+' и '+v.job.b+' несут запасы к лагерю':v.links.length?people(v.links[0])+' вместе · обменов '+v.trades:
    v.log[0]?.kind==='end'?ended[v.log[0].why]:'У соседей есть свои запасы';
   if($('tradeDetail').textContent!==t)$('tradeDetail').textContent=t;
  }
 }
 const tint={food:'#ffd087',water:'#85ddec'};
 function trail(c,t){
  if(!t?.path.length)return;
  c.save();c.strokeStyle=c.fillStyle=tint[t.kind];c.lineWidth=2.8;c.lineCap='round';c.lineJoin='round';
  const a=t.path[0],b=t.path.at(-1);
  c.beginPath();c.moveTo(a.x,a.y);for(const p of t.path)c.lineTo(p.x,p.y);c.stroke();
  for(const p of [a,b]){c.beginPath();c.arc(p.x,p.y,5,0,Math.PI*2);c.fill()}
  c.restore();
 }
 function map(w,j){
  const canvas=node('canvas',undefined,'tradeMap');canvas.width=720;canvas.height=560;
  canvas.setAttribute('aria-label','Путь еды от рощи и воды от родника до лагеря');
  const c=canvas.getContext('2d');c.scale(2,2);
  c.fillStyle='#102128';c.fillRect(0,0,360,280);
  c.strokeStyle='#1d343b';c.lineWidth=.6;
  for(let x=20;x<360;x+=40)for(let y=20;y<280;y+=40)c.strokeRect(x-2,y-2,4,4);
  trail(c,j.food);trail(c,j.water);
  for(const [p,name,col] of [[j.food?.path[0]||w.life.grove,'Роща',tint.food],[j.water?.path[0]||w.life.spring,'Родник',tint.water],[w.life.camp,'Лагерь','#9aefc9']]){
   c.fillStyle=col;c.beginPath();c.arc(p.x,p.y,6,0,2*Math.PI);c.fill();
   c.textAlign='center';c.font='bold 16px sans-serif';c.fillText(name,Math.min(322,Math.max(38,p.x)),p.y>32?p.y-13:p.y+25);
  }
  return canvas;
 }
 function report(w){
  const box=$('tradeSheet'),v=w.life.pacts;
  box.replaceChildren();
  const j=v.job||v.log.find(x=>x.kind==='trade');
  box.append(node('p',v.links.length?'Союзники могут готовить вместе и учить соседей.':'Представители двух групп могут обменять еду на воду. Если они доверяют друг другу, появится союз.','muted'));
  for(const link of v.links)box.append(node('div',people(link)+' в союзе · '+day(link.since),'pactLine'));
  if(j){
   const track=node('section',undefined,'tradePath');
   track.append(node('b',(v.job?'Доставка':'Последний обмен')+' · '+people(j)),map(w,j));
   for(const [k,where,a,b] of [['food','Роща',j.a,j.b],['water','Родник',j.b,j.a]]){
    const t=j[k],line=node('div',undefined,'cargoLine');
    line.append(node('b',k==='food'?'Еда':'Вода'),node('span',where+' → '+a+(v.job?(t?' → лагерь':' · за запасами'):' → лагерь → '+b)));
    if(t)line.append(node('small',t.id+'  ·  запас у источника '+t.before+' → '+(t.before-1)));
    track.append(line);
   }
   box.append(track);
  }
  if(v.log.length)box.append(node('h3','История групп'));
  for(const e of v.log){
   const line=node('div',undefined,'tradeEvent');
   const desc=e.kind==='trade'?e.a+' отдал еду ('+e.food.id+'), '+e.b+' — воду ('+e.water.id+')':e.kind==='pact'?'Группы заключили союз':'Союз распался. '+ended[e.why];
   line.append(node('small',day(e.tick)+' · '+people(e)),node('div',desc));box.append(line);
  }
 }
 function paintScene(c,w){
  const j=w.life.pacts?.job,book=api.find(w,'family');
  if(j)for(const t of [j.food,j.water])if(t){
   const mark=w.life.population.exchange.tokens.find(x=>x.id===t.id);
   if(!mark)continue;
   c.save();c.strokeStyle=tint[t.kind];c.lineWidth=1.8;c.beginPath();c.arc(mark.x,mark.y,9,0,2*Math.PI);c.stroke();c.restore();
  }
  if(!book||w.tick-book.tick>12||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const b=w.objects.find(o=>o.special==='family');if(!b)return;
  const t=(w.tick-book.tick)/13;
  c.save();c.fillStyle='#ffde85';c.globalAlpha=1-t;
  for(let i=0;i<9;i++){
   c.save();c.translate(b.x+Math.cos(i*2.4)*(14+t*16),b.y+Math.sin(i*2.4)*(14+t*16)-t*8);
   c.fill(new Path2D('M0 -5 L1 -1 L4 0 L1 1 L0 5 L-1 1 L-4 0 L-1 -1Z'));c.restore();
  }
  c.restore();
 }
 return {inventory,caption,report,paintScene,paintItem,inspect};
})();
