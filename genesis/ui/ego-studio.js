// Presentation of the live module. UI state is never part of the evolving world.
(function(root){
'use strict';
function make({R,esc,box,show,frame,put}){
 const F=R.forge,S=F.S;
 let chosen=0,page='house',test=null,opened=-1,source=false;
 function reset(){chosen=0;page='house';test=null;opened=-1;source=false}
 const button=(k,label,cls='')=>'<button class="fgBtn '+cls+'" data-forge="'+k+'">'+esc(label)+'</button>';
 const tiny=(a,b)=>'<span><b>'+esc(a)+'</b><small>'+esc(b)+'</small></span>';
 const badge=t=>'<span class="fgBadge">'+esc(t)+'</span>';
 const small=(s)=>'<p class="fgHint">'+esc(s)+'</p>';
 const marks=(f,z)=>{
  const rows=f.code||[],height=rows.length?96:68;
  let lines='';
  const n=rows.length||3;
  for(let i=0;i<n;i++){
   const row=rows[i]||[i,1],k=row[1],color=k===0?'#ffc679':k===1?'#78d5fe':'#89e5c1';
   const y=23+i*(height-20)/n;
   const live=z.meters[i]?.[1]>0;
   lines+='<path d="M23 '+y+' C49 '+y+' 49 54 79 54 S103 '+y+' 132 '+y+'" stroke="'+color+'" stroke-width="'+(live?2:1)+'" opacity="'+(live?1:.45)+'" '+(live?'':'stroke-dasharray="3 3"')+'/>'+
    '<circle cx="23" cy="'+y+'" r="3.6" fill="'+color+'"/><circle cx="132" cy="'+y+'" r="3" fill="'+color+'"/>';
  }
  return '<svg viewBox="0 0 156 110" aria-hidden="true" fill="none" class="fgDrawing"><g opacity=".16" stroke="#89e5c1">'+
    '<circle cx="79" cy="54" r="47"/><circle cx="79" cy="54" r="36"/><path d="M8 54H144M79 2V106" stroke-dasharray="2 4"/></g>'+lines+
    '<path d="M79 26l23 14v27L79 81 56 67V40Z" fill="#113c40" stroke="#99e6ca" stroke-width="1.5"/>'+
    '<path d="M79 34l16 10-16 9-16-9z" fill="#bff3dc"/><path d="M63 47l14 9v16l-14-9z" fill="#69bbae"/><path d="M95 47l-14 9v16l14-9z" fill="#458c8d"/></svg>'
 };
 function strip(w){
  const f=w.ego.forge;if(!f)return '';
  const t=f.code?S.label(f.code):f.epoch?'Поиск новой конструкции':'Как EGO меняет мир';
  return '<span class="fgGlyph">◇</span><span><b>'+esc(t)+'</b><small>'+
   (f.code?'Проект EGO №'+f.revision+' · построено '+f.stats.built:!f.auto?'Разработка на паузе':'Разработка · проверка через '+Math.max(0,f.next-w.day)+' д.')+'</small></span><strong>›</strong>'
 }
 function summary(r,isTest=false){
  const rows=[['Жители','people'],['Пропуски пайков','miss'],['Дефицит запаса¹','stress'],['Разные находки','discover'],['Выгодные походы','won'],['Смерти от голода','dead']];
  return '<section class="fgReview">'+badge('С дня '+(r.day+1)+' · '+r.days+' д.')+
   '<div class="fgLine"><span>'+(isTest?'Две копии':'Отбор проекта')+'</span><em>'+(isTest?'Выкл.':'Было')+'</em><em>'+(isTest?'Вкл.':'Стало')+'</em></div>'+
   rows.map(([label,key])=>'<div class="fgLine"><span>'+esc(label)+'</span><b>'+r.a[key]+'</b><b>'+r.b[key]+'</b></div>').join('')+
   small('¹ Сколько единиц не хватало после ужина до запаса на следующий день, в сумме за период.')+'</section>'
 }
 function route(row){
  const [op,which,g,v,q]=row;
  return ['На складе меньше числа жителей плюс '+v+' ед.','У источника ≥ '+(4+v*4)+' ед.','В хранилище меньше '+(2+v*2)+' ед.','Запасы отличаются больше чем на '+v+' ед.','Каждый день'][g]+' · '+S.targets[which]+' · '+S.ops[op]+' · до '+(q+1)+' ед.'
 }
 function house(w,f,z,h){
  const chips=w.homes.filter(h=>h.active||f.sites[h.i].part).map(h=>'<button aria-pressed="'+(h.i===chosen)+'" data-site="'+h.i+'">'+esc(h.name)+'</button>').join('');
  const k=z.stock.filter(u=>u.k===1).length;
  const head='<div class="egScroll">'+chips+'</div>';
  if(!f.code)return small(f.epoch?'Пока новый вариант не прошёл проверку. Мир продолжает жить.':'Сеть наблюдает за запасами и собирает проекты из отдельных действий. Жители сами решат, когда браться за строительство.')+
    (w.ended?'':button('advance','Прожить 10 дней','fgMain'))+small('Перемотка меняет основной мир. Отменить её можно в меню «Мир».');
  const cards=F.view(f,z).map(v=>{
   const hits=z.log.filter(l=>l.i===v.i&&l.rev===f.revision);
   const detail=opened===v.i?'<div class="fgDetail">'+esc(route(f.code[v.i]))+small('Перемещено за эту версию проекта · '+v.count+' ед.')+
    (hits.map(t=>small('День '+(t.day+1)+' · '+(t.k?'вода':'еда')+' · №'+t.numbers.join(', '))).join('')||small('В последних пяти перемещениях этого шага нет.'))+'</div>':'';
   return '<button class="fgModule" data-rule="'+v.i+'" aria-expanded="'+(v.i===opened)+'"><i>'+String(v.i+1).padStart(2,'0')+
    '</i><span>'+esc(v.title)+'<small>'+esc(v.metric)+'</small></span><b>'+esc(v.value)+'</b></button>'+detail
  }).join('');
  return head+(z.part?'<div class="fgSite">'+esc(z.by+' · '+R.names[z.part.mat]+' №'+z.part.n+' · день '+(z.day+1))+
   '<div class="fgBins">'+tiny(z.stock.length-k,'еда')+tiny(k,'вода')+tiny(F.capacity(z),'мест')+'</div></div>':
   small(h.name+' · для постройки нужен свободный житель и пять материалов на складе. В работу пойдёт один обычный материал.'))+
   '<h2>Потоки ресурсов</h2>'+small('Сеть выбрала порядок и показатели. Нажмите на строку, чтобы увидеть условие и номера предметов.')+cards+
   (!w.ended?button('compare','Сравнить 10 дней с проектом и без него','fgMain'):'')+
   (test?'<div class="fgProof">'+summary(test,true)+small('Обе копии начали с одних запасов. Проверка не меняет ваш мир.')+button('clear','Закрыть сравнение')+'</div>':'')+
   (!w.ended?button('advance','Прожить 10 дней в основном мире'):'')
 }
 function program(f){
  const code=f.code,r=f.installed[0],live=code&&JSON.stringify(code)===JSON.stringify(F.Born.code);
  const previous=f.prior;
  const changes=previous&&code?Math.max(previous.length,code.length)-code.filter((a,i)=>JSON.stringify(a)===JSON.stringify(previous[i])).length:0;
  const diff=previous&&code?'<div class="fgSite">'+esc(S.label(previous)+' → '+S.label(code))+small('Изменено строк · '+changes+'. Команд в программе · '+previous.length+' → '+code.length+'.')+'</div>':'';
  const steps=code?code.map((row,i)=>'<div class="fgOp"><i>'+(i+1)+'</i><span>'+esc(route(row))+'</span></div>').join(''):'';
  return '<h2>Как это работает</h2>'+small('Нейросеть выбирает действия, условия и показатели для экрана. Программа содержит от двух до шести команд. Каждый день они исполняются сверху вниз.')+
   diff+(code?badge(live?'Модуль из сборки':'Модуль этого мира')+steps+button('source',source?'Скрыть команды':'Показать программу')+
     (source?'<pre class="fgSource">'+esc(window.GenesisPortable.compile(code,S))+'</pre>'+small('Такой JavaScript получит отдельное приложение. Строки transfer задают перемещения, display собирают панель. В игре выполняются числовые команды.'):''):'')+
   small('Сеть из '+S.params+' параметров обучается на разнице между результатами копий. В этом мире сделано обновлений весов · '+f.stats.steps+'.')+
   (code&&window.GenesisAI?.exportWorkshop?button('export','Собрать мини-приложение HTML','fgMain')+small('В файл попадут копия игрового мира и программа сооружения. Можно открыть в браузере и запустить отдельно. Без переписки и GGUF.'):'')+
   small('Проект работает внутри игры. Установщик Android и личные файлы не меняются.')+
   button('auto',f.auto?'Приостановить новые проекты':'Продолжить разработку')+
   (f.canUndo?button('undo','Вернуть предыдущую программу')+small('Прожитые дни, постройки и запасы останутся. Новые проекты встанут на паузу.'):'')
 }
 function history(f){
  return '<div class="fgBins">'+tiny(f.stats.drafts,'проектов')+tiny(f.stats.accepted,'принято')+tiny(f.stats.rejected,'отклонено')+'</div>'+
   small('Сначала пять дней на копиях. Лучший кандидат повторяет проверку на десяти днях от того же старта, а в изоляции — на 45 днях. Учитываются пайки, дефицит запасов, жители, находки и походы.')+
   (f.history.map((r,i)=>'<div class="fgVerdict '+(r.ok?'fgGood':'')+'">'+badge((r.ok?'Принят':'Отклонён')+' · '+(r.kit?'из сборки':'местный'))+
    '<b>'+esc(S.label(r.code))+'</b>'+small('Из '+r.n+' проектов лучший получил '+r.score+' балла относительно прежнего варианта.')+summary(r)+'</div>').join('')||small('Проверок пока не было.'))
 }
 function render(w){
  const f=w.ego.forge;
  if(!f)return box('Контрольный мир','Нейросеть разработки отключена для сравнения.');
  if(!w.homes[chosen]||!w.homes[chosen].active&&!f.sites[chosen].part)chosen=w.homes.find(h=>h.active)?.i??0;
  const h=w.homes[chosen],z=f.sites[chosen];
  const title=f.code?S.label(f.code):'Проектирование';
  return '<section class="fg">'+
   '<article class="fgHero"><div>'+badge(f.code?'Проект №'+f.revision:'Разработка EGO')+'<strong>'+esc(title)+'</strong><small>'+
   (w.ended?'Мир завершён':!f.auto?'Разработка на паузе':'Новая проверка через '+Math.max(0,f.next-w.day)+' д.')+'</small></div>'+marks(f,z)+'</article>'+
   '<div class="fgBins">'+tiny(f.stats.built,'построек')+tiny(f.stats.taken,'добыто')+tiny(f.stats.fed,'пайков¹')+'</div>'+
   small('¹ Столько недостающих пайков удалось собрать перед ужином за всё время. Из резерва жители сами достали предметов · '+f.stats.manual+'.')+
   '<div class="fgTabs">'+[['house','Устройство'],['code','Программа'],['log','Проверки']].map(([k,t])=>'<button data-fgpage="'+k+'" aria-pressed="'+(page===k)+'">'+t+'</button>').join('')+'</div>'+
   (page==='code'?program(f):page==='log'?history(f):house(w,f,z,h))+'</section>'
 }
 function onClick(d,w){
  if(d.site!==undefined){chosen=+d.site;opened=-1;frame();return true}
  if(d.fgpage){page=d.fgpage;opened=-1;frame();return true}
  if(d.rule!==undefined){opened=+d.rule===opened?-1:+d.rule;frame();return true}
  const k=d.forge;if(!k||!w.ego.forge)return false;
  if(k==='export'){window.GenesisAI?.exportWorkshop?.();return true}
  if(k==='source')source=!source;
  if(k==='compare'){
   test=F.trial(w);frame();
   document.querySelector('.fgProof')?.scrollIntoView({block:'center'});return true
  }
  if(k==='clear')test=null;
  if(k==='advance'){
   test=null;opened=-1;
   if(runUnitedSpan(10)!==10){frame();put('uMessage','Не удалось прожить десять дней. Проверьте сохранение.');return true}
   show('ego');return true
  }
  if(k==='auto'){const f=w.ego.forge;f.auto=!f.auto;persistWorld()}
  if(k==='undo'&&confirm('Вернуть прошлую программу и приостановить разработку? Постройки, грузы и прожитые дни сохранятся.')){
   if(F.undo(w)){test=null;opened=-1;persistWorld()}
  }
  frame();return true
 }
 function spot(w,x,y){
  if(!w.ego?.forge)return false;
  const b=w.homes.find(h=>{const p=F.pos(h);return w.ego.forge.sites[h.i].part&&Math.hypot(x-p.x,y-p.y)<12});
  if(!b)return false;reset();chosen=b.i;return true
 }
 function map(w,ctx,now,bank,paused){
  const f=w.ego?.forge;if(!f)return;
  ctx.save();
  for(const h of w.homes){
   const z=f.sites[h.i];if(!z.part||+(h.i>=4)!==bank)continue;
   const {x,y}=F.pos(h),on=!!f.code;
   ctx.lineWidth=1.35;ctx.strokeStyle=on?'#225a50':'#7e7762';
   for(const k of [0,1]){
    if(!on||!f.code.some(r=>(r[0]===0||r[0]===3)&&(r[1]===k||r[1]>=2)))continue;
    const p=h.spots[k],sx=p.x,sy=p.y;
    ctx.setLineDash([3,2]);ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(x,y);ctx.stroke();ctx.setLineDash([]);
    if(z.log.some(r=>r.rev===f.revision&&r.k===k&&r.day===w.day&&(r.op===0||r.op===3))){
     const t=paused?.55:(now/1900)%1;
     ctx.fillStyle=k?'#bef4ff':'#ffe3a0';ctx.beginPath();ctx.arc(sx+(x-sx)*t,sy+(y-sy)*t,2.4,0,Math.PI*2);ctx.fill();ctx.stroke()
    }
   }
   ctx.save();ctx.translate(x,y);
   ctx.fillStyle='#153e49';ctx.strokeStyle='#122e31';ctx.lineWidth=1;
   ctx.beginPath();ctx.ellipse(0,7,11,4,0,0,2*Math.PI);ctx.fill();
   ctx.fillStyle=on?'#8ce7c7':'#9b9e89';ctx.fillRect(-8,-4,16,11);ctx.strokeRect(-8,-4,16,11);
   ctx.fillStyle=on?'#236765':'#575d5a';ctx.beginPath();ctx.moveTo(-10,-4);ctx.lineTo(0,-12);ctx.lineTo(10,-4);ctx.lineTo(0,0);ctx.closePath();ctx.fill();ctx.stroke();
   ctx.fillStyle='#e4ffef';ctx.fillRect(-1,-8,2,5);ctx.fillRect(-6,1,3,4);
   ctx.fillStyle='#183c47';ctx.fillRect(0,1,6,5);
   ctx.fillStyle='#ffcf77';ctx.fillRect(0,6-5*z.stock.length/F.capacity(z),6,5*z.stock.length/F.capacity(z));
   ctx.restore()
  }
  ctx.restore()
 }
 return {render,strip,onClick,map,spot,reset}
}
root.buildWorkshop=()=>root.GenesisVillage?.exportActive()||root.GenesisPortable.build(JSON.parse(root.exportWorld()).world.united);
root.GenesisStudio=make
})(globalThis);
