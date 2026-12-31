// Genesis 1100. Draw only observed checkpoints of completed pairs.
// The real settlement is never replaced by either counterfactual.
(function(g){
'use strict';
const F=g.Foundry800,C=g.Crafts900;
const reasons=['Проверка пройдена','Мир опустел','Больше смертей от голода','Пропущено больше пайков','В мире осталось меньше жителей','Устройство ни разу не сработало','Ученики не подтвердили новый приём','Чаще не хватало запаса воды','Чаще не хватало запаса еды'];
const names=['Жители','Вода','Еда','Пропуски пайка','Смерти от голода','Нехватка воды','Нехватка еды','Навык подтверждён','Инструменты'];
const q=id=>panel.querySelector('#'+id);
const fmt=(n,k)=>k===5||k===6?(n/100).toLocaleString('ru-RU',{maximumFractionDigits:2})+'%':n.toLocaleString('ru-RU');
const rate=n=>Number(n).toLocaleString('ru-RU',{maximumFractionDigits:3});
let panel=null,prior=null,selected=null,attempt=0,time=0,stamp=null,seen=null;
function trials(record){
 const list=record?.report?.design?.trials;
 return Array.isArray(list)&&list.length&&list.every(t=>F.traceOK(t))?list:null
}
function log(){return F.records.filter(v=>trials(v))}
function brief(){
 if(F.state.working)return F.status();
 const row=F.records[0],items=trials(row);
 if(!items)return F.state.enabled?'Два мира · прогноз на 120 дней':'Опыты на паузе';
 const t=items.at(-1);
 return row.applied?(t.repairOf?'Чертёж исправлен':'Проверено 120 дней')+' · '+C.names[t.device[4]]:t.cause?reasons[t.cause]:'Чертёж проверен · без сборки'
}
// Two mountain villages on the same river. In each half of the scene
// one illuminated window stands for one resident, in groups of eight.
function view(a,b){
 let scene='';
 for(let i=0;i<2;i++){
  const n=i?b[0]:a[0],sky=i?'#0e545e':'#35345b',glow=i?'#8de2c3':'#dec6fa';
  let homes='';
  for(let j=0;j<Math.ceil(n/8);j++){
   const x=[74,108,40,138,12,58,98][j],y=[63,69,69,83,83,89,91][j];
   homes+='<g transform="translate('+x+' '+y+')"><path fill="#132f3b" d="M0 0h25v17H0Z"/><path fill="'+(i?'#ee9366':'#ad89ca')+'" d="M-3 1L5-9H20L28 1Z"/>';
   for(let k=0;k<8&&8*j+k<n;k++)homes+='<rect x="'+(3+5*(k%4))+'" y="'+(4+6*Math.floor(k/4))+'" width="3" height="4" rx=".7" fill="#ffdf8b"/>';
   homes+='</g>'
  }
  scene+='<g transform="translate('+(i*182)+' 0)"><rect width="178" height="140" rx="14" fill="'+sky+'"/><circle cx="136" cy="37" r="17" fill="'+glow+'"/><path d="M0 70L28 39 50 56 83 22 118 61 153 50 178 64V122H0Z" fill="'+(i?'#337f81':'#655982')+'"/><path d="M68 38L83 22 100 41 83 34 78 40 75 35Z" fill="#fff" opacity=".5"/><path d="M0 56L54 78 118 47 178 73V122H0Z" fill="'+(i?'#205963':'#454469')+'"/><path d="M0 100Q84 116 178 99V124H0Z" fill="'+(i?'#49969b':'#667a9d')+'"/>'+homes+
   '<path stroke="#fff6cf" stroke-opacity=".62" stroke-width="1.7" stroke-linecap="round" d="M15 110h23m6 6h35m27-3h22m11-5h25"/><text x="12" y="21" fill="#fff" font-size="13" font-weight="650">'+(i?'С изменением':'Как было')+'</text><text x="89" y="136" fill="white" text-anchor="middle" font-size="13">'+n+' чел.</text></g>'
 }
 return '<svg class="fScene" viewBox="0 0 360 143" role="img" aria-label="Жителей в двух прогнозах. Было бы '+a[0]+', с изменением '+b[0]+'.">'+scene+'</svg>'
}
function row(a,b,i){
 const sign=b>a?'+':b<a?'−':'';
 const diff=i===5||i===6?rate(Math.abs(b-a)/100)+' п. п.':fmt(Math.abs(b-a),i);
 return '<div class="fRow"><span>'+names[i]+'</span><b>'+fmt(a,i)+'</b><b>'+fmt(b,i)+'</b><em>'+(sign?sign+diff:'=')+'</em></div>'
}
function action(t){
 const r=t.device;
 return '<b>'+C.triggers[r[0]]+'</b> · заряд '+r[2]+' · пауза '+r[3]+' дн.<br>'+r.slice(4).map(k=>C.actions[k]).join(' → ')
}
function choose(v,i){
 selected=v;
 const list=trials(v);attempt=i??list.length-1;
 time=list[attempt].points.length-1;
 stamp=null
}
function update(){
 if(!panel)return;
 const records=log(),live=F.evaluating;
 const stage=live?live.phase+(live.trials?.length?' · проверено '+live.trials.length:''):F.status();
 if(q('fStatus').textContent!==stage)q('fStatus').textContent=stage;
 if(!records.length){
  if(stamp!=='intro'){
   q('fDetail').innerHTML='<div class="fIntro"><h2>Одна карта, два будущих</h2><p>В первой копии остаются прежние правила. Во второй EGO пробует новый чертёж. Каждые 30 дней он сверяет жителей, пайки и запасы. Если людям хуже, опыт останавливается.</p><p>Здесь появится первый отчёт. Можно наблюдать за игрой или дождаться результата на этом экране.</p></div>';
   stamp='intro'
  }
  return
 }
 if(!records.includes(selected)||seen!==records[0]&&selected===seen){choose(records[0])}
 seen=records[0];
 const pos=records.indexOf(selected),group=trials(selected),t=group[attempt],point=t.points[time];
 const key=[records[0].report.seed,pos,attempt,time].join('/');
 if(key===stamp)return;stamp=key;
 const [a,b,uses,cause]=point,last=time===t.points.length-1,applied=selected.applied&&attempt===group.length-1;
 const patch=group.findIndex(x=>x.repairOf===attempt+1);
 const final=last?(cause?'Отклонено':applied?'Применено':'Прошло отбор'):'Проверка продолжается';
 const note=!last?'На этом сроке все условия выполнены. Далее EGO проверил ещё 30 дней.':cause?reasons[cause]+'.':applied?'Все четыре проверки пройдены. Правила вступили в силу без перемотки мира.':'Проверка пройдена. Программа не была применена.';
 const prev=t.repairOf?group[t.repairOf-1]:null;
 q('fDetail').innerHTML='<div class="fPick"><select id="fHistory" aria-label="Опыт">'+records.map((x,j)=>'<option value="'+j+'"'+(pos===j?' selected':'')+'>День '+(x.day+1)+' · опыт '+x.report.seed+'</option>').join('')+'</select><span>Попытка '+(attempt+1)+' / '+group.length+'</span></div>'+
  '<div class="fTries" role="group" aria-label="Попытки">'+group.map((x,j)=>'<button data-attempt="'+j+'" aria-pressed="'+(attempt===j)+'" aria-label="Попытка '+(j+1)+(x.repairOf?', исправление':'')+'">'+(j+1)+' '+(x.passed?'✓':'×')+'</button>').join('')+'</div>'+
  '<h2>'+(t.repairOf?'Исправление · ':'')+C.title(t.device)+'</h2>'+
  '<div class="fWhen" role="group" aria-label="Дни прогноза">'+[30,60,90,120].map((d,j)=>'<button data-time="'+j+'" aria-pressed="'+(j===time)+'"'+(j>=t.points.length?' disabled':'')+'>+'+d+' дн.</button>').join('')+'</div>'+
  view(a,b)+'<section class="fResult'+(cause?' fReject':'')+'"><b>'+final+' · +'+((time+1)*30)+' дн.</b><p>'+note+'</p>'+
  (last&&patch>=0?'<button data-attempt="'+patch+'">Что исправил EGO →</button>':'')+'</section>'+
  '<div class="fRow fHead"><span>Прогноз</span><span>Было</span><span>Стало</span><span>Разница</span></div>'+
  [0,1,2,5,6,3,4,7,8].map(i=>row(a[i],b[i],i)).join('')+
  '<p>За это время устройство сработало '+uses+' раз. Каждое светящееся окно обозначает одного жителя.</p>'+
  '<details><summary>Как считаются запасы</summary><p>Вода включает цистерны, готовый ужин покрывает и еду, и питьё. Каждый вечер EGO считает, скольким жителям не хватило бы местного запаса ещё на один ужин. Нехватка — доля таких случаев за все дни прогноза. Рост более чем на 1 процентный пункт останавливает опыт.</p><p>В двух копиях проверяется весь набор правил. Реальные подарки и следующие изобретения могут изменить будущее.</p></details>'+
  '<h2>Как менялся чертёж</h2>'+(prev?'<div class="fPlan"><small>Попытка '+t.repairOf+' · '+reasons[prev.cause]+'</small>'+action(prev)+'<button data-attempt="'+(t.repairOf-1)+'">Сравнить с исходным</button></div>':'')+
  '<div class="fPlan"><small>Попытка '+(attempt+1)+' · '+C.materials[t.device[1]]+'</small>'+action(t)+'</div>'+
  '<p>После всей попытки сеть обновила оценку чертежа с '+rate(t.start)+' до '+rate(t.end)+'. Обучение учитывает и отказы. В истории хранятся последние шесть опытов.</p>'
}
function close(){
 if(!panel)return false;
 panel.remove();panel=null;selected=stamp=seen=null;document.body.classList.remove('journalOpen');prior?.focus?.({preventScroll:true});prior=null;return true
}
function open(){
 if(panel||!F.canArchive)return;
 prior=document.activeElement;
 panel=document.createElement('div');panel.id='futures1100';panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label','Цена решения');
 panel.innerHTML='<main><div class="fTop"><button id="fBack">‹　К карте</button><b>GENESIS　/　1200.0</b></div><h1>Цена решения</h1><div id="fStatus"></div><div id="fDetail"></div><button id="fForge">'+(F.web?'Эволюция EGO':'Автосборка EGO')+'　→</button></main>';
 document.body.append(panel);document.body.classList.add('journalOpen');
 panel.addEventListener('change',e=>{
  if(e.target.id==='fHistory'){const item=log()[+e.target.value];if(item){choose(item);update()}}
 });
 panel.addEventListener('click',e=>{
  const el=e.target.closest('button');if(!el)return;
  if(el.id==='fBack'){close();return}
  if(el.id==='fForge'){close();F.open();return}
  if(el.dataset.time!==undefined){time=+el.dataset.time;update();q('fDetail').querySelector('[data-time="'+time+'"]').focus({preventScroll:true})}
  if(el.dataset.attempt!==undefined){choose(selected,+el.dataset.attempt);update();panel.scrollTop=0}
 });
 update();q('fBack').focus({preventScroll:true})
}
g.Futures1100={view,brief,open,close,update}
})(globalThis);
