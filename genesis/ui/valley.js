// The board reads the live model. No simulation is run by opening or filtering it.
window.GenesisValley=(()=>{
'use strict';
const api=window.GenesisRealms,labels=['Совет','Торговля','Обычаи','Миры','Летопись','Исток'];
const tag=(name,cls,value)=>{const n=document.createElement(name);n.className=cls||'';if(value!=null)n.textContent=value;return n};
const line=(key,value)=>{const n=tag('div','vlLine');n.append(tag('span','',key),tag('b','',value));return n};
const action=(name,fn)=>{const b=tag('button','vlAction',name);b.onclick=fn;return b};
const day=t=>1+Math.floor(t/120),gift=o=>o.kind==='food'?'пища':'вода';
function pin(c,x,y,i){
 c.save();c.translate(x,y);c.fillStyle='#0f2631';c.beginPath();c.ellipse(0,5,17,6,0,0,Math.PI*2);c.fill();
 c.fillStyle=i===0?'#ffd799':i===1?'#92e1d3':'#d1baf9';
 c.fillRect(-9,-5,18,12);c.fillStyle='#243442';c.fillRect(-2,0,5,7);
 c.beginPath();c.moveTo(-14,-4);c.lineTo(0,-15);c.lineTo(14,-4);c.closePath();c.fillStyle=['#ed985e','#56ad9e','#ac8cdd'][i];c.fill();
 c.restore();
}
function paint(c,w){
 const r=w.life?.realms;if(!r||w.life.origin?.joined===null)return;
 c.save();c.lineWidth=1.3;c.strokeStyle=r.accord?'#ffe3a8':'#e2e8eb80';c.setLineDash([3,5]);c.beginPath();c.moveTo(79,111);c.lineTo(276,178);c.stroke();c.setLineDash([]);
 for(let i=0;i<2;i++){const p=api.home(i);pin(c,p.x,p.y,i);c.font='bold 10px sans-serif';c.textAlign='center';c.fillStyle='#112b31';c.fillRect(p.x-22,p.y+8,44,13);c.fillStyle='#fff3d7';c.fillText(api.names[i],p.x,p.y+18)}
 c.restore();
}
function badges(c,w){
 const r=w.life?.realms;if(!r)return;c.save();
 for(const a of w.life.population.members){
  const h=r.people[a.id]?.home;
  if(h==null)continue;
  c.strokeStyle=h?'#7be6db':'#ffcc81';c.lineWidth=1.6;c.beginPath();c.arc(a.x,a.y,10,0,Math.PI*2);c.stroke();
  if(r.jobs[a.id]?.cargo){c.fillStyle='#ffedaa';c.fillRect(a.x+6,a.y+2,7,7);c.strokeStyle='#714930';c.strokeRect(a.x+6,a.y+2,7,7)}
 }
 c.restore();
}
// Leaders are labelled after groups, tool markers and moving parcels.
function leaders(c,w){
 const r=w.life?.realms;if(!r)return;
 c.save();c.font='bold 10px sans-serif';c.textAlign='left';c.textBaseline='middle';
 const occupied=[];
 for(const [i,h] of r.homes.slice(0,2).entries()){
  const a=w.life.population.members.find(m=>m.id===h.leader);
  if(!a)continue;
  const g=(w.life.origin||w.life.community)?.groups?.find(t=>t.members.includes(a.id));
  const text=a.id+(g?' · '+g.id:''),width=23+Math.ceil(c.measureText(text).width);
  const x=Math.max(2,Math.min(358-width,a.x-width/2));
  const ys=[a.y-35,a.y+15,a.y-55,a.y+35].filter(y=>y>1&&y<261);
  const y=ys.find(v=>!occupied.some(p=>Math.abs(p.y-v)<19&&Math.abs(p.x-x)<width+8))??ys[0];
  occupied.push({x,y});
  c.lineWidth=1.3;c.strokeStyle=i?'#85f2de':'#ffd28e';c.fillStyle='#0b2328';
  c.beginPath();c.moveTo(a.x,a.y+(y<a.y?-9:9));c.lineTo(x+width/2,y+8);c.stroke();
  c.beginPath();c.rect(x,y,width,16);c.fill();c.stroke();
  c.fillStyle='#ffdc87';c.beginPath();
  for(const [dx,dy] of [[4,5],[7,8],[10,3],[13,8],[16,5],[14,12],[6,12]])c.lineTo(x+dx,y+dy);
  c.closePath();c.fill();c.fillStyle='#fff6dc';c.fillText(text,x+19,y+8.3);
 }
 c.restore();
}
function map(r){
 const canvas=tag('canvas','vlMap');canvas.width=660;canvas.height=280;canvas.setAttribute('aria-label','Ключ и Роща · жители и торговый путь');
 const c=canvas.getContext('2d');c.scale(2,2);
 const g=c.createLinearGradient(0,0,330,140);g.addColorStop(0,'#164453');g.addColorStop(1,'#294939');c.fillStyle=g;c.fillRect(0,0,330,140);
 for(let i=0;i<7;i++){c.strokeStyle='#a4d9cd16';c.beginPath();c.ellipse(295,110,i*22+44,i*14+20,-.3,0,Math.PI*2);c.stroke()}
 const path=()=>{c.beginPath();c.moveTo(119,-8);c.bezierCurveTo(211,50,80,97,177,151)};
 c.lineWidth=30;c.strokeStyle='#102f46';path();c.stroke();c.lineWidth=2;c.strokeStyle='#60a5b6';path();c.stroke();
 c.lineWidth=2;c.strokeStyle='#ffdf91';c.setLineDash([4,5]);c.beginPath();c.moveTo(72,52);c.bezierCurveTo(110,30,204,111,255,74);c.stroke();c.setLineDash([]);
 c.textAlign='center';
 for(const [i,x,y] of [[1,68,48],[0,258,72]]){
  const people=api.members(r,i);
  pin(c,x,y,i);
  c.fillStyle='#fff';c.font='bold 15px sans-serif';c.fillText(api.names[i],x,y+27);
  c.fillStyle='#c3e6de';c.font='12px sans-serif';c.fillText(people.length+' жит. · '+(r.homes[i].leader||'без лидера'),x,y+44);
 }
 for(let n=0;n<12;n++){const x=197+n*10,y=20+(n*7)%20;c.beginPath();c.moveTo(x,y-7);c.lineTo(x-5,y+4);c.lineTo(x+5,y+4);c.fillStyle=n%2?'#558568':'#729c79';c.fill()}
 c.fillStyle='#f4d795';c.font='bold 11px sans-serif';c.fillText(r.accord?'СОЮЗ':'БЕЗ СОЮЗА',74,125);return canvas;
}
function attach(open,notify){
 const panel=$('valleySheet');let tab=0;
 function draw(){
  const r=s.life.realms;panel.replaceChildren();$('sheet').scrollTop=0;
  const heading=tag('header','vlHero');panel.append(heading);
  const hint=tag('small','vlKicker','GENESIS  /  500.0     •     ДЕНЬ '+day(s.tick));heading.append(hint);
  if(!r){
   heading.append(tag('h2','','Две долины'),tag('p','','Жители будут выбирать лидеров, переселяться и торговать. Население сможет вырасти до 12. Две семьи смогут основать Исток, где смертны даже первые жители.'));
   panel.append(tag('p','vlCopy','Можно продолжить текущий мир. Перед включением игра сохранит его в предыдущую копию. Для отдельного файла используй экспорт.'));
   const start=action('Развивать поселения',()=>{
    if(spanJob||protectedStorage)return notify('Сначала закончи расчёт или восстанови мир');
    if(!checkpoint())return notify('Не удалось сохранить резервную копию');
    if(api.enable(s)&&persistWorld()){draw();notify('Поселения включены')}
    else{delete s.life.realms;notify('Не удалось сохранить изменения')}
   });
   start.id='valleyEnable';panel.append(start);return;
  }
  heading.append(tag('h2','',tab===5?'Жизнь поколений':'Две долины'));
  if(tab!==5)heading.append(map(r));
  const nav=tag('div','vlTabs');panel.append(nav);
  labels.forEach((label,i)=>{const b=action(label,()=>{tab=i;draw()});b.dataset.valley=String(i);b.setAttribute('aria-pressed',String(tab===i));nav.append(b)});
  const note=msg=>panel.append(tag('p','vlCopy',msg));
  const card=(title,cls='')=>{const n=tag('article','vlCard '+cls);n.append(tag('h3','',title));panel.append(n);return n};
  const town=(i)=>{const h=r.homes[i],n=card(api.names[i],i?'vlBlue':'vlGold');n.append(line('Пища · вода',api.stock(h,'food')+' · '+api.stock(h,'water')));return n};
  if(tab===0){
   const d=r.settlement;
   const shortcut=action(d?'Исток · '+d.people.length+' жит. · поколение '+d.deep+'  →':'Исток · как появятся семьи  →',()=>{tab=5;draw()});
   shortcut.classList.add('istokLink');panel.append(shortcut);
   note('При включённом расчёте за время отсутствия каждые 10 минут дают день, до 24 дней за возвращение. На паузе мир ждёт.');
   note(s.life.origin?.joined===null?'Пока житель один. Совет появится по мере роста семьи.':'Золотое кольцо — Роща, бирюзовое — Ключ. Корона отмечает лидера, G — группу. За помощь растёт доверие, долгий дефицит ослабляет поддержку.');
   for(let i=0;i<2;i++){
    const h=r.homes[i],n=town(i),ids=api.members(r,i);
    n.append(line('Лидер',h.leader?h.leader+' · голосов '+h.votes:'Пока не выбран'),line('Дней нехватки подряд',h.short));
    if(!ids.length)n.append(tag('p','','Сюда можно переселиться, если в Роще станет тесно и не хватит запасов.'));
    for(const k of ids.sort((a,b)=>r.people[b].score-r.people[a].score)){
     const p=r.people[k],a=s.life.population.members.find(x=>x.id===k);
     n.append(line(k+(a?' · родитель '+a.parent:' · основатель')+(p.property?' · №'+p.property.n:''),p.score+' бал.  →  '+(p.voice||'—')));
    }
   }
   note('Стрелка указывает, за кого голосует житель. Номер рядом с именем обозначает его личный запас.');
  }else if(tab===1){
   const n=card('Торговый путь');n.append(line('Доставлено',r.stats.trades),line('Возвращено',r.stats.lost),line('Без улучшений','5,20 ед. сил'));
   for(const [k,j] of Object.entries(r.jobs))if(j.type==='trade')n.append(line(k+' → '+api.names[j.dst],j.cargo?'№'+j.cargo.n+' · '+gift(j.cargo):'Идёт за грузом'));
   for(let i=0;i<2;i++){const h=r.homes[i],box=town(i);box.append(line('Местный источник',h.patch+' / 4'),line('Собрано',h.harvest));for(const o of h.stock.slice(-4))box.append(line('№'+o.n+' · '+gift(o),api.names[o.origin]+' · '+o.by))}
   note('Запасы принадлежат поселению. Перевозчик берёт одну единицу при избытке и доставляет её соседям. Прерванный груз возвращается отправителю.');
  }else if(tab===2){
   for(let i=0;i<2;i++){
    const h=r.homes[i],box=card(api.names[i]+' · '+api.titles[h.rule]);
    box.append(tag('p','',h.rule?'Перед отправкой оставляют три единицы товара.':'Готовы делиться, оставив одну единицу.'),line('Первый носитель',h.founder||'—'),line('Передано при встречах',h.taught));
    for(const k of api.members(r,i)){const p=r.people[k];if(p.custom!==null)box.append(line(k+(p.from!==k?' от '+p.from:''),api.titles[p.custom]))}
   }
   note('Семейных передач имущества или опыта · '+r.stats.inherit+'   /   Отказов сменить обычай · '+r.stats.dissent);
  }else if(tab===3){
   const p=r.port,n=card('Остров · локальный опыт');
   n.append(tag('p','','Упрощённый соседний мир живёт в том же сохранении. Посланники обменивают пищу на воду, ездят в гости и могут сменить дом. Интернет не используется.'));
   const change=(key)=>{const old=p[key];p[key]=!old;if(!persistWorld()){p[key]=old;notify('Не удалось сохранить')}draw()};
   const link=action(p.open?'Закрыть путь':'Открыть путь на Остров',()=>change('open'));link.id='portOpen';n.append(link);
   if(p.open)n.append(action(p.remote?'Приостановить связь':'Возобновить связь',()=>change('remote')));
   n.append(line('Обмены',r.stats.swaps),line('Визиты · переезды',r.stats.visits+' · '+r.stats.arrivals));
   const b=town(2);b.append(line('Ход Острова',p.turn),line('Вода от хранителя P0',r.homes[2].harvest));
   for(const e of p.envoys)b.append(line(e.id+' · опыт '+e.skill,api.names[e.at]+(e.returnAt?' · гость':'')));
   note('Для обмена нужен лидер Рощи, минимум две единицы пищи у неё и две воды на Острове. Получатель должен нуждаться в товаре.');
  }else if(tab===5){
   const d=r.settlement;
   if(!d){
    const box=card('Исток · первые семьи');
    for(let i=0;i<2;i++){
     const a=s.life.population.members.find(c=>r.people[c.id]?.home===i&&s.tick-c.born>=360);
     box.append(line(api.names[i],a?a.id+' · готова семья':'Ждём взрослого потомка'));
    }
    note('Когда в каждом доме будет потомок старше трёх дней, на новом участке появятся И1 и И2. Запасов еды и воды у них не будет. Дальше всё зависит от них.');
   }else{
    const stat=d.stats,people=d.people,climate=['Весна','Засуха','Осень','Зима'][Math.floor((d.day-1)/20)%4];
    const box=card('Исток · день '+d.day,'vlBlue');
    box.append(line('Сезон',people.length?climate:'Поселение угасло'),line('Жителей · поколение',people.length+' · '+d.deep),
     line('Еда · вода · сырьё',d.stock.join(' · ')),line('Рождения · смерти',stat.born+' · '+stat.dead),
     line('Первые жители',people.filter(a=>a.n<=2).map(a=>'И'+a.n).join(', ')||'Смена поколений'));
    const chart=tag('div','istokBars');
    chart.setAttribute('aria-label','Численность каждые десять дней');
    for(const entry of d.history.slice(0,18).reverse()){
     const col=tag('span');col.style.height=(entry.pop/12*100)+'%';col.title='День '+entry.day+' · '+entry.pop;chart.append(col)
    }
    if(d.history.length>1)box.append(chart,tag('small','','Жители каждые 10 дней · шкала до 12'));
    note('Отдельное поселение двух семей '+d.parents.join(' и ')+'. Здесь стареют все. Еду и воду жители добывают сами. Один день Истока проходит за день долин.');
    const lab=card('Как меняют инструменты','vlBlue');
    const active=d.people.filter(a=>a.pending);
    lab.append(line('Разных доработок',d.advances.length),
     line('Опытов начато',stat.prototypes),line('Проверено с пользой',stat.upgrades),
     line('Без выигрыша',stat.unsuitable),line('Прервано',stat.abandoned),
     line('Улучшили после урока',stat.fromLesson),line('Второй этап',stat.second),
     line('Передали ученикам',stat.passed),line('Ученики применили',stat.pupilUse));
    for(const a of active)lab.append(line('И'+a.n+' · в работе',api.additions[a.pending.part]));
    if(d.proofs.length){
     const e=d.proofs[0],gain=tag('div','istokGain');
     gain.append(tag('small','','День '+e.day+' · И'+e.by+(e.teacher?' · ученик И'+e.teacher:'')),
       tag('h3','',api.additions[e.part]+' · '+(e.need?'вода':'еда')+' '+e.old+' → '+e.amount),
       tag('p','',api.design(e.base).name+' → '+api.design(e.plan).name));
     lab.append(gain);
     const list=tag('details','istokPerson');list.append(tag('summary','','Последние успешные испытания'));
     for(const q of d.proofs)list.append(line('День '+q.day+' · И'+q.by,api.additions[q.part]+' · '+(q.need?'вода':'еда')+' '+q.old+' → '+q.amount));
     lab.append(list);
    }
    lab.append(tag('p','','Житель тратит сырьё и испытывает деталь на следующем подходящем выходе. Слева расчёт для старого способа, справа фактическая добыча при тех же запасах и свободном месте.'));
    const methods=card('Мастерская');
    methods.append(line('Пробы · улучшения',stat.trials+' · '+stat.better),line('Базовых конструкций',d.methods.length+' из 48'),
      line('Дополнительная добыча','+'+stat.saved),line('Запросы · уроки',stat.asked+' · '+stat.lessons),
      line('Применили после урока',stat.applied),line('После смерти мастера',stat.continued));
    if(d.sent){
     const m=api.design(d.sent);
     methods.append(tag('p','','В долины передали способ «'+m.name+'». Усталость с грузом ниже на '+5*m.food+'% для еды и на '+5*m.water+'% для воды.'));
    }else methods.append(tag('p','','Чтобы отправить в долины проверенный способ, нужны живой мастер и запас провизии.'));
    const fam=card('Жители и занятия');
    const jobs=['отдых','добывает пищу','носит воду','испытывает','учится','наставник','собирает сырьё'];
    for(const a of people){
     const n=tag('details','istokPerson');
     n.append(tag('summary','','И'+a.n+' · '+a.age+' дн. · '+jobs[a.job]),
      line('Родитель',a.parent?'И'+a.parent:'семья '+d.parents[a.n-1]),line('Поколение',a.gen),
      line('Силы',a.health+' / 6'),line('Приоритет',['баланс','пища','вода'][a.rule]),
      line('Способ',api.design(a.design).name),line('Наставник',a.teacher?'И'+a.teacher:'—'));
     fam.append(n)
    }
    const events=card('Память семей');
    events.append(line('Дней нехватки',stat.short),line('Сменили приоритет',stat.adapted),line('Умерли от нехватки',stat.hunger));
    for(const e of d.log)events.append(line('День '+e.day,e.msg))
   }
  }else{
   const b=card('История долин');b.append(line('Смены и потеря власти',r.stats.changes),line('Переезды',r.stats.moves),line('Союзы',r.stats.treaties));
   for(const e of r.log)panel.append(line('День '+day(e.tick),e.msg));
  }
  panel.append(action('Обновить · день '+day(s.tick),draw));
 }
 function show(){tab=0;draw();open('valley','Поселения')}
 $('valleyEntry').onclick=$('valleyLive').onclick=show;
 return ()=>{const r=s.life.realms;const n=$('valleyLive');n.hidden=!r;
  if(r){const txt=r.log[0]?.msg||'История поселений';if($('valleyStatus').textContent!==txt)$('valleyStatus').textContent=txt}}
}
return {paint,badges,leaders,attach};
})();
