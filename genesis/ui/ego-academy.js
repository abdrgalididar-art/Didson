// Genesis 1000. All paths come from confirmed resident actions in this world.
(function(g){
'use strict';
const S=g.School1000,fmt=n=>Number(n).toLocaleString('ru-RU');
const safe=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const name=a=>safe(a==='A'?'А':a==='B'?'Б':a.replace(/^I/,'И'));
const palette=['#ffbc77','#72d4d5','#c1a3ec','#9ed789','#ff9284','#94bdfc'];
const tones=['#ffdeaf','#c5865c','#edb782','#e09b77'];
let panel=null,select=null,tab=0,focus=null,prior='',topic=-1,mode=0,remembered=null;
function person(id,x,y,scale=1){
 const n=Array.from(id).reduce((n,v)=>(n*11+v.charCodeAt(0))%900,0);
 const coat=palette[n%6],skin=tones[n%4],hair=['#543833','#623e27','#303743','#885035','#38423d'][n%5];
 return '<g transform="translate('+x+' '+y+') scale('+scale+')">'+
  '<ellipse cy="27" rx="24" ry="5" fill="#10212e" opacity=".43"/>'+
  '<path d="M-9 13v13m18-13v13" stroke="#263443" stroke-width="9" stroke-linecap="round"/>'+
  '<path fill="'+coat+'" d="M-19 16Q-17-6 0-7Q17-6 19 16Q2 23-19 16"/>'+
  '<path d="M-13 3L-20 11M13 3L20 11" stroke="'+skin+'" stroke-width="6" stroke-linecap="round"/>'+
  '<circle cy="-13" r="16" fill="'+skin+'"/><path d="M-16-10Q-24-30 0-32Q20-33 16-8L9-20Q-6-15-14-20L-16-10" fill="'+hair+'"/>'+
  (n%3===0?'<path fill="'+coat+'" d="M-20-22L-6-38L12-34L19-22Z"/><rect x="-22" y="-24" width="44" height="5" rx="2" fill="#ffe4a4"/>':'')+
  '<path d="M-6-13v2m12-2v2" stroke="#26333a" stroke-width="3" stroke-linecap="round"/><path d="M-3-7q3 3 6 0" stroke="#804d40" stroke-width="1.7" fill="none" stroke-linecap="round"/>'+
  '<path d="M-11 0L7 8L15 1L4 3Z" fill="#ffedb5"/></g>'
}
function scene(path){
 const n=path.length;
 const points=path.map((id,i)=>[n===1?180:49+262*i/(n-1),103+Math.cos(i*2.6)*10]);
 const line=points.map(([x,y],i)=>(i?' L':'M')+x+' '+y).join('');
 const fir=(x,y,s)=>'<path transform="translate('+x+' '+y+') scale('+s+')" d="M0-72L-15-40H-9L-21-18H-14L-24 0H24L14-18H21L9-40H15Z" fill="#254957"/>';
 return '<svg class="aScene" viewBox="0 0 360 170" role="img" aria-label="Путь навыка. '+path.map(name).join(' → ')+'">'+
 '<defs><linearGradient id="aSky" x2="0" y2="1"><stop stop-color="#345776"/><stop offset="1" stop-color="#ab8184"/></linearGradient><linearGradient id="aGrass" x2="0" y2="1"><stop stop-color="#31736c"/><stop offset="1" stop-color="#173d42"/></linearGradient></defs>'+
 '<rect width="360" height="170" fill="url(#aSky)"/><circle cx="282" cy="40" r="22" fill="#ffe7ad"/><path d="M18 41h67m108-21h40m88 28h39" stroke="#f3d5bc" stroke-width="4" stroke-linecap="round" opacity=".45"/>'+
 '<path d="M0 61L42 42L100 72L190 29L265 70L360 45V140H0Z" fill="#416476"/><path d="M155 46L190 29L219 45L191 38L181 45L176 41Z" fill="#b8cfca"/>'+
 '<path d="M0 85Q76 57 171 76T360 68V170H0Z" fill="#28595c"/>'+
 [[7,107,1.05],[32,92,.67],[103,94,.54],[342,91,.97],[318,91,.46],[246,96,.55],[84,91,.75]].map(v=>fir(...v)).join('')+
 '<path d="M0 98Q57 78 120 95T255 92T360 89V170H0Z" fill="url(#aGrass)"/>'+
 (n?'<path d="'+line+'" stroke="#ffe3a2" fill="none" stroke-width="3" stroke-dasharray="4 6"/>'+points.map(([x,y],i)=>{
  const k=n>4?.79:.97;
  return person(path[i],x,y,k)+'<text text-anchor="middle" x="'+x+'" y="154" font-family="system-ui" font-weight="700" font-size="'+(n>4?12:14)+'" fill="#fff3d6">'+name(path[i])+'</text>'
 }).join(''):'<g transform="translate(177 80)"><path d="M-42 37V-3L0-28L42-3V37" fill="#d4a473"/><path d="M-51 0L0-40L51 0H37L0-24L-37 0Z" fill="#ffd398"/><path d="M-11 37V9Q0-6 11 9V37" fill="#583f3d"/><path d="M-32 10h13v13h-13zm51 0h13v13H19Z" fill="#ffe392"/></g>')+'</svg>'
}
const total=b=>(b?.extra||[]).reduce((a,v)=>a+v,0);
function brief(w){
 const b=w.school1000;
 if(!w.teach||!w.tech)return 'Занятия отключены';
 if(!S.active())return g.Foundry800.state.baseline?'Исходные правила':'EGO подбирает наставников';
 return b?.proofs?'На практике · '+b.proofs+'　Передано дальше · '+b.relays:b?.waiting.length?'Пробуют сами · '+b.waiting.length:'Ожидаем первый урок'
}
const row=(title,n)=>'<div class="aRow"><span>'+title+'</span><b>'+n+'</b></div>';
function button(w,id){
 return w.people.some(a=>a.id===id)?'<button data-student="'+safe(id)+'" class="aGo">Найти на карте · '+name(id)+'　↗</button>':'<p>Этот житель остался в истории.</p>'
}
function story(w,r,waiting=false){
 return '<div class="aStory"><div><b>'+S.skills[r.k]+'</b><span>День '+(r.day+1)+' · '+safe(w.homes[r.home].name)+'</span></div>'+
  '<h3>'+r.line.map(name).join(' → ')+'</h3><p>'+(waiting?'Ждём самостоятельную доставку '+S.goods[r.k]+'. Осталось дней · '+Math.max(0,10+r.day-w.day):
  'Урок в день '+(r.lesson+1)+'. '+name(r.to)+' принёс груз и получил +1 к навыку.')+'</p>'+button(w,r.to)+'</div>'
}
function update(w,force=false){
 if(!panel)return;
 const b=w.school1000,rules=S.active(),f=g.Foundry800,last=f.latest,stamp=[w.day,b?.proofs,b?.lessons,total(b),f.status(),tab,topic,mode,clockSpeed,paused].join('/');
 if(!force&&prior===stamp)return;
 prior=stamp;
 const q=k=>panel.querySelector('#'+k),html=(k,v)=>{const el=q(k);if(el._v!==v){el.innerHTML=v;el._v=v}};
 q('aDay').textContent='День '+(w.day+1);
 q('aFast').textContent=paused?'Продолжить':clockSpeed===60?'Скорость 1×':'Ускорить до 60×';
 const best=b?.longest||b?.waiting[0],path=best?.line||[];
 html('aPoster',scene(path));
 html('aDesc',b?.longest?'<b>'+S.skills[best.k]+'</b><span>Цепочка из '+path.length+' жителей</span>':best?'<b>Первый урок</b><span>Ждём практику</span>':'<b>Дом наставника</b><span>Начало школы</span>');
 html('aStats',[[b?.lessons,'Уроки'],[b?.proofs,'Практика'],[b?.relays,'Эстафеты']].map(([n,k])=>'<div><b>'+fmt(n||0)+'</b><span>'+k+'</span></div>').join(''));
 for(const el of panel.querySelectorAll('[data-leaf]'))el.setAttribute('aria-pressed',String(+el.dataset.leaf===tab));
 let v='';
 if(tab===0){
  if(!w.tech||!w.teach||!rules)v+='<p class="aNote">'+(!w.tech||!w.teach?'Для новых уроков нужны обучение и ремесло.':f.state.baseline?'Действуют исходные правила. Верни правила EGO, чтобы продолжить.':!f.state.enabled?'Авторазработка приостановлена. Открой настройки EGO.':'EGO сравнивает правила в двух копиях мира. '+safe(f.status()))+'</p>';
  v+='<h2>От мастера к ученику</h2><p>Ученик должен сам принести груз за десять дней. Когда он передаёт проверенный приём дальше, школа засчитывает эстафету.</p>';
  if(b?.log.length)v+=story(w,b.log[0]);
  else if(b?.waiting.length)v+=story(w,b.waiting[0],true);
  else v+='<p class="aNote">Для урока рядом с домом нужны опытный житель и новичок. Дай поселению подрасти.</p>';
  v+='<h2>Добыто сверх обычного</h2><p>После практики житель может взять без инструмента ещё одну единицу, если хватит места и запасов в природе.</p>';
  v+=S.skills.map((k,i)=>row(k,'+'+(b?.extra[i]||0))).join('')+row('Без практики за 10 дней',b?.expired||0);
 }else if(tab===1){
  v+='<h2>Журнал школы</h2><section>'+['Все','Еда','Вода','Сырьё'].map((t,i)=>'<button data-topic="'+(i-1)+'" aria-pressed="'+(topic===i-1)+'">'+t+'</button>').join('')+'</section>';
  const show=r=>topic<0||r.k===topic,open=b?.waiting.filter(show)||[],done=b?.log.filter(show)||[];
  if(open.length)v+='<h3>Сейчас учатся · '+open.length+'</h3>'+open.map(r=>story(w,r,true)).join('');
  if(done.length)v+='<h3>Применили навык</h3>'+done.map(r=>story(w,r)).join('');
  if(!open.length&&!done.length)v+='<p>Таких уроков ещё нет в журнале. Здесь появятся текущие занятия и последние 28 подтверждений.</p>'
 }else{
  v+='<h2>Кого учить сегодня</h2><p>Когда еды или воды меньше, чем жителей, EGO меняет формулу выбора. Самая высокая оценка определяет пару и навык.</p>';
  if(rules){
   v+='<section><button data-mode="0" aria-pressed="'+(mode===0)+'">Обычный день</button><button data-mode="1" aria-pressed="'+(mode===1)+'">Дефицит</button></section><p class="aNote">'+safe(S.formula(rules[mode]))+'</p>';
   const r=last?.report.school,t=last?.replay;
   if(r&&t)v+=row('Кандидаты',r.candidates)+row('Исходы прошлых уроков',r.examples)+row('Применили в опыте за '+(t.days||30)+' дн.',t.practical);
   v+='<h3>school1000.js</h3><pre>'+safe(S.source(rules).split('\n\n')[mode].split('\nglobalThis.')[0])+'</pre>';
   v+='<details><summary>Что означает x в коде</summary>'+S.fields.map((field,i)=>row('x['+i+']',field)).join('')+'</details>'
  }else v+='<p>Формулы появятся после успешного опыта.</p>';
  if(f.canArchive){const m=f.progress;
   v+='<h2>Память EGO</h2>'+row('Циклы разработки',m.cycles)+row('Шаги обучения правил',fmt(m.steps))+row('Шаги обучения устройств',fmt(m.device))+
    '<button class="aGo" id="aSave">Мир и сохранения　↗</button>'}
 }
 html('aBody',v);q('aBuild').textContent=g.World800?'Программа мира':f.web?'Эволюция EGO':'Автосборка EGO'
}
function close(){
 if(!panel)return false;
 panel.remove();panel=null;prior='';document.body.classList.remove('journalOpen');
 remembered?.focus?.({preventScroll:true});select=remembered=null;return true
}
function open(w,cb){
 if(panel)return;
 select=cb;remembered=document.activeElement;tab=mode=0;topic=-1;
 panel=document.createElement('div');panel.id='academy1000';panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label','Школа мастеров');
 panel.innerHTML='<main><header><button id="aBack">‹　К карте</button><b id="aDay"></b></header><h1>Школа мастеров</h1><div id="aPoster"></div><div id="aDesc"></div><div id="aStats"></div><nav><button data-leaf="0">Школа</button><button data-leaf="1">Жители</button><button data-leaf="2">Код EGO</button></nav><div id="aBody"></div><footer><button id="aFast"></button><button id="aBuild"></button></footer></main>';
 document.body.append(panel);document.body.classList.add('journalOpen');
 panel.addEventListener('click',e=>{
  const el=e.target.closest('button');if(!el)return;
  const {leaf,topic:t,mode:m,student}=el.dataset;
  if(el.id==='aBack'){close();return}
  if(el.id==='aBuild'){close();g.Foundry800.open();return}
  if(el.id==='aFast'){if(paused)paused=false;else clockSpeed=clockSpeed===60?1:60;g.UnitedView.frame()}
  if(el.id==='aSave'||student){const go=select;close();go(student);return}
  if(leaf!==undefined)tab=+leaf;
  if(t!==undefined)topic=+t;
  if(m!==undefined)mode=+m;
  update(w,true)
 });
 update(w,true);panel.querySelector('#aBack').focus({preventScroll:true})
}
g.Academy1000={open,close,brief,update,person}
})(globalThis);

