// A private view of one witness. The two shortcuts place an ordinary apple
// through the existing gift API. Watching never answers on the player's behalf.
(function(g){
'use strict';
const R=g.GenesisUnited,K=g.GenesisContact,near=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const stages=['Встреча','Первая находка','Совпадение','Возможный ответ','Сомнение','Важнее место','Поиски прекращены'];
const events=['Увидел, как появилась вещь','Снова на том же месте','Оставил знак в стороне','Нашёл вещь у знака','Находка на прежнем месте','Четыре дня без ответа','Сначала позаботился о доме','Понадобился отдых','Услышал об опыте соседа','Закончил проверку','Домашние дела заняли всё время','История жителя завершилась','Переехал и решил повторить опыт','Место осталось слишком далеко','Не успел проследить за знаком'];
const outcomes=['','У знака','Как раньше','Тишина'];
let panel=null,prior=null,watch=null;
function subject(w,id){
 const c=w.contact1200,get=k=>k&&w.people.find(a=>a.id===k);
 return get(id)||get(c?.host)||get(c?.log[0]?.id)||w.people.find(a=>a.age>=3)||w.people[0]
}
function brief(w){
 const c=w.contact1200,s=c?.sign,a=subject(w);
 if(!a)return 'Остались только записи';
 if(s?.lit)return R.label(a)+(c.moved?' · знак у нового дома · ':' оставил знак · ')+Math.ceil((s.end-w.tick)/120)+' дн. на ответ';
 if(c?.host)return R.label(a)+(s?' выбирает место для знака':' обдумывает новую проверку');
 const p=a.inquiry;
 return p?.results.length?R.label(a)+' · '+stages[K.belief(p)]:p?.seen?'Появится ли вещь на том же месте?':'Оставь подарок на глазах у жителя'
}
function hit(w,x,y){const s=w.contact1200?.sign;return !!s?.lit&&near(s,{x,y})<=K.radius+2}
function paint(ctx,w,bank,t){
 const s=w.contact1200?.sign;
 if(!s?.lit||Math.floor(s.x/360)!==bank)return;
 ctx.save();
 ctx.setLineDash([2,3]);ctx.strokeStyle='#e7e7ff';ctx.lineWidth=1.8;ctx.beginPath();ctx.arc(s.old.x,s.old.y,K.radius,0,Math.PI*2);ctx.stroke();
 ctx.setLineDash([]);ctx.translate(s.x,s.y);
 ctx.fillStyle='#ffe1912b';ctx.strokeStyle='#503c39';ctx.lineWidth=3.4;
 ctx.beginPath();ctx.arc(0,0,K.radius,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.strokeStyle='#ffdf83';ctx.lineWidth=2;ctx.stroke();
 const y=1.3*Math.sin(t*.004);ctx.translate(0,y-14);
 ctx.fillStyle='#fff1aa';ctx.strokeStyle='#6b4833';ctx.lineWidth=1.3;
 ctx.beginPath();ctx.moveTo(0,-9);for(const v of [[2,-2],[8,0],[2,2],[0,9],[-2,2],[-8,0],[-2,-2]])ctx.lineTo(...v);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore()
}
function scene(a,s,p){
 const stars=Array.from({length:42},(_,i)=>'<circle cx="'+(9+i*89%350)+'" cy="'+(5+(i*i*7+i*51)%66)+'" r="'+(i%4?.75:1.25)+'" opacity="'+(.36+i%6/10)+'"/>').join('');
 const lit=!!s?.lit,x=lit?135+Math.round((s.x-s.old.x)*.65):157;
 const spark='<path d="M0-12L2-2 10 0 2 2 0 12-2 2-10 0-2-2Z" fill="#fff1b5"/>';
 const tent=(x,y,k)=>'<g transform="translate('+x+' '+y+') scale('+k+')"><path d="M-26 0L0-37 26 0" fill="#795674"/><path d="M-26 0L0-37 5 0" fill="#c08779"/><path d="M-8 0L0-20 8 0" fill="#ffdc96"/></g>';
 return '<svg viewBox="0 0 360 134" class="wSky" role="img" aria-label="Над долиной звёзды. '+(lit?'Житель оставил знак.':'На склоне видны огни поселения.')+'">'+
 '<defs><linearGradient id="wDusk" x2="0" y2="1"><stop stop-color="#1c2948"/><stop offset=".53" stop-color="#5d5287"/><stop offset="1" stop-color="#e8957d"/></linearGradient><radialGradient id="wLight"><stop stop-color="#ffdd84" stop-opacity=".65"/><stop offset="1" stop-color="#ffd468" stop-opacity="0"/></radialGradient></defs>'+
 '<rect width="360" height="134" fill="url(#wDusk)"/><g fill="#fff4d1">'+stars+'</g><circle cx="305" cy="31" r="33" fill="url(#wLight)"/><path d="M309 15A16 16 0 1 0 319 40A17 17 0 0 1 309 15" fill="#fff0c0"/>'+
 '<path d="M0 79L33 46 52 59 66 53 103 82 142 67 154 73 217 43 248 71 264 61 319 76 360 48V134H0Z" fill="#443f69"/><path d="M180 61L217 43 236 60 217 52 213 57 209 52Z" fill="#a293b1"/>'+
 '<path d="M0 105Q50 57 117 97T240 90T360 71V134H0" fill="#253a59"/><path d="M0 113Q110 89 196 100T360 95V134H0" fill="#1a263d"/>'+
 tent(279,97,.67)+tent(318,99,.49)+'<path d="M360 129Q255 124 298 102Q205 122 295 134H360" fill="#55597c"/>'+
 (lit?'<path d="M'+x+' 92Q188 9 273 34" stroke="#ffdd99" stroke-dasharray="2 5" fill="none" opacity=".74"/><g transform="translate('+x+' 92)"><circle r="34" fill="url(#wLight)"/><ellipse cy="18" rx="20" ry="5" stroke="#f0c977" stroke-width="1.8" fill="none"/>'+spark+'</g>':'')+
 (a?g.Academy1000.person(a.id,58,82,1.18):'')+
 (p?.results||[]).map((r,i)=>'<g transform="translate('+(112+i*24)+' 25) scale(.59)">'+(r===1?spark:'<circle r="8" stroke="#ccc5ff" stroke-width="2" fill="'+(r===2?'#ccc5ff':'none')+'"/>')+'</g>').join('')+'</svg>'
}
function original(w,a){
 const h=w.homes[a.home],p=a.inquiry;
 return p?.place&&w.tick-p.last<=960?p.place:K.sees(a,h)?h:a
}
function close(){
 if(!panel)return false;
 panel.remove();panel=null;document.body.classList.remove('journalOpen');
 spanLocks.delete('watch1200');prior?.focus?.({preventScroll:true});prior=null;return true
}
function cancel(){
 if(!watch)return;
 const m=watch;watch=null;if(clockSpeed===8)clockSpeed=m.speed
}
function observing(w){return watch?.w===w}
function pulse(w){
 if(!watch)return;
 const m=watch,c=w?.contact1200;
 if(w!==m.w||w.ended){cancel();return}
 const a=subject(w,m.id),s=c?.sign;
 const ready=m.lit?(!s?.lit||s.lit!==m.lit||!m.visible&&K.sees(a,s)&&K.sees(a,s.old)):
  m.host?(!c?.host||s?.lit):c?.host||!!a&&w.tick>=m.next&&K.sees(a,original(w,a));
 if(!ready&&w.tick<m.until)return;
 cancel();paused=m.paused;g.UnitedView.frame();open(w,c?.host||a?.id,m.go)
}
function open(w,id,go){
 if(panel)return;
 cancel();
 const a=subject(w,id);
 if(!a)return;
 spanLocks.add('watch1200');prior=document.activeElement;
 panel=document.createElement('div');panel.id='watch1200';panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-labelledby','wHeading');
 document.body.append(panel);document.body.classList.add('journalOpen');
 let status='';
 function render(){
  const c=w.contact1200,own=c?.host===a.id,s=own?c.sign:null,p=a.inquiry,b=K.belief(p),m=K.motives(w,a),other=c?.host&&!own;
  const d=original(w,a),soon=p?.place&&w.tick-p.last<60,expired=p?.place&&w.tick-p.last>960;
  const next=s?.lit?K.sees(a,s):K.sees(a,d),prev=s?.lit&&K.sees(a,s.old);
  const trial=own?'Проверка '+Math.min(4,c.attempt+(s?.lit?0:1))+' из 4':p?.heard&&!p.seen?'Рассказ соседа':stages[b];
  const moved=!!(own&&c.moved);
  const change=a.memory.some(e=>e.verb==='Догоняет семью')?'Я ушёл за семьёй.':'Я сменил дом.';
  const main=moved&&b===3?change+' Мне ответили дважды. Найдут ли меня и здесь?':own&&!s?.lit&&(!p.results.length||p.last!==-1&&p.wait===p.last)?'Дважды в одном месте. Что, если я оставлю знак в стороне?':s?.lit&&!p.results.length?'Я сменил место. Вещь появится у моего знака или там, где лежали первые две?':K.thought(a);
  let hint=expired?'Прошло больше восьми дней. Можно начать с новой находки.':soon?'Дай жителю хотя бы полдня. Две вещи, оставленные сразу, он запомнит как одну находку.':p?.place?'Положи яблоко на прежнее место в течение восьми дней. Житель может решить проверить догадку.':'Оставь яблоко рядом с жителем. Если он увидит вторую находку там же, у него появится повод для проверки.';
  if(other)hint='Сейчас знак исследует другой житель. Здесь показаны только личные наблюдения.';
  else if(own)hint=s?.lit?(moved?'Золотой круг отмечает знак, пунктир — новый дом. ':'Золотой круг отмечает знак, пунктир — первое место. ')+'До конца ожидания '+(Math.ceil((s.end-w.tick)/12)/10).toLocaleString('ru-RU')+' дн.'+(!prev||!next?' Житель отошёл. Он заметит только то, что видит.':''):s?'Житель идёт к выбранному месту. Знак появится, когда он дойдёт.':p.aim===1?'Дома нужны запасы. Проверка подождёт.':p.aim===2?'Сначала нужно восстановить силы.':'Житель сам решит, когда отложить дела и выложить знак.';
  else if(!soon&&!next)hint='Житель отошёл от места находки. Можно подождать его возвращения.';
  if(!own&&!other&&!p?.place&&p?.results.length)hint='Опыт завершён. Две новые находки в одном месте могут снова заинтересовать жителя.';
  if(a.age<3)hint='Пока житель слишком мал для собственных проверок. Он сможет начать с трёх лет.';
  const btn=(id,text,enabled=true)=>'<button type="button" id="'+id+'"'+(enabled?'':' disabled')+'>'+text+'</button>';
  const log=(c?.log||[]).filter(x=>x.id===a.id).slice(0,10);
  const motive=['Любопытство','Забота о доме','Безопасность'][m.choice];
  const demo=g.demo1200;
  panel.innerHTML='<main><div class="wTop">'+btn('wBack','‹　К карте')+'<span>ДЕНЬ '+(w.day+1)+'　·　ПАУЗА</span></div>'+
   (demo?'<div class="wTabs" aria-label="Повторить один из опытов">'+demo.labels.map((name,n)=>'<button data-case="'+n+'" aria-pressed="'+(n===demo.current)+'">'+name+'</button>').join('')+'</div>':'')+
   '<h1 id="wHeading">Кто здесь?</h1><div class="wKicker">Житель '+esc(R.label(a))+'　·　'+esc(w.homes[a.home].name)+'　·　'+trial+'</div>'+
   scene(a,s,p)+'<blockquote id="wThought">«'+esc(main)+'»</blockquote>'+
   '<div class="wHint">'+hint+'</div><div id="wActions">'+
   (other?btn('wHost','Перейти к автору знака'):s?.lit?btn('wApple','Яблоко у знака',next)+btn('wOld',moved?'У нового дома':'На старом месте',prev):own?'':btn('wApple',p?.place&&!expired?'Яблоко там же':'Оставить яблоко',a.age>=3&&next&&!soon))+
   (!other&&(own||p?.place&&!expired)?btn('wNext',s?.lit&&prev&&next?'Ждать без подарка · 8×':'Наблюдать · 8×'):'')+'</div>'+
   '<div id="wStatus" role="status">'+esc(status)+'</div>'+
   (p?.results.length?'<div class="wTrail">'+p.results.map((x,i)=>'<span data-result="'+x+'">'+(i+1)+'　'+(x===2?'У ориентира':outcomes[x])+'</span>').join('')+'</div>':'')+
   '<section><h2>Что сейчас важнее</h2><b>'+motive+'</b><p>'+['Есть силы и время, чтобы проверить догадку.','Житель учитывает запасы и тех, о ком заботится.','Усталость или плохое самочувствие мешают выйти на поиски.'][m.choice]+'</p>'+
   '<div class="wData"><span>Порций с водой<br><strong>'+m.low+' на '+m.n+'</strong></span><span>Силы<br><strong>'+Math.floor(a.energy)+'</strong></span><span>От соседей<br><strong>'+ (p?.heard||0)+'</strong></span></div></section>'+
   (log.length?'<h2>Что запомнил житель</h2>'+log.map(x=>'<div class="wEntry"><span>День '+(1+Math.floor(x.at/120))+'</span>'+events[x.event]+'</div>').join(''):'')+
   '<p class="wNote">Другие предметы можно оставить через «Дать» на карте. Житель видит лишь то, что происходит рядом. Рассказ соседа остаётся слухом.</p>'+
   (demo?'<p class="wNote">Демо · Мир № 81. Кнопки вверху заново открывают сохранённый момент. Твои действия хранятся в этой вкладке.</p>':'')+'</main>';
 }
 panel.addEventListener('click',e=>{
  const el=e.target.closest('button');if(!el||el.disabled)return;
  if(el.dataset.case!==undefined){close();g.demo1200.load(+el.dataset.case);return}
  const c=w.contact1200,s=c?.sign,p=a.inquiry;
  if(el.id==='wBack'){close();go(a,false);return}
  if(el.id==='wHost'){close();open(w,c.host,go);return}
  if(el.id==='wNext'){
   const state={w,go,id:a.id,host:c?.host,lit:s?.lit,visible:s?.lit&&K.sees(a,s)&&K.sees(a,s.old),next:(p?.last??0)+60,until:w.tick+1100,paused,speed:clockSpeed};
   close();go(a,true);watch=state;clockSpeed=8;paused=false;g.UnitedView.frame();return
  }
  if(el.id!=='wApple'&&el.id!=='wOld')return;
  const spot=s?.lit?(el.id==='wOld'?s.old:s):original(w,a);
  if(!K.sees(a,spot))return;
  const ok=R.gift(w,0,spot.x,spot.y);
  status=ok?(persistWorld()?'Яблоко оставлено.':'Не удалось сохранить. Выгрузи мир в файл.'):'Нет места для новой вещи.';
  g.UnitedView.frame();render();
 });
 render();panel.querySelector('#wBack').focus({preventScroll:true})
}
g.GenesisWatch={open,close,hit,paint,brief,pulse,cancel,observing}
})(globalThis);
