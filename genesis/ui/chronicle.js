'use strict';
// A local observatory for time jumps. The replay reads only recorded positions.
window.makeChronicle=({el,text,buttons,select,metrics,display,go,clock,notify,icon,day})=>{
  const list=()=>s.chronicle?.records||[];
  const length=n=>n%10===1&&n!==11?n+' день':n%10>=2&&n%10<=4&&(n<10||n>=20)?n+' дня':n+' дней';
  const map=$('spanMap'),c=map.getContext('2d'),seek=$('spanSeek');
  let index=0,days=1,rate=1,record=null,frame=0,playing=false,anim=null,start=0,from=0;
  let oldPause=null,oldList=undefined,timer=null,focus=null,goal=0;
  const today=t=>'День '+day(t);
  function disk(g,x,y,r,color){
    g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
  }
  function panorama(canvas,compact=false){
    const g=canvas.getContext('2d'),w=360,h=canvas.height*w/canvas.width,k=canvas.width/w;
    g.setTransform(k,0,0,k,0,0);
    const grad=g.createLinearGradient(0,0,0,h*.9);
    grad.addColorStop(0,'#172448');grad.addColorStop(.42,'#3c4871');grad.addColorStop(.78,'#bf7d82');grad.addColorStop(1,'#ffbf7c');
    g.fillStyle=grad;g.fillRect(0,0,w,h);
    const x=compact?265:244,y=h*.30;
    const moon=g.createRadialGradient(x,y,2,x,y,h*.5);
    moon.addColorStop(0,'#ffe79866');moon.addColorStop(1,'#ffd88000');
    g.fillStyle=moon;g.fillRect(0,0,w,h);
    for(let i=0;i<58;i++){
      const sx=(i*137.9+19)%w,sy=((i+7)*(i+13)*.0619%1)*h*.62;
      if(Math.hypot(sx-x,sy-y)<h*.16)continue;
      disk(g,sx,sy,i%6?.56:1,i%4?'#ffecbaaa':'#fff5d6');
      if(i%7===0){g.fillStyle='#fff5d6';g.fillRect(sx-.32,sy-2,.64,4);g.fillRect(sx-2,sy-.3,4,.6)}
    }
    disk(g,x,y,.136*h,'#fff3c7');
    for(let i=0;i<3;i++){
      g.strokeStyle='#fff3ca66';g.lineWidth=1;g.beginPath();g.arc(x,y,h*(.17+i*.044),-.64,1.06);g.stroke();
    }
    const ridge=(points,color)=>{
      g.beginPath();g.moveTo(0,h);
      for(const [a,b] of points)g.lineTo(a,h*b);
      g.lineTo(w,h);g.fillStyle=color;g.fill();
    };
    ridge([[0,.48],[38,.34],[64,.49],[106,.27],[151,.51],[172,.43],[191,.54],[220,.47],[250,.58],[296,.38],[315,.48],[335,.33],[360,.41]],'#434065');
    ridge([[0,.52],[40,.59],[78,.47],[110,.58],[132,.49],[158,.54],[211,.68],[249,.59],[288,.64],[329,.48],[360,.56]],'#263650');
    const lake=g.createLinearGradient(0,h*.64,0,h);
    lake.addColorStop(0,'#a37d8c');lake.addColorStop(.4,'#525878');lake.addColorStop(1,'#283652');
    g.fillStyle=lake;g.fillRect(0,h*.66,w,h*.34);
    for(let i=0;i<13;i++){
      g.fillStyle=i%2?'#f6b48b99':'#fff1b381';
      g.fillRect(x+Math.sin(i*3)*10-18+i, h*(.67+i*.015),28-i*2,.8);
    }
    ridge([[0,.62],[69,.72],[93,.79],[166,.81],[195,.75],[221,.76],[258,.88],[294,.73],[360,.51]],'#142e3b');
    const pine=(x,y,size,color)=>{
      g.save();g.translate(x,y);g.scale(size,size);g.fillStyle=color;
      for(let i=0;i<3;i++){
        const yy=-28+7*i,width=5+2*i;
        g.beginPath();g.moveTo(0,yy);g.lineTo(-width,yy+12);g.lineTo(width,yy+12);g.fill();
      }
      g.fillRect(-1,-6,2,7);g.restore();
    };
    for(let j=0;j<12;j++){
      const ax=j*13;
      pine(ax,h*(.74+.13*j/11),h*(.22+.12*Math.cos(j*2.5))/28,'#153343');
      pine(360-j*7,h*(.64+.25*j/11),h*(.39-.029*j+.1*Math.cos(j*1.5))/28,'#112b3a');
    }
    ridge([[0,.75],[44,.78],[131,.84],[173,.84],[215,.90],[288,.89],[360,.76]],'#0c232d');
    const scale=h/150,tx=compact?249:173,ty=.80*h;
    window.townArt.paintSite(g,'hearth',tx,ty,scale*1.2,0,9);
    const duo={tick:18,x:117,y:130,peer:{x:209,y:130}};
    g.save();g.translate(tx,ty);g.scale(scale*.76,scale*.76);
    g.translate(-162,-130);
    window.chronicleArt.pet(duo,'A',0,g);window.chronicleArt.pet(duo,'B',0,g);g.restore();
    if(compact){
      const fade=g.createLinearGradient(0,0,242,0);
      fade.addColorStop(0,'#1a2b46');fade.addColorStop(.57,'#182c44eb');fade.addColorStop(1,'#182c4400');
      g.fillStyle=fade;g.fillRect(0,0,245,h);
    }
  }
  panorama($('spanSky'),true);panorama($('spanView'));panorama($('spanSmall'));
  function home(){
    const r=list()[0];
    text('spanTitle',r?.mode==='away'?'Пока тебя не было':'Хроника');
    text('spanLine',r?length(r.days)+' · Смотреть':'Запись появится через '+intentDuration(Math.max(1,(lifeDays.get(s)?.end??s.tick+120)-s.tick)));
  }
  const activity=()=>!$('chronicle').hidden&&!document.hidden;
  function stop(){
    if(anim!==null)cancelAnimationFrame(anim);
    playing=false;anim=null;
    icon($('spanPlay'),'play');$('spanPlay').setAttribute('aria-label','Воспроизвести запись');
  }
  function trace(r,n){
    const xy=r.path[n],tick=r.start+n;
    const w={tick,x:xy[0],y:xy[1],peer:{x:xy[2],y:xy[3]},objects:[],
      town:{sites:r.sites.filter(p=>p.built<=tick),active:null},aid:{active:null},speech:{journey:null}};
    c.setTransform(3,0,0,3,0,0);window.chronicleArt.land(c);
    // A replay shows only locations, not present-day object positions or food levels.
    const t=tick%120,night=Math.max(0,Math.min(1,(t-77)/16,(120-t)/14));
    c.fillStyle='rgba(9,21,43,'+(.16+.38*night)+')';c.fillRect(0,0,360,280);
    for(const p of w.town.sites)window.townArt.paintSite(c,p.kind,p.x,p.y,1,0,t);
    for(const off of [0,2]){
      const color=off?'#ffcd78':'#8effd7',begin=Math.max(n-90,0);
      c.save();c.lineCap='round';c.lineJoin='round';
      for(let j=begin+1;j<=n;j++){
        const a=r.path[j-1],b=r.path[j];
        if(a[off]===b[off]&&a[off+1]===b[off+1])continue;
        c.globalAlpha=Math.max(.13,1-(n-j)/96);
        c.strokeStyle=color;c.lineWidth=2.2;
        c.beginPath();c.moveTo(a[off],a[off+1]);c.lineTo(b[off],b[off+1]);c.stroke();
        if(j%10===0)disk(c,b[off],b[off+1],2.8,color);
      }
      c.restore();
      const a=r.path[begin];disk(c,a[off],a[off+1],3.8,'#1a3036');disk(c,a[off],a[off+1],2.3,color);
    }
    const close=Math.hypot(w.x-w.peer.x,w.y-w.peer.y)<34,dx=close?(w.x<=w.peer.x?-15:15):0;
    window.chronicleArt.pet(w,'A',dx,c);window.chronicleArt.pet(w,'B',-dx,c);
  }
  function show(n,event=null){
    if(!record)return;
    frame=Math.max(0,Math.min(record.path.length-1,Math.round(n)));
    seek.value=String(frame);const tick=record.start+frame;
    seek.setAttribute('aria-valuetext',spanWhen(tick));
    trace(record,frame);
    const part=Math.min(record.days-1,Math.floor(frame/spanDay));
    if($('spanDays').dataset.current!==String(part)){
      $('spanDays').dataset.current=String(part);select('segment',part);
    }
    text('spanNow',today(tick));text('spanPhase',window.townArt.phase(tick));
    text('spanAt',frame+' / '+(record.end-record.start));
    let recent=event;
    if(!recent)for(const e of record.events){if(e.tick>tick)break;if(e.tick!==recent?.tick)recent=e}
    text('spanCurrent',recent?'Такт '+recent.tick+' · '+spanCaption(recent):frame?'Просмотр записи · такт '+tick:'Начало записи · такт '+tick);
  }
  function play(){
    if(!playing||!activity()||!record){stop();return}
    const n=Math.min(record.path.length-1,Math.floor(from+(performance.now()-start)*rate*.012));
    if(frame!==n)show(n);
    if(n===record.path.length-1){stop();return}
    anim=requestAnimationFrame(play);
  }
  $('spanPlay').onclick=()=>{
    if(playing){stop();return}
    if(!record)return;
    if(frame===record.path.length-1)show(0);
    from=frame;start=performance.now();playing=true;
    icon($('spanPlay'),'pause');$('spanPlay').setAttribute('aria-label','Остановить запись');play();
  };
  seek.oninput=()=>{stop();show(Number(seek.value))};
  $('spanRate').onclick=()=>{
    from=frame;start=performance.now();rate=rate===4?1:rate*2;text('spanRate',rate+'×');
  };
  function read(r){
    stop();record=r;
    $('spanIntro').hidden=!!r;$('spanReport').hidden=!r;
    if(!r)return;
    $('spanCompare').open=false;$('spanJournal').open=false;
    text('spanReportTitle',r.mode==='away'?'Пока тебя не было':'История мира');
    text('spanPeriod','Такты '+r.start+' — '+r.end);text('spanLength',length(r.days));
    $('spanCap').hidden=!r.capped;seek.max=String(r.end-r.start);
    const chapters=$('spanDays');
    chapters.hidden=r.days<2;chapters.replaceChildren(el('small','Сутки'));
    chapters.dataset.current='';
    for(let i=0;i<r.days;i++){
      const jump=el('button',i+1);jump.dataset.segment=String(i);
      jump.setAttribute('aria-label','Сутки '+(i+1)+' · с такта '+r.frames[i].tick);
      jump.onclick=()=>{stop();show(i*spanDay)};
      chapters.append(jump);
    }
    const first=r.frames[0],last=r.frames[r.days];
    const da=spanDiff(r,'A'),db=spanDiff(r,'B');
    const count=townKinds.reduce((acc,k)=>acc+da[k]+db[k],0);
    metrics('spanTotals',[[da.goals+db.goals,'Целей'],[da.help+db.help,'Помогли'],[count,'Визитов']]);
    const words=$('spanWords'),delta=$('spanDelta'),timeline=$('spanEvents');
    words.replaceChildren();delta.replaceChildren();timeline.replaceChildren();
    for(const id of projectPeople){
      const row=el('div',null,'spanQuote '+id),btn=el('button','К мыслям ›','minor');
      btn.onclick=()=>window.inspectGenesis({role:id});
      const top=el('div',null,'line');
      top.append(el('b','Существо '+id+(display(id)===id?'':' · '+display(id))),btn);
      row.append(top,el('p',spanVoice(r,id)));words.append(row);
    }
    const line=(title,value)=>{
      const row=el('div',null,'line');row.append(el('span',title),el('b',value));delta.append(row);
    };
    line('Показатель','Начало → конец');
    for(const [k,label] of [['words','Общие слова'],['projects','Совместные опыты'],['trips','Пройдено маршрутов']]){
      line(label,first[k]+' → '+last[k]);
    }
    for(const [k,label] of [['trust','Доверие'],['goals','Цели'],['hunger','Голод'],['thirst','Жажда'],['fatigue','Усталость']]){
      for(const id of projectPeople)line(label+' · '+id,first[id][k]+' → '+last[id][k]);
    }
    for(const e of r.events){
      const b=el('button',null,'spanEntry');
      b.append(el('small',spanWhen(e.tick)),el('span',spanCaption(e)));
      b.onclick=()=>{
        stop();show(e.tick-r.start,e);
        $('spanMapBox').scrollIntoView({block:'start'});
      };
      timeline.append(b);
    }
    if(!r.events.length)timeline.append(el('p','За этот отрезок нет отмеченных событий. Маршруты сохранены.','muted'));
    text('spanJournalLabel','Лента событий · '+r.events.length);
    show(r.path.length-1);
  }
  $('spanArchive').onchange=()=>{index=Number($('spanArchive').value);read((oldList||list())[index]);render()};
  $('spanBack').onclick=()=>go('home');
  $('spanClock').onclick=()=>{paused=!paused;clock();persistWorld();render()};
  function choose(n){days=n;select('days',days);text('spanGo',n===1?'Прожить день':'Прожить '+length(n))}
  buttons('days',n=>choose(Number(n)));choose(1);
  $('spanGo').onclick=()=>{
    stop();
    if(!spanBegin(days))notify(protectedStorage?'Сначала восстанови мир':'Дождись окончания текущего ответа');
  };
  $('spanEnabled').onchange=()=>{
    const ok=spanSet($('spanEnabled').checked);
    $('spanEnabled').checked=spanEnabled;
    notify(!ok?'Не удалось сохранить настройку':spanEnabled?'Учту время отсутствия при возвращении':'Мир будет ждать твоего возвращения');
  };
  $('spanUndo').onclick=()=>{
    if(!confirm('Вернуться к такту '+record.start+'? Все изменения после него, включая переписку, будут отменены.'))return;
    if(spanUndo()){go('home');notify('Мир восстановлен и поставлен на паузу')}
    else notify('Не удалось восстановить мир. Проверь свободное место или дождись ответа модели.');
  };
  function open(){index=0;oldList=undefined;go('span')}
  $('openChronicle').onclick=$('journalChronicle').onclick=open;
  function reset(){stop();index=0;oldPause=record=null;oldList=undefined;frame=0}
  function render(){
    if(oldPause!==paused){
      oldPause=paused;
      icon($('spanClock'),paused?'play':'pause');
      $('spanClock').setAttribute('aria-label',paused?'Продолжить мир':'Пауза мира');
    }
    text('spanLive',today(s.tick)+(paused?' · Пауза':''));
    $('spanGo').disabled=$('spanEnabled').disabled=protectedStorage;
    $('spanEnabled').checked=spanEnabled;
    const archive=s.chronicle?.records||null;
    // Pin the archive while it is being read. Reopen to see newly completed days.
    if(oldList!==archive&&(!oldList||!record)){
      oldList=archive;
      const selector=$('spanArchive');selector.replaceChildren();
      for(const [i,r] of list().entries()){
        const option=el('option',(r.mode==='away'?'В отсутствие · ':'')+today(r.start)+'–'+day(r.end));option.value=String(i);selector.append(option);
      }
      selector.hidden=list().length<2;selector.value=String(index);read(list()[index]);
    }
    $('spanUndo').hidden=!!index||!record||!spanUndoKey;
  }
  function slice(){
    if(!spanJob||spanJob!==goal)return;
    spanChunk(12);
    if(spanJob&&spanJob===goal)timer=setTimeout(slice,6);
  }
  function curtain(on){
    const box=$('spanBusy');
    box.hidden=!on;
    document.body.classList.toggle('waiting',on);
    for(const node of document.querySelectorAll('main,header,nav,#veil'))node.inert=on;
    if(on){focus=document.activeElement;$('spanStop').focus({preventScroll:true})}
    else{focus?.focus?.({preventScroll:true});focus=null}
  }
  $('spanStop').onclick=()=>spanCancel();
  window.onSpanProgress=(stage,pct,r)=>{
    if(stage==='blocked'){notify('Не удалось учесть время отсутствия. Мир продолжает жить с сохранённого такта.');return}
    if(stage==='start'){
      stop();curtain(true);goal=spanJob;
      text('spanBusyTitle',r.mode==='away'?'Пока тебя не было':'Мир живёт');
      timer=setTimeout(slice,36);
    }
    if(stage==='start'||stage==='progress'){
      text('spanStatus',length(r.days)+' · '+pct+' %');
      $('spanMeter').value=pct;return;
    }
    clearTimeout(timer);goal=null;curtain(false);
    if(stage==='done'){open();return}
    notify(stage==='cancel'?'Расчёт отменён. Мир остался прежним.':'Изменения не сохранены. Проверь память устройства и попробуй ещё раз.');
  };
  return {home,render,reset,stop};
};
