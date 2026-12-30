// A snapshot is fixed while the player reads it or slides across days.
// Refreshing only reads the world. Labels never come from HTML in a save.
(function(root){
'use strict';
const $=id=>document.getElementById(id);
const day=t=>1+Math.floor(t/120);
function node(tag,cls,text){
 const n=document.createElement(tag);if(cls)n.className=cls;
 if(text!==undefined)n.textContent=text;return n;
}
const views={
 stock:[['food','Еда','#86ebc2'],['water','Вода','#82c8ff']],
 people:[['people','Жители','#86ebc2']],
 work:[['fruit','Урожай','#86ebc2'],['bread','Хлеб','#ffd18c']]
};
const caption={
 stock:'Порции в тайнике и общем запасе на момент наблюдения.',
 people:'На поляне и у аванпостов, включая основателей.',
 work:'Собранные плоды и выпеченный хлеб между соседними отметками.'
};
const causes={'no-progress':'Несколько попыток не дали результата',timeout:'Закончилось время на этап',
 needs:'Потребовались еда, вода или отдых',unavailable:'Не удалось приступить к работе'};
function decision(e){
 const row=node('article','dayDecision '+e.kind),title={retry:'Повторная попытка',abandon:'План отложен',open:'Пауза в работе',resume:'Этап завершён'}[e.kind];
 const cause=e.wait&&root.GenesisLifePlans.waits[e.wait];
 const detail=e.kind==='resume'?'После повторной попытки житель закончил этот этап.':
   e.kind==='open'?'Без продвижения с '+day(e.since)+'-го дня.'+(cause?' Сейчас — «'+cause+'».':' Причина пока неизвестна.'):
   e.reason==='needs'?causes.needs+'.':cause?'При последней проверке — «'+cause+'».':causes[e.reason]+'.';
 row.append(node('small','', 'День '+day(e.tick)+' · '+e.actor+' · '+title),
   node('b','',root.GenesisLifePlans.goals[e.goal].stages[e.stage].label),node('span','',detail));
 return row;
}
function attach(open){
 let range=10,view='stock',snapshot,rows,index,events,filter='open';
 const sheet=$('yearSheet'),chooser=$('yearMetric'),slider=$('yearSlider');
 const group=(attr,value)=>sheet.querySelectorAll('['+attr+']').forEach(b=>b.setAttribute('aria-pressed',String(b.getAttribute(attr)===String(value))));
 function plot(){
  const svg=$('yearChart'),lines=views[view],plotRows=rows;
  svg.replaceChildren();
  const make=(type,attrs)=>{
   const el=document.createElementNS('http://www.w3.org/2000/svg',type);
   for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value);
   svg.append(el);return el;
  };
  const peak=Math.max(1,...plotRows.flatMap(p=>lines.map(([k])=>p[k])));
  const x=i=>plotRows.length<2?150:7+286*i/(plotRows.length-1);
  const y=n=>89-n*77/peak;
  for(const h of [12,50.5,89])make('path',{d:'M7 '+h+' H293',stroke:'#335053','stroke-dasharray':h===89?'0':'3 4'});
  for(const [key,,color] of lines){
   if(plotRows.length>1){
    const d=plotRows.map((p,i)=>(i?'L':'M')+x(i)+' '+y(p[key])).join(' ');
    make('path',{d:d+' L293 89 L7 89Z',fill:color,opacity:.06});
    make('path',{d,fill:'none',stroke:color,'stroke-width':2.2,'stroke-linejoin':'round','stroke-linecap':'round'});
   }
  }
  make('line',{x1:x(index),x2:x(index),y1:5,y2:95,stroke:'#a1bbb9',opacity:.65});
  const label=$('yearLegend'),sample=plotRows[index];label.replaceChildren();
  for(const [k,title,color] of lines){
   make('circle',{cx:x(index),cy:y(sample[k]),r:4.1,fill:color,stroke:'#102026','stroke-width':1.8});
   const b=node('b','',title+' · '+sample[k]);b.style.color=color;label.append(b);
  }
  const stamp='День '+day(sample.tick)+(sample.tick%120?(sample.tick===snapshot.now.tick?' · сейчас':' · старт'):'');
  $('yearStamp').textContent=stamp;
  slider.setAttribute('aria-valuetext',stamp+' · '+label.innerText);
  $('yearAxis').textContent=plotRows.length===1?'Начало наблюдений':'Дни '+day(plotRows[0].tick)+'–'+day(plotRows.at(-1).tick);
 }
 function chart(){
  rows=snapshot.days;
  if(view==='work')rows=rows.slice(1).map((d,i)=>({tick:d.tick,fruit:d.fruit-rows[i].fruit,bread:d.bread-rows[i].bread}));
  const empty=!rows.length;
  if(empty)rows=[{tick:snapshot.now.tick,fruit:0,bread:0}];
  index=rows.length-1;slider.max=index;slider.value=index;slider.disabled=index===0;
  $('yearCaption').textContent=empty?'Для сравнения нужен хотя бы один полный день.':caption[view];
  plot();
 }
 function list(){
  group('data-delay',filter);
  events=filter==='open'?snapshot.waits:snapshot.events;
  const box=$('yearEvents');box.replaceChildren();
  for(const e of events)box.append(decision(e));
  $('yearHint').textContent=filter==='open'?(events.length?'Этапы без продвижения от двух игровых дней.':'Нет активных этапов с задержкой от двух дней.'):
   events.length?'Последние попытки и результаты за выбранный период. Сохраняются 48 последних записей.':'За это время не было повторных попыток или отложенных планов.';
 }
 function refresh(){
  snapshot=root.GenesisContinuity.report(s,range);
  group('data-window',range);
  const {first,now,totals:t}=snapshot;
  const full=Math.floor((now.tick-first.tick)/120);
  $('yearPeriod').textContent=first.tick===now.tick?'Начало наблюдений':'С '+day(first.tick)+'-го дня до '+day(now.tick)+'-го';
  $('yearScope').textContent=now.tick-snapshot.since<range*120?'Наблюдения начались на '+day(snapshot.since)+'-й день. Показана доступная часть периода.':'';
  $('yearScope').hidden=!$('yearScope').textContent;
  const totals=$('yearTotals');totals.replaceChildren();
  for(const [k,label] of [['born','Родились'],['died','Ушли из жизни'],['fruit','Собрано плодов'],['bread','Испечено хлеба'],['cooked','Блюда'],['trades','Обмены'],['lessons','Уроки от старших'],['used','Первое применение'],['completed','Завершённые планы'],['moved','Доставки грузов']]){
   const cell=node('div');cell.append(node('span','',label),node('b','',t[k]));totals.append(cell);
  }
  const recover=$('yearRecovery'),box=$('yearRepairs'),log=s.life.healthcheck?.log||[];
  const work={exchange:'Обмен',materialRoutes:'Доставка сырья',workshopRoutes:'Путь в мастерскую',
   chainRoutes:'Доставка заготовок',materials:'Обработка сырья',workshopEvolution:'Мастерская',
   chains:'Производство',logistics:'Доставка',territories:'Аванпост',regional:'Поездка',governance:'Решение совета'};
  const why={expired:'Истёк срок задачи','missing-ref':'Предмет больше недоступен',
   'dead-owner':'Житель ушёл из жизни','missing-destination':'Место назначения недоступно'};
  const fixed=log.filter(e=>e.recovered);
  recover.hidden=!fixed.length;box.replaceChildren();
  for(const e of fixed){
   const row=node('article','dayDecision');
   const owner=/^(?:[AB]|C[1-9][0-9]{0,5})$/.test(e.owner)?' · '+e.owner:'';
   row.append(node('small','','День '+day(e.tick)+owner),
    node('b','',Object.hasOwn(work,e.module)?work[e.module]:'Поручение'),
    node('span','',Object.hasOwn(why,e.reason)?why[e.reason]:'Не удалось продолжить работу'));
   box.append(row);
  }
  const n=now.people;
  $('yearPopulation').textContent=n+(n===1?' житель':n<=4?' жителя':' жителей');
  $('yearActivity').textContent=full<1?'Идёт первый день наблюдений.':t.completed||t.fruit||t.bread||t.cooked||t.moved||t.trades?
    'Поездки между районами за период · '+t.trips:'За период нет новых урожаев, блюд, выпечки, доставок, обменов или завершённых планов.';
  $('yearNow').textContent='Сейчас · '+snapshot.waits.length;
  $('yearPast').textContent='История · '+snapshot.events.length;
  list();chart();
 }
 $('yearEntry').onclick=()=>{
  range=10;view='stock';chooser.value=view;filter='open';$('yearRecovery').open=false;open('year','Жизнь мира');refresh();
 };
 $('yearUpdate').onclick=refresh;
 for(const b of sheet.querySelectorAll('[data-window]'))b.onclick=()=>{range=Number(b.dataset.window);refresh()};
 for(const b of sheet.querySelectorAll('[data-delay]'))b.onclick=()=>{filter=b.dataset.delay;list()};
 chooser.onchange=()=>{view=chooser.value;chart()};
 slider.oninput=()=>{index=Number(slider.value);plot()};
 $('yearChart').onclick=e=>{
  const r=e.currentTarget.getBoundingClientRect();
  index=Math.max(0,Math.min(rows.length-1,Math.round(((e.clientX-r.left)/r.width*300-7)/286*(rows.length-1))));
  slider.value=index;plot();
 };
 return function journal(){
  const h=s.life?.continuity;$('yearEntry').hidden=!h;
  if(!h)return;
  const label=$('yearPreview'),p=s.life.population,n=(s.life.origin?.joined===null?1:2)+(p?.members.length||0);
  const waits=(p?.members||[]).filter(c=>s.tick-p.lifeplans?.people[c.id]?.plan?.lastProgress>=240).length;
  label.textContent='День '+day(s.tick)+' · '+n+(n===1?' житель':n<=4?' жителя':' жителей')+' · '+(waits?'Задержки · '+waits:'Запасы и работа');
 };
}
root.GenesisYearbook={attach};
})(globalThis);
