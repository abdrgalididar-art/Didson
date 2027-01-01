(function(g){
'use strict';
const C=g.Crafts900,G=g.GenesisGenome,Y=g.GenesisYard,A=g.GenesisAI,child=g.World800;
const native=!!(A&&typeof A.compile800==='function'),web=!native&&!child&&['900','1000','1100','1200'].includes(g.document?.documentElement?.dataset?.browser),supported=native||!!child||web;
const guard=native||web&&['1100','1200'].includes(g.document.documentElement.dataset.browser);
const key=web?'genesis.900.preview':'genesis.800.autonomy.v2',copy=v=>JSON.parse(JSON.stringify(v));
let memory={enabled:true,day:0,net:null,history:[],counter:0,baseline:false},receipt=null,stage=null,world=null,screen=null,host=null,last=0;
let error='',notice='',demo=false,started=false,failures=0,queued=0,pending=null;
const readable=n=>Number(n).toLocaleString('ru-RU');
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const eqPlan=(a,b)=>a?.edition===b?.edition&&same(a?.rules,b?.rules)&&same(a?.look,b?.look)&&same(a?.route,b?.route)&&same(a?.crafts,b?.crafts)&&same(a?.school,b?.school);
function read(raw){
 const r=JSON.parse(raw);
 if(!r||!G.valid(r.plan)||!['sha','source','dex'].every(k=>/^[a-f0-9]{64}$/.test(r[k]))||!Number.isInteger(r.size))throw Error('Некорректная квитанция');
 return r
}
// A portable project contains data only. Signing credentials and build receipts
// belong to one Android installation and can never be restored from a JSON file.
function samples(){
 return copy({observed:G.observed,counts:G.counts})
}
const natural=(n,limit=1e12)=>Number.isSafeInteger(n)&&n>=0&&n<=limit;
function validSamples(v){
 return v&&Array.isArray(v.counts)&&v.counts.length===5&&v.counts.every(n=>natural(n))&&
  Array.isArray(v.observed)&&v.observed.length===5&&v.observed.every((a,k)=>Array.isArray(a)&&a.length===Math.min(v.counts[k],24)&&a.every(x=>Array.isArray(x)&&x.length===6&&x.every(y=>Number.isFinite(y)&&Math.abs(y)<1e9)))
}
function applySamples(v){
 G.observed.forEach((a,i)=>{a.length=0;a.push(...copy(v.observed[i]));G.counts[i]=v.counts[i]})
}
function numeric(v,d=0){
 if(d>12)return false;
 if(v===null||typeof v==='boolean')return true;
 if(typeof v==='number')return Number.isFinite(v)&&Math.abs(v)<=Number.MAX_SAFE_INTEGER;
 if(!v||typeof v!=='object')return false;
 if(Array.isArray(v))return v.length<=96&&v.every(a=>numeric(a,d+1));
 const keys=Object.keys(v);
 return keys.length<=48&&keys.every(k=>/^[a-zA-Z][a-zA-Z0-9]{0,31}$/.test(k)&&k!=='constructor'&&k!=='prototype'&&numeric(v[k],d+1))
}
function traceOK(t){
 if(!t||!C.valid(t.device)||!Array.isArray(t.points)||t.points.length<1||t.points.length>4||t.days!==30*t.points.length||
    !natural(t.repairOf,7)||!natural(t.cause,8)||typeof t.passed!=='boolean'||t.passed!==(t.cause===0)||t.passed&&t.days!==120||
    ![t.start,t.end,t.gain].every(Number.isFinite))return false;
 return t.points.every((p,i)=>Array.isArray(p)&&p.length===4&&natural(p[2])&&p[3]===(i===t.points.length-1?t.cause:0)&&
  p.slice(0,2).every(a=>Array.isArray(a)&&a.length===9&&a.every((n,k)=>natural(n,k===0?56:k===5||k===6?10000:1e12))))
}
function tracesOK(v){
 if(v===undefined)return true;
 return Array.isArray(v)&&v.length<=7&&v.every((t,j)=>t&&typeof t==='object'&&
  (t.points===undefined&&t.repairOf===undefined&&t.device===undefined||traceOK(t)&&t.repairOf<=j&&(!t.repairOf||!!v[t.repairOf-1]?.cause)))
}
function historyOK(v){
 const r=v?.report;
 return !!v&&natural(v.day)&&typeof v.applied==='boolean'&&G.valid(v.plan)&&G.valid(v.parent)&&
   r&&tracesOK(r.design?.trials)&&natural(r.seed)&&Array.isArray(r.accepted)&&r.accepted.every(i=>natural(i,4))&&Array.isArray(r.loss)&&Array.isArray(r.ferry)&&
   (!r.school||(Array.isArray(r.school.changed)&&r.school.changed.length===2&&r.school.changed.every(t=>typeof t==='boolean')))&&
   (!v.replay||v.replay.before&&v.replay.after)
}
function validArchive(v){
 if(!numeric(v)||v.v!==1||JSON.stringify(v).length>220000||!natural(v.counter,950000)||!natural(v.day)||typeof v.enabled!=='boolean'||typeof v.baseline!=='boolean')return false;
 return G.valid(v.plan)&&(!v.counter||!!v.net)&&(!v.net||Y.validNet(v.net))&&(!v.deviceNet||C.validNet(v.deviceNet))&&
  Array.isArray(v.history)&&v.history.length<=6&&v.history.every(historyOK)&&validSamples(v.samples)
}
function archive(){
 if(!canArchive||stage)throw Error('Дождись завершения сборки');
 const v=copy({v:1,plan:active(),counter:memory.counter,enabled:memory.enabled,baseline:!!memory.baseline,day:memory.day,net:memory.net||null,
  deviceNet:memory.deviceNet||null,history:memory.history,samples:samples()});
 if(!validArchive(v))throw Error('Память EGO повреждена');
 return v
}
const canArchive=!!(native||web)&&!child;
function transfer(v,install){
 if(!canArchive||stage||!validArchive(v))return false;
 const m=copy(v),p=m.plan;delete m.plan;delete m.v;
 if(web)m.webPlan=p;
 else if(!eqPlan(receipt?.plan||G.seedPlan(),p)){
  m.imported=p;m.localEdition=receipt?.plan.edition||0
 }
 // Persist before installing. A failed world write is rolled back using the
 // original (possibly absent) backing value. No receipt is manufactured.
 const old=memory,raw=localStorage.getItem(key),oldPlan=G.current,cache=samples(),oldWorld=world,alarm=queued;
 let written=false,ok=false;
 try{
  localStorage.setItem(key,JSON.stringify(m));written=true;
  memory=m;applySamples(m.samples);G.install(m.baseline||!p.edition?null:p);
  if(!install())return false;
  ok=true
 }finally{
  if(!ok){
   memory=old;world=oldWorld;G.install(oldPlan);applySamples(cache);
   if(written){if(raw===null)localStorage.removeItem(key);else localStorage.setItem(key,raw)}
  }
 }
 if(alarm)clearTimeout(alarm);
 if(queued&&queued!==alarm)clearTimeout(queued);
 queued=0;started=false;failures=0;last=Date.now();error='';
 notice=m.imported?'Правила и обучение восстановлены. Следующий APK получит местный номер.':'Мир и обучение EGO восстановлены.';
 return true
}

function restore(){
 if(child)return;
 try{
  const v=JSON.parse(localStorage.getItem(key));
  if(v&&typeof v.enabled==='boolean'&&Number.isSafeInteger(v.counter)&&v.counter>=0&&Array.isArray(v.history)&&v.history.length<=6&&v.history.every(t=>G.valid(t.plan)&&G.valid(t.parent)&&t.report&&Array.isArray(t.report.accepted))&&(!v.net||Y.validNet(v.net)))memory=v
 }catch{}
 if(validSamples(memory.samples))applySamples(memory.samples);
 if(web){if(!G.valid(memory.webPlan))delete memory.webPlan;else if(!memory.baseline&&memory.webPlan.edition)G.install(memory.webPlan)}
 if(native){
  try{const r=A.release800();if(r)receipt=read(r)}catch{error='Не удалось прочитать последнюю сборку. Автоматический запуск приостановлен.';memory.enabled=false}
  if(memory.imported&&(!G.valid(memory.imported)||memory.localEdition!==(receipt?.plan.edition||0))){delete memory.imported;delete memory.localEdition}
  if(memory.imported){if(!memory.baseline&&memory.imported.edition)G.install(memory.imported);notice='Перенесённые знания EGO. Следующая сборка получит номер этого устройства.'}
  else if(receipt&&!memory.baseline)G.install(receipt.plan);
  if(receipt&&!memory.imported&&!receipt.plan.school)notice='Установлена версия 1200.3. Готовлю школу наставников.' 
 }
}
function save(){
 if(demo||child)return;
 try{memory.samples=samples();localStorage.setItem(key,JSON.stringify(memory))}catch{notice='Нет места для журнала. Сама сборка хранится отдельно.'}
}
function active(){return child?.plan||memory.imported||receipt?.plan||(web&&memory.webPlan)||memory.history.find(x=>x.applied)?.plan||G.seedPlan()}
function render(){if(screen)screen.update();g.Futures1100?.update()}
function finish(ok,text){
 if(stage&&pending){
  pending.applied=ok;memory.history.unshift(pending);memory.history.length=Math.min(6,memory.history.length)
 }
 if(ok){failures=0;notice=text;error=''}else{failures++;error=text;notice=''}
 memory.day=world?.day||0;last=Date.now();stage=null;pending=null;save();render();
 if(!ok&&(web||native)&&memory.enabled&&!memory.baseline&&failures<3)queue(15000)
}
function compiled(raw){
 if(!stage||!pending||!stage.wait)return;
 try{
  const r=read(raw);
  if(!eqPlan(r.plan,pending.plan))throw Error('Программа изменилась');
  receipt=r;delete memory.imported;delete memory.localEdition;
  if(!memory.baseline)G.install(r.plan);
  finish(true,r.saved?'APK готов в папке Download/Genesis.':'APK сохранён внутри игры. Выбери папку для своей копии.')
 }catch{finish(false,'Сборка не завершена. Прежний код сохранён. Проверь свободное место.')}
}
function saved(ok){notice=ok?'Копия сохранена.':'Не удалось сохранить копию.';render()}
function begin(){
 if(child||stage||(!demo&&!native&&!web))return;
 if(world&&!world.tech){error='В этом мире отключено ремесло.';render();return}
 if(queued){clearTimeout(queued);queued=0}
 notice='';error='';
 const parent=active(),profile=world?Y.profile(world):Y.profile();
 const task=G.trial(parent,profile,memory.counter,memory.net);
 const edition=native?(receipt?.plan.edition||0)+1:parent.edition+1;
 stage={edition,n:0,label:'Обучение сети',wait:false};render();
 const reference={guard};
 let test=null,steps=0,early=null,days=guard?120:60,origin=null,reduce=[],cut=0,design=null;
 let points=[],amended=false,repairOf=0;
 const fields=['people','water','food','miss','dead','dry','lean','proofs','made'];
 const snapshot=v=>fields.map(k=>v[k]);
 const label=()=>{stage.label=(repairOf?'Исправление':cut?'Попытка '+(cut+1):'Два мира')+' · '+Math.floor(steps/2)+' из '+days+' д.'};
 function retry(){
  if(cut>=reduce.length)return false;
  const [keep,choice,ref]=reduce[cut++];repairOf=ref||0;points=[];
  pending.report.design.choice=choice;
  const next=copy(pending.plan);
  for(let k=0;k<5;k++)if(!keep.includes(k))next.rules[k]=parent.rules[k];
  if(!keep.includes(5))next.route=parent.route;
  next.crafts=design.choices[choice];pending.candidate=next;pending.keep=keep;stage.n=11;
  steps=0;early=null;label();
  test=G.rehearsal(g.GenesisUnited,origin,parent,next,days,reference);return true
 }
 function loop(){
  try{
   if(!stage)return;
   if(stage.n<11){
    stage.n=task.batch();render();
    if(stage.n<11){requestAnimationFrame(loop);return}
    const result=task.finish();result.plan.edition=edition;memory.net=result.net;memory.counter++;
    pending={parent,plan:result.plan,report:result.report,day:world?.day||0,applied:false};
    if(!world&&!result.report.ok){finish(false,'Ни одно изменение не улучшило контрольный результат. Действующий мир сохранён.');return}
    if(world){
     origin=copy(world);
     const offered=result.report.accepted.concat(result.report.route?[5]:[]);
     design=C.invent(origin,parent.crafts||[],memory.counter,memory.deviceNet);
     memory.deviceNet=design.net;
     pending.report.design=design.report;pending.report.design.choice=0;
     result.plan.crafts=design.choices[0];
     const selection=G.school.invent(origin,parent.school,memory.net);
     result.plan.school=selection.program;
     pending.report.school=selection.report;
     // Try isolating the new module and trying alternative finalists. Every
     // attempt starts with the very same snapshot. Never promote a dormant rule.
     reduce=[[[],0],[offered,1],[[],2],[[],3],[[],4]];
     if(!offered.length)reduce.shift()
     test=G.rehearsal(g.GenesisUnited,origin,parent,result.plan,days,reference);stage.n=11;label()
    }
   }
   if(test){
    // Yield between half-days when a busy settlement exceeds the frame budget.
    const clock=g.performance,until=clock?clock.now()+10:Infinity;
    for(let j=0;j<5;j++){
     steps=test.step();
     if(steps%60===0||clock&&clock.now()>=until)break
    }
    stage.n=11+Math.floor(steps*12/(days*2));label();render();
    if(steps%60){requestAnimationFrame(loop);return}
    const mark=steps/2,report=test.review(mark);
    if(guard)points.push([snapshot(report.before),snapshot(report.after),report.fired,report.cause]);
    if(mark===30)early=report;
    if(report.ok&&mark<days){requestAnimationFrame(loop);return}
    report.days=mark;
    if(mark>30)report.early=early;
    pending.replay=report;
    const row=pending.report.design,offer=pending.candidate||pending.plan;
    row.trials??=[];
    const assessment=C.feedback(memory.deviceNet,origin,offer.crafts.at(-1),report);
    row.trials.push(assessment);
    assessment.days=mark;
    if(guard){
     Object.assign(assessment,{points,device:offer.crafts.at(-1),repairOf,cause:report.cause});
     if(!report.ok&&!amended){
      const repaired=C.revise(offer.crafts,report,parent.crafts||[]);
      if(repaired){
       amended=true;
       const keep=pending.keep||pending.report.accepted.concat(pending.report.route?[5]:[]);
       reduce.unshift([keep,design.choices.push(repaired)-1,row.trials.length])
      }
     }
    }
    row.training+=6;
    if(!report.ok&&row.trials.length===1&&reduce[0]?.[1]===0&&!report.fired)reduce.shift();
    if(!report.ok&&retry()){requestAnimationFrame(loop);return}
    if(!report.ok){finish(false,report.fired?'В копии мира ухудшились условия жизни. Сборка отменена.':'Новое устройство осталось без дела. Предыдущая версия сохранена.');return}
   }
   if(pending.keep){
    const {candidate,keep,report}=pending;
    pending.plan=candidate;delete pending.candidate;delete pending.keep;
    report.accepted=keep.filter(k=>k!==5);report.route=keep.includes(5);
    report.loss.forEach((x,i)=>{if(!keep.includes(i))x[2]=x[0]});report.retries=cut
   }
   if(pending.report.design)pending.report.ok=true;
   if(web){
    memory.webPlan=copy(pending.plan);
    if(!memory.baseline)G.install(memory.webPlan);
    finish(true,'Чертёж работает в игре. Для сборки APK открой приложение Android.');return
   }
   if(demo){finish(true,'Готов новый исходник. Для компиляции APK нужна игра на Android.');return}
   stage.label='Компиляция DEX и подпись';stage.wait=true;stage.n=24;render();
   if(!A.compile800(JSON.stringify(pending.plan)))compiled('')
  }catch(e){console.error('EGO800',String(e));finish(false,'Не удалось проверить проект. Прежний код сохранён.')}
 }
 requestAnimationFrame(loop)
}
function queue(ms){
 if(queued||stage||!memory.enabled||child||(!native&&!web))return;
 queued=setTimeout(()=>{queued=0;if(memory.enabled&&!memory.baseline&&!document.hidden&&world&&world.tech&&!world.ended)begin();else if(!active().school)started=false},ms)
}
function tick(w){
 if(!supported)return;
 world=w;
 if(child||w.v!==600||!w.tech)return;
 if(!started){started=true;last=Date.now();if(!memory.baseline&&!active().school)queue(web?750:2500)}
 if(!memory.enabled||stage||document.hidden||w.ended)return;
 if(memory.day>w.day){memory.day=w.day;save()}
 if(!memory.baseline&&w.day-memory.day>=30&&Date.now()-last>45000)queue(180)
}
function status(){
 if(child)return 'Мир №'+child.plan.edition+'  ·  Код на устройстве';
 if(stage)return stage.label+'  ·  '+Math.round(stage.n*4)+'%';
 if(memory.baseline)return 'Исходные правила · Пауза';
 if(world&&!world.tech)return 'Ремесло отключено в этом мире';
 if(!memory.enabled)return 'Авторазработка выключена';
 if(error)return 'Вариант отклонён · открыт журнал';
 if(web)return memory.webPlan?'Правила №'+memory.webPlan.edition+' в игре':'Подготовка опыта';
 if(memory.imported)return 'Обучение восстановлено · код №'+memory.imported.edition;
 if(receipt)return 'APK №'+receipt.plan.edition+' готов  ·  '+(receipt.saved?'Download/Genesis':'внутри игры');
 return 'Автосборка включена  ·  На телефоне'
}
const markup=`<main>
<header><div class="word"><i></i>Genesis <b>1200.3</b></div><button id="close">К миру</button></header>
<div class="over" id="over"></div>
<h1 id="name">Автосборка EGO</h1>
<div class="poster" id="art"></div>
<div class="line"><b id="phase"></b><span id="pct"></span></div>
<div id="track"><i></i></div>
<p role="status" id="status"></p>
<div id="release">
 <div class="pair"><button id="apk">Копия APK</button><button id="zip">Исходники ZIP</button></div>
 <details><summary>Проверить сборку</summary><div id="signature"></div></details>
</div>
<button id="run" class="primary">Запустить EGO</button>
<button id="toggle">Приостановить авторазработку</button>
<button id="reset">Вернуть исходные правила игры</button>
<section><div class="over" id="hint"></div><h2 id="title"></h2><p id="outcome"></p>
<nav id="tabs"></nav><div id="snippet"><b id="sourceName"></b><p id="reason"></p><pre id="code"></pre><button id="file">Скачать функцию</button></div>
</section>
<section id="record"><div class="over">Проверка на копиях</div><h2>Два варианта · <span id="trialDays">60</span> дней</h2><div id="result"></div></section>
<section id="chart"><div class="over">История</div><div id="history"></div></section>
<section id="probes"><div class="over">Исполнение</div><h2>Какие файлы работают</h2><div id="counts"></div></section>
<section><div class="over">Как это устроено</div><p id="explainer"></p><p>Сеть выбирает выражения из ограниченного набора операций. В приложении EGO сравнивает две копии мира. Новая версия не должна увеличить число голодных смертей и пропущенных пайков или сократить население.</p><p id="scope"></p></section>
<footer>GENESIS　 /　 EGO　 /　 1200.3</footer></main>`;
const css=`*{box-sizing:border-box}body,:host{display:block;margin:0;color:#fff7df;background:#0d2027;font:15px/1.45 system-ui,sans-serif;color-scheme:dark;font-variant-numeric:tabular-nums;letter-spacing:normal;min-height:100%}main{max-width:624px;padding:16px 16px 48px;margin:auto;text-align:left}
header,.line,.row{display:flex;align-items:center;justify-content:space-between;gap:10px}
.word{display:flex;gap:8px;align-items:center;font-size:23px;font-weight:800;letter-spacing:-1px}.word b{font-size:13px;color:#a8c8c5;letter-spacing:0}
.word i{display:block;width:19px;height:24px;transform:rotate(-14deg);border-radius:16px 16px 16px 3px;background:#8ce5c0;box-shadow:6px 3px #ffc16b;margin:0 6px 0 2px}
h1,h2{margin:3px 0 15px;line-height:1.12;letter-spacing:-.045em}h1{font-size:clamp(29px,8vw,42px)}h2{font-size:23px}
.over,footer{text-transform:uppercase;letter-spacing:.16em;font-size:11px;font-weight:760;color:#93e8c7;line-height:1.3;margin:22px 0 7px}
button{appearance:none;font:inherit;font-size:14px;font-weight:690;line-height:1.2;color:#fbf8e7;background:#1e3d45;border:1px solid #3d5a61;border-radius:14px;min-height:45px;padding:10px 12px;cursor:pointer;touch-action:manipulation}button:disabled{opacity:.6}button:focus-visible,summary:focus-visible{outline:2px solid #fff}
.poster{border-radius:24px;overflow:hidden;background:#1e4754;line-height:0}svg{width:100%;height:auto}
.line{margin:16px 0 9px;font-size:16px}.line span{white-space:nowrap;color:#9ee5c9;font-weight:750;font-size:13px}#track{height:6px;border-radius:6px;background:#2a4449;overflow:hidden}#track i{display:block;height:100%;background:#98eac9;transition:width .25s}
main>button,#file{width:100%;margin-top:10px}.primary,#apk{background:#94e9c4;color:#10322d;border:0;font-size:16px}.primary{min-height:53px}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin:13px 0}#zip{background:#ffdc99;color:#353321;border:0}
p,.row,#signature{overflow-wrap:anywhere;color:#c1d6d7;font-size:14px;line-height:1.45;margin:9px 0}
#status{min-height:38px}#signature{white-space:pre-line;font-size:13px}details{margin:4px 0 9px}summary{cursor:pointer;color:#ffdb95;font-size:14px;padding:8px 0}
section{padding:17px;background:#16333c;border:1px solid #304e54;border-radius:19px;margin-top:15px;overflow-wrap:anywhere}section .over{margin-top:1px}section h2{margin-bottom:7px}
nav{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:13px 0 15px}nav button{padding:7px;font-size:13px}nav button[aria-pressed=true]{background:#ffdb95;color:#24333a}#snippet{min-width:0}#snippet b{color:#a1ebcb}pre{white-space:pre-wrap;overflow-wrap:anywhere;padding:13px;border-radius:12px;background:#091d25;color:#b3ebcf;font:12px/1.55 monospace;text-align:left;max-height:235px;overflow:auto;margin:10px 0 0}
.row{padding:9px 0;border-bottom:1px solid #2b515a;margin:0}.row:last-child{border:0}.row b{color:#ffdda3}.row span{max-width:74%}footer{text-align:center;opacity:.74}
[hidden]{display:none!important}
@media(max-width:357px){main{padding:12px}.word{font-size:20px}section{padding:13px}button{font-size:13px;padding:9px}nav button{font-size:12px}}
@media(prefers-reduced-motion:reduce){#track i{transition:none}.rotor{animation:none!important}}
.rotor{animation:wind 18s linear infinite;transform-origin:190px 64px}@keyframes wind{to{transform:rotate(360deg)}}`;

function art(p){
 const tone=137+p.look[0]%144,trees=[],dots=[];
 for(let i=0;i<43;i++)dots.push('<circle cx="'+(i*137%406)+'" cy="'+(i*73%93)+'" r="'+(i%4?.68:1.2)+'" fill="#fff7c9" opacity=".7"/>');
 for(const [x,y,k] of [[80,104,1],[61,114,.84],[107,109,.82],[133,131,.75],[299,92,.64],[324,112,1.02],[342,119,.69],[267,138,.75],[119,83,.71]]){
  trees.push('<g transform="translate('+x+' '+y+') scale('+k+')"><path d="M-3 3V-19H3V3" fill="#835544"/><path d="M0-51-10-29H-6L-15-13H-11L-18-3H18L11-13H15L6-29H10Z" fill="#236258"/><path fill="#439870" d="M0-51V-3H18L11-13H15L6-29H10Z"/></g>')
 }
 const house=(x,y,k,c)=>'<g transform="translate('+x+' '+y+') scale('+k+')"><path fill="#a96449" d="M-18-20L3-20 19-13V0H-18Z"/><path fill="#fee2ad" d="M-17 0V-17L-4-29 9-17V0Z"/><path fill="'+c+'" d="M-22-16-5-33H11L27-16H5L-5-27-16-16Z"/><rect x="-6" y="-12" width="8" height="12" fill="#724635"/><rect x="12" y="-11" width="5" height="6" fill="#ffe282"/></g>';
 const houses=house(140,104,.95,'#d97751')+house(256,98,.93,'#d86b4b')+house(283,113,.75,'#d99844')+house(224,126,.76,'#df7f55');
 const blades=[0,90,180,270].map(r=>'<path d="M190 64V19H181L184 57H190" transform="rotate('+r+' 190 64)" fill="#ffe1a0" stroke="#985736" stroke-width="1.3"/>').join('');
 return '<svg role="img" aria-label="Остров с мельницей над тремя слоями проекта" viewBox="0 0 408 203"><defs><linearGradient id="night" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#142d44"/><stop offset="1" stop-color="hsl('+tone+' 45% 31%)"/></linearGradient></defs><rect width="408" height="203" fill="url(#night)"/>'+dots.join('')+
 '<circle cx="304" cy="41" r="23" fill="#ffdfa0"/><path d="M0 110L66 50 144 105 241 43 312 95 384 66 408 84V203H0Z" fill="#254d58"/><path d="M0 95L61 124 174 61 226 105 314 81 408 125V203H0Z" fill="#2e6468"/><path fill="#195257" d="M0 128H408V203H0Z"/>'+
 [0,1,2].map(i=>'<g transform="translate(0 '+(-14*i)+')"><path d="M56 126Q29 134 61 147L175 188Q203 197 231 188L352 148Q383 136 352 126L212 87Z" fill="'+['#0e3648','#106072','#7b6448'][i]+'"/><path d="M60 128Q39 135 63 142L182 181Q203 187 228 180L345 142Q370 135 347 128L221 88Q202 82 184 88Z" fill="'+['#7dd9d6','#ffcf86','#a6cf7f'][i]+'"/></g>').join('')+
 '<path d="M97 111L239 74 303 92 217 142Z" fill="#8ebb6f"/><path d="M119 104Q182 140 271 98M190 97L200 128 183 148" fill="none" stroke="#f4d999" stroke-width="7"/>'+trees.join('')+houses+
 '<path d="M175 114L182 55H205L214 114Z" fill="#c58658"/><path d="M171 112L180 55H197L204 112Z" fill="#ffedbe"/><path d="M172 57 188 35H198L214 57Z" fill="#db7944"/><path d="M183 112V100Q188 93 193 100V112Z" fill="#794636"/><g class="rotor">'+blades+'</g><circle cx="190" cy="64" r="5" fill="#975638"/><g stroke="#6eb9b6" opacity=".75" stroke-linecap="round"><path d="M14 158h32M20 163h11M78 181h30M296 180h25M343 164h28M373 153h17"/></g></svg>'
}
const row=(a,b)=>'<div class="row"><span>'+a+'</span><b>'+b+'</b></div>';
function mount(doc){
 const $=id=>doc.getElementById(id),say=(id,v)=>$(id).textContent=v,hide=(id,v)=>$(id).hidden=!!v;
 let at=0,drawn='';
 const refresh=()=>{
  const p=active(),r=memory.history[0],l=stage?.n||0;
  if(drawn!==JSON.stringify(p.look)){drawn=JSON.stringify(p.look);$('art').innerHTML=art(p)}
  say('over',child?'Самостоятельная игра':demo||web?'Опыт в браузере':memory.enabled?'На телефоне · автоматически':'На телефоне · пауза');
  say('name',web?'Эволюция мира':child?'Мир №'+p.edition:'Автосборка EGO');
  say('phase',stage?stage.label:child?'Работает новая программа':(demo||web)?p.edition?'Код №'+p.edition+' готов':'Исходная программа':memory.imported?'Код №'+p.edition+' из копии':receipt?'APK №'+p.edition+' готов':'Первая версия');
  say('pct',stage?Math.round(l*4)+'%':child?'1200.3.'+p.edition:memory.imported?'Перенос':receipt?readable(receipt.sources)+' файлов':web?'Без APK':demo?'310 вариантов':memory.enabled?'Ожидание':'Пауза');
  $('track').querySelector('i').style.width=(stage?Math.max(3,l*4):p.edition?100:4)+'%';
  say('status',stage?'Идёт проверка версии №'+stage.edition+'. Твой мир продолжает жить.':error||notice||(web?'Игра работает локально в браузере. Сборка APK доступна на Android.':child?'Эта игра собрана на Android. Посмотри, какие правила она использует.':demo?'Запусти обучение. Можно сравнить программы и сохранить одну из функций.':receipt?(receipt.saved?'Готовый APK в папке Download/Genesis.':'Рабочая копия хранится в игре.'):'EGO сам создаст и проверит игру. Оставь приложение открытым.'));
  hide('release',!receipt||!!memory.imported);hide('run',!!child||memory.baseline);hide('toggle',demo||child);hide('reset',!receipt&&!memory.webPlan&&!memory.imported);hide('close',demo);
  say('run',stage?'Идёт разработка…':demo?'Запустить EGO':web?'Создать следующий чертёж':'Собрать следующую версию');
  for(const k of ['apk','zip','run','reset'])$(k).disabled=!!stage;
  say('toggle',memory.enabled?'Приостановить авторазработку':'Включить авторазработку');
  say('reset',memory.baseline?'Применить последние правила':'Вернуть исходные правила игры');
  if(receipt)say('signature','APK · '+readable(receipt.size)+' байт\nТест движка · 720 тактов\nПроверено вариантов сжатия · '+receipt.variants+'\nОптимизировано файлов · '+receipt.tuned+'\nПравок кода · '+receipt.edits+'\nЭкономия при сжатии · '+readable(receipt.bytes)+' Б\nИзмеряемых функций · '+receipt.sites+'\nУсловий под наблюдением · '+receipt.conditions+'\nАрхив исходников · '+(receipt.zip?'Download/Genesis':'в игре')+'\n\nSHA-256 · APK\n'+receipt.sha+'\n\nSHA-256 · classes.dex\n'+receipt.dex+'\n\nSHA-256 · ZIP\n'+receipt.source);
  say('hint',child?'Правила этого мира':r?'После отбора':'До отбора');
  say('title',r?r.applied?'Принято правил · '+(r.report.accepted.length+Number(r.report.route)+Number(!!r.report.design)+(r.report.school?.changed.filter(Boolean).length||0)):'Изменения отклонены':'Шесть решений');
  say('outcome',r?(r.report.design?'Изобретения · '+r.report.design.count+' чертежей. ':'')+'Проверено '+r.report.candidates+' вариантов решений. Изменено '+r.report.changed+' из 509 параметров сети.':'Выбери решение, чтобы увидеть код, который определяет его результат.');
  $('tabs').innerHTML=G.labels.map((name,i)=>'<button aria-pressed="'+(i===at)+'" data-i="'+i+'">'+name+'</button>').join('');
  const t=at===5?p.route:p.rules[at];
  say('sourceName',G.files[at]);const q=r?.report.loss?.[at];
  say('reason',at===5?(r?'Пропуски на контрольных картах · '+r.report.ferry.join(' → '):'Чем выше оценка рейса, тем раньше отправится груз.'):(q?'Ошибка в 64 задачах · '+q[0]+' → '+q[2]+'. Чем меньше, тем лучше. ':'')+['Оценка прочности, объёма и массы детали.','Учитываются опыт, энергия, доверие и расстояние.','Выбор между водосбором, огородом и кухней.','Выбор деталей для цистерны.','Влияет на выбор модели и её деталей.'][at]);
  const js=Y.source({revision:p.edition+2,tape:t});
  say('code',js.slice(js.indexOf('function score'),js.indexOf('const program')));
  hide('file',!demo);
  hide('record',!r?.replay);if(r?.replay){
   say('trialDays',r.replay.days||30);const {before:a,after:b}=r.replay;
   $('result').innerHTML=[['Жители','people'],['Пропуски пайка','miss'],['Инструменты','made'],['Доставлено','goods'],['Уроки школы','lessons'],['Подтверждено','proofs'],['Передано дальше','relays']].map(([n,k])=>row(n,a[k]+' → '+b[k])).join('')
  }
  hide('chart',!r);if(r)$('history').innerHTML=memory.history.map(v=>row('Опыт '+v.report.seed+' · день '+(v.day+1),v.applied?'Версия №'+v.plan.edition:'Отклонён')).join('');
  hide('probes',!child);
  if(child){
   const list=child.modules.map((k,i)=>[k,child.log[i].reduce((x,y)=>x+y,0)]).filter(a=>a[1]).sort((a,b)=>b[1]-a[1]);
   $('counts').innerHTML=row('Файлов с событиями',list.length+' / '+child.modules.length)+list.slice(0,6).map(v=>row(v[0],readable(v[1]))).join('')
  }
  say('explainer',demo?'Этот файл запускает локальное обучение для пяти решений и переправы. Проверку в самой игре, генерацию файлов и сборку APK выполняет Android.':child?'Код этого мира скомпилирован на телефоне. Для создания следующего APK вернись в основную игру.':'Первый цикл начнётся автоматически. Затем EGO повторяет опыт через 30 игровых дней, пока приложение открыто. Если условия не выполнены, предыдущая сборка сохраняется.');
  say('scope',web?'Здесь работает генератор чертежей и симуляция. Код Android компилируется только на телефоне.':demo?'Результаты синтетических проверок не гарантируют улучшение каждого мира.':child?'Счётчики показывают вызовы и проверки условий текущего сеанса. Личные данные не передаются.':'Сеть выбирает правила, а вторая сеть на телефоне ищет более короткую запись кода. После проверки правила применяются автоматически. Пакет устанавливается отдельно и начинает собственную игру. Файлы в Download/Genesis обновляются при следующей успешной сборке. Сохрани интересную копию под другим именем.')
 };
 $('close').onclick=close;$('run').onclick=begin;
 $('toggle').onclick=()=>{memory.enabled=!memory.enabled;notice=memory.enabled?'Автосборка включена.':'Новые опыты остановлены. Текущая сборка может завершиться.';save();if(memory.enabled&&!memory.baseline&&!active().school)queue(400);refresh()};
 $('reset').onclick=()=>{memory.baseline=!memory.baseline;G.install(memory.baseline?null:active());if(!memory.baseline&&memory.enabled&&!active().school)queue(400);notice=memory.baseline?'Работают исходные правила. Мир и его запасы сохранены.':'Работают правила проверенной ветки.';save();refresh()};
 $('apk').onclick=()=>A.export800(false);$('zip').onclick=()=>A.export800(true);
 $('tabs').onclick=e=>{const b=e.target.closest('[data-i]');if(b){at=+b.dataset.i;refresh()}};
 $('file').onclick=()=>{
  const a=doc.createElement('a'),u=URL.createObjectURL(new Blob([$('code').textContent],{type:'text/plain'}));a.href=u;a.download='score-'+at+'.js';a.click();setTimeout(()=>URL.revokeObjectURL(u),2000)
 };
 refresh();return{update:refresh}
}
function open(){
 if(host||!world||spanJob||protectedStorage)return;
 spanLocks.add('build800');host=document.createElement('div');host.id='build800';const d=host.attachShadow({mode:'open'});
 d.innerHTML='<style>'+css+'</style>'+markup;document.body.appendChild(host);document.body.classList.add('dockOpen');
 try{screen=mount(d);host.dataset.ready='yes'}catch(e){close();throw e}
}
function close(){
 if(!host)return false;host.remove();host=null;screen=null;document.body.classList.remove('dockOpen');spanLocks.delete('build800');g.UnitedView?.frame();return true
}
function preview(doc){demo=true;memory={enabled:false,net:null,counter:0,day:0,history:[]};screen=mount(doc);doc.body.dataset.ready='yes'}
const api={traceOK,get records(){return memory.history},get evaluating(){return stage&&guard&&!stage.wait?{phase:stage.label,trials:pending?.report?.design?.trials}:null},web,archive,transfer,canArchive,validArchive,get progress(){return {cycles:memory.counter,steps:memory.net?.steps||0,device:memory.deviceNet?.steps||0,edition:active().edition}},get latest(){return memory.history.find(v=>v.applied&&eqPlan(v.plan,active()))},get state(){return {working:!!stage,baseline:memory.baseline,enabled:memory.enabled}},markup,css,preview,open,close,tick,status,supported,compiled,saved};
g.Foundry800=api;
if(typeof module!=='undefined')module.exports=api;else if(native||web)restore()
})(globalThis);
