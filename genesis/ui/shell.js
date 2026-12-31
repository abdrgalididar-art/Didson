// Offline shell. User names, model output and imported text are always rendered as text.
(()=>{
  'use strict';
  const all=q=>[...document.querySelectorAll(q)];
  const text=(id,v)=>{if($(id).textContent!==String(v))$(id).textContent=v};
  function el(tag,value,cls){
    const n=document.createElement(tag);
    if(value!=null)n.textContent=value;
    if(cls)n.className=cls;
    return n;
  }
  function buttons(key,fn){all('[data-'+key+']').forEach(b=>b.onclick=()=>fn(b.dataset[key]))}
  function select(key,v){all('[data-'+key+']').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset[key]===String(v))))}
  const art={
    world:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2c6 5 6 15 0 20C6 17 6 7 12 2',
    chat:'M5 18a8 8 0 0 1-3-6V9a6 6 0 0 1 6-6h8a6 6 0 0 1 6 6v3a6 6 0 0 1-6 6h-5l-6 4zM7 9h10M7 13h6',
    lab:'M9 3h6M10 3v6l-6 10q-1 2 2 2h12q3 0 2-2L14 9V3M8 13h8M11 17h.5M14 15.8h.5',
    mind:'M12 6a4 4 0 0 0-8 0v1a6 6 0 0 0 0 10v1a4 4 0 0 0 8 0V6a4 4 0 0 1 8 0v1a6 6 0 0 1 0 10v1a4 4 0 0 1-8 0M4 7l2 1M20 7l-2 1M12 10q0 4-4 4m4-4q0 4 4 4',
    history:'M5 2h14a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H5zM3 7h4M3 12h4M3 17h4M11 8h6M11 12h5',
    tune:'M3 6h8m4 0h6M3 18h3m4 0h11M15 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M10 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
    info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v5m0-9v.5',
    plus:'M12 4v16M4 12h16',chevron:'M9 5l7 7-7 7',step:'M5 5l10 7-10 7zM19 5v14',
    down:'M12 3v13M6 10l6 6 6-6M3 17v4h18v-4',up:'M12 16V3M6 9l6-6 6 6M3 17v4h18v-4',
    copy:'M8 8h13v13H8zM4 16H3V3h13v1',undo:'M3 4v6h6M3 10c5-10 18-7 18 2 0 7-7 11-14 7',
    refresh:'M20 4v6h-6M4 20v-6h6M4 9a8.5 8.5 0 0 1 16 1M4 14a8.5 8.5 0 0 0 16 1',close:'M5 5l14 14M5 19 19 5',
    play:'M6 4l13 8-13 8z',pause:'M8 5v14M16 5v14'
  };
  function icon(n,id){
    const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');
    for(const [k,v] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-linejoin':'round','stroke-linecap':'round','stroke-width':id==='pause'?3:1.8,'aria-hidden':true}))svg.setAttribute(k,v);
    p.setAttribute('d',art[id]);svg.append(p);n.replaceChildren(svg);
  }
  all('[data-icon]').forEach(n=>icon(n,n.dataset.icon));
  let tab='home',who='A',learner='A',mode='ask',kind='all',toastId,priorFocus=null;
  const native=window.GenesisAI;
  const agent=id=>projectAgent(s,id);
  const solo=()=>s.life?.origin?.active===true&&s.life.origin.joined==null;
  const founders=()=>solo()?['A']:['A','B'];
  const relationNames={encounter:'Встреча',help:'Помощь',lesson:'Урок',exchange:'Обмен',conflict:'Разногласие',
    formed:'Образовалась группа',dissolved:'Группа распалась',join:'Вступление',leave:'Выход',split:'Разделение',merge:'Слияние'};
  const relationReasons={near:'жители рядом',trust:'доверие',cooperation:'совместный опыт',away:'долгая разлука',
    conflict:'спор или недоверие',missing:'житель выбыл',links:'связь ослабла',resource:'ресурсы',
    supply:'передача запаса',practice:'передача опыта',trade:'обмен вещами'};
  function relationText(e){
    const group=e.group||'',ids=e.actors.join(' · '),reason=relationReasons[e.reason];
    let what=(relationNames[e.kind]||'Событие')+(group?' '+group:'')+' · '+ids;
    if(!e.reason&&(e.kind==='formed'||e.kind==='dissolved'))what='Архив 32.0 · состав '+group+' · '+ids;
    else if(e.kind==='join'&&e.member)what=e.member+' присоединился к группе '+group;
    else if(e.kind==='leave'&&e.member)what=e.member+' покинул группу '+group;
    else if(e.kind==='split'&&e.other)what='От '+e.other+' отделилась '+group+' · '+ids;
    else if(e.kind==='merge'&&e.other)what=e.other+' объединилась с '+group+' · '+ids;
    else if(e.from&&e.to)what=e.from+(e.kind==='lesson'?' научил ':' помог ')+e.to;
    return 'Такт '+e.tick+' · '+what+(reason?' · '+reason:'');
  }
  function kitchen(){
    const hearth=s.town.sites.find(p=>p.kind==='hearth'),f=s.life.foodSystem;
    if(!hearth){
      const p=s.town.active;
      if(p?.kind==='hearth')return sparkRoute(p)?.tinder?'Очаг · готовят растопку и высекают искры':'Очаг · собирают материалы';
      return 'Для очага нужны камень и фонарь или металл с сухими волокнами';
    }
    const method=sparkRoute(hearth)?'искра и сухие волокна':'огонь от фонаря';
    const preparing=Object.entries(f?.jobs||{}).find(([,j])=>j.kind==='cook'||j.cook);
    const pot=f?.pots[0];
    const last=f?.log.find(e=>e.kind==='cook');
    const log=last?' · '+last.actor+' приготовил '+(last.recipe==='pie'?'яблочный пирог':'тушёное яблоко'):'';
    const work=preparing?(preparing[1].kind==='source'?preparing[0]+' идёт за водой':preparing[0]+' собирает ингредиенты'):
      pot?(pot.recipe==='pie'?'Выпекается пирог':'Тушится яблоко'):'';
    return 'Очаг · '+method+' · хлеба испечено '+(s.life.chains?.baked||0)+' · блюд приготовлено '+(f?.stats.cook||0)+log+(work?' · '+work:'');
  }
  const originPanel=el('details',null,'originStatus');
  originPanel.id='originStatus';originPanel.open=true;
  const originHeading=el('summary','Происхождение и отношения'),originBody=el('div');originPanel.append(originHeading,originBody);
  $('lifeBirth').after(originPanel);
  function renderOrigin(){
    const v=s.life.origin||s.life.community,active=v?.active===true;
    originPanel.hidden=!active;
    if(!active)return;
    const ids=founders().concat(s.life.population.members.map(c=>c.id));
    const groups=v.groups.map(g=>({id:g.id,members:g.members.filter(id=>ids.includes(id))})).filter(g=>g.members.length>1);
    const events=v.events.filter(e=>e.kind!=='encounter').slice(0,4);
    const meeting=v.events.find(e=>e.kind==='encounter');
    if(meeting)events.push(meeting);
    events.sort((a,b)=>b.tick-a.tick);
    const observed=v.solo?.distinct||[],elapsed=Math.max(0,s.tick-(v.started||0));
    const last=v.solo?.last,stats=v.stats||{};
    const lines=[solo()?'Один основатель · живёт самостоятельно':s.life.origin?'Второй житель появился на такте '+v.joined:'Наблюдаем за связями с такта '+v.started,
      ...(solo()?['Изучено видов: '+observed.length+' / 3 · контактов: '+(v.solo?.contacts||0),
        'Такты самостоятельной жизни: '+elapsed+' / 360 · 3 минуты при 1×; предельное ожидание 720 тактов',
        ...(last&&types[last.type]?['Последнее наблюдение: '+types[last.type][0]+' · такт '+last.tick]:[])]:[]),
      ...(!solo()?['Встреч: '+(stats.encounters||0)+' · контактов: '+(stats.contacts||0)+' · помощь: '+(stats.help||0)+' · уроки: '+(stats.lessons||0)+' · обмен: '+(stats.exchange||0)+' · конфликты: '+(stats.conflicts||0)]:[]),
      ...(!solo()?[kitchen(),groups.length?'Действующих групп: '+groups.length:'Пока нет устойчивой группы',
        ...groups.map(g=>g.id+' · '+g.members.join(' · '))]:[]),
      ...events.map(relationText)];
    const key=JSON.stringify(lines);if(originBody.dataset.key===key)return;
    originBody.dataset.key=key;originBody.replaceChildren(...lines.map(t=>el('p',t)));
  }
  function syncFounders(){
    const alone=solo();
    for(const key of ['profile','learner','mind','caller'])all('[data-'+key+'="B"]').forEach(n=>n.hidden=alone);
    $('helpCard').hidden=alone;for(const id of ['openTown','openChronicle','openLab'])$(id).hidden=alone;all('[data-tab=lab]').forEach(n=>n.hidden=alone);
    $('world').setAttribute('aria-label',alone?'Карта мира с одним основателем A':'Карта мира с жителями');
    document.querySelector('.pair').classList.toggle('soloPair',alone);
    if(alone){who=learner=caller=featured='A';}
  }
  const display=id=>id==='user'?'Вы':agent(id).name;
  const day=n=>1+Math.floor(n/120);
  const optName=i=>types[i][1]+' '+types[i][0];
  const wordText=e=>'«'+e.words.join(' ')+'»';
  const exchange=e=>(e.kind==='teach'?'Вы':display(e.from))+' → '+display(e.to);
  const story=e=>wordText(e)+' · '+({
    show:'показан предмет',match:'верный выбор',repair:'исправлена ошибка',repeat:'повторение',teach:'новый урок',
    request:'просьба найти',arrival:'маршрут пройден',timeout:'истекло время',lost:'предмет исчез',cancel:'просьба отменена',confused:'неоднозначно',unknown:'слово незнакомо'
  })[e.kind]+(Number.isInteger(e.i)?' '+types[e.i][1]:'');
  const trip=()=>{const j=s.speech.journey;return j?display(j.to)+' ищет '+optName(j.path[j.step])+' · '+(j.step+1)+' из '+j.words.length:''};
  function notify(v){clearTimeout(toastId);text('snack',v);$('snack').hidden=false;toastId=setTimeout(()=>$('snack').hidden=true,3200)}
  function metrics(id,values){
    const key=JSON.stringify(values);if($(id).dataset.key===key)return;
    $(id).dataset.key=key;$(id).replaceChildren();
    for(const [num,name] of values){const d=el('div');d.append(el('strong',num),el('small',name));$(id).append(d)}
  }
  function go(dest){
    if(spanJob)return;
    if(solo()&&['town','span','lab'].includes(dest)){notify('Эти разделы откроются после появления второго жителя');return;}
    if(tab==='span'&&dest!=='span')chronicle.stop();
    meadow.cancel();closeSheet();tab=dest;
    all('[data-view]').forEach(v=>v.hidden=v.dataset.view!==tab);
    all('[data-tab]').forEach(n=>n.dataset.tab===(['town','span'].includes(tab)?'home':tab)?n.setAttribute('aria-current','page'):n.removeAttribute('aria-current'));
    window.scrollTo(0,0);render();
  }
  function sheet(id,title){
    priorFocus=document.activeElement;
    all('#sheet > [id]').forEach(n=>n.hidden=n.id!==id+'Sheet');
    text('sheetTitle',title);$('veil').hidden=false;document.body.classList.add('open');
    $('sheet').scrollTop=0;$('close').focus({preventScroll:true});
  }
  function closeSheet(){
    if($('veil').hidden)return;
    $('veil').hidden=true;document.body.classList.remove('open');priorFocus?.focus?.({preventScroll:true});
  }
  window.goBackGenesis=()=>{
    if(s.united)return window.UnitedView.back();
    if(spanJob){spanCancel();return true}
    if(!$('veil').hidden){if(guide.back())return true;closeSheet();return true}
    if(meadow.cancel())return true;
    if(tab!=='home'){go('home');return true}
    return false;
  };
  $('close').onclick=closeSheet;
  $('veil').onclick=e=>{if(e.target===$('veil'))closeSheet()};
  document.addEventListener('keydown',e=>{if(e.key==='Escape')window.goBackGenesis()});
  buttons('tab',go);
  $('openData').onclick=()=>s.united?window.UnitedView.show('save'):go('data');$('openSpeech').onclick=()=>go('talk');$('openLog').onclick=()=>go('history');
  $('mapInfo').onclick=()=>sheet('info','Как устроен мир');
  const observer=window.makeObserver({el,text,buttons,select,metrics,display,go,clock,icon,day});
  const town=window.makeTownView({el,text,all,buttons,select,metrics,display,go,clock,notify,icon});
  const chronicle=window.makeChronicle({el,text,buttons,select,metrics,display,go,clock,notify,icon,day});
  const thoughts=window.makeMindView({el,text,all,buttons,select,metrics,agent,display,who:()=>who,notify,go,clock});
  buttons('profile',id=>{who=id;thoughts.open();go('mind')});
  window.openGenesisDialogue=id=>{if(!validActor(id)||solo()&&id==='B')return;who=id;thoughts.open('ask');go('mind')};
  $('openChat').onclick=()=>window.openGenesisDialogue($('openChat').dataset.actor);
  let featured='A';
  $('openVoice').onclick=()=>{who=featured;thoughts.open();go('mind')};
  buttons('speed',v=>{clockSpeed=Number(v);if(paused)paused=false;clock()});
  $('pause').onclick=()=>{paused=!paused;clock();if(paused)persistWorld()};
  $('single').onclick=()=>{if(paused){step(true);persistWorld()}};
  function clock(){
    select('speed',clockSpeed);$('single').hidden=!paused;
    const label=paused?'Продолжить':'Пауза';$('pause').setAttribute('aria-label',label);
    const i=el('i');i.dataset.icon=paused?'play':'pause';icon(i,i.dataset.icon);$('pause').replaceChildren(i);
    $('mapNote').hidden=!paused&&s.objects.length>0;text('mapNote',paused?'На паузе':'Добавьте предметы на карту');
  }
  const needs=[['hunger','Голод'],['thirst','Жажда'],['fatigue','Усталость'],['curiosity','Любопытство']];
  function meterSet(id){
    return needs.map(([k,label])=>{
      const outer=el('span'),line=el('span',null,'line'),track=el('span',null,'track'),n=el('strong'),bar=el('i');
      line.append(el('span',label),n);track.append(bar);outer.append(line,track);$('needs'+id).append(outer);
      return a=>{const value=Math.round(a[k]);n.textContent=value;bar.style.width=value+'%';bar.className=k!=='curiosity'&&value>=70?'high':''};
    });
  }
  const meters={A:meterSet('A'),B:meterSet('B')};
  let caller='A',lastAidError='',previousAidKey='';
  const actionLabel=(t,id)=>id===t.caller?'Идёт навстречу '+display(otherPerson(id)):
    (t.phase==='carry'?'Несёт · ':'Берёт · ')+types[t.i][0];
  const aidSpeech=t=>t.word?'«'+t.word+'»':'Жест';
  const aidDetail=t=>t.result==='served'?(supplyKey(t.i)==='hunger'?'Голод':'Жажда')+' '+Math.round(t.before)+' → '+Math.round(t.after):aidLabels[t.result];
  const aidTitle=t=>display(otherPerson(t.caller))+' → '+display(t.caller)+' · '+optName(t.i);
  const aidLive=t=>display(otherPerson(t.caller))+(t.phase==='carry'?' несёт ':' ищет ')+optName(t.i)+' для '+display(t.caller);
  function aidPanel(){
    const v=s.aid,t=v.active,recent=v.history[0];
    const id=t?.caller||caller,recipient=agent(id);
    select('caller',id);
    all('[data-caller]').forEach(b=>b.disabled=!!t);
    text('aidDirection',display(id)+' просит '+display(otherPerson(id))+' · голод '+Math.round(recipient.hunger)+' · жажда '+Math.round(recipient.thirst));
    $('aidOptions').hidden=!!t;$('aidRunning').hidden=!t;
    if(t){
      text('aidStatus',aidSpeech(t)+' · '+aidLive(t));
      text('aidMap',paused?'На карту и продолжить':'Показать на карте');
      text('aidHint',paused?'Мир на паузе.':'Оба идут к месту встречи. Запас расходуется при передаче.');
    }else{
      const reason=lastAidError&&aidOption(s,caller,lastAidError,true).error;
      if(!reason)lastAidError='';
      text('aidHint',reason||(recent&&s.tick-recent.tick<48?aidTitle(recent)+' · '+aidDetail(recent):
        'Выберите, кто просит. Для просьбы на расстоянии нужно общее слово. Вблизи достаточно жеста.'));
    }
    $('aidDetails').hidden=!v.history.length;
    const key=JSON.stringify([s.name,s.peer.name,v.history]);
    if(key!==previousAidKey){
      previousAidKey=key;
      text('aidCount',' · выполнено '+v.history.filter(x=>x.result==='served').length+' из '+v.history.length);
      const list=$('aidHistory');list.replaceChildren();
      for(const x of v.history){
        const line=el('div');
        line.append(el('b',aidTitle(x)),el('small',aidDetail(x),x.result==='served'?'shared':''),
          el('small',aidSpeech(x)+' · '+(x.manual?'по вашей просьбе':'самостоятельно')+' · такт '+x.tick));
        list.append(line);
      }
    }
  }
  buttons('caller',id=>{caller=id;lastAidError='';aidPanel()});
  buttons('aid',kind=>{
    clearTimeout(toastId);$('snack').hidden=true;
    if(!requestAid(s,caller,kind,true)){lastAidError=kind;aidPanel();return}
    lastAidError='';draw();
  });
  $('aidMap').onclick=()=>{if(paused){paused=false;clock()}go('home')};
  $('cancelAid').onclick=()=>{if(closeAid(s,'cancel')){draw();notify('Просьба отменена')}};
  function vocationLabel(role){return ({cooking:'кулинар',gardening:'садовод',crafting:'мастер',research:'исследователь',hauling:'сборщик и переносчик',building:'строитель'})[role]||'ищет своё дело';}
  function vocationLines(p,id){const v=GenesisVocations.profile(p,id);return v?['Опыт и специализация: '+vocationLabel(v.role),'Практика: '+Object.entries(v.skills).filter(([,x])=>x.experience>0).map(([k,x])=>vocationLabel(k)+' '+x.experience).join(' · ')+' · смен роли '+v.changes,...(p.apprentice?['Ученичество: '+Object.entries(GenesisApprentice.profile(p,id)?.skills||{}).filter(([,s])=>s.lessons).map(([k,s])=>vocationLabel(k)+' '+s.lessons+' (мастер '+s.mentor+')').join(' · ')]:[])]:[];}
  function planStatus(p,c,plan){
    if(Math.max(c.hunger,c.thirst,c.fatigue)>=48)return 'Сначала еда, вода или отдых';
    const job=p.territories?.jobs[c.id];
    if(job?.kind==='build')return job.stage==='work'?'Строит форпост':'Переносит материалы для форпоста';
    if(job?.kind==='repair')return 'Ремонтирует форпост';
    if(job?.kind==='survey')return 'Идёт к участку для разведки';
    const trip=p.regional?.routes[c.id];
    if(trip)return trip.arrived!==null?'Ищет собеседника':trip.destination==='camp'?'Возвращается с вестями в лагерь':'Идёт к форпосту';
    if(!plan)return s.tick-c.born<360?'Подрастает и наблюдает':'Выбирает следующую цель';
    return plan.waiting||(plan.retries?'Пробует снова · попытка '+(1+plan.retries):'В работе');
  }
  function renderPlans(p){
    const v=p.lifeplans;if(!v)return;
    const active=p.members.filter(c=>v.people[c.id]?.plan).length;
    text('planTally',active+' в работе · '+v.stats.completed+' выполнено');
    if(!$('residentPlans').open)return;
    const rows=p.members.map(c=>{
      const z=GenesisLifePlans.summary(p,c.id)?.plan,profile=p.vocations?.profiles[c.id];
      return {id:c.id,role:vocationLabel(profile?.role),title:z?.label,step:z?.stageLabel,
        index:z?.stage,total:z?.stages.length,status:planStatus(p,c,z),paused:!!z?.waiting};
    });
    const list=$('planList'),key=JSON.stringify(rows);
    if(list.dataset.key!==key){
      list.dataset.key=key;list.replaceChildren();
      if(!rows.length)list.append(el('p','Здесь появятся цели потомков, когда они подрастут. За основателями можно наблюдать на карте.'));
      for(const x of rows){
        const row=el('div',null,'planRow'),line=el('div',null,'planLine');
        line.append(el('b',x.id+' · '+x.role));
        if(x.title)line.append(el('span','Шаг '+(x.index+1)+' из '+x.total));
        row.append(line);
        if(x.title){
          row.append(el('strong',x.title));
          const track=el('div',null,'planTrack');track.setAttribute('aria-hidden','true');
          for(let i=0;i<x.total;i++)track.append(el('i',null,i<x.index?'achieved':i===x.index?'current':''));
          row.append(track,el('div',x.step,'planStep'));
        }
        row.append(el('div',x.status,x.paused?'planWait':'planWork'));list.append(row);
      }
    }
    const recent=v.log.filter(e=>['complete','abandon','retry','death'].includes(e.kind)).slice(0,4);
    const history=$('residentPlanEvents'),h=JSON.stringify([recent,p.territories?.stats.salvaged]);
    if(history.dataset.key===h)return;
    history.dataset.key=h;history.replaceChildren();
    if(p.territories?.stats.salvaged)history.append(el('p','Разобрано запасных инструментов для стройки · '+p.territories.stats.salvaged));
    if(recent.length)history.append(el('b','Недавние решения'));
    for(const e of recent){
      const why=({'no-progress':'нет продвижения',timeout:'вышло время',needs:'понадобился отдых или еда',unavailable:'нет условий','life-ended':'конец жизни'})[e.reason];
      const verb=({complete:'цель достигнута',retry:'повторная попытка',abandon:'отказ от цели',death:'план прерван'})[e.kind];
      const item=el('p');
      item.append(el('strong',e.actor+' · '+GenesisLifePlans.goals[e.goal].label),
        el('span','Такт '+e.tick+' · '+verb+(why?' · '+why:'')));history.append(item);
    }
  }
  $('residentPlans').addEventListener('toggle',()=>renderPlans(s.life.population));
  const recentContact={0:'Съел яблоко',1:'Выпил воды',3:'Изучил камень',5:'Изучил книгу',
    7:'Осмотрел мяч',30:'Изучил верёвку',47:'Отдохнул на стуле',48:'Изучил ложку',49:'Изучил сковороду'};
  function openSupper(){
    window.GenesisSupper.report(s);sheet('supper','Общая кухня');
  }
  $('sharedMeal').onclick=openSupper;
  function openConflict(){window.GenesisParley.report(s);sheet('conflict','Споры и союзы')}
  $('conflictCard').onclick=openConflict;
  $('tradeCard').onclick=()=>{window.GenesisCollection.report(s);sheet('trade','Союзы и обмен')};
  $('giftNotice').onclick=()=>{meadow.cancel();kind='found';inventory(kind);sheet('object','Дать предмет')};
  $('focusMoment').onclick=()=>{
    if(window.GenesisParley.focus(s)){openConflict();return}
    if(window.GenesisSupper.focus(s)){openSupper();return}
    window.GenesisMoments.report(s,$('observedSheet'));
    sheet('observed','Поступки жителей');
  };
  function home(){
    window.GenesisMoments.caption(s);
    window.GenesisCollection.caption(s);experiments(s);learning(s);
    if(!$('veil').hidden){
      if(!$('objectSheet').hidden&&$('designList').dataset.count!==String(s.life.discoveries.entries.length))inventory(kind);
      if(!$('tradeSheet').hidden){
        const v=s.life.pacts,j=v.job;
        const signature=[v.log[0]?.tick,v.log[0]?.kind,v.links.length,j?.start,j?.food?.path.length,j?.water?.path.length].join('/');
        if($('tradeSheet').dataset.signature!==signature){
          window.GenesisCollection.report(s);$('tradeSheet').dataset.signature=signature;
        }
      }
    }
    thoughts.dialogue.home();town.home();chronicle.home();observer.home();
    const pop=s.life.population;
    renderOrigin();
    const count=founders().length+pop.members.length;
    const groups=(s.life.origin||s.life.community)?.groups?.length||0;
    const ending=(n,words)=>words[(n%100>=11&&n%100<=14)?2:n%10===1?0:n%10>=2&&n%10<=4?1:2];
    text('populationBrief',count+' '+ending(count,['житель','жителя','жителей'])+(groups?' · '+groups+' '+ending(groups,['группа','группы','групп']):''));

    text('residentCount',founders().length+pop.members.length);
    text('toolCount',(s.life.fieldwork?.rigs.length||0)+s.craftTools.length+(s.life.technology?.tools.length||0));
    text('buildingCount',pop.civic.buildings.length+(pop.territories?.outposts.length||0));
    const live=GenesisLifeBoard.snapshot(s,GenesisPopulation.birthStatus(s,pop),founders().map(id=>({id,task:lifeTask(s,id)||townJobText(s,id)||planLabel(agent(id).planning.active)})));
    text('lifeClock','День '+day(s.tick)+' · '+s.tick+' тактов');
    text('lifeBirth',solo()?'Один основатель · рождение потомков пока недоступно':live.birth);
    text('lifeStock',live.stock);
    text('lifeWork',live.work);
    text('lifeTasks',live.tasks);
    renderPlans(pop);
    const tech=s.life.technology,food=s.life.foodSystem,eco=globalThis.GenesisEcology?.status(s),hist=globalThis.GenesisHistory?.summary(s,pop);
    const learningLabels={food:'пища',technology:'изделия',materials:'материалы',workshop:'мастерская',exchange:'обмен',economy:'общий запас',territories:'исследование',logistics:'перевозки',culture:'язык',invention:'эксперименты',apprentice:'обучение',regional:'местность',chains:'производство'};
    const roles=[...founders(),...pop.members.map(c=>c.id)].map(id=>{const rows=Object.entries(pop.evolution?.people[id]?.all||{}),best=rows.filter(([,r])=>r.wins>0).sort((a,b)=>b[1].wins-a[1].wins)[0],wins=rows.reduce((n,[,r])=>n+r.wins,0),misses=rows.reduce((n,[,r])=>n+r.misses,0);return id+' · '+vocationLabel(GenesisVocations.profile(pop,id)?.role)+(rows.length?' · личный опыт '+wins+' / без результата '+misses+(best?' · чаще успешно: '+(learningLabels[best[0]]||best[0]):''):'')});
    text('vocationsReport',roles.join('\n')+'\nИзобретения: '+(tech?.tools.map(t=>GenesisTechnology.labels[t.kind]+' ('+t.uses+' исп.)').join(', ')||'пока нет')+'\nДеревья: '+(food?.trees.length||0)+' · созревшие: '+(food?.trees.filter(t=>t.ripe).length||0)+' · готовится: '+(food?.pots.length||0)+'\nСобрано яблок в роще '+(food?.stats.sourceFruit||0)+' · воды в роднике '+(food?.stats.sourceWater||0)+' · урожай '+(food?.stats.harvest||0)+' · приготовлено '+(food?.stats.cook||0)+(s.life.healthcheck?.last?'\nДиагностика: '+s.life.healthcheck.audits+' проверок · задач '+s.life.healthcheck.last.jobs+' · проблем '+s.life.healthcheck.last.issues+' · восстановлено '+s.life.healthcheck.recovered+' · сохранение '+Math.round((s.life.healthcheck.last.serializedBytes||0)/1024)+' КБ':s.life.healthcheck?'\nДиагностика: ожидает первой проверки':'')+(pop.evolution?'\nСаморазвитие: подтверждённых результатов '+pop.evolution.stats.success+' · без результата '+pop.evolution.stats.failed+' · индивидуальных профилей '+Object.keys(pop.evolution.people).length:'')+(pop.regional?'\nРегиональные знания: наблюдений '+pop.regional.stats.observations+' · поездок '+pop.regional.stats.journeys+' · очных обменов '+pop.regional.stats.exchanges+' · новых маршрутов к запасам '+pop.regional.stats.strategies:'')+(pop.lifeplans?'\nДолгие цели: завершено '+pop.lifeplans.stats.completed+' · этапов '+pop.lifeplans.stats.stages+' · пересмотр '+pop.lifeplans.stats.retries+' · отказ '+pop.lifeplans.stats.abandoned:'')+(s.life.chains?'\nЦепочки: хлеб '+s.life.chains.baked+' · вода '+s.life.chains.drawn+' · верстаки '+s.life.chains.fixtures.length+' · полезных применений '+s.life.chains.used:'')+(pop.governance?'\nСовет: решений '+pop.governance.agreements+' · отклонено '+pop.governance.rejections+' · отсрочек добычи '+pop.governance.deferred+' · защитный остаток воды '+pop.governance.rules.water.floor+' / еды '+pop.governance.rules.food.floor:'')+(s.life.logistics?'\nЛогистика: доставок '+s.life.logistics.delivered+' · коорд. путь '+Math.round(s.life.logistics.distance)+' · на складах '+Object.values(s.life.logistics.stores).reduce((n,rows)=>n+rows.length,0):'')+(pop.territories?'\nУчастки '+pop.territories.surveys.length+'/24 · аванпосты '+pop.territories.outposts.length+' · отдых на месте '+pop.territories.stats.rests+' · путь '+Math.round(pop.territories.stats.distance):'')+(hist?'\nИстория с такта '+hist.since+' · поколений '+hist.generations+' · архив жителей '+hist.archived+' · мастеров '+hist.masters:'')+'\nЛичный резерв '+(pop.exchange?.tokens.length||0)+' · обменов '+(pop.exchange?.trades||0)+' · потреблено '+(pop.exchange?.consumed||0)+' · облегчение от обмена '+Math.round(pop.exchange?.tradeRelief||0)+'\nУроки мастеров '+(pop.apprentice?.lessons||0)+' · от родителей '+(pop.apprentice?.family||0)+' · между поколениями '+(pop.apprentice?.generations||0)+(eco?'\nСезон '+eco.label+' · '+eco.temperature+'°C · родник '+eco.sources.spring.stock+'/3 · роща '+eco.sources.grove.stock+'/3 · рост '+eco.trees.map(t=>t.progress+'%').join(', '):'')+'\nЭволюция мастерских: калибровано '+(s.life.workshopEvolution?.counts.wood||0)+' · панелей '+(s.life.workshopEvolution?.counts.panel||0)+' · ошибки '+(s.life.workshopEvolution?.failed||0)+'\nМатериалы: зерно '+(s.life.materials?.harvested||0)+' · мука '+(s.life.materials?.counts.mill||0)+' · детали '+(s.life.materials?.counts.shape||0)+' · обожжено '+(s.life.materials?.counts.fire||0)+'\nДоставка — перенос существующего предмета; нажмите на изделие или предмет, чтобы увидеть материалы и происхождение.');
    text('lifeLatest',live.events[0]?.label||'Пока нет событий');
    const workshop=workshopStatus(s);text('workshopHeadline',' · '+workshop.headline);text('workshopDiagnostic',workshop.detail);
    const list=$('lifeEvents'),key=JSON.stringify(live.events);
    if(list.dataset.key!==key){
      list.dataset.key=key;list.replaceChildren();
      for(const e of live.events)list.append(el('p','Такт '+e.tick+' · '+e.label));
    }
    featured=!solo()&&(s.peer.intent.now?.started??-1)>(s.intent.now?.started??-1)?'B':'A';
    const a=agent(featured);
    text('voicePreview',lifeTask(s,featured)?display(featured)+' · '+lifeTask(s,featured):a.intent.now?.follow?'План '+display(featured)+' · '+intentLabel(a.intent.now.follow).replaceAll(': ',' · '):'Мысли '+display(featured)+' · '+intentHeading(s,featured));
    text('day','День '+day(s.tick));text('time', ['Утро','День','Вечер','Ночь'][Math.floor(s.tick%120/30)]);
    for(const id of founders()){
      const a=agent(id);text('name'+id,a.name===id?'Существо':a.name);
      const j=s.speech.journey;
      const urgent=[['thirst','Ищет воду'],['hunger','Ищет еду'],['fatigue','Ищет отдых']].find(([k])=>a[k]>=68);
      const ongoing=lifeTask(s,id)||townJobText(s,id);
      text('task'+id,s.aid.active?actionLabel(s.aid.active,id):ongoing||(urgent?urgent[1]:j?.to===id?'Просьба · '+types[j.path[j.step]][0]:planLabel(a.planning.active)));
      if(solo()){
        const last=s.life.origin.solo.last;
        if(last&&s.tick-last.tick<10&&types[last.type]?.[2]===last.kind&&recentContact[last.type])
          text('taskA',window.GenesisMoments.contactText(s,last)||recentContact[last.type]);
      }
      const meet=window.GenesisGreeting.focus(s);
      if(meet?.pending&&meet.kind!=='assist')text('task'+id,({
        notice:['Заметил гостя','Осматривается'],approach:['Идёт навстречу','Подходит к A'],
        show:['Показывает жест','Наблюдает за A'],wait:['Ждёт ответа','Обдумывает ответ'],
        retreat:['Ждёт','Отходит в сторону']
      })[meet.kind][id==='A'?0:1]);
      if(GenesisKitchen.isMember(s,id)){
        const word=GenesisSupper.status(s,s.life.kitchen.job,id)[0];
        text('task'+id,word[0].toUpperCase()+word.slice(1));
      }
      const parley=window.GenesisParley.status(s,id);if(parley)text('task'+id,parley);
      meters[id].forEach(f=>f(a));
    }
    const e=s.speech.records[0];
    text('nowWho',e?exchange(e):'Язык существ');text('nowWhat',e?story(e):(solo()?'A исследует мир самостоятельно':'A и B присматриваются друг к другу'));
    text('recentEvent',s.log[0]||'Коснитесь предмета, чтобы узнать его свойства');
    const active=s.aid.active,recent=s.aid.history[0];
    if(active){
      text('nowWho','Взаимопомощь · '+aidSpeech(active));text('nowWhat',aidLive(active));
    }else if(recent&&s.tick-recent.tick<18){
      text('nowWho',aidTitle(recent));text('nowWhat',aidDetail(recent));
    }
    $('tripHome').hidden=!s.speech.journey;text('tripHome',trip());
    $('mapNote').hidden=!paused&&s.objects.length>0;text('mapNote',paused?'На паузе':'Добавьте предметы на карту');
  }
  const meadow=window.makeMeadow({notify,text,closeSheet});
  window.placeGenesisGift=meadow.place;
  const giveDesign=d=>{
    if(tab!=='home')go('home');else closeSheet();
    meadow.choose(GenesisDiscoveries.type(d),d);
  };
  const experiments=window.GenesisExperiments.attach(sheet,giveDesign);
  const valley=window.GenesisValley.attach(sheet,notify);
  const learning=window.GenesisThoughts.attach(sheet,giveDesign);
  const portraits=window.GenesisPortraits.attach(sheet);
  const guide=window.GenesisGuide.attach(sheet,i=>{closeSheet();meadow.choose(i)});
  const memoryView=window.GenesisMemory.attach(sheet,d=>{
    if(!d)return;
    if(tab!=='home')go('home');else closeSheet();
    meadow.choose(GenesisDiscoveries.type(d),d);
  });
  function inventory(kind){
    if(kind==='remove')return;
    select('kind',kind);
    const box=$('controls');
    $('removal').hidden=true;box.replaceChildren();
    text('pickerHint','На поляне '+ordinaryCount(s)+' из 40 обычных предметов. Выбери подарок и коснись поляны.');
    box.hidden=kind==='found';
    window.GenesisCollection.inventory(s,kind,d=>{closeSheet();meadow.choose(GenesisDiscoveries.type(d),d)});
    if(box.hidden)return;
    types.slice(0,50).forEach(([label,symbol,group],i)=>{
      if(kind==='life'&&group==='explore'||kind==='explore'&&group!=='explore')return;
      const b=el('button');b.append(el('span',symbol),label);
      b.onclick=()=>{
        closeSheet();meadow.choose(i);
      };
      box.append(b);
    });
  }
  buttons('kind',k=>{kind=k;inventory(kind)});
  $('addObject').onclick=()=>{meadow.cancel();kind='all';inventory(kind);sheet('object','Дать предмет')};
  // Snapshot all nearby entries in one sheet. Native alerts block the clock in WebView.
  window.inspectColony=(selected=null)=>{
    const p=s.life.population,box=$('inspectSheet');
    const things=[s,...(!solo()?[s.peer]:[]),...p.members,...s.craftTools,...(s.life.technology?.tools||[]),...p.civic.buildings,...(p.territories?.outposts||[]),...(s.life.chains?.fixtures||[])];
    const rows=selected||things, pct=n=>Math.round(n*100)+'%';
    const actions={food:'ищет еду',water:'ищет воду',rest:'отдыхает',explore:'исследует',gather:'собирает припасы'};
    box.replaceChildren(el('p','День '+day(s.tick)+' · такт '+s.tick+' · на момент открытия','muted'));
    function entry(name,status,lines){
      const detail=el('details',null,'colonyItem'),summary=el('summary');
      summary.append(el('b',name),el('small',status));
      detail.append(summary,el('p',lines.join('\n'),'report'));detail.open=rows.length===1;box.append(detail);
    }
    for(const x of rows){
      if(x===s||x===s.peer){
        const id=x===s?'A':'B',work=s.life.labor[id];
        entry(display(id),'Основатель',[
          lifeTask(s,id)||townJobText(s,id)||planLabel(x.planning.active),
          'Голод '+Math.round(x.hunger)+' · Жажда '+Math.round(x.thirst)+' · Усталость '+Math.round(x.fatigue),
          'Доставлено еды '+work.food+' · воды '+work.water+' · ремонтов '+work.repair,...vocationLines(p,id)]);
      }else if(p.members.includes(x)){
        const a=p.community.accounts[x.id]||{},book=p.invention?.books[x.id],skills=Object.keys(p.community.culture[x.id]||{}).map(k=>lifeLabels[k].toLowerCase());
        entry(x.id+' · поколение '+x.generation,actions[x.goal],[
          ...vocationLines(p,x.id),
          ...(p.regional?['Местные знания: '+(p.regional.people[x.id]?.knowledge||[]).map(k=>k.report.station+' от '+k.teacher).join(' · ')]:[]),
          ...(p.lifeplans?(()=>{const z=GenesisLifePlans.summary(p,x.id)?.plan;return [z?'Долгий план: '+z.label+' · '+z.stageLabel+' '+z.progress+'/'+z.target+' · шаг '+(z.stage+1)+' из '+z.stages.length+' · '+planStatus(p,x,z):'Долгий план пока не выбран'];})():[]),
          ...(p.history22?['История: с такта '+(GenesisHistory.resident(p,x.id)?.firstSeen??s.tick)+' · род '+x.parent]:[]),
          ...(p.exchange?['Личный резерв: '+GenesisExchange.summary(p,x).food+' еды, '+GenesisExchange.summary(p,x).water+' воды · отдавал '+GenesisExchange.summary(p,x).gave+' · получал '+GenesisExchange.summary(p,x).received]:[]),
          ...(s.life.fieldwork?.tasks[x.id]?['Опыт с грузом · '+GenesisFieldwork.labels[GenesisFieldwork.evaluate(s.life.fieldwork.tasks[x.id].parts).kind]]:[]),
          'Родитель '+x.parent+' · '+GenesisLifeBoard.age(s.tick-x.born)+' · возраст в тактах '+(s.tick-x.born),
          'Здоровье '+Math.round(x.health)+' · Голод '+Math.round(x.hunger)+' · Жажда '+Math.round(x.thirst)+' · Усталость '+Math.round(x.fatigue),
          'Вклад в фонд — еды '+(a.food||0)+', воды '+(a.water||0)+'. Получено помощи — '+(a.received||0)+'.',
          ...(p.adaptation?['Освоение местности: '+(p.adaptation.people[x.id]?.visited.length||0)+' участков','Стратегия: '+({normal:'обычная',survey:'разведка',shared:'общий запас',diversify:'другой источник'})[p.adaptation.people[x.id]?.strategy||'normal'],'Долгая цель: '+(p.adaptation.people[x.id]?.goal?'исследовать участок '+p.adaptation.people[x.id].goal.cell:'определяет по опыту')]:[]),
          ...(p.culture?['Словарь: '+Object.entries(p.culture.books[x.id]?.words||{}).slice(0,10).map(([k,v])=>v.word+' ('+k+', '+(v.confirmed?'проверено':'услышал')+')').join(' · '),'Традиции: '+Object.keys(p.culture.traditions).map(k=>k==='food'?'запас еды':'запас воды').join(' · ')]:[]),
          ...(p.social?['Отношения: '+GenesisSociety.summary(p,x).map(r=>r.id+' доверие '+Math.round(r.trust)).join(' · '),'Общее правило: '+({need:'по нужде',contribution:'по вкладу',rotation:'по очереди'})[p.social.rule.kind]]:[]),
          ...(p.invention?['Свои опыты: '+(book?.trials.length||0)+' · наблюдения '+Object.keys(book?.observed||{}).length,'Лучший измеренный прототип: '+(book?.bestStability==null?'ещё нет':Math.round(book.bestStability*100)+'%')]:[]),
          skills.length?'Усвоенные советы — '+skills.join(', '):'Пока учится самостоятельно',
          ...(x.mind?['Личность: любопытство '+Math.round(x.mind.temperament.curiosity*100)+' · осторожность '+Math.round(x.mind.temperament.caution*100)+' · общительность '+Math.round(x.mind.temperament.sociability*100),'Интересы: '+Object.entries(x.mind.interests).map(([k,v])=>({nature:'природа',objects:'предметы',camp:'дом',social:'общение'})[k]+' '+Math.round(v)).join(' · '),'Личная цель: '+(x.mind.plan?.key||'удовлетворяет потребности'),'Память: '+x.mind.facts.length+' мест и наблюдений · целей '+x.mind.completed+' · неудач '+x.mind.failed,...x.mind.memory.slice(0,4).map(e=>'Такт '+e.tick+' · '+({observe:'наблюдал',relief:'утолил потребность',blocked:'не удалось',complete:'достиг цели',work:'вклад в фонд',meet:'встреча'})[e.kind]+' '+e.key)]:[])]);
      }else if(s.life.technology?.tools.includes(x)){
        entry(GenesisTechnology.labels[x.kind],x.successes?'Польза подтверждена':x.uses?'Испытано':'Собрано, ждёт применения',[x.creator+' · такт '+x.tick,x.ids.map(uid=>types[lifeMatch(s,uid)?.i]?.[0]||'нет детали').join(' + '),'Измеренный эффект '+Math.round(x.trial.gain*100)+'% · испытаний '+x.uses+' · полезных '+(x.successes||0),'Состояние '+pct(x.condition??1)+' · ремонтов '+(x.repairs||0),...GenesisProvenance.productLines(s,x)]);
      }else if(s.craftTools.includes(x)){
        const intact=x.ids.every(uid=>{const o=lifeMatch(s,uid);return o&&townRange(o,x)<=24});
        entry('Инструмент № '+(s.craftTools.indexOf(x)+1),intact?'Состояние '+pct(x.condition):'Нужно вернуть деталь',[
          x.creator+' · собрано на такте '+x.tick,
          x.types.map(i=>types[i][0]).join(' · '),
          'Удар с учётом износа '+(x.physical.impact*x.condition).toFixed(2)+' · устойчивость '+pct(x.physical.stability),
          'Масса '+x.physical.mass.toFixed(2)+' · ремонтов '+x.repairs,
          'Применений '+x.uses+' · с усилением удара '+x.successes,...GenesisProvenance.productLines(s,x)]);
      }else if(s.life.chains?.fixtures.includes(x)){
        entry('Верстак '+x.id,pct(x.condition),['Мастер '+x.creator+' · такт '+x.tick,'Реальные детали UID '+x.ids.join(', '),'Применений '+x.uses+' · ремонтов '+x.repairs,...GenesisProvenance.productLines(s,x)]);
      }else if(p.territories?.outposts.includes(x)){
        entry('Аванпост '+x.id,pct(x.condition),['Участок '+x.cell+' · построено такт '+x.built,'Создатель '+x.creator+' · использовано для отдыха '+x.uses+' · ремонтов '+x.repairs,'Физические материалы UID '+x.parts.join(', '),'Вместимость '+x.capacity+' · занято '+(s.life.logistics?.stores[x.id]?.length||0)+' · не создаёт пищу/воду',...GenesisProvenance.productLines(s,x)]);
      }else{
        const benefit={store:'Увеличивает вместимость общего фонда с 4 до 6 порций каждого вида.',water:'Ускоряет пополнение родника.',grove:'Ускоряет созревание плодов.'};
        entry(GenesisCivilization.labels[x.kind],pct(x.condition),[
          'Построено на такте '+x.tick, x.condition>=.4?benefit[x.kind]:'Жители могут восстановить постройку.',...GenesisProvenance.productLines(s,x)]);
      }
    }
    if(!selected&&p.civic.active){
      const a=p.civic.active;
      box.append(el('p','Строят — '+GenesisCivilization.labels[a.kind]+' · '+a.work+' из 8','report'));
    }
    sheet('inspect',selected?'На карте':'Жизнь поселения');
  };
  $('openColony').onclick=()=>window.inspectColony();
  window.inspectGenesis=o=>{
    if(o.role){who=o.role;thoughts.open();go('mind');return}
    const p=properties[o.i],box=$('inspectSheet');
    const facts=el('p',p.material+' · '+p.rarity+'\nТемпература '+p.temperature+' °C · масса '+p.mass+' · твёрдость '+p.hardness,'report');
    const words=el('p',founders().map(id=>display(id)+' — '+(chooseWord(agent(id),o.i)?.word||'нет названия')).join('\n'),'report');
    const proof=s.life.workshopEvolution?.products[o.uid];box.replaceChildren(facts,words,el('p',[...GenesisProvenance.lines(s,o),...(proof?['Качество '+Math.round(proof.quality*100)+'% · мастер '+proof.actor+' · оборудование '+proof.equipmentIds.join(', ')+(proof.upstream?' · предшествующая деталь UID '+proof.upstream:'')]:[])].join('\n'),'report'));meadow.inspect(box,o);window.GenesisCollection.inspect(s,box,o);window.GenesisGuide.inspect(box,o);sheet('inspect',GenesisFood.label(o)||optName(o.i));
  };
  function lessonHelp(){
    text('lessonHint',mode==='show'?'Одно слово до 16 букв. Можно использовать кириллицу или латиницу.':'Выберите знакомые слова или введите их через пробел. Порядок слов задаёт маршрут.');
  }
  let vocabKey='',sceneKey='',eventsKey='';
  function fill(word){
    const list=$('phrase').value.trim().split(/\s+/).filter(Boolean);
    $('phrase').value=mode==='ask'&&list.length===1&&list[0]!==word?list[0]+' '+word:word;
    lessonHelp();
  }
  function changeMode(next){
    mode=next;$('phrase').value='';lessonHelp();talk();
  }
  buttons('mode',changeMode);
  buttons('learner',id=>{learner=id;lessonHelp();talk()});
  $('lexFilter').onchange=()=>talk();
  $('phrase').oninput=lessonHelp;
  $('cancelTrip').onclick=()=>{if(endJourney(s,'cancel')){draw();notify('Просьба отменена');lessonHelp()}};
  function talk(){
    if(!solo())aidPanel();
    const st=s.speech.stats,shared=sharedWords(s);
    metrics('talkCounts',[[shared.length,'Общие слова'],[st.matches,'Узнавания'],[st.arrivals,'Маршруты']]);
    select('learner',learner);select('mode',mode);
    const show=mode==='show',ids=[...new Set(s.objects.map(o=>o.i))].sort((a,b)=>a-b);
    $('referentRow').hidden=!show;
    if(sceneKey!==String(ids)||!$('referent').options.length){
      const sel=$('referent'),current=Number(sel.value);sceneKey=String(ids);sel.replaceChildren();
      ids.forEach(i=>sel.add(new Option(optName(i),i)));
      if(ids.includes(current))sel.value=String(current);
      if(!ids.length)sel.add(new Option('На карте нет предметов',''));
    }
    text('speak',show?'Научить':'Найти');text('phraseLabel',show?'Как назвать предмет?':'Одно или два знакомых слова');
    $('phrase').maxLength=show?16:33;$('speak').disabled=show?!ids.length:!!s.speech.journey;
    $('tripTalk').hidden=!s.speech.journey;$('tripTalk').firstElementChild.textContent=trip();
    const filter=$('lexFilter').value;
    const key=JSON.stringify([solo(),filter,learner,mode,sceneKey,s.lexicon.items,s.peer.lexicon.items]);
    if(key!==vocabKey){
      vocabKey=key;
      const entries=new Map(),hints=$('suggestions'),list=$('lexList');
      list.replaceChildren();hints.replaceChildren();
      for(const id of founders())for(const e of agent(id).lexicon.items){
        const k=e.word+'|'+e.i;
        if(!entries.has(k))entries.set(k,{word:e.word,i:e.i,ids:[],hits:0,when:e.first});
        const x=entries.get(k);x.hits+=e.hits;
        if(interpretWord(agent(id),e.word)===e)x.ids.push(id);
        x.shared=shared.some(v=>v.word===e.word&&v.i===e.i);
      }
      for(const e of [...entries.values()].sort((a,b)=>b.when-a.when)){
        if(!show&&hints.childElementCount<5&&e.ids.includes(learner)&&ids.includes(e.i)){
          const b=el('button',types[e.i][1]+' '+e.word);b.onclick=()=>fill(e.word);hints.append(b);
        }
        if(filter==='shared'&&!e.shared||['A','B'].includes(filter)&&!e.ids.includes(filter))continue;
        const b=el('button'),name=el('span');
        name.append(el('b',e.word),el('small',types[e.i][0]+' · верных выборов '+e.hits));
        b.append(el('em',types[e.i][1]),name,el('small',e.shared?'Общее':e.ids.join(' + ')||'Спорное',e.shared?'shared':''));
        b.disabled=true;
        list.append(b);
      }
      if(!list.childElementCount)list.append(el('p',entries.size?'Таких слов пока нет.':(solo()?'A ещё учится. Назовите первый предмет или дайте ему время.':'Оба существа ещё учатся. Назовите первый предмет или дождитесь их встречи.'),'muted'));
    }
    const ek=JSON.stringify(s.speech.records);
    if(eventsKey!==ek){
      eventsKey=ek;const list=$('speechLog');list.replaceChildren();
      s.speech.records.forEach(e=>{const row=el('div',story(e));row.append(el('small',exchange(e)+' · такт '+e.tick));list.append(row)});
      if(!list.childElementCount)list.append(el('p','Разговоров пока нет.','muted'));
    }
  }
  $('lessonForm').onsubmit=e=>{
    e.preventDefault();
    const words=$('phrase').value.trim().split(/\s+/).map(boundedWord);
    const hint=v=>text('lessonHint',v);
    if(!validPhrase(words)||mode==='show'&&words.length>1){hint('Введите '+(mode==='show'?'одно слово':'одно или два слова')+' без цифр и знаков, до 16 букв каждое.');return}
    const a=agent(learner);
    if(mode==='show'){
      const i=Number($('referent').value);
      if(!$('referent').value||!teachWord(s,learner,i,words[0])){hint('Предмет исчез. Выберите другой.');return}
      hint(interpretWord(a,words[0])?.i===i?display(learner)+' теперь связывает «'+words[0]+'» с предметом «'+types[i][0]+'».':'Значение пока неоднозначно. Повторите урок.');
      $('phrase').value='';
    }else{
      if(s.aid.active){hint('Сначала завершите или отмените помощь.');return}
      if(s.speech.journey){hint('Сначала завершите или отмените текущую просьбу.');return}
      if(!askWords(s,'user',learner,words)){
        const what=words.find(w=>!interpretWord(a,w)),missing=words.find(w=>!s.objects.some(o=>o.i===interpretWord(a,w)?.i));
        hint(what?'Уточните значение слова «'+what+'» в разделе «Научить слову».':missing?'На карте нет предмета для «'+missing+'».':'Назовите два разных предмета.');
        draw();return;
      }
      hint('Просьба принята. '+(paused?'Снимите мир с паузы.':'Сначала существо удовлетворит срочные потребности.'));
      $('phrase').value='';
    }
    draw();
  };
  function mind(){
    learning(s,who);portraits(s,who);
    thoughts.render();
    select('mind',who);
    const a=agent(who);
    all('[data-as]').forEach(n=>n.hidden=n.dataset.as!==who);
    text('profileTitle',a.name===who?'Существо '+who:a.name);text('profileIcon',who);$('profileIcon').className='avatar '+who.toLowerCase();
    text('mindState','Предпочтение · '+inclinations[a.inclination]+(solo()?'':'\nДоверие к '+otherPerson(who)+' · '+Math.round(a.trust)));
    metrics('mindMetrics',[[a.completedGoals,'Цели'],[a.lexicon.items.length,'Значения'],[a.science.confirmed+a.science.refuted,'Проверки']]);
    text('mindPlan',s.aid.active?actionLabel(s.aid.active,who):planLabel(a.planning.active)+(s.speech.journey?.to===who?'\n'+trip():''));
    text('skills',Object.keys(a.skills).join(' · ')||'Пока нет открытых навыков');
  }
  buttons('mind',id=>{who=id;mind()});
  $('editProfile').onclick=()=>{
    $('actorName').value=display(who);$('inclination').value=agent(who).inclination;
    sheet('profile','Существо '+who);
  };
  $('profileSheet').onsubmit=e=>{
    e.preventDefault();const a=agent(who);
    a.name=personName($('actorName').value,who);a.inclination=$('inclination').value;eventsKey='';
    closeSheet();draw();notify('Профиль сохранён');
  };
  const worldJournal=window.GenesisYearbook.attach(sheet);
  function journal(){
    worldJournal();experiments(s);learning(s);
    text('journalDay','День '+day(s.tick));text('journalTime','Всего тактов '+s.tick);
    metrics('journalCounts',[[s.completedGoals+s.peer.completedGoals,'Цели'],[s.projects.stats.completed,'Проекты'],[s.speech.stats.arrivals,'Маршруты']]);
    const days=s.habitat.days.slice().reverse(),k=$('plotKind').value;
    const chart=$('chart'),values=days.map(d=>d[k]),key=k+':'+values;
    if(chart.dataset.key===key)return;
    chart.dataset.key=key;chart.replaceChildren();chart.hidden=!days.length;
    const max=Math.max(1,...values);
    days.forEach(d=>{
      const bar=el('i');bar.style.height=(d[k]/max*100)+'%';bar.title='День '+(d.tick/120)+' · '+d[k];chart.append(bar);
    });
    chart.setAttribute('aria-label',values.join(', '));
    text('chartText',days.length?'Итог к концу дня '+days[0].tick/120+' — '+values[0]+(days.length>1?' · к концу дня '+days[days.length-1].tick/120+' — '+values[values.length-1]:''):'Первый итог появится после 120 тактов.');
    if(!s.log.length)$('log').append(el('p','Пока нет событий.','muted'));
  }
  $('plotKind').onchange=journal;
  function data(){
    text('saveState',saveProblem?'Ошибка':saveTick<0?'Ожидание':'Такт '+saveTick);
    text('saveMeta',saveProblem||'Автосохранение на устройстве каждые 10 тактов. День '+day(s.tick)+'.');
    $('checkpoint').disabled=protectedStorage;$('restore').disabled=!hasPrevious;
    text('copyHint',hasPrevious?'Доступна копия · день '+day(previousTick)+' · такт '+previousTick:'Локальной копии пока нет.');
    $('askHuman').checked=s.dialogue.questions;
    for(const k of ['renew','autoTalk'])$(k).checked=s.habitat[k];
    text('objectCount','На карте '+s.objects.length+' из 40');
  }
  $('askHuman').onchange=()=>{setQuestions(s,$('askHuman').checked);draw();persistWorld()};
  for(const k of ['renew','autoTalk'])$(k).onchange=()=>{
    s.habitat[k]=$(k).checked;
    if(k==='autoTalk'&&!s.habitat.autoTalk&&s.aid.active&&!s.aid.active.manual)closeAid(s,'cancel');
    if(k==='autoTalk'&&!s.habitat.autoTalk&&s.speech.journey&&s.speech.journey.from!=='user')endJourney(s,'cancel');
    draw();
  };
  $('checkpoint').onclick=()=>{
    if(hasPrevious&&!confirm('Заменить предыдущую локальную копию текущим миром?'))return;
    notify(checkpoint()?'Копия сохранена':'Не удалось создать копию');render();
  };
  $('restore').onclick=()=>{
    if(confirm('Открыть предыдущую копию? Текущий мир и копия поменяются местами.'))notify(openPrevious()?'Мир восстановлен':'Копия недоступна');
  };
  $('reset').onclick=()=>sheet('reset','Новый мир');
  buttons('new',v=>{if(makeNewWorld(v)){go('home');notify('Новый мир готов')}else notify('Мир не изменён. Проверьте свободное место.')});
  $('saveEgo').onclick=()=>{
    try{
      if(window.Foundry800.state.working){notify('Дождись окончания проверки EGO.');return}
      if(native?.exportJourney){native.exportJourney();return}
      const f=new Blob([window.exportJourney()],{type:'application/json'});
      if(f.size>backupLimit)throw Error();
      const a=el('a');a.href=URL.createObjectURL(f);a.download='Genesis-1000-EGO-'+s.tick+'.json';a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),10000)
    }catch(_){notify('Не удалось сохранить мир с EGO. Проверь размер данных.')}
  };
  $('export').onclick=()=>{
    if(native){native.exportBackup();return}
    const file=new Blob([window.exportWorld()],{type:'application/json'});
    if(file.size>backupLimit){notify('Размер мира превышает 2 МБ');return}
    const a=el('a');a.href=URL.createObjectURL(file);a.download='genesis-'+s.tick+'.json';a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),10000);
  };
  $('import').onclick=()=>{
    if(window.Foundry800?.state.working){notify('Дождись завершения проверки EGO.');return}
    if(!confirm('Загрузить мир из файла? Если в нём есть EGO, обучение и правила тоже заменятся. Текущий мир займёт место предыдущей копии.'))return;
    if(native)native.importBackup();else $('jsonFile').click();
  };
  $('jsonFile').onchange=async e=>{
    const file=e.target.files[0];e.target.value='';
    if(!file)return;
    try{
      if(file.size>backupLimit)throw Error();
      if(!window.importWorld(await file.text()))throw Error();
      notify('Мир восстановлен');
    }catch(_){notify('Копия отклонена. Нужен файл мира JSON до 2 МБ.')}
  };
  function model(){
    const exists=native?.hasModel?.()||false,active=exists&&native.isModelEnabled();
    $('androidModel').hidden=!native;$('modelOn').disabled=!exists;$('modelOn').checked=active;
    text('modelFlag',s.united?'Мир':active?'GGUF':'Локально');text('engineState',active?'GGUF':'Алгоритм');
    text('modelStatus',!native?'Импорт GGUF доступен в приложении Android.':!exists?'Мир работает автономно. Для подсказок нейросети можно подключить свой файл GGUF.':active?'Модель подключена. Она помогает выбирать цели в открытом мире.':'Модель сохранена и отключена.');
    text('pickModel',exists?'Заменить GGUF':'Импорт GGUF');
    thoughts.dialogue.modelChanged();
  }
  $('modelOn').onchange=()=>{
    native.setModelEnabled($('modelOn').checked);
    if(!$('modelOn').checked){aiPending=null;thoughts.dialogue.disable()}
    model();
  };
  $('pickModel').onclick=()=>{if(!native.hasModel()||confirm('Заменить сохранённую модель после проверки нового файла?'))native.pickModel()};
  window.genesisStatus=(msg,quiet=false)=>{
    model();text('modelStatus',msg);
    if(!quiet)notify(msg);
  };
  function render(){
    if(s.united){window.UnitedView.frame();return}
    syncFounders();memoryView.render(s);valley();
    $('warning').hidden=!saveProblem;text('warning',saveProblem);
    ({home,lab:observer.render,town:town.render,span:chronicle.render,talk,mind,history:journal,data})[tab]();
  }
  window.onWorldFrame=render;
  window.onWorldChanged=()=>{
    $('saveEgo').hidden=$('saveEgoHint').hidden=!(s.united?.v===600&&window.Foundry800?.canArchive);
    closeSheet();window.UnitedView.changed();if(s.united)return;
    meadow.reset();town.reset();thoughts.reset();chronicle.reset();observer.reset();if(solo()&&['town','span','lab'].includes(tab)){tab='home';all('[data-view]').forEach(v=>v.hidden=v.dataset.view!==tab);}
    closeSheet();vocabKey=sceneKey=eventsKey='';$('chart').dataset.key='';
    $('phrase').value='';$('lexFilter').value='all';mode='ask';learner=who=caller='A';lastAidError=previousAidKey='';
    clock();lessonHelp();render();
  };
  const visibility=()=>document.hidden?spanLeave('page'):spanReturn('page');
  document.addEventListener('visibilitychange',visibility);
  window.addEventListener('pagehide',()=>spanLeave('page'));
  window.addEventListener('pageshow',visibility);
  window.onWorldChanged();model();draw();visibility();
})();
