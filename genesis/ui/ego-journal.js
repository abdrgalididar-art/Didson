// The same ledger powers the map, the workshop and the child application.
(function(g){
'use strict';
const C=g.Crafts900;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const id=a=>a==='A'?'А':a==='B'?'Б':a.replace(/^I/,'И');
const hues=['#ffb474','#85ddf9','#a7e4b1','#ffd477','#ccb6f8','#e8ca91','#ffaba4'];
let modal=null,active='',page=0,last='',gift=null,focus=null;
const get=(w,r)=>w.crafts900?.modules.find(m=>m.id===C.key(r));
function pins(w){
 const all=[];
 for(const h of w.homes){
  if(!h.active)continue;
  const x=h.x+(h.i%2?23:-24),y=h.y+17;
  let best=-1;
  C.program().forEach((r,index)=>{
   const cell=get(w,r)?.sites[h.i];
   if(!cell?.uses||cell.last<best)return;
   if(best!==-1)all.pop();
   best=cell.last;all.push({x,y,index,color:hues[r[4]],lit:best===w.day})
  })
 }
 return all
}
function hit(w,x,y){return pins(w).find(t=>Math.hypot(t.x-x,t.y-y)<11)?.index??-1}
function paint(w,c,bank,t){
 for(const a of pins(w)){
  if((a.x>=360)!==!!bank)continue;
  c.save();c.translate(a.x,a.y);c.lineJoin='round';c.lineCap='round';
  const dot=(x,y,r,fill)=>{c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()};
  if(a.lit)dot(0,0,11+Math.sin(t*.004)*1.3,'#fff5a14a');
  dot(0,0,8.7,'#0b3038');dot(0,0,7.4,a.color);
  c.rotate(a.lit?t*.001:0);c.strokeStyle='#163f41';c.lineWidth=1.5;
  for(let j=0;j<6;j++){c.rotate(Math.PI/3);c.beginPath();c.moveTo(0,2.6);c.lineTo(0,5.5);c.stroke()}
  dot(0,0,3.8,'#163f41');dot(0,0,1.9,a.color);c.restore()
 }
}
function brief(w){
 const rules=C.program();
 if(!w.tech)return 'Ремесло отключено';
 if(!rules.length)return g.Foundry800.state.baseline?'Исходные правила':g.Foundry800.state.enabled?'Первый чертёж':'На паузе';
 const r=rules[rules.length-1],used=get(w,r)?.uses||0;
 return C.names[r[4]]+' · '+(used?'×'+used:'проект')
}
function art(r){
 const color=r?hues[r[4]]:'#ffcf86';
 const wheel=(x,y,k)=>'<g transform="translate('+x+' '+y+') scale('+k+')"><g class="gear9"><circle r="26" fill="#173f44" stroke="#824c36" stroke-width="6"/>'+
 Array.from({length:10},(_,i)=>'<g transform="rotate('+(i*36)+')"><path d="M-3-25H3L2-6H-2Z" fill="#d6884e"/><rect x="-5" y="-34" width="10" height="8" rx="1" fill="#f8bc70"/></g>').join('')+
 '<circle r="25" fill="none" stroke="#ffd491" stroke-width="3"/><circle r="9" fill="#edab5b"/><circle r="5" fill="#81422c"/></g></g>';
 const tree=(x,y,k)=>'<g transform="translate('+x+' '+y+') scale('+k+')"><path d="M-3 6V-35H3V6" fill="#5c4935"/><path d="M0-68-12-43H-7L-18-23H-12L-23-3 0 5 22-3 13-23H18L7-43H12Z" fill="#17665e"/><path d="M0-68-12-43H-7L-18-23H-12L-23-3 0 5Z" fill="#54ae85"/></g>';
 const badge=[
  'M-8-4Q-11-10 0-8Q11-10 8-4L6 4Q0 12-6 4Z M0-9Q-1-16 7-14Q8-9 0-9',
  'M0-13Q-16 5 0 9Q16 5 0-13',
  'M6-10A11 11 0 1 0 11 4A10 10 0 0 1 6-10',
  'M-10-9H5L11-3H2V9H-3V-3H-10Z',
  'M-12-9Q-6-12 0-7Q6-12 12-9V7Q5 4 0 9Q-6 4-12 7Z',
  'M-10-9L0-5 10-9V5L0 10-10 5ZM-10-9 0-14 10-9 0-5Z',
  'M-4-11H4V-4H11V4H4V11H-4V4H-11V-4H-4Z'
 ];
 const roof=r?['#ba7947','#a05f3a','#bd9050','#be7242','#a34a39','#477a87'][r[1]]:'#c47744';
 const sparks=Array.from({length:37},(_,i)=>'<circle cx="'+(i*83%380)+'" cy="'+(i*57%86)+'" r="'+(i%5?.7:1.3)+'" fill="#fff4c4" opacity=".74"/>').join('');
 return '<svg viewBox="0 0 380 174" role="img" aria-label="Мастерская жителей у реки"><defs><linearGradient id="sky9" x2="0" y2="1"><stop stop-color="#183954"/><stop offset="1" stop-color="#51a7a0"/></linearGradient></defs>'+
 '<path fill="url(#sky9)" d="M0 0H380V174H0Z"/>'+sparks+'<circle cx="302" cy="45" r="34" fill="#fff0ae" opacity=".14"/><circle cx="302" cy="45" r="25" fill="#ffe0a4"/>'+
 '<path fill="#48757a" d="M0 62 59 28 132 82 215 20 262 69 295 49 380 92V127H0Z"/><path fill="#28565b" d="M0 56 92 100 132 68 223 119 345 44 380 65V142H0Z"/>'+
 '<path fill="#1d7478" d="M0 106Q80 121 230 100T380 91V174H0Z"/><path d="M12 130h56m-17 16h29m-73 9h45m246-38h47m-34 22h62m-55 21h30M198 169h77" stroke="#72c9b3" stroke-width="2" stroke-linecap="round"/>'+
 tree(67,108,.95)+tree(103,90,.65)+tree(324,109,.71)+tree(296,102,.52)+
 '<path fill="#6b4839" d="M36 107 198 72 345 111 342 121 201 164 44 126Z"/><path fill="#75b184" d="M36 107 193 71 345 111 203 154Z"/><path fill="#edca87" d="M123 105 155 97 301 124 259 137Z"/>'+
 tree(83,114,.62)+tree(268,91,.86)+
 '<path fill="#894d34" d="M122 68H219L254 75V115L190 131 122 110Z"/><path fill="#ffce85" d="M122 68 153 39 191 81V131L122 110Z"/><path fill="#ae6034" d="M142 117V85L165 91V124Z"/><path d="M144 89 161 94V108L144 103ZM202 88 218 84V101L202 105ZM228 82 245 78V95L228 99Z" fill="#ffe48a"/>'+
 '<path d="M220 53V18H233V53Z" fill="#794332"/><path d="M217 23V15H236V23" fill="#db9461"/><path d="M111 70 151 29 226 16 267 65 188 86 151 41 118 75Z" fill="'+roof+'"/>'+
 '<path fill="#f5aa66" d="M111 70 151 29 192 78 268 60 268 66 188 86 151 41 118 75Z"/><path d="M168 27 208 73M184 24 223 70M201 21 241 66" stroke="#ffd892" opacity=".45" stroke-width="2"/>'+
 '<circle cx="263" cy="103" r="19" fill="#10363f" stroke="'+color+'" stroke-width="2"/><path transform="translate(263 104)" d="'+badge[r?.[4]??3]+'" fill="'+color+'"/>'+
 wheel(105,100,.87)+wheel(79,119,.38)+
 '<g transform="translate(190 137)"><ellipse rx="14" ry="4" fill="#102e33" opacity=".5"/><circle cy="-11" r="11" fill="#ffbc6c" stroke="#223739" stroke-width="2"/><circle cx="-4" cy="-12" r="1.8"/><circle cx="3" cy="-12" r="1.8"/><path d="M-13-17Q0-29 13-17Z" fill="#633d34"/></g></svg>'
}
function text(k,v){
 const el=modal.querySelector('#'+k);
 if(el.textContent!==String(v))el.textContent=v
}
function html(k,v){
 const el=modal.querySelector('#'+k);
 if(el.sig!==v){el.innerHTML=v;el.sig=v}
}
function stat(v,n){return '<div><b>'+v+'</b><small>'+n+'</small></div>'}
function line(x,y){return '<div class="jRow"><span>'+esc(x)+'</span><b>'+esc(y)+'</b></div>'}
function update(w,force=false){
 if(!modal)return;
 const available=C.program(),foundry=g.Foundry800,status=foundry.status(),report=foundry.latest;
 const signature=[available.map(C.key),w.day,w.crafts900?.total||0,status,page,active,paused,clockSpeed].join('/');
 if(!force&&signature===last)return;
 last=signature;
 let r=available.find(x=>C.key(x)===active)||available[available.length-1];
 active=r?C.key(r):'';
 text('jDay','День '+(w.day+1)+'  ·  '+(paused?'Пауза':clockSpeed+'×'));
 text('jSpeed',paused?'Продолжить':clockSpeed===60?'Скорость 8×':'Ускорить до 60×');
 text('jTitle',r?C.title(r):foundry.state.baseline?'Исходные правила':'Первый чертёж');
 const num=available.indexOf(r)+1;
 text('jOver',r?'ИЗОБРЕТЕНИЕ '+num+'  /  '+available.length:'МАСТЕРСКАЯ EGO');
 if(modal.dataset.art!==active+'!'){
  html('jArt',art(r));modal.dataset.art=active+'!'
 }
 const m=r&&get(w,r),events=w.crafts900?.log.filter(t=>t.id===active)||[];
 const sites=m?.sites.filter(o=>o?.uses).length||0;
 html('jStats',stat(m?.uses||0,'Запуски')+stat(sites,'Поселения')+stat(m?.parts||0,'Расход сырья'));
 html('jList',available.length>1?available.map((p,i)=>'<button data-rule="'+i+'" aria-pressed="'+(p===r)+'">'+(i+1)+' · '+C.names[p[4]]+'</button>').join(''):'');
 const empty=!r;
 for(const name of ['jStats','jTabs','jGift'])modal.querySelector('#'+name).hidden=empty;
 text('jGift',r?'Оставить сырьё · '+C.materials[r[1]]:'');
 for(const tab of modal.querySelectorAll('[data-page]'))tab.setAttribute('aria-pressed',tab.dataset.page===String(page));
 const label=foundry.web?'Эволюция EGO':g.World800?'Сборка на телефоне':'Автосборка EGO';
 text('jAuto',label+'  ↗');
 if(!r&&!w.tech){html('jBody','<h2>Ремесло отключено</h2><p>В этом мире жители не используют инструменты. Автоматические опыты с устройствами приостановлены.</p>');return}
 if(!r){
  html('jBody','<h2>'+esc(status)+'</h2><p>'+(foundry.state.baseline?'Чтобы увидеть изобретения, верни последние правила в настройках автосборки.':foundry.state.enabled?'EGO подбирает событие, подходящий материал и порядок действий. Испытание идёт на копиях этого мира. При удачном результате здесь появится первый чертёж.':'Для продолжения включи авторазработку. Если первая попытка не удалась, запусти новый опыт.')+'</p>');return
 }
 const giving='<p>Для сборки устройства нужна одна единица сырья. Если это '+C.materials[r[1]]+', устройство выдержит 9 применений. Из другого сырья — 6. Жители не забирают последний запас для стройки. Подобранный подарок подходит сразу.</p>';
 if(page===0){
  const first=m?.sites.find(v=>v?.uses);
  const details=m?.output.map((n,k)=>n?line(C.results[k][0].toUpperCase()+C.results[k].slice(1),'+'+n):'').join('')||'';
  html('jBody','<h2>'+(events.length?'Последние действия':first?'Архив работы':'Пока идёт подготовка')+'</h2>'+
   (events.length?events.slice(0,5).map(e=>'<article><div><strong>'+esc(w.homes[e.home].name)+' · '+esc(id(e.by))+(e.target!==e.by?' → '+esc(id(e.target)):'')+'</strong><b>'+C.results[e.op]+' +'+e.amount+'</b></div><small>День '+(e.day+1)+' · '+esc(e.event===2?'Связка устройств':C.triggers[e.event])+(e.item?' · '+C.materials[e.mat]+' №'+e.item+(e.gift?' от тебя':''):'')+'</small></article>').join(''):
   first?'<p>В последней части журнала есть события других устройств. Итоги этой работы сохранены ниже.</p>':
   '<p>'+C.triggers[r[0]]+' · нужно событий — '+r[2]+'. После сборки жители применят первое доступное действие.</p>'+giving)+
   (details?'<h2>Общий результат</h2>'+details:'')+
   (sites?'<h2>Где работает</h2>'+m.sites.map((v,i)=>v?.uses?line(w.homes[i].name+' · '+C.materials[v.mat],v.life?'Ресурс '+v.life+' · '+(v.ready>w.day?'ещё '+(v.ready-w.day)+' дн.':'заряд '+v.power+'/'+r[2]):'Нужно сырьё'):'').join(''):''))
 }else if(page===1){
  const d=report?.report.design;
  const test=d&&r===available.at(-1)&&report.replay;
  html('jBody','<h2>Когда срабатывает</h2>'+line('Событие',C.triggers[r[0]])+line('Событий для запуска',r[2])+line('Перерыв',r[3]+' дн.')+
   '<h2>Порядок действий</h2><p>Если действие невозможно, жители пробуют следующее. За один раз выполняется одно действие.</p>'+
   r.slice(4).map((n,j)=>'<div class="jAction"><i>'+(j+1)+'</i>'+C.actions[n]+'</div>').join('')+giving+
   (test?'<h2>Опыт на '+(test.days||30)+' дней</h2><p>Сравнение предыдущей и новой версии с той же точки. В проверку входят и другие принятые правила.</p>'+line('Вариантов чертежа',d.count)+line('После отбора',d.finalists)+line('Шагов обучения',d.training)+line('Попыток в мире',d.trials?.length||1)+line('Применений в опыте',test.fired)+line('Жителей',test.before.people+' → '+test.after.people)+line('Пропущено пайков',test.before.miss+' → '+test.after.miss)+line('Уроков',test.before.taught+' → '+test.after.taught)+line('Грузов',test.before.goods+' → '+test.after.goods):''))
 }else{
  html('jBody','<h2>devices900.js</h2><p>'+(foundry.web?'Исходный код для этих чертежей. APK создаётся в версии для Android.':'Эти функции выполняются в собранном APK. Основная игра использует те же правила через интерпретатор.')+'</p><pre>'+esc(C.source(available))+'</pre><p>Компилятор принимает только проверенные команды. Импорт мира не исполняет код из сохранения.</p>')
 }
}
function tick(w){if(modal)update(w)}
function close(){
 if(!modal)return false;
 modal.remove();modal=null;last='';document.body.classList.remove('journalOpen');
 focus?.focus?.({preventScroll:true});focus=gift=null;return true
}
function open(w,i,give){
 if(modal)return;
 const p=C.program();
 active=p[i]?C.key(p[i]):'';page=0;gift=give;focus=document.activeElement;
 modal=document.createElement('div');modal.id='journal900';modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-label','Изобретения');
 modal.innerHTML='<main><header><button id="jBack">‹　К карте</button><strong id="jDay"></strong></header><div id="jList"></div><div id="jOver"></div><h1 id="jTitle"></h1><div id="jArt"></div><div id="jStats"></div><nav id="jTabs"><button data-page="0">В мире</button><button data-page="1">Чертёж</button><button data-page="2">Код</button></nav><div id="jBody"></div><button class="jWide" id="jGift"></button><button class="jWide" id="jSpeed"></button><button class="jWide" id="jAuto"></button><footer>GENESIS　　 /　　 EGO　　 /　　 1000.0</footer></main>';
 document.body.append(modal);document.body.classList.add('journalOpen');
 modal.addEventListener('click',e=>{
  const el=e.target.closest('button');if(!el)return;
  if(el.id==='jBack'){close();return}
  if(el.id==='jAuto'){close();g.Foundry800.open();return}
  if(el.id==='jSpeed'){if(paused)paused=false;else clockSpeed=clockSpeed===60?8:60;g.UnitedView.frame()}
  if(el.id==='jGift'){
   const r=C.program().find(t=>C.key(t)===active),cb=gift;
   if(r){close();cb(r[1])}return
  }
  if(el.dataset.page!==undefined)page=+el.dataset.page;
  if(el.dataset.rule!==undefined){
   const r=C.program()[+el.dataset.rule];if(r)active=C.key(r)
  }
  update(w,true)
 });
 update(w,true);modal.querySelector('#jBack').focus({preventScroll:true})
}
g.Journal900={brief,hit,paint,tick,open,close};
if(g.addEventListener)g.addEventListener('keydown',e=>{if(e.key==='Escape'&&modal){e.preventDefault();close()}})
})(globalThis);
