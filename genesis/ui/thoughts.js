// A read-only view of a small snapshot. Watching cannot change the next choice.
window.GenesisThoughts=(()=>{
'use strict';
const D=window.GenesisDiscoveries,F=window.GenesisFieldwork,L=window.GenesisLearning;
const day=t=>'День '+(1+Math.floor(t/120));
const number=x=>x.toFixed(2).replace('.',',');
const parts=a=>a.map(i=>types[i][0]).join(' + ');
const shop=e=>e.domain==='shop';
const won=e=>shop(e)?e.ok:L.passed(e);
const kind=e=>shop(e)?GenesisTechnology.labels[e.kind]:F.labels[F.evaluate(e.parts).kind];
const pct=e=>Math.round(100*(1-(e.cost+e.extra)/e.plain));
const caption=e=>shop(e)?'Смена замысла в мастерской':
 e.idea.basis==='analogy'?'Замена материала':e.idea.style?'Смена подхода':e.earlier?'Новая попытка':
 e.idea.basis==='lesson'?'Проверка совета':e.idea.basis==='own'?'Знакомый способ':
 e.idea.basis==='gift'?'Проверка подарка':'Самостоятельная проба';
const statuses={
 waiting:'После встречи новых рейсов пока не было.',
 short:'Встречались только короткие маршруты.',
 missing:'На длинном пути нужной пары под рукой не оказалось.',
 other:'На подходящем маршруте житель выбрал другой способ.',
 trying:'Житель проверяет совет в пути.',
 cancelled:'Испытание прервалось до получения результата.',
 failed:'С учётом подготовки усилия не окупились.',
 adapted:'Ученик нашёл полезную замену материалу.',
 used:'Ученик сам успешно применил показанный способ.'
};
const tags={waiting:'Ждёт случая',short:'Малый путь',missing:'Нет деталей',other:'Иной выбор',
 trying:'В пути',cancelled:'Прервано',failed:'Не окупилось',adapted:'С заменой',used:'Применил'};
function el(tag,cls,text){
 const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;
}
function person(id){
 const a=el('span','learnFace');a.setAttribute('aria-hidden','true');
 const hue=[154,41,197,253,19,164][(id==='A'?0:id==='B'?1:2+(+id.slice(1))%4)];
 a.style.setProperty('--h',String(hue));a.append(el('i'),el('i'));return a;
}
function evidence(box,head,value,cls=''){
 const line=el('div','learnStep '+cls);line.append(el('small','',head),el('div','',value));box.append(line);
}
function resultLabel(e){
 if(shop(e))return e.ok?'Получился рабочий инструмент':'Польза не подтвердилась';
 const gain=pct(e);
 return won(e)?'Экономия сил '+gain+'%':gain<0?'На '+(-gain)+'% тяжелее':'Экономия ниже 6%';
}
function story(e,choose){
 const good=won(e),card=el('article','learnStory'+(good?'':' miss'));
 const who=el('header','learnWho'),heading=el('div');
 heading.append(el('small','',day(e.tick)+'  ·  '+e.id),el('h3','',caption(e)));
 who.append(person(e.id),heading);card.append(who);
 const trail=el('div','learnTrail'),ex=e.idea;
 if(shop(e)){
   evidence(trail,'Первый замысел',GenesisTechnology.labels[e.previous]+' · '+parts(e.instead));
   evidence(trail,'С учётом своих проб',kind(e)+' · '+parts(e.parts));
 }else{
   const ref=ex.source&&D.find(s,ex.source);
   if(ref&&(ex.basis==='analogy'||ex.basis==='lesson')){
     const source=ex.from===e.id?'Собственный опыт':'Совет от '+ex.from;
     evidence(trail,source,parts(ref.parts));
   }
   if(e.earlier){
     const prev=e.earlier;
     evidence(trail,day(prev.tick)+' · не окупилось',Math.round(prev.distance)+' ед. пути, подготовка заняла '+number(prev.extra)+' ед. усилий.');
   }
   if(ex.style){
     const how=ex.style==='near'?'Важнее путь за деталями':'Важнее вес деталей';
     evidence(trail,'Неудач подряд · '+ex.losses,how+'. Прежний выбор — '+parts(ex.instead)+'.');
   }
   if(!trail.childNodes.length){
     const why=ex.basis==='own'?'Знакомая конструкция уже помогала.':ex.basis==='gift'?'Рядом оказалось подаренное устройство.':'После тяжёлых рейсов житель ищет способ облегчить груз.';
     evidence(trail,'Задача',why);
   }
   evidence(trail,(ex.basis==='analogy'?'Новая пара · ':'Выбор · ')+kind(e),parts(e.parts));
   evidence(trail,types[e.cargo][0]+' · '+Math.round(e.distance)+' ед. пути',
    'Подготовка '+number(e.extra)+' и перевозка '+number(e.cost)+'. Вручную на том же пути потребовалось бы '+number(e.plain)+'.');
 }
 card.append(trail,el('b','learnResult',resultLabel(e)));
 const design=shop(e)?{kind:e.kind,parts:e.parts}:F.evaluate(e.parts);
 const d=good&&D.find(s,shop(e)?D.key(design):design.key);
 if(d){
   const give=el('button','full primary','Подарить копию');
   give.id='lessonGive';give.onclick=()=>choose(d);card.append(give);
 }else if(!good&&!shop(e)){
   card.append(el('p','learnWhy',e.cost>=e.plain?'Само устройство слишком тяжёлое для этого груза.':'Подготовка съела выигрыш. На другом пути можно попробовать снова.'));
 }
 return card;
}
function attach(open,choose){
 const sheet=$('thoughtSheet'),entry=$('thoughtEntry'),mind=$('thoughtMind');
 function show(who){
   const v=s.life.learning;if(!v)return;
   const history=v.history.slice(),lessons=v.lessons.map(r=>({...r}));
   const counts={...s.life.fieldwork.stats};
   const searches=Object.entries(s.life.fieldwork.seeking||{}).map(([id,q])=>({id,...q}));
   const ids=[...new Set([...searches.map(e=>e.id),...history.map(e=>e.id),...lessons.map(e=>e.id)])];
   const bar=el('div','learnTabs');
   const decisions=el('button','','Решения'),advice=el('button','','Уроки');
   decisions.id='thoughtDecisions';advice.id='thoughtLessons';bar.append(decisions,advice);
   const select=el('select','learnFilter');select.setAttribute('aria-label','Чьи решения и уроки показать');
   for(const id of ['',...ids]){
    const option=el('option','',id?'Житель '+id:'Все жители');option.value=id;select.append(option);
   }
   select.value=ids.includes(who)?who:'';
   const content=el('div','learnBody'),filters=el('div','learnFilters');filters.append(bar,select);
   const mentors=el('button','mentorTab','Поиск наставника');
   mentors.id='thoughtMentors';mentors.onclick=()=>{mode='mentors';draw()};
   sheet.replaceChildren(filters,mentors,content);
   let successFirst=false;
   let mode=who&&!history.some(e=>e.id===who)?'lessons':'decisions';
   function draw(){
    const selected=e=>!select.value||e.id===select.value;
    const rows=history.filter(selected),events=lessons.filter(selected);
    decisions.setAttribute('aria-pressed',String(mode==='decisions'));
    advice.setAttribute('aria-pressed',String(mode==='lessons'));
    content.replaceChildren();$('sheet').scrollTop=0;
    mentors.setAttribute('aria-pressed',String(mode==='mentors'));
    if(mode==='mentors'){
     const found=events.filter(r=>r.request);
     const pending=searches.filter(selected);
     const summary=el('section','mentorHead');
     summary.append(el('small','','ПОИСК НАСТАВНИКА'),el('h3','','Кто попросил помощи'));
     if(!select.value)summary.append(el('p','','Начали поиск · '+counts.asked+'   /   Встретились · '+counts.answered+'   /   Прервали · '+counts.missed));
     content.append(summary);
     if(!found.length&&!pending.length)content.append(el('p','learnEmpty','Здесь появятся поиски и недавние встречи. Перед трудным рейсом перевозчик может сам пойти за советом, если поблизости есть опытный сосед и свободное устройство.'));
     for(const r of [...pending,...found]){
      const q=r.request||r,teacher=r.from||r.teacher,d=D.find(s,r.key);
      const panel=el('article','mentorCard'),pair=el('div','mentorPair');
      function badge(id,role){
       const group=el('div');group.append(person(id),el('b','',id),el('small','',role));return group;
      }
      const track=el('div','mentorPath');
      track.append(el('small','',r.request?'Встреча':'В пути'),el('span','','•••••• ›'));
      pair.append(badge(r.id,'Ученик'),track,badge(teacher,'Наставник'));
      panel.append(pair,el('h3','',d?F.labels[d.kind]:'Перевозка'));
      const reason={retry:'Прошлая попытка не окупилась',strain:'Уже приходилось возить тяжёлые грузы',load:'Впереди трудная перевозка'};
      panel.append(el('p','',reason[q.why]),el('small','',day(q.since??q.started)+' · Пройдено до встречи: '+number(q.walked)));
      if(r.request){
       const trip=history.find(e=>e.domain==='road'&&e.id===r.id&&e.tick===r.last&&e.idea.source===r.key&&e.idea.at===r.tick&&e.idea.from===teacher);
       const outcome=el('div','practiceTrip');
       outcome.append(el('b','',tags[r.state]),el('span','',statuses[r.state]));
       if(trip)outcome.append(el('b','',resultLabel(trip)),el('small','','Без устройства '+number(trip.plain)+' · с учётом поиска и сборки '+number(trip.cost+trip.extra)));
       panel.append(outcome);
      }else panel.append(el('p','mentorFoot','Знание появится только при встрече. Устройство пока доступно всем.'));
      content.append(panel);
     }
     return;
    }
    if(mode==='decisions'){
     if(!rows.length){
      content.append(el('p','learnEmpty','Когда житель испытает устройство в пути или изменит замысел в мастерской, здесь появятся его выбор и результат.'));return;
     }
     const focus=el('div','learnFocus'),list=el('div','learnList');
     function chooseRow(row){
      focus.replaceChildren(story(row,choose));
      Array.from(list.children).forEach((b,n)=>b.setAttribute('aria-pressed',String(rows[n]===row)));
      $('sheet').scrollTop=0;
     }
     for(const e of rows){
      const b=el('button','learnRow'),main=el('span');
      b.dataset.basis=shop(e)?'shop':e.idea.basis;
      main.append(el('b','',e.id+' · '+caption(e)),el('small','',day(e.tick)+' · '+kind(e)));
      b.append(el('i',won(e)?'success':''),main,el('span','learnArrow','›'));b.onclick=()=>chooseRow(e);list.append(b);
     }
     content.append(focus,el('h3','learnSub','История решений'),list);
     chooseRow(rows[0]);
    }else{
     if(!events.length)content.append(el('p','learnEmpty','При встрече житель может показать соседу, как он доставил груз. Сюда попадут и те советы, которые пока не удалось проверить.'));
     if(events.length){
       const summary=el('section','practiceSummary');
       const counts=events.reduce((n,r)=>{n[r.state]=(n[r.state]||0)+1;return n},{});
       summary.append(el('small','','ПОСЛЕДНИЕ УРОКИ · '+events.length),
         el('h3','','От показа до рейса'));
       const numbers=el('div','practiceNumbers');
       for(const [label,value] of [['Применили',counts.used||0],['С заменой',counts.adapted||0],['В пути',counts.trying||0]]){
         const cell=el('div');cell.append(el('b','',String(value)),el('span','',label));numbers.append(cell);
       }
       summary.append(numbers);
       const toggle=el('button','practiceToggle','Сначала успешные');
       toggle.type='button';toggle.setAttribute('aria-pressed',String(successFirst));
       toggle.onclick=()=>{successFirst=!successFirst;draw()};
       summary.append(toggle);content.append(summary);
       const success=r=>Number(['used','adapted'].includes(r.state));
       if(successFirst)events.sort((a,b)=>success(b)-success(a));
     }
     for(const r of events){
       const line=el('article','learnLesson'),d=D.find(s,r.key);
       if(!d)continue;
       const title=el('div','learnPair');
       title.append(el('b','',r.from+' → '+r.id),el('span','learnTag '+r.state,r.state==='waiting'&&!techActor(s,r.id)?'Без рейса':tags[r.state]));
       const message=r.state==='waiting'&&!techActor(s,r.id)?'Ученик ушёл, так и не взяв груз после встречи.':statuses[r.state];
       line.append(title,el('small','',day(r.tick)+' · '+F.labels[d.kind]),el('div','',parts(d.parts)),el('p','',message));
       const trip=history.find(e=>e.domain==='road'&&e.id===r.id&&e.tick===r.last&&
         e.idea.source===r.key&&e.idea.from===r.from&&e.idea.at===r.tick);
       if(trip&&['used','adapted','failed'].includes(r.state)){
         const box=el('div','practiceTrip');
         box.append(el('small','',day(trip.tick)+' · '+(types[trip.cargo]?.[0]||'Груз')),
          el('b','',won(trip)?'Экономия усилий '+pct(trip)+'%':'Выигрыш меньше 6%'),
          el('span','','Без устройства '+number(trip.plain)+' · с подготовкой '+number(trip.cost+trip.extra)));
         if(r.state==='adapted')box.append(el('span','','Замена · '+parts(trip.parts)));
         line.append(box);
       }
       content.append(line);
     }
    }
   }
   select.onchange=draw;advice.onclick=()=>{mode='lessons';draw()};decisions.onclick=()=>{mode='decisions';draw()};
   draw();open('thought','Как учатся жители');
 }
 const live=$('thoughtLive');
 live.onclick=()=>show();
 entry.onclick=()=>show();
 return (w,who)=>{
   const v=w.life.learning;if(!v)return;
   const latest=v.history[0];
   if(!who){
    live.hidden=!latest||!$('experimentLive').hidden||w.tick-latest.tick>360||
     !(shop(latest)||latest.earlier||latest.idea?.style||latest.idea?.basis==='analogy');
    if(!live.hidden){
      const label=latest.id+' · '+caption(latest),result=kind(latest)+' · '+resultLabel(latest);
      const b=live.querySelector('b'),small=live.querySelector('small');
      if(label!==b.textContent)b.textContent=label;
      if(result!==small.textContent)small.textContent=result;
    }
    const sub=latest?latest.id+' · '+caption(latest)+' · '+resultLabel(latest):v.lessons.length?'Кто уже попробовал совет соседа':'Как жители принимают решения';
    if($('thoughtPreview').textContent!==sub)$('thoughtPreview').textContent=sub;
    return;
   }
   const event=v.history.find(e=>e.id===who),lesson=v.lessons.find(e=>e.id===who);
   mind.hidden=!event&&!lesson;
   if(!mind.hidden){
    const text=event?caption(event)+' · '+resultLabel(event):'Совет от '+lesson.from+' · '+tags[lesson.state];
    const span=mind.querySelector('span');if(span.textContent!==text)span.textContent=text;
    mind.onclick=()=>show(who);
   }
 };
}
return {attach};
})();
