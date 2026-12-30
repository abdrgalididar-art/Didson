// A read-only journal. The meadow, the resident cards and the sheet all describe
// the same persisted event, including when the game is paused or reloaded.
window.GenesisParley=(()=>{
 'use strict';
 const warm=k=>!['quarrel','arm','face','duel','spear','equip','victory','capture','back','withdraw','interrupted'].includes(k);
 const day=t=>'День '+(1+Math.floor(t/120));
 function subject(e){
  if(e.kind==='join')return 'После освобождения';
  if(e.cause==='memory')return 'После прежней ссоры';
  if(e.cause==='empty')return e.k==='water'?'Родник иссяк':'В роще закончились плоды';
  return e.k==='water'?'Последний глоток':'Последняя порция';
 }
 function describe(e){
  const {a,b,k,why,winner,guest}=e,pair=a+' и '+b,portion=k==='food'?'еду':'воду',other=guest===a?b:a;
  const supplies=k==='food'?'еды':'воды',icon=k==='food'?'apple':'water';
  const reason={support:'Помогли союзники',practice:'Сказался опыт',tired:'Соперник устал',resolve:'Схватка окончена'}[why];
  const rows={
   notice:[subject(e),pair+' решают, как поступить',['eye','wait']],
   offer:['Готовы поделиться',pair+' подходят за порцией',[icon,'heart']],
   arm:[a+' мастерит копьё',b+' ждёт, чем кончится спор',['timber','eye']],
   equip:[a+' взял подаренное копьё','Решение ещё можно изменить',['spear','eye']],
   spear:[a+' сделал копьё','Пока ещё можно разойтись',['spear','alarm']],
   face:[a+' держит копьё',e.cause==='memory'?b+' помнит прошлую ссору':b+' настороже. Хватит ли '+supplies+' двоим?',['spear','eye']],
   duel:['Схватка',a+' нападает · '+b+' защищается',['spear','guard']],
   back:[a+' отходит',b+' остаётся на месте',['away','eye']],
   share:['Поделились поровну',pair+' разделили '+portion,['heart',icon]],
   yield:[a+' уступил дорогу',b+' может подойти первым',['away','wave']],
   truce:['Договорились',a+' пропускает '+b+' вперёд',['wave','heart']],
   alliance:['Вместе спокойнее',pair+' решили объединиться',['heart','heart']],
   withdraw:[a+' отступил',why==='tired'?'Усталость взяла своё':'Так безопаснее',['away','eye']],
   quarrel:[pair+' поссорились','Теперь они избегают друг друга',['alarm','alarm']],
   victory:[winner+' победил',reason+'. '+guest+' отходит',['guard','away']],
   capture:[guest+' в плену',winner+' взял верх. '+guest+' пока отдельно от группы',guest===a?['captive','guard']:['guard','captive']],
   escape:[guest+' сбежал',why==='help'?'Рядом оказался друг':'Удалось оторваться от '+other,guest===a?['away','eye']:['eye','away']],
   release:[other+' отпустил '+guest,why==='timeout'?'Время плена истекло':'Житель снова сам выбирает, куда идти',['wave','wave']],
   join:['Снова вместе',pair+' восстановили доверие и объединились',['heart','wave']],
   calm:['Спор исчерпан',why==='supply'?'Теперь '+supplies+' хватит на двоих':'Доверие помогло остановиться',['wave','wave']],
   interrupted:['Разошлись','Пришлось заняться другими делами',['away','away']]
  };
  return rows[e.kind];
 }
 function view(e,pending=false){
  const [title,detail,pictures]=describe(e);
  return {...e,conflict:true,pending,title,detail,pictures,reader:e.a,cook:e.b,warm:warm(e.kind)};
 }
 function focus(w){
  const c=w.life?.conflict;if(!c)return null;
  if(c.job)return view({...c.job,kind:c.job.phase,tick:c.job.since},true);
  const last=c.history[0];
  if(!last||!c.hold&&w.tick-last.tick>22||last.kind==='interrupted')return null;
  return view(last,!!c.hold);
 }
 function status(w,id){
  const v=w.life?.conflict,j=v?.job;
  if(v?.hold&&[v.hold.a,v.hold.b].includes(id))return id===v.hold.guest?'В плену':'Присматривает за '+v.hold.guest;
  if(j&&[j.a,j.b].includes(id)){
   const roles={notice:['Заметил соседа','Ждёт решения'],offer:['Идёт за порцией','Идёт за порцией'],
    arm:['Мастерит копьё','Насторожился'],face:['Держит копьё','Насторожился'],
    duel:['Нападает','Защищается'],back:['Отходит','Наблюдает']};
   return roles[j.phase][j.a===id?0:1];
  }
 }
 function caption(w){
  const v=w.life?.conflict,e=focus(w),b=$('focusMoment'),card=$('conflictCard');
  const change=(id,txt)=>{if($(id).textContent!==txt)$(id).textContent=txt};
  const last=v?.history[0],joined=(w.life.origin||w.life.community)?.joined;
  card.hidden=joined==null||!last&&!e&&w.tick-joined<105;
  if(!card.hidden){
   const x=e||last&&view(last);
   change('conflictDetail',x?(e?.pending?'Сейчас':day(x.tick))+' · '+(x===e&&e?.pending?x.title:past(x)):'Как жители делят еду и воду');
   card.dataset.tone=x&&!x.warm?'alert':'peace';
  }
  if(!$('conflictSheet').hidden&&!$('veil').hidden)report(w);
  if(!e){delete b.dataset.conflict;return false}
  delete b.dataset.supper;delete b.dataset.meeting;
  b.dataset.conflict=e.kind;b.dataset.phase=e.warm?'meeting':'caution';
  change('focusAction',e.title);change('focusReason',e.detail);change('focusIcon',e.a+'·'+e.b);
  b.setAttribute('aria-label',e.title+'. '+e.detail+'. Открыть споры и союзы');
  return true;
 }
 function past(e){
  return e.kind==='capture'?e.winner+' взял в плен '+e.guest:e.kind==='share'?e.a+' и '+e.b+' поделились':e.title;
 }
 function reasonText(e){
  return ({support:'Победителю помогли союзники рядом.',practice:'У победителя было больше опыта.',
   tired:e.kind==='withdraw'?'Жителю не хватило сил продолжать.':'У соперника было меньше сил.',
   resolve:'Исход решили силы соперников в момент схватки.',aid:'Они помнят, как помогали друг другу.',
   care:'Уступить оказалось важнее, чем спорить.',respect:'Доверие помогло избежать ссоры.',
   anger:'Раздражение взяло верх.',help:'Рядом оказался тот, кому житель доверяет.',
   fear:'Осторожность взяла верх.',mercy:'Житель снова свободен.',timeout:'Время плена истекло.',
   choice:'После освобождения им снова удалось помочь друг другу.',supply:'Запаса теперь хватает на двоих.',
   separate:'Жители разошлись.',busy:'Встречу пришлось прервать.'})[e.why];
 }
 let lastWorld=null,signature='';
 function report(w){
  const v=w.life.conflict,now=focus(w),box=$('conflictSheet'),first=v.history[0];
  const token=[now?.kind,first?.tick,first?.kind,now?.tick,v.history.length].join('/');
  if(w===lastWorld&&token===signature)return;
  lastWorld=w;signature=token;box.replaceChildren();
  const add=(tag,txt,cls='',parent=box)=>{
   const n=document.createElement(tag);n.textContent=txt;n.className=cls;parent.append(n);return n;
  };
  const e=now||first&&view(first),hero=add('section','','parleyHero');
  hero.dataset.tone=e&&!e.warm?'alert':'peace';
  add('small',e?(now?.pending?'Сейчас':day(e.tick))+'   /   '+e.a+' и '+e.b:'Поляна','',hero);
  add('b',e?e.title:'Пока всё спокойно','',hero);
  add('p',e?e.detail:'Когда двоим не хватит еды или воды, здесь появится их история.','',hero);
  if(e&&!['release','escape','join'].includes(e.kind)){
   const line=add('div','','parleyPair',hero);
   for(const id of [e.a,e.b]){
    const node=add('span','','',line);
    add('b',id,'',node);
    const pastRole=e.kind==='share'?'Половина порции':e.kind==='quarrel'?'Держится в стороне':
     e.winner?id===e.winner?'Победа':'Поражение':'Участник встречи';
    add('span',status(w,id)||pastRole,'',node);
   }
  }
  const hint=!e?'Присмотрись к роднику и роще. Оставь рядом воду или яблоко и понаблюдай за встречей двух жителей.':v.hold?'Плен временный. Можно сбежать или дождаться освобождения. Вернуться в группу можно по собственному выбору.':
    v.job&&['face','arm','notice'].includes(v.job.phase)&&v.job.cause!=='memory'?'Если рядом появится ещё одна порция, повод для спора может исчезнуть.':
    'Жители помнят помощь и обиды. После ссоры они какое-то время выбирают других напарников.';
  add('p',hint,'parleyHint');
  if(v.history.length){
   add('h3','История встреч');
   for(const item of v.history){
    const x=view(item),row=add('article','','parleyRow');
    row.dataset.tone=x.warm?'peace':'alert';
    add('small',day(x.tick)+' · '+x.a+' и '+x.b+' · '+subject(x),'',row);
    add('b',past(x),'',row);
    add('p',x.kind==='quarrel'?x.detail:x.kind==='share'&&x.why==='care'?'Каждый получил половину порции.':reasonText(x)||x.detail,'',row);
   }
  }
 }
 return {focus,caption,report,status};
})();
