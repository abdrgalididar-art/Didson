(function(g){
'use strict';
const Y=g.GenesisYard,history=g.GenesisLineage||[];let installed=g.GenesisDispatch;
const markup=`<main>
<header><div class="brand"><i></i>Genesis <em>800.0</em></div><button id="back">К миру</button></header>
<div class="head"><div><small>РАЗРАБОТЧИК EGO</small><h1>Переправа</h1></div><span id="badge"></span></div>
<div class="scene"><div id="islands"></div><div class="legend"><span id="leg"></span><button id="swap">Другой рейс ↻</button></div></div>
<div id="cargo"></div>
<div class="strip"><button id="before">До</button><button id="after">После</button><button id="diff">Сравнить код</button></div>
<section class="action"><small id="small"></small><h2 id="result"></h2><div id="chart"></div>
<p id="proof"></p><div id="progress" hidden><i></i></div>
<button id="evolve" class="main">Создать следующую версию</button>
<p id="message" role="status"></p><button id="apk" hidden>Сохранить APK</button>
<button id="download" hidden>Скачать исходный файл JS</button>
<details id="receipt" hidden><summary>Сведения о сборке</summary><div id="sign"></div></details>
</section>
<section id="live" hidden><small>ЕДИНЫЙ МИР</small><h2 id="liveTitle"></h2><p id="places"></p>
<button id="enable">Включить переправу</button><button id="automatic">Авторазработка</button>
<p id="autoNote"></p></section>
<section><small>ЖУРНАЛ</small><h2>Версии модуля</h2><div id="releases"></div></section>
<section id="sources"><small>ИСХОДНЫЙ КОД</small><h2 id="language"></h2><div class="tools"><button id="js">JavaScript</button><button id="java">Java</button></div>
<p id="expression"></p><pre id="code"></pre><details><summary>Что означают переменные</summary><div id="fields"></div></details></section>
<section><small>УСТРОЙСТВО ОПЫТА</small><h2>Как EGO выбирает код</h2><p>Четыре посёлка и один рейс в день. Нейросеть строит 60 функций для выбора маршрута. На семи учебных картах EGO меняет веса сети и отбирает одну функцию. На 18 других картах проверяет, стали ли реже пропускать еду с учётом расстояния и длительности дефицита.</p>
<p>Карты опыта моделируют доставку отдельно от полной игры. Потребность в пайках и погода одинаковы в каждой паре. Изменения могут помочь одним поселениям сильнее, чем другим.</p>
<p id="limits"></p></section><footer>EGO GENESIS　 /　 800.0</footer></main>`;
const css=`*{box-sizing:border-box}body,:host{display:block;margin:0;color:#fff6df;background:#0d2226;font:15px/1.45 system-ui,sans-serif;font-variant-numeric:tabular-nums;color-scheme:dark;letter-spacing:normal;min-height:100%}
main{max-width:630px;margin:auto;padding:14px 15px 40px;text-align:left}
header,.head,.legend,.metric,.log{display:flex;align-items:center;justify-content:space-between;gap:8px}
.brand{line-height:1;display:flex;align-items:center;gap:8px;font-weight:800;font-size:22px;letter-spacing:-.04em}.brand i{display:block;width:19px;height:23px;border-radius:15px 15px 15px 3px;background:#95ebc8;transform:rotate(-18deg);box-shadow:6px 3px #f8b85f;margin-right:7px}.brand em{font-size:14px;font-weight:550;color:#aecac8;font-style:normal;letter-spacing:0}
small,footer{display:block;font-size:11px;color:#99e4c9;font-weight:760;letter-spacing:.14em}
h1,h2{margin:5px 0 7px;letter-spacing:-.035em;line-height:1.1}h1{font-size:clamp(29px,7.6vw,39px)}h2{font-size:22px}.head{margin:15px 0 9px}
#badge{color:#ffd693;padding:7px 10px;border-radius:100px;border:1px solid #826845;background:#393b31;font-size:13px;font-weight:730}
button{appearance:none;border:1px solid #395d60;border-radius:13px;min-height:44px;background:#234649;color:#f9f3e0;padding:10px 14px;cursor:pointer;font:inherit;font-weight:675;line-height:1.2;touch-action:manipulation}
button:disabled{opacity:.52;cursor:default}button[aria-pressed=true]{background:#ffd695;color:#203538;border-color:transparent}button:focus-visible,summary:focus-visible{outline:2px solid #fff}
[hidden]{display:none!important}.scene{position:relative;overflow:hidden;border-radius:21px;background:#246575;border:1px solid #426869}
svg{display:block;width:100%;height:auto}.legend{background:#12383c;color:#e2f4ed;padding:1px 10px 1px 13px;font-size:13px;font-weight:650}
.legend button{background:none;border:0;color:#ffdb96;padding:8px 3px;font-size:inherit}
#cargo{min-height:50px;padding:9px 2px;font-size:14px;color:#c9e5da}
.strip,.tools{display:grid;grid-template-columns:.6fr .88fr 1.6fr;gap:6px}.tools{grid-template-columns:1fr 1fr;margin:12px 0}
.strip button{padding:9px 3px;font-size:14px}
section{background:#173538;border:1px solid #2d5051;padding:16px;margin-top:13px;border-radius:18px;overflow-wrap:anywhere}
section>button,.main,#apk,#download{width:100%;margin:10px 0 0}.main,#apk{background:#9cebc7;color:#133735;border:0;padding:14px 8px;font-size:16px}#apk{background:#ffda95}
p{font-size:14px;color:#bbd5cf;margin:8px 0 0}#message{color:#f4e6c7}
.metric{margin:11px 0 3px;font-size:14px}.metric b{font-size:17px}.meter,#progress{border-radius:5px;background:#0f292d;overflow:hidden;height:6px}.meter i,#progress i{display:block;height:100%;border-radius:5px;background:#9de8c5;transition:width .18s}#progress{margin-top:15px}#progress i{background:#ffd695}.meter.first i{background:#edb576}
.log{width:100%;background:#113033;margin:7px 0;border:1px solid transparent;font-size:14px;text-align:left}.log span{display:block;font-size:12px;margin-top:4px;font-weight:500}
.log b{font-weight:750;white-space:nowrap}pre{overflow:auto;overscroll-behavior-x:contain;background:#0b2227;color:#9dedce;margin:13px 0 0;border-radius:12px;white-space:pre-wrap;overflow-wrap:anywhere;padding:13px 10px;font:12px/1.65 monospace}.minus{color:#ffa99e;background:#3a2a2b}.plus{color:#a5f2c4;background:#204735}
details{margin-top:12px}summary{cursor:pointer;color:#ffda95;padding:6px 0;font-size:14px}#sign,#fields{white-space:pre-line;color:#bbd5cf;font-size:13px}
footer{text-align:center;margin-top:26px;color:#779b9b}#warning{color:#ffc585}#proof{font-size:13px}
@media(max-width:358px){main{padding:10px}section{padding:13px}.strip button{font-size:13px}.legend{font-size:12px}.brand{font-size:20px}h2{font-size:20px}}
@media(prefers-reduced-motion:reduce){animateMotion{display:none}.meter i{transition:none}}`;
const plain=p=>({revision:p.revision,tape:p.tape});
const escape=v=>String(v).replace(/[<>&]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;'})[c]);
const label=n=>n.toLocaleString('ru-RU');
const missed=n=>label(n)+' '+(n%100>=11&&n%100<=14?'пропусков':n%10===1?'пропуск':n%10>=2&&n%10<=4?'пропуска':'пропусков');
const coords=[[76,68],[300,62],[96,167],[284,164]];
function map(r,day,seed){
 const water=r?.k===1,tone=water?'#92eaff':'#ffcc79';
 const pt=i=>coords[i].join(' ');
 const trees=(x,y,k)=>'<g transform="translate('+x+' '+y+') scale('+k+')"><path d="M0 -18L-7 -4H-4L-9 3H9L4 -4H7Z" fill="#256347"/><path d="M0 -16V3H9L4 -4H7Z" fill="#41815a"/><path stroke="#775039" stroke-width="2" d="M0 2V6"/></g>';
 const house=(x,y,k,color)=>'<g transform="translate('+x+' '+y+') scale('+k+')"><path fill="#814e36" d="M-10 -3v12h21V-4Z"/><path fill="#ffe3a6" d="M-12 7V-5L0 -17 12 -4V7Z"/><path fill="'+color+'" d="M-16 -4L-1 -20 16 -4H10L0 -14 -10 -4Z"/><rect x="-3" y="-2" width="6" height="9" fill="#673e31"/><rect x="5" y="-2" width="4" height="4" fill="#6eaaad"/></g>';
 let body='';
 for(let i=0;i<70;i++){
  const x=(i*81+seed)%368,y=(i*29+19)%207;
  body+='<path d="M'+x+' '+y+'q4 2 9 0" stroke="#a0fded" stroke-opacity=".25" fill="none" stroke-linecap="round"/>'
 }
 coords.forEach(([x,y],i)=>{
  const l=r?.a===i||r?.b===i;
  body+='<g transform="translate('+x+' '+y+')"><ellipse rx="62" ry="28" cy="4" fill="#115064"/><ellipse rx="60" ry="27" cy="-1" fill="#d19e64"/><ellipse rx="59" ry="25" cy="-5" fill="#f9d694"/><ellipse rx="54" ry="23" cy="-8" fill="'+(l?'#b7d877':'#93c48b')+'"/>'+trees(-35,-11,1.02)+trees(-27,-19,1.27)+trees(35,-14,.9)+trees(43,-3,.72)+house(17,-16,.82,'#ac603b')+house(-5,-13,1.32,i%2?'#aa6140':'#df7650')+'<path d="M-35 -1h14l5 5h-14z" fill="#b8924c"/><path d="M-31 -1l4 5m0 -5 4 5" stroke="#ffe083"/>'+
  '<rect x="-39" y="8" rx="10" width="78" height="21" fill="'+(l?'#103934':'#295254')+'"/><text x="0" y="23" text-anchor="middle" fill="#fff7da" font-size="12" font-weight="750">'+Y.ports[i]+'</text></g>'
 });
 let route='';
 if(r){
  const [x,y]=coords[r.a],[u,v]=coords[r.b],mid=x===u?182:(x+u)/2;
  const cx=Math.abs(x-u)<80?(x<170?161:206):mid,cy=(y+v)/2+(y<110&&v<110?54:-28);
  const path='M'+pt(r.a)+' Q'+cx+' '+cy+' '+pt(r.b);
  route='<path d="'+path+'" fill="none" stroke="#fff1c0" stroke-width="2.3" stroke-dasharray="5 4"/><circle cx="'+u+'" cy="'+v+'" r="5" fill="#ffde8f" stroke="#12414a" stroke-width="2"/>'+
  '<g><animateMotion path="'+path+'" dur="4.4s" repeatCount="indefinite" keyPoints="0.17;0.84" keyTimes="0;1" calcMode="linear"/><ellipse rx="15" ry="5" cy="6" fill="#093e4a" opacity=".6"/><path d="M-14 0H14L9 6H-9Z" fill="#935331" stroke="#ffedbc" stroke-width="1.6"/><path d="M-1 0V-20L10 -4H-1" fill="'+tone+'" stroke="#2c514e" stroke-width="1.2"/><path d="M-3 -16L-11 -4H-3Z" fill="#fff3ca"/></g>'
 }
 return '<svg viewBox="0 0 376 207" role="img" aria-label="Карта испытаний переправы"><defs><linearGradient id="sea" x1="0" y1="0" x2=".3" y2="1"><stop stop-color="#184851"/><stop offset="1" stop-color="#23878a"/></linearGradient></defs><rect width="376" height="207" fill="url(#sea)"/>'+body+route+'</svg>'
}
function renderDiff(a,b){
 const left=a.split('\n'),right=b.split('\n');let start=0,end=0;
 while(start<left.length&&left[start]===right[start])start++;
 while(end<Math.min(left.length,right.length)-start&&left.at(-1-end)===right.at(-1-end))end++;
 const show=(xs,mark)=>xs.map(l=>escape(mark+l)).join('\n');
 return [show(left.slice(0,start),'  '),'<span class="minus">'+show(left.slice(start,left.length-end),'− ')+'</span>','<span class="plus">'+show(right.slice(start,right.length-end),'+ ')+'</span>',show(right.slice(right.length-end),'  ')].join('\n')
}
function replay(r){
 const changed=[],all=[];
 for(const seed of r.hold){
  const a=Y.arena(seed,r.profile),b=Y.arena(seed,r.profile);
  for(let i=0;i<24;i++){
   Y.turn(a,x=>Y.run(r.previous.tape,x));Y.turn(b,x=>Y.run(r.next.tape,x));
   const x=a.latest,y=b.latest;if(!x||!y)continue;
   const pair={day:i+1,seed,items:[x,y]};all.push(pair);
   if(x.a!==y.a||x.b!==y.b||x.k!==y.k||x.count!==y.count)changed.push(pair)
  }
 }
 return changed.length?changed:all
}
const key='genesis700.experiments.v1';
const native=()=>g.GenesisAI&&typeof g.GenesisAI.buildBranch==='function';
let store={trials:[],counter:0,net:null,automatic:false,lastDay:0},host=null,screen=null,job=null,info='',receipt=null;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function persist(){
 try{localStorage.setItem(key,JSON.stringify(store))}catch(e){info='Нет места для истории опытов. Сохранение игры не менялось.'}
}
function restore(){
 try{
  const x=JSON.parse(localStorage.getItem(key));
  if(x&&x.version===installed.revision&&Number.isSafeInteger(x.counter)&&x.counter>=0&&Array.isArray(x.trials)&&x.trials.length<=5&&Y.validNet(x.net)){
   for(const r of x.trials){
    Y.source(r.previous);Y.source(r.next);if(!Array.isArray(r.hold)||r.hold.length!==18||!r.hold.every(Number.isInteger)||!Array.isArray(r.profile)||r.profile.length!==12||!r.profile.every(Number.isInteger)||!Array.isArray(r.validation)||r.validation.length!==2)throw Error()
   }
   store=x
  }
 }catch(e){}
 store.version=installed.revision;
 if(native())try{
  const v=JSON.parse(g.GenesisAI.lastBranch());
  if(v&&/^[a-f0-9]{64}$/.test(v.sha)&&Number.isSafeInteger(v.size)){Y.source(v);receipt=v}
 }catch(e){}
}
function latest(){
 if(native())return receipt||installed;
 return store.trials.find(x=>x.accepted)?.next||installed
}
let comparison=null;
function reports(){
 const base=history.at(-1)?.next;
 if(base&&installed.revision!==base.revision&&!comparison){
  // A local child APK contains the new source, but not its parent's private trials.
  const profile=Y.profile(),hold=Array.from({length:18},(_,i)=>710000+i);
  const validation=[Y.evaluate(base.tape,hold,profile,24),Y.evaluate(installed.tape,hold,profile,24,installed.score)];
  comparison={diagnostic:true,previous:base,next:plain(installed),profile,hold,validation}
 }
 return [...store.trials,...(comparison?[comparison]:[]),...history.slice().reverse()]
}
function redraw(){if(screen)screen.update()}
function onBuilt(raw){
 if(!job?.pending)return;
 try{
  const r=JSON.parse(raw);
  if(!/^[a-f0-9]{64}$/.test(r.sha)||!Number.isSafeInteger(r.size)||r.revision!==job.pending.revision||!same(r.tape,job.pending.tape))throw Error();
  receipt=r;info='Ветка №'+r.revision+' собрана и подписана на этом устройстве. Сохрани APK, чтобы установить её отдельно.'
 }catch(e){info='Сборка не завершена. Предыдущая версия остаётся доступной.'}
 job=null;persist();redraw()
}
g.genesisBuilt=onBuilt;
g.genesisSaved=ok=>{info=ok?'APK сохранён. Открой его в папке, которую выбрал при сохранении.':'Не получилось сохранить APK. Выбери другую папку.';redraw()};
function begin(world,auto=false){
 if(job)return;
 const parent=latest();
 const seed=7001+store.counter;
 const p=world?Y.profile(world):Y.profile();
 const process=Y.trial(parent,p,seed,store.net);
 job={count:0,profile:p,epoch:0};info='EGO подбирает выражения и проверяет их на копиях.';redraw();
 function next(){
  try{
   Object.assign(job,process.batch());
   if(job.epoch<6){redraw();requestAnimationFrame(next);return}
   const {report:r,net}=process.finish();
   store.net=net;store.counter++;store.trials.unshift(r);store.trials.length=Math.min(store.trials.length,5);persist();
   if(screen)screen.select(r);
   if(r.accepted&&native()){
    job.pending=r.next;info='Собираю APK и проверяю подпись…';redraw();
    if(!g.GenesisAI.buildBranch(r.next.revision,JSON.stringify(r.next.tape)))onBuilt('');
    return
   }
   info=r.accepted?'EGO переписал модуль. В этой копии можно скачать его исходник.':'Проект отклонён. EGO сохранил прежний модуль и учёл результат в следующем поиске.';
   job=null;redraw()
  }catch(e){job=null;info='Опыт прерван. Действующая версия сохранена.';redraw()}
 }
 requestAnimationFrame(next)
}
function mount(doc,world){
 const $=k=>doc.getElementById(k),say=(k,v)=>$(k).textContent=String(v),bind=(k,f)=>$(k).onclick=f;
 const pressed=(k,v)=>$(k).setAttribute('aria-pressed',String(v));
 let report=reports()[0],after=true,pairs=[],at=0,java=false;
 function select(v){
  report=v;after=true;at=0;pairs=replay(report);update()
 }
 function showMap(){
  const pair=pairs[at],route=pair?.items[+after];
  $('islands').innerHTML=map(route,pair?.day||1,pair?.seed||1);
  say('leg','Опыт · день '+(pair?.day||1)+' · '+(after?'после':'до'));
  say('cargo',route?Y.ports[route.a]+' → '+Y.ports[route.b]+'　·　'+(route.k?'Вода':'Еда')+' ×'+route.count+'　·　Путь '+route.x[5]:'Нет рейса');
  pressed('after',after);pressed('before',!after)
 }
 function code(){
  const r=report;
  pressed('java',java);pressed('js',!java);say('language',java?'EgoDispatch.java':'ego-dispatch.js');
  $('code').innerHTML=renderDiff(Y.source(r.previous,java),Y.source(r.next,java));
  say('expression',Y.describe(r.next.tape));
  say('fields',Y.fields.map((s,i)=>'x['+i+']　'+s).join('\n')+'\n\nЧем выше оценка, тем раньше этот груз отправится. Минусом отмечены удалённые строки, плюсом добавленные.'+(java?' На телефоне пробная ветка использует JavaScript. Полная сборка пересобирает оба файла.':''))
 }
 function update(){
  const r=report,[a,b]=r.validation,diff=a.miss-b.miss;
  say('badge','В игре №'+installed.revision);
  say('small',job?'ИДЁТ РАЗРАБОТКА':r.diagnostic?'ВЕТКА И ОСНОВНАЯ ИГРА':r.accepted?'ПРОВЕРКА · ПРОЙДЕНА':'ПРОЕКТ ОТКЛОНЁН');
  say('result',job?(job.pending?'Сборка ветки №'+job.pending.revision:'Проверено '+job.count+' из 60'):diff>0?'На '+missed(diff)+' меньше':diff===0?'Столько же пропусков':'На '+missed(-diff)+' больше');
  const meter=(name,v,first)=>'<div class="metric"><span>'+name+'</span><b>'+escape(label(v))+'</b></div><div class="meter '+(first?'first':'')+'"><i style="width:'+Math.round(100*v/Math.max(1,a.miss,b.miss))+'%"></i></div>';
  $('chart').innerHTML=meter('До · код №'+r.previous.revision,a.miss,true)+meter('После · вариант №'+r.next.revision,b.miss,false);
  say('proof','Пропущенные пайки на 18 картах за 24 дня. Всего нужно '+label(a.need)+'. '+(r.diagnostic?'Это отдельное сравнение на новых картах. Журнал обучения остался в основной игре.':'Изменено весов сети — '+r.changes+' из 509.'));
  $('evolve').disabled=!!job;say('evolve',job?'EGO работает…':native()?'Запустить EGO и собрать APK':'Запустить EGO');
  $('progress').hidden=!job;if(job)$('progress').querySelector('i').style.width=job.count*100/60+'%';
  say('message',info||(native()?'EGO сам изменит код и соберёт отдельный APK, если проект пройдёт проверку.':'Это опыт с переправой. Создание APK выполняется в разделе «Автосборка EGO» основной игры.'));
  $('apk').hidden=!receipt;$('apk').disabled=!!job;$('receipt').hidden=!receipt;
  if(receipt){
   say('apk','Сохранить APK · ветка №'+receipt.revision);
   say('sign','Genesis · Ветка\norg.didson.genesis.seed\n'+label(receipt.size)+' байт\nSHA-256\n'+receipt.sha+'\n\nПробная игра запускается отдельно. На устройстве используется локальный ключ. Удаление основной игры может лишить следующие ветки возможности обновить эту копию.')
  }
  $('download').hidden=!!world;
  $('live').hidden=!world;
  if(world){
   const f=world.ferry;
   say('liveTitle',f?'Перевезено грузов · '+f.carried:'Сохранение из прошлой версии');
   const t=f?.log?.[0];
   say('places',t?'Последний рейс · '+world.homes[t.from].name+' → '+world.homes[t.to].name+' · '+(t.k?'вода':'еда')+' ×'+t.count+(t.ok?'':' · возврат'):f?'Переправа работает, когда у одних жителей есть избыток, а у других мало запасов.':'Для старых миров новая переправа включается вручную. Предыдущие задания сохранятся.');
   $('enable').hidden=!!f;$('automatic').hidden=!native();
   say('automatic',store.automatic?'Остановить авторазработку':'Включить авторазработку');
   say('autoNote',native()?'Раз в 30 игровых дней EGO проведёт новый отбор в открытой игре. После успешной проверки новый APK заменит последнюю пробную сборку в приложении. Установка всегда вручную.':'Пробная ветка живёт независимо от основной игры.')
  }
  $('releases').innerHTML=reports().map((v,i)=>'<button data-report="'+i+'" class="log" aria-pressed="'+(v===r)+'"><div>№'+v.previous.revision+' → №'+v.next.revision+'<span>'+(v.diagnostic?'Сравнение с основной игрой':escape(v.accepted?'Отбор пройден':'Отклонено')+' · опыт '+escape(v.seed))+'</span></div><b>'+escape(v.validation[0].miss)+' → '+escape(v.validation[1].miss)+'</b></button>').join('');
  code()
 }
 bind('back',close);$('back').hidden=!world;
 bind('before',()=>{after=false;showMap()});bind('after',()=>{after=true;showMap()});
 bind('swap',()=>{at=(at+1)%Math.max(1,pairs.length);showMap()});
 bind('js',()=>{java=false;code()});bind('java',()=>{java=true;code()});
 bind('diff',()=>$('sources').scrollIntoView({block:'start'}));
 bind('evolve',()=>begin(world));bind('apk',()=>g.GenesisAI.saveBranch());
 bind('download',()=>{
  const code=Y.source(report.next,java),a=document.createElement('a'),url=URL.createObjectURL(new Blob([code],{type:'text/plain;charset=utf-8'}));
  a.href=url;a.download=java?'EgoDispatch.java':'ego-dispatch.js';a.click();setTimeout(()=>URL.revokeObjectURL(url),5000)
 });
 bind('enable',()=>{g.GenesisFerry.enable(world);persistWorld();update()});
 bind('automatic',()=>{store.automatic=!store.automatic;store.lastDay=world.day;store.net??=Y.network((7001+store.counter)^0x7517ab);persist();update()});
 $('releases').onclick=e=>{const b=e.target.closest('[data-report]');if(b){select(reports()[+b.dataset.report]);showMap();$('islands').scrollIntoView({block:'center'})}};
 select(report);showMap();
 return {update,select:r=>{select(r);showMap()}}
}
function open(){
 if(host||!s.united||protectedStorage||spanJob)return;
 const active=g.GenesisGenome?.current;
 installed=active?{revision:active.edition+2,tape:active.route,score:x=>Y.run(active.route,x)}:g.GenesisDispatch;
 comparison=null;
 spanLocks.add('dock700');host=document.createElement('div');host.id='dock700';
 const doc=host.attachShadow({mode:'open'});doc.innerHTML='<style>'+css+'</style>'+markup;
 document.body.appendChild(host);document.body.classList.add('dockOpen');
 try{screen=mount(doc,s.united);host.dataset.ready='yes'}catch(e){close();throw e}
}
function close(){
 if(!host)return false;host.remove();host=null;screen=null;document.body.classList.remove('dockOpen');
 spanLocks.delete('dock700');g.UnitedView?.frame();return true
}
function tick(w){
 if(!store.automatic||!native()||job||host||!w||w.ended||document.hidden)return;
 if(w.day<store.lastDay)store.lastDay=w.day;
 if(w.day-store.lastDay>=30){store.lastDay=w.day;persist();begin(w,true)}
}
function demo(doc){screen=mount(doc,null);doc.body.dataset.ready='yes'}
const api={markup,css,mount,open,close,tick,demo,replay};
g.GenesisDock=api;
if(typeof module!=='undefined')module.exports=api;else restore()
})(globalThis);
