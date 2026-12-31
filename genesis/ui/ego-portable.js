// Build an offline app from a world. Only a checked numeric program can become
// JS source. Treat the rest of the save as inert JSON. No network or imports.
(function(root){
'use strict';
const lib='commons trails horizons artels ego-forecast ego-policy ego-kernel ego-sensor ego-route ego-synth ego-born ego-forge ego-city ego ego-dispatch ego-shipyard ego-crafts ego-school ego-genome ego-ferry ego-contact united ego-portable ego-village'.split(' ');
const marker='/*__GENESIS_RUNTIME_500__*/';
function compile(code,S){
 if(!S.valid(code))throw Error('Missing program');
 const steps=code.map((r,i)=>'transfer('+[i,...r.slice(0,5)].join(',')+');').join('\n');
 const sections=S.panels(code).map(c=>'display('+JSON.stringify(c)+',site)').join(',\n');
 return 'Object.assign(GenesisUnited.forge.Born,{code:'+JSON.stringify(code)+',cycle(transfer){\n'+steps+
   '\n},dashboard(site,display){return [\n'+sections+'\n]}});'
}
function build(w,runtime=marker){
 const R=root.GenesisUnited;
 R.validateImport(w);
 const f=w.ego.forge;
 if(!f?.code)throw Error('Нет установленного проекта');
 const src=compile(f.code,R.forge.S);
 const raw=JSON.stringify(w).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
 if(/<\/script/i.test(runtime))throw Error('Unexpected script end');
 return '<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
  '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'">'+
  '<title>EGO Genesis · '+R.forge.S.label(f.code)+'</title><style>'+style+'</style></head><body>'+layout+
  '<script id="runtime">'+runtime+'<\/script><script type="application/json" id="snapshot">'+raw+'<\/script>'+
  '<script id="module">'+src+'<\/script><script>('+launch.toString()+')()<\/script></body></html>'
}
// A counterfactual uses copies of the image at launch, never the displayed
// instance. Each copy advances the regular clock, including program synthesis.
function experiment(raw,kind){
 const R=root.GenesisUnited,F=R.forge,S=F.S;
 const a=JSON.parse(raw),b=JSON.parse(raw);
 R.validateImport(a);
 const start=a.day+1,initialCount=a.ego.forge.stats.moved,prior=a.commons.stats.shortMeals,h=a.homes.find(h=>h.active),steps=a.ego.forge.stats.steps;
 if(!h||a.ended||!a.ego.forge?.code)throw Error('Мир завершён');
 let number=0,carrier='';
 if(kind==='chair'){
  if(!R.gift(b,2,h.x+8,h.y+7,0,'chair'))throw Error('Места для предмета нет');
  number=b.issued
 }else if(kind==='memory'){
  const n=b.ego.forge.net;
  // Keep the same sampler seed, optimizer step and all game decisions so far.
  n.a=F.Born.net.a.map(v=>v.slice());n.b=F.Born.net.b.map(v=>v.slice())
 }else throw Error('Неизвестный опыт');
 for(let i=0;i<1200;i++){
  R.step(a);R.step(b);
  if(number&&!carrier)carrier=b.people.find(p=>p.work?.load?.some(item=>item.n===number))?.id||''
 }
 R.validateImport(a);R.validateImport(b);
 function tally(w){
  const f=w.ego.forge;
  return {name:S.label(f.code),code:f.code,people:w.people.length,miss:w.commons.stats.shortMeals-prior,steps:f.stats.steps-steps,
   moved:f.stats.moved-initialCount,revision:f.revision}
 }
 const left=tally(a),right=tally(b);
 return {kind,number,carrier,home:h.name,start,left,right,
  changed:JSON.stringify(left.code)!==JSON.stringify(right.code)}
}
// Mount either in the standalone HTML or in an isolated in-game preview.
// In the preview the same simulator starts from one seed, with no starter program.
function launch(doc=document,example=null){
 const R=globalThis.GenesisUnited,F=R.forge,S=F.S,$=id=>doc.getElementById(id);
 const raw=example?JSON.stringify(example):$('snapshot').textContent;
 const w=JSON.parse(raw),base=JSON.parse(raw);
 R.validateImport(w);F.install(base.ego.forge,null);base.ego.forge.auto=false;
 const initial=w.day,first=w.commons.stats.shortMeals,initialRev=w.ego.forge.revision,initialSteps=w.ego.forge.stats.steps;
 const canvas=$('field'),p=canvas.getContext('2d'),color=['#ffc476','#83cfff','#bcacf5','#a8edbf'];
 let running=false,t=0,bank=0,selected=0,old='',gift=false;
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const write=(id,x)=>$(id).textContent=x;
 const pt=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const dot=(x,y,r,c)=>{p.fillStyle=c;p.beginPath();p.arc(x,y,r,0,Math.PI*2);p.fill()};
 const path=(xs,c,f='')=>{
  p.strokeStyle=c;p.beginPath();xs.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));
  if(f){p.fillStyle=f;p.fill()}p.stroke()
 };
 // Two banks share the same map coordinates as the Android world.
 function draw(){
  p.setTransform(3,0,0,3,0,0);
  const sky=p.createLinearGradient(0,0,280,260);
  sky.addColorStop(0,bank?'#244453':'#21464a');sky.addColorStop(1,bank?'#152937':'#102928');
  p.fillStyle=sky;p.fillRect(0,0,360,280);
  const stroke=(d,c,l)=>{p.strokeStyle=c;p.lineWidth=l;p.stroke(new Path2D(d))};
  const river='M157 -20 C121 46 206 68 164 114 S9 154 41 313';
  for(const [c,size] of [['#91c2aa1c',27],['#81b39844',21],['#102f41',17],['#1d5364',14],['#337688',8]])stroke(river,c,size);
  p.setLineDash([4,6]);stroke(river,'#81d4d8aa',.65);p.setLineDash([]);
  let seed=555+bank;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  p.lineWidth=.6;
  for(let i=0;i<220;i++){
   const x=random()*360,y=random()*280;
   dot(x,y,.4+random()*.5,'#a4d7b32e');
   if(i%4===0&&(x<46||x>320||y<38||y>252)){
    const r=3+5*random();
    path([[x-r*.55,y],[x,y-r*1.7],[x+r*.55,y]],'#477768','#315d51');
    path([[x,y-r*1.7],[x+r*.55,y],[x,y]],'#22493f','#254f41')
   }
  }
  for(const [x,y,r] of [[24,17,19],[51,21,12],[241,21,19],[264,17,11],[344,140,17],[78,249,20]]){
   path([[x-r,y+r],[x,y-r*.5],[x+r,y+r]],'#4d7475','#466b69');
   path([[x-r,y+r],[x,y-r*.5],[x+1,y+r]],'#75918b','#738d88');
   path([[x-r*.37,y+r*.03],[x,y-r*.5],[x+r*.37,y+r*.03],[x,y-r*.08]],'#dbede2','#d9eee1')
  }
  p.translate(-bank*360,0);
  const hs=w.homes.slice(4*bank,4*bank+4),f=w.ego.forge;
  p.setLineDash([3,4]);p.lineWidth=1;
  for(const h of hs)for(const a of hs)if(a.i<h.i&&pt(h,a)<230)path([[h.x,h.y],[a.x,a.y]],h.active&&a.active?'#82ba9f88':'#58808644');
  p.setLineDash([]);
  for(const h of hs){
   const z=f.sites[h.i],{x,y}=h,q=F.pos(h);
   p.font='600 11px system-ui';p.textAlign='center';
   if(!h.active){p.fillStyle='#8da9a7';p.fillText(h.name,x,y+3);continue}
   dot(x,y,25,'#95e7bc17');dot(x,y,18,'#c3e0af24');
   if(h.i===selected){
    p.strokeStyle='#b3ffdc';p.lineWidth=1.2;p.beginPath();p.arc(x,y,22,0,Math.PI*2);p.stroke()
   }
   for(const k of [0,1]){
    const a=h.spots[k];
    if(z.part&&f.code.some(r=>(r[0]===0||r[0]===3)&&(r[1]===k||r[1]>1))){
     p.lineWidth=1;path([[a.x,a.y],[q.x,q.y],[x,y]],color[k]+'80');
     if(z.log.some(r=>r.day===w.day&&r.k===k&&r.rev===f.revision&&(r.op===0||r.op===3))){
      const t=(w.tick%120)/120;dot(a.x+(q.x-a.x)*t,a.y+(q.y-a.y)*t,2.3,color[k])
     }
    }
    dot(a.x,a.y,7,color[k]+'33');dot(a.x,a.y,5,'#132a31');dot(a.x,a.y,1+Math.min(3,h.wild[k]/7),color[k])
   }
   p.fillStyle='#f6d6a9';p.fillRect(x-9,y-5,18,13);
   p.fillStyle='#b26449';p.fillRect(x+5,y-13,3,8);
   path([[x-13,y-4],[x,y-16],[x+13,y-4],[x-13,y-4]],'#fab077','#cc7852');
   p.fillStyle='#71433f';p.fillRect(x-3,y,6,8);
   p.fillStyle='#fff4c7';p.fillRect(x+5,y-1,2,3);p.fillRect(x-7,y-1,2,3);
   if(z.part){
    const vault=f.code.some(row=>row[0]!==3);
    const shape=vault?[[q.x-10,q.y-7],[q.x,q.y-12],[q.x+10,q.y-7],[q.x+10,q.y+7],[q.x,q.y+11],[q.x-10,q.y+7],[q.x-10,q.y-7]]:
     [[q.x-11,q.y-6],[q.x+11,q.y-6],[q.x+6,q.y+6],[q.x-6,q.y+6],[q.x-11,q.y-6]];
    p.lineWidth=1.4;path(shape,h.i===selected?'#b1f5d8':'#72c9a4','#10352f');
    p.fillStyle='#b9ffda';p.fillText(vault?String(z.stock.length):'↘',q.x,q.y+3)
   }
   const width=p.measureText(h.name).width+12;
   p.fillStyle='#0c232bd9';p.fillRect(x-width/2,y-43,width,17);
   p.fillStyle=h.i===selected?'#adffd0':'#f1f1e7';p.fillText(h.name,x,y-31)
  }
  for(const a of w.people){
   if(Math.floor(a.x/360)!==bank)continue;
   if(a.work){p.globalAlpha=.23;p.lineWidth=.6;path([[a.x,a.y],[a.work.to.x,a.work.to.y]],'#dbf5d8');p.globalAlpha=1}
   const small=a.age<4;
   dot(a.x,a.y,small?2.7:3.6,'#103330');dot(a.x,a.y,small?1.8:2.6,small?'#d6c8ff':'#ffefd8');
   if(a.work?.load?.length)dot(a.x+2.5,a.y-2.8,1.8,color[a.work.load[0].k])
  }
  for(const gift of w.loose){
   dot(gift.x,gift.y,5,'#ffe0b7');dot(gift.x,gift.y,3.8,gift.item.k===0?'#ec815c':color[gift.item.k])
  }
 }
 function detail(){
  const f=w.ego.forge,z=f.sites[selected],code=f.code;
  write('title',S.label(code));write('version','Проект №'+f.revision);
  write('day','День '+(w.day+1));write('pop',w.people.length);write('active',f.stats.built);
  write('admit',f.stats.accepted+' / '+f.stats.drafts);write('updates',f.stats.steps);
  write('home',w.homes[selected].name);write('amount',z.part?z.stock.length+' из '+F.capacity(z):'Нет постройки');
  write('check',w.ended?'История завершена':!f.auto?'Новые проекты приостановлены':'Следующая проверка через '+Math.max(0,f.next-w.day)+' д.');
  const latest=f.history[0],lastChange=f.installed.find(r=>r.day>initial);
  const changed=!!lastChange&&f.revision!==initialRev;
  const pending=latest&&latest.day>initial;
  $('delta').classList.toggle('accepted',changed);
  write('reason',changed?'EGO изменил проект · день '+(lastChange.day+1):pending?'EGO оставил прежний проект':w.ended?'Итог опыта':!f.auto?'Новые проекты на паузе':'Как EGO меняет игру');
  if(changed){
   const r=lastChange;
   const count=r.code.filter((a,i)=>JSON.stringify(a)!==JSON.stringify(r.old?.[i])).length+Math.max(0,(r.old?.length||0)-r.code.length);
   write('why',S.label(r.old)+' → '+S.label(r.code)+'. Изменено строк программы · '+count+'. Обновлений весов за опыт · '+(f.stats.steps-initialSteps)+'.');
   write('outcome','Проверка на копиях за '+r.days+' д. Дефицит запаса '+r.a.stress+' → '+r.b.stress+', разные находки '+r.a.discover+' → '+r.b.discover+', выгодные походы '+r.a.won+' → '+r.b.won+'.');
  }else{
   write('why',pending?'Все варианты отклонены. Сеть учтёт результат при следующем отборе.':!f.auto?'Продолжает работать сохранённая программа.':'Нажмите «+10 дней». EGO испытает варианты, когда придёт время проверки.');
   write('outcome',w.ended?'Мир опустел.':f.auto?'До проверки · '+Math.max(0,f.next-w.day)+' д. Сравните команды и запасы до и после опыта.':'Эту копию можно наблюдать отдельно.');
  }
  const key=f.revision+'-'+selected;
  if(key!==old){
   $('rules').innerHTML=F.view(f,z).map((m,i)=>'<details><summary><span>'+esc(m.title)+'</span><b id="metric'+i+'"></b></summary><p>'+esc(S.line(code[i]))+' · '+esc(m.metric)+'</p></details>').join('');
   write('source',globalThis.GenesisPortable.compile(code,S));
   $('was').hidden=!lastChange?.old;
   if(lastChange?.old)write('previous',globalThis.GenesisPortable.compile(lastChange.old,S));
   old=key
  }
  for(const m of F.view(f,z))write('metric'+m.i,m.value);
  write('duration','За '+(w.day-initial)+' д. от запуска');
  write('left',base.commons.stats.shortMeals-first);write('right',w.commons.stats.shortMeals-first);
  write('start',base.people.length);write('end',w.people.length);
  const l=f.log[0];
  write('last',l?w.homes[l.site].name+' · '+(l.k?'вода':'еда')+' · '+S.ops[l.op]+' · №'+l.numbers.join(', '):'Жители осваивают проект');
  $('history').innerHTML=f.history.slice(0,4).map(v=>'<li>День '+(v.day+1)+' · '+(v.ok?'принят':'отклонён')+' · '+esc(S.label(v.code))+'<small>За '+v.days+' д. на копиях · пропуски '+v.a.miss+' → '+v.b.miss+' · жители '+v.a.people+' → '+v.b.people+'</small></li>').join('');
  write('changes',f.stats.moved-base.ego.forge.stats.moved);
  write('bank',bank?'В долину':'В нагорье');$('bank').disabled=w.homes.length<8;draw()
 }
 function play(y){running=!!y&&!w.ended;write('play',running?'Пауза':'Пуск')}
 function tick(n){
  for(let i=0;i<n&&!w.ended;i++){R.step(w);R.step(base)}
  if(w.ended)play(false);detail()
 }
 $('play').onclick=()=>play(!running);
 $('ten').onclick=()=>{play(false);tick(1200)};
 $('gift').onclick=()=>{
  gift=!gift;$('gift').setAttribute('aria-pressed',String(gift));
  write('gift',gift?'Отмена':'Дать яблоко');
  write('hint',gift?'Коснитесь карты. Яблоко появится в обеих копиях.':'Выберите дом на карте, чтобы увидеть его программу.');
 };
 $('bank').onclick=()=>{bank=1-bank;selected=bank*4;detail()};
 canvas.onclick=e=>{
  const b=canvas.getBoundingClientRect(),v={x:(e.clientX-b.left)*360/b.width+bank*360,y:(e.clientY-b.top)*280/b.height};
  if(gift){
   $('gift').click();
   if(!w.ended&&!base.ended&&w.loose.length<60&&base.loose.length<60){
    for(const world of [w,base])R.gift(world,0,v.x,v.y);
    write('hint','Яблоко оставлено в обеих копиях. Жители решат, забирать ли его.');detail()
   }else write('hint','Сейчас в одной из копий нельзя оставить предмет.');
   return
  }
  const h=w.homes.slice(4*bank,4*bank+4).sort((a,b)=>Math.min(pt(a,v),pt(F.pos(a),v))-Math.min(pt(b,v),pt(F.pos(b),v)))[0];
  if(h){selected=h.i;detail()}
 };
 function compare(kind){
  play(false);
  const output=$('experiment'),chair=kind==='chair';
  delete output.dataset.result;output.hidden=false;$('chair').disabled=$('weights').disabled=true;
  output.textContent='Две копии проживают по 10 дней…';
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
   if(!canvas.isConnected)return;
   try{
    const t=globalThis.GenesisPortable.experiment(raw,kind);
    const x=t.left,y=t.right;
    const line=(key,u,v)=>'<div class="duo"><span>'+esc(key)+'</span><b>'+esc(u)+'</b><b>'+esc(v)+'</b></div>';
    const story=chair?(t.carrier?'Стул №'+t.number+' забрал житель '+t.carrier+'.':'Стул №'+t.number+' остался без подтверждённой доставки.')+' Место опыта — '+t.home+'.':
      'В правой копии сеть начала с весов из сборки. Исходное состояние мира и генератора случайных чисел совпадает.';
    const cmds=c=>c.map((r,i)=>(i+1)+' · '+S.line(r)).join('\n');
    output.innerHTML='<h2>'+(t.changed?'EGO выбрал разные программы':'Итоговая программа совпала')+'</h2><p>'+esc(story)+'</p>'+
     line('Дни '+t.start+'–'+(t.start+9),chair?'Без подарка':'С опытом',chair?'Со стулом':'Начальные веса')+
     line('Устройство',x.name,y.name)+line('Жители',x.people,y.people)+line('Пропуски пайков',x.miss,y.miss)+
     line('Перенесено единиц',x.moved,y.moved)+line('Обновления весов',x.steps,y.steps)+
     '<details><summary>Сравнить программы</summary><pre>'+esc(cmds(x.code))+'</pre><hr><pre>'+esc(cmds(y.code))+'</pre></details>';
    output.dataset.result=t.changed?'changed':'same';
   }catch(err){output.textContent='Опыт недоступен. '+err.message}
   $('chair').disabled=$('weights').disabled=false
  }))
 }
 $('chair').onclick=()=>compare('chair');
 $('weights').onclick=()=>compare('memory');
 $('download').hidden=!!example;
 function download(isApp){
  play(false);R.validateImport(w);
  const file=isApp?globalThis.GenesisPortable.build(w,$('runtime').textContent):
   JSON.stringify({format:'genesis-world-1',world:{tick:w.tick,united:w}});
  const type=isApp?'text/html;charset=utf-8':'application/json';
  const url=URL.createObjectURL(new Blob([file],{type})),link=document.createElement('a');
  link.href=url;link.download='Genesis-500-'+(w.day+1)+'-'+w.ego.forge.revision+(isApp?'.html':'.json');
  link.click();setTimeout(()=>URL.revokeObjectURL(url),9000)
 }
 if(!example){
  $('next').onclick=()=>download(true);
  $('saveWorld').onclick=()=>download(false)
 }
 function loop(now){
  if(!canvas.isConnected)return;
  if(running&&!document.hidden&&now-t>=60){tick(6);t=now}
  requestAnimationFrame(loop)
 }
 const i=w.homes.find(h=>w.ego.forge.sites[h.i].part)?.i||0;selected=i;bank=Number(i>=4);
 play(false);detail();(doc.host||doc.body).dataset.ready='yes';requestAnimationFrame(loop)
}
const layout=`<main><header><span class="brand"><i></i> EGO <em>Genesis</em></span><span>800.0　 /　Автономная копия</span></header>
<div class="intro"><div><small id="version"></small><h1 id="title"></h1></div><span id="day"></span></div>
<section id="delta" aria-live="polite"><div class="cap" id="reason"></div><div id="why"></div><p id="outcome"></p></section>
<div class="split"><div><section class="map"><canvas width="1080" height="840" id="field" aria-label="Карта поселений"></canvas><div class="legend"><span>● Житель</span><span>● Еда</span><span>● Вода</span><span>◇ Устройство</span></div>
<div class="bar"><button id="play"></button><button id="ten">+10 дней</button><button id="bank">В нагорье</button><button id="gift" aria-pressed="false">Дать яблоко</button></div></section>
<section class="lab"><h2>Что изменит один стул?</h2><p>Две копии начнут с первого дня этого опыта и проживут ещё 10 дней. Ваш мир останется на месте.</p>
<div class="duoButtons"><button id="chair">Опыт со стулом</button><button id="weights">Проверить веса</button></div><div id="experiment" role="status" hidden></div></section>
<section><div class="cap">Перемещения за опыт · <span id="changes"></span></div><div id="last"></div><p id="hint">Выберите дом на карте, чтобы увидеть его программу.</p></section>
<section><div class="line"><h2>Две копии мира</h2><small id="duration"></small></div>
<div class="row"><span>Проект EGO</span><span>Без проекта</span><span>Включён</span></div>
<div class="row"><span>Пропуски пайков</span><b id="left"></b><b id="right"></b></div>
<div class="row"><span>Жители</span><b id="start"></b><b id="end"></b></div>
<p>Одинаковые жители и запасы на старте. Слева устройства отключены, справа EGO продолжает разработку. Перезапуск возвращает обе копии к началу опыта.</p></section></div>
<div><section><div class="line"><h2>Разработка</h2><span class="light">EGO</span></div>
<div class="stats"><div><b id="pop"></b>жителей</div><div><b id="active"></b>построек</div><div><b id="admit"></b>принято</div><div><b id="updates"></b>обновлений</div></div>
<p id="check"></p><ul id="history"></ul></section>
<section><div class="line"><h2 id="home"></h2><small>В резерве · <span id="amount"></span></small></div><div id="rules"></div>
<p>Строки панели собраны из действующей программы. Нажмите на строку, чтобы увидеть условие и тип показателя.</p></section>
<section><details open><summary>Код текущего проекта</summary><pre id="source"></pre></details><details id="was" hidden><summary>Код до замены</summary><pre id="previous"></pre></details><div id="download"><button id="next">Собрать эту версию в HTML</button><button id="saveWorld">Сохранить мир для Android · JSON</button>
<p>Сохранит программу и текущую копию игрового мира. Её можно запустить отдельно в браузере без интернета. Исходная игра останется без изменений.</p></div></section></div></div></main>`;
const style=`*{box-sizing:border-box}body,:host{margin:0;background:#0b171f;color:#eef6f5;font:15px/1.46 system-ui,sans-serif;font-variant-numeric:tabular-nums}main{max-width:1010px;margin:auto;padding:19px}header,.line,.intro,.legend,.bar,summary,.brand{display:flex;align-items:center;justify-content:space-between;gap:8px}header{color:#9eb9bd;border-bottom:1px solid #274049;padding:6px 0 18px;font-size:13px}.brand{font-size:22px;color:#fff;font-weight:700}.brand em{font-style:normal;font-weight:400}.brand i{background:#99e3c8;border-radius:100%;height:18px;width:18px;box-shadow:10px 7px 0 -3px #f5c77a;margin-right:7px}.intro{padding:22px 2px}.intro small,.cap{font-size:11px;letter-spacing:1.4px;text-transform:uppercase;color:#97d7c2;font-weight:700}#day,.light{border:1px solid #38615d;padding:6px 11px;border-radius:99px;color:#a5e6cb;white-space:nowrap}.light{font-size:12px}h1,h2{margin:0;line-height:1.2;letter-spacing:-.02em}h1{font-size:clamp(22px,4vw,36px)}h2{font-size:18px}.split{display:grid;grid-template-columns:1.05fr 1fr;gap:16px}.split>div{min-width:0}section{padding:19px;background:#132630;border:1px solid #27424a;border-radius:19px;margin-bottom:14px}section.map{padding:0;overflow:hidden}canvas{display:block;width:100%;cursor:pointer}.legend{padding:13px 16px;font-size:12px}.legend span:nth-child(2){color:#ffc476}.legend span:nth-child(3){color:#8bd2ff}.legend span:last-child,#rules b,#right,#end{color:#a9f5cb}.bar{padding:0 14px 15px}button{background:#26424c;color:inherit;border:0;border-radius:12px;min-height:44px;flex:1;font:inherit;font-size:14px;font-weight:620;cursor:pointer}button:disabled{opacity:.45}button:hover{filter:brightness(1.13)}#play,#next{background:#a9e9d0;color:#082828}#next{width:100%;margin-top:16px}small,p{color:#a5bfc5;font-size:13px}p{margin:11px 0 0}ul{padding:0;margin:0;list-style:none}li,details,.row{border-top:1px solid #2c454c;margin-top:10px;padding-top:11px}li small{display:block;color:#a4c4c8;margin-top:4px}li{font-size:14px}.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;margin:17px 0 10px}.stats div{color:#a4bfc4;font-size:12px}.stats b{display:block;color:#ffe0ad;font-size:20px}.row{display:grid;grid-template-columns:1fr 27% 22%;font-size:14px;text-align:right}.row span:first-child{text-align:left}summary{cursor:pointer;font-size:14px}summary:before{content:"+";color:#99e3c8}details[open]>summary:before{content:"−"}summary span{flex:1}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:12px/1.45 monospace;color:#bbe9dc;max-height:330px;overflow:auto}.cap{margin-bottom:6px}@media(max-width:720px){.split{display:block}main{max-width:540px;padding:12px}header{font-size:11px}.brand{font-size:17px;gap:4px}section{padding:15px}.stats b{font-size:17px}.legend{font-size:11px;gap:3px}.row{font-size:13px}button{font-size:13px}}@media(max-width:360px){.brand em{display:none}.legend,.stats div{font-size:10px}main{padding:9px}.intro{padding:16px 1px}.row{font-size:12px}.stats b{font-size:15px}}
[hidden]{display:none!important}.exit{display:flex;position:sticky;top:0;background:#0b171ff5;border-bottom:1px solid #30464a;z-index:2;align-items:center;gap:15px;padding:6px 14px}.exit button{max-width:196px}#delta{padding:14px 17px;background:linear-gradient(108deg,#17353c,#132934);border-color:#37535a}#delta .cap{margin-bottom:5px}#delta p{margin-top:5px}#delta.accepted{background:linear-gradient(108deg,#144337,#143136);border-color:#448571}#delta.accepted .cap{color:#adffcf}#why{font-size:15px;font-weight:550}#gift[aria-pressed=true]{color:#1a2c34;background:#ffcf90}#ten{border:1px solid #86cbbd;color:#b3f4db}.bar{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));padding:0 10px 12px;gap:5px}.bar button{padding:7px 3px;font-size:12px}#changes{color:#ffdcac}.bar button:focus-visible,button:focus-visible{outline:2px solid #ffc476;outline-offset:1px}#outcome{color:#c0d6d7}.intro{padding:16px 2px}#source,#previous{font-size:11px}.stats div{overflow-wrap:anywhere;font-size:11px}@media(max-width:380px){.stats div{font-size:10px}.bar{grid-template-columns:repeat(2,minmax(0,1fr))}#day{font-size:12px}}
.duoButtons{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:14px}.duoButtons button{padding:6px;font-size:13px}#chair{background:#f2d5a1;color:#26241d}#saveWorld{width:100%;margin-top:8px}#experiment{border-top:1px solid #46685d;margin-top:16px;padding-top:14px;color:#c0ded2;font-size:14px}#experiment h2{font-size:16px;color:#aaefd6}.duo{display:grid;grid-template-columns:29% 35% 36%;font-size:13px;padding:9px 0;border-bottom:1px solid #27424a;align-items:center;overflow-wrap:anywhere}.duo b{text-align:right;color:#f7f4ee;font-weight:550;padding-left:6px}.duo b:last-child{color:#a7edcf}hr{border:0;border-top:1px solid #44615d}.lab p{margin-top:6px}#experiment pre{font-size:11px}
`;
let overlay=null;
function closeDemo(){
 if(!overlay)return false;
 overlay.remove();overlay=null;
 document.body.classList.remove('egoShowing');
 spanLocks.delete('ego-sample');return true
}
function openDemo(){
 if(overlay)return;
 spanLocks.add('ego-sample');
 document.body.classList.add('egoShowing');
 const host=overlay=document.createElement('div');
 host.id='egoSample';host.setAttribute('role','dialog');host.setAttribute('aria-modal','true');host.setAttribute('aria-label','Опыт EGO');
 const doc=host.attachShadow({mode:'open'});
 doc.innerHTML='<style>'+style+'</style><div class="exit"><button id="exit">‹ Вернуться в мир</button> <small>Отдельный опыт</small></div><div id="mount"><main>Подготовка мира…</main></div>';
 document.body.appendChild(host);
 const exit=doc.getElementById('exit');exit.onclick=closeDemo;exit.focus({preventScroll:true});
 const mount=doc.getElementById('mount'),R=root.GenesisUnited,w=R.start(52121,{noKit:true});
 function batch(){
  if(overlay!==host)return;
  try{
   const end=Math.min(w.tick+480,58*120);
   while(w.tick<end)R.step(w);
   if(w.tick<58*120){
    mount.querySelector('main').textContent='Жители осваивают мир · '+w.day+' из 58 дней';
    requestAnimationFrame(batch);return
   }
   mount.innerHTML=layout;
   launch(doc,w)
  }catch(e){
   mount.innerHTML='<main>Не удалось открыть опыт. Ваш мир сохранён.</main>';
   console.error(e)
  }
 }
 requestAnimationFrame(batch)
}
const api={experiment,build,compile,lib,marker,launch,openDemo,closeDemo,showing:()=>!!overlay};
root.GenesisPortable=api;
if(typeof module!=='undefined')module.exports=api;
})(globalThis);
