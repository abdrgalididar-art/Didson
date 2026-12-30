// Snapshot of transport attempts. Only the simulation records knowledge.
window.GenesisExperiments=(()=>{
'use strict';
const F=window.GenesisFieldwork, D=window.GenesisDiscoveries;
const results=['accepted','rejected','used','student'];
const day=t=>'День '+(1+Math.floor(t/120)),fmt=n=>n.toFixed(2).replace('.',',');
const label=parts=>F.labels[F.evaluate(parts)?.kind]||'Проверка груза';
const source=parts=>parts.map(i=>types[i][0]).join(' + ');
const cost=e=>e.cost+e.extra;
const percent=e=>Math.round((1-cost(e)/e.plain)*100);
function el(tag,cls,text){
 const n=document.createElement(tag);if(cls)n.className=cls;
 if(text!==undefined)n.textContent=text;return n;
}
function icon(c,k,x,y,scale=1,phase=0){
 c.save();c.translate(x,y);c.scale(scale,scale);c.lineJoin='round';c.lineCap='round';
 const p=(d,fill,line='#382d28',width=1.15)=>{
   const path=new Path2D(d);
   if(fill){c.fillStyle=fill;c.fill(path)}
   if(line){c.strokeStyle=line;c.lineWidth=width;c.stroke(path)}
 };
 const stroke=(d,color,width)=>p(d,null,color,width);
 const disk=(x,y,r,fill)=>{c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=fill;c.fill()};
 if(k==='sling'){
   stroke('M-10 4 Q-6 -19 3 -9 Q9 -5 10 5','#5d3b29',3.5);
   stroke('M-10 4 Q-6 -19 3 -9 Q9 -5 10 5','#f5c06f',1.95);
   p('M-10 -1 L-4 -5 L3 -4 L9 0 L7 7 L-6 8Z','#98bbbd');
   p('M-11 0 Q1 7 10 0 L9 6 Q2 15 -10 7Z','#52bda2');
   stroke('M-8 5 Q1 10 8 4','#d8fff1',1.35);
 }else{
   if(k==='runner'){
     stroke('M-10 3 L6 3 Q10 3 11 0 M-10 9 L6 9 Q11 9 12 5','#492c20',3.3);
     stroke('M-10 3 L6 3 Q10 3 11 0 M-10 9 L6 9 Q11 9 12 5','#ffc37c',1.7);
     stroke('M-7 8 L-7 4 M5 8 L5 4','#a66939',2.2);
   }
   p('M-11 0 L-7 -4 H10 L8 5 H-10Z','#b3693d');
   stroke('M-9 2 L8 2','#ffcf8a',1.8);
   p('M-8 0 L-9 -6 L-5 -10 L5 -9 L9 -6 L7 0Z','#e5ac5e');
   p('M-9 -6 L-4 -9 L4 -9 L8 -6Z','#ffe0a1',null);
   stroke('M-3 -9 L-5 -6 L-5 1 M4 -9 L2 -6 L2 1','#367c6c',1.95);
   if(k==='rollers')for(const x of [-6,5]){
     disk(x,6,4.5,'#453121');disk(x,6,3.5,'#87d1c1');disk(x,6,1.7,'#2a675b');
     c.save();c.translate(x,6);c.rotate(phase*.31);stroke('M0 -2 L0 2','#fff4cc',.8);c.restore();
   }
 }
 c.restore();
}
function thumb(k){
 const n=el('canvas','roadThumb');n.width=n.height=146;
 n.setAttribute('aria-hidden','true');icon(n.getContext('2d'),k,73,72,4.6);return n;
}
function title(e){
 const f=e.parts&&label(e.parts);
 switch(e.kind){
   case 'need':return e.id+' ищет способ облегчить груз';
   case 'build':return e.id+' проверяет конструкцию';
   case 'accepted':return e.id+' · новое изобретение';
   case 'used':return e.id+' · доставка с устройством';
   case 'lesson':return e.id+' объясняет свой способ '+e.to;
   case 'student':return e.id+' применил урок '+e.from;
   case 'lost':return e.id+' · опыт прерван';
   case 'rejected':return e.id+' отказался от конструкции';
   case 'released':return f+' · детали снова свободны';
 }
}
function explanation(e){
 if(e.kind==='rejected')return e.cost>=e.plain?'Само устройство слишком тяжёлое. Для такого груза житель попробует другую пару.':
 'С учётом подготовки не удалось сберечь 6% усилий. К этой паре можно вернуться, если детали окажутся ближе.';
 if(e.kind==='student')return e.from+' показал способ при встрече. Теперь '+e.id+' сам доставил груз.';
 if(e.kind==='accepted')return 'Испытание удалось. Первая рабочая версия появилась в подарках.';
 return 'Житель снова воспользовался проверенной конструкцией.';
}
function bars(box,e){
 const total=cost(e),peak=Math.max(total,e.plain);
 const chart=el('div','roadBars');
 const line=(caption,n,pre=0)=>{
   const row=el('div','roadBar'),track=el('span','roadTrack'),main=el('i'),extra=el('i');
   main.style.width=(100*n/peak)+'%';extra.style.width=(100*pre/peak)+'%';
   track.append(main,extra);
   row.append(el('span','',caption),el('b','',fmt(n+pre)),track);chart.append(row);
 };
 line('Вручную · расчёт',e.plain);line('С устройством',e.cost,e.extra);
 chart.append(el('small','roadLegend','Переноска '+fmt(Number(total.toFixed(2))-Number(e.extra.toFixed(2)))+'   ·   Подготовка '+fmt(e.extra)));
 box.append(chart);
}
function attach(open,choose){
 const sheet=$('experimentSheet');
 let rows,focus,sourceLog,history;
 function snapshot(i){
   const e=rows[i],f=F.evaluate(e.parts),bad=e.kind==='rejected',saved=percent(e);
   const summary=el('article','roadStory'+(bad?' bad':''));
   const hero=el('div','roadHero'),head=el('div');
   head.append(el('small','',day(e.tick)+'  ·  '+e.id),el('h3','',F.labels[f.kind]),el('span','',source(e.parts)));
   hero.append(thumb(f.kind),head);summary.append(hero);
   const dest=e.station==='camp'?'Лагерь':e.station==='store'?'Склад':'Аванпост '+e.station.slice(1);
   summary.append(el('div','roadRoute',types[e.cargo][0]+'   →   '+dest+'   ·   '+Math.round(e.distance)+' ед. пути'),
     el('b','roadScore',bad?(saved<0?'На '+(-saved)+'% тяжелее':'Экономия меньше 6%'):'На '+saved+'% меньше усилий'));
   bars(summary,e);
   summary.append(el('p','roadNote',explanation(e)));
   const info=el('details','roadDisclosure');
   info.append(el('summary','','Как считались усилия'),el('p','','Верхняя полоса показывает расчёт для того же груза и расстояния без помощи. Нижняя показывает фактическую усталость за путь с грузом и дополнительные затраты на подготовку. Жители оставляют способ, если экономят хотя бы 6%.'));
   summary.append(info);
   const gift=D.find(s,f.key);
   if(gift&&!bad){
     const b=el('button','full primary','Подарить копию');
     b.id='roadGive';b.onclick=()=>choose(gift);summary.append(b);
   }
   focus.replaceChildren(summary);
   for(const b of history.querySelectorAll('button'))b.setAttribute('aria-pressed',String(Number(b.dataset.trial)===i));
   $('sheet').scrollTop=0;
 }
 function show(key){
   const v=s.life.fieldwork;if(!v)return;
   sourceLog=v.log.slice();rows=sourceLog.filter(e=>results.includes(e.kind));
   focus=el('div','roadFocus');history=el('div','roadHistory');
   const idx=key?rows.findIndex(e=>F.evaluate(e.parts)?.key===key):-1;
   const about=el('p','roadAbout',rows.length?'Тяжёлые рейсы, пробы и передача опыта':'После двух утомительных доставок житель может подобрать детали и проверить их в пути. Здесь сохранятся и неудачные попытки.');
   const selected=el('div','roadHistoryTitle','Как это было');
   for(const e of sourceLog){
     const index=rows.indexOf(e),link=index>=0;
     const row=el(link?'button':'div','roadLine '+e.kind),lines=el('span','roadContent');
     const detail=e.kind==='need'?'Повторная нагрузка · '+types[e.cargo][0]:
       e.kind==='lost'?'Результат не засчитан':e.kind==='lesson'?label(e.parts):
       link?(e.kind==='rejected'?'Проба':'Доставка')+' · '+types[e.cargo][0]:source(e.parts);
     lines.append(el('b','',title(e)),el('small','',day(e.tick)+'  ·  '+detail));
     row.append(el('i'),lines);
     if(link){row.dataset.trial=index;row.onclick=()=>snapshot(index);row.append(el('b','roadArrow','›'))}
     history.append(row);
   }
   const stats=el('div','roadStats');
   for(const [n,text] of [[v.stats.accepted,'Открытия'],[v.stats.rejected,'Отказы'],[v.stats.student,'Успехи учеников']]){
     const col=el('div');col.append(el('b','',String(n)),el('small','',text));stats.append(col);
   }
   sheet.replaceChildren(about,focus,stats);
   if(sourceLog.length)sheet.append(selected,history);
   open('experiment','Опыты в пути');
   if(rows.length)snapshot(Math.max(0,idx));
 }
 $('experimentEntry').onclick=$('experimentLive').onclick=()=>show();
 window.openGenesisExperiment=show;
 return (w)=>{
   const v=w.life.fieldwork,latest=v?.log[0],tasks=Object.entries(v?.tasks||{});
   const live=$('experimentLive');
   live.hidden=!latest||!tasks.length&&w.tick-latest.tick>64;
   const change=(id,str)=>{if($(id).textContent!==str)$(id).textContent=str};
   if(!live.hidden){
     const [id,t]=tasks[0]||[];
     change('experimentAction',t?id+(t.stage===2?' везёт груз':' собирает детали'):title(latest));
     change('experimentReason',t?label(t.parts)+' · '+source(t.parts):latest.parts?source(latest.parts):'Два тяжёлых рейса');
   }
   change('experimentPreview',latest?title(latest):'Как жители облегчают доставку');
 };
}
function rigs(w){
 return [...w.life.fieldwork?.rigs||[],...Object.values(w.life.fieldwork?.tasks||{}).filter(t=>t.stage===2)];
}
function paint(c,w){
 const v=w.life.fieldwork;if(!v)return;
 for(const r of v.rigs){
   const o=lifeMatch(w,r.ids[0]);if(!o)continue;
   c.save();c.translate(o.x,o.y);c.fillStyle='#0d272988';c.beginPath();c.ellipse(0,9,12,3.6,0,0,Math.PI*2);c.fill();icon(c,F.evaluate(r.parts).kind,0,0,.93);c.restore();
 }
 for(const [id,t] of Object.entries(v.tasks)){
   const a=techActor(w,id),j=w.life.logistics.jobs[id];if(!a||!j)continue;
   const part=lifeMatch(w,t.ids[t.stage===0?t.first:1-t.first]);if(!part)continue;
   c.save();
   if(t.stage<2){
     c.strokeStyle='#ffe3a2';c.lineWidth=1.5;c.setLineDash([2,4]);c.beginPath();c.moveTo(a.x,a.y);c.lineTo(part.x,part.y);c.stroke();c.setLineDash([]);
     c.beginPath();c.arc(part.x,part.y,14+Math.cos(w.tick*.5),0,Math.PI*2);c.stroke();
   }else{
     const left=part.x>321?-1:1;
     c.translate(part.x,part.y);c.scale(left,1);
     c.strokeStyle='#fee1a0';c.lineWidth=1.6;c.beginPath();c.moveTo(0,0);c.lineTo(15,9);c.stroke();
     icon(c,F.evaluate(t.parts).kind,20,8+Math.sin(j.carried*.23),.86,j.carried);
   }
   c.restore();
 }
 const e=v.log.find(r=>r.kind==='lesson'&&w.tick-r.tick<16);
 if(e){
   const a=techActor(w,e.id),b=techActor(w,e.to);
   if(a&&b&&Math.hypot(a.x-b.x,a.y-b.y)<48){
     c.save();c.strokeStyle='#a7ffcb';c.lineWidth=1.8;c.setLineDash([3,3]);c.beginPath();c.moveTo(a.x,a.y-5);c.quadraticCurveTo((a.x+b.x)*.5,Math.min(a.y,b.y)-47,b.x,b.y-5);c.stroke();c.restore();
   }
 }
}
return {attach,icon,paint,rigs};
})();
