'use strict';
// Artwork uses the simulation's 360 × 280 coordinates. All decorative motion follows the world clock.
(()=>{
  const color={A:'#8ff0ce',B:'#ffd48c'};
  function disk(c,x,y,w,h,fill,angle=0){
    c.beginPath();c.ellipse(x,y,w,h,angle,0,Math.PI*2);c.fillStyle=fill;c.fill();
  }
  function shape(c,data,fill,edge='',width=1){
    const p=new Path2D(data);if(fill){c.fillStyle=fill;c.fill(p)}
    if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke(p)}
  }
  function halo(c,x,y,r,shade){
    const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,shade);g.addColorStop(1,'#ffc77c00');
    disk(c,x,y,r,r,g);
  }
  function ground(c){
    disk(c,1,13,22,6,'#0b1d2c70');disk(c,0,10,20,6,'#315040');disk(c,0,9,19,6,'#769859');
    for(const i of [-1,1]){disk(c,16*i,7,1.2,4,'#afd573',i*.48);disk(c,18*i,8,1,3,'#79b86c',i*.92)}
  }
  function well(c,n){
    ground(c);
    shape(c,'M-13 1H13V9Q12 16 0 16Q-12 16 -13 9Z','#778188','#384e50',1.5);
    for(let j=0;j<2;j++){
      for(let i=-2;i<=2;i++){
        const x=i*5.1, y=3+4.1*j+2.8-i*i*.74;
        disk(c,x,y,2.62,2.15,['#dcd7b1','#a5b3ab','#bbc6b9'][(i+j+3)%3]);
      }
    }
    disk(c,0,1,14.8,6,'#44585b');disk(c,0,0,14.4,5.6,'#f5e4ba');disk(c,0,0,10.7,3.8,'#2a4e57');
    if(n){disk(c,0,1.2,9.6,2.4,'#43c6db');disk(c,-4,1,3,.6,'#aaf6ed')}
    for(const sign of [-1,1]){
      c.fillStyle='#683f2d';c.fillRect(10*sign-2,-13,4,16);
      c.fillStyle='#db9651';c.fillRect(10*sign-1,-13,1.6,15);
    }
    shape(c,'M-11 -9H11M0 -9V-2','','#592f26',1.8);
    shape(c,'M-5 -5H4L3 0H-4Z','#d49750','#553b30');
    shape(c,'M-18 -11L-8 -22H7L18 -11L13 -9H-15Z','#783f34','#4b352f',1.65);
    shape(c,'M-19 -12L-8 -23H7L-1 -12Z','#f87e4b');
    shape(c,'M-1 -12L7 -23L18 -12Z','#cd5838');
    shape(c,'M-18 -12L-8 -23H7M-11 -12L-3 -22M-5 -12L3 -22','','#ffb667',1.4);
    shape(c,'M-16 -15H1M-12 -19H3','','#c14b36',.85);
  }
  function garden(c,n){
    ground(c);
    disk(c,0,11,14,4,'#ab7044');
    shape(c,'M-6 11Q-2 7 -3 -1L-10 -9L-7 -10L-1 -6L2 -13L5 -10L3 -4L10 -8L12 -6L4 0Q2 8 7 11Z','#85482e','#563124',1.4);
    shape(c,'M-3 10L0 6L0 -3L-6 -8','','#db8744',1.5);
    for(const [x,y,r] of [[-10,-8,9],[9,-8,10],[0,-15,11],[-3,-6,9]]){
      disk(c,x,y+2,r+1,r,'#155239');disk(c,x,y,r,r*.92,'#2d8746');disk(c,x-1,y-3,r*.84,r*.64,'#63b947');
      disk(c,x-4,y-4,r*.35,r*.4,'#a3d452');
    }
    const fruit=[[-11,-7],[3,-16],[11,-9],[-1,-5]];
    fruit.forEach(([x,y],i)=>{
      if(i>=n*2){disk(c,x,y,1.6,1.6,'#ffebcf');return}
      disk(c,x,y,3,3.3,'#b03f30');disk(c,x,y-1,2.8,2.7,'#ff7541');disk(c,x-1,y-2,.9,.9,'#ffe390');
      disk(c,x+1.3,y-4,1.9,1,'#2c6535',-.7);
    });
    for(const x of [-14,-9,9,14]){
      shape(c,'M'+(x-1.6)+' 13v-6l1.6 -2l1.6 2v6Z','#e0a963','#80512e',.75);
    }
    shape(c,'M-17 10L-6 11M6 11L17 10','','#ffcd80',1.35);
  }
  function hearth(c,t){
    ground(c);
    shape(c,'M-21 3L-9 -18L5 -15L17 4L4 8Z','#9d5730','#5c3829',1.4);
    shape(c,'M-21 3L-9 -19L4 8Z','#fed483');
    shape(c,'M-9 -19L5 -16L17 4L4 8Z','#de8041');
    shape(c,'M-16 4L-10 -11L-6 6Z','#693d2d');
    shape(c,'M-11 -21L3 8M-7 -21L-21 3M-8 -16L6 -13','','#ffe3a0',1.4);
    halo(c,7,6,22,'#ff9e27b0');
    for(let n=0;n<9;n++){
      const a=n*2*Math.PI/9;disk(c,7+10*Math.cos(a),10+4*Math.sin(a),3,2.3,n%2?'#aaa398':'#d8c7a7');
    }
    shape(c,'M1 7L13 12M2 12L13 7','','#733e24',3.4);
    c.save();c.translate(7,10);c.scale(1,1+Math.sin(t*2.2)*.09);
    shape(c,'M-6 -6Q-6 -8 -3 -12L-2 -8Q2 -12 0 -18Q6 -15 5 -7L7 -10C10 3 -6 3 -6 -6','#ff6a24');
    shape(c,'M-3 -4Q-3 -6 0 -10L1 -6L3 -8C6 1 -3 2 -3 -4','#ffdd55');
    disk(c,0,-2,1.6,1.8,'#fffccc');c.restore();
    for(let j=0;j<3;j++){const q=(t*2+6*j)%17;disk(c,7+Math.sin(q+j)*3,-4-q,.8,1,'#ffe084')}
  }
  function construction(c,p){
    disk(c,0,5,21,10,'#503d2db8');disk(c,0,3,20,9,'#b0915a');
    shape(c,'M-14 -1L0 -7L15 -1L1 6Z','','#ffe0a0',1.25);
    for(const sign of [-1,1]){
      shape(c,'M'+(sign*13)+' 6v-16','','#643e28',3.4);
      shape(c,'M'+(sign*13-.5)+' 6v-16','','#efb570',1.1);
    }
    shape(c,'M-13 -8L0 -6L13 -8','','#ebd3a0');
    for(const id of projectPeople){
      if(p[id].placed!==null){const x=id==='A'?-8:8;disk(c,x,5,6,4,'#57534c');disk(c,x,4,5,3.2,color[id])}
    }
    shape(c,'M0 1V-19','','#64523c',2);
    shape(c,'M0 -20L12 -17L0 -13Z','#ffd06b');
  }
  function paintSite(c,kind,x,y,scale,stock=2,t=0,build=null){
    c.save();c.translate(x,y);c.scale(scale,scale);c.lineCap='round';c.lineJoin='round';
    if(build)construction(c,build);
    else if(kind==='well')well(c,stock);
    else if(kind==='garden')garden(c,stock);
    else hearth(c,t);
    c.restore();
  }
  const phase=t=>['Утро','День','Вечер','Ночь'][Math.floor((t%120)/30)];
  function drawMap(c,w){
    const t=w.tick%120,night=Math.max(0,Math.min(1,(t-77)/16,(120-t)/14));
    c.save();
    if(t<24||t>59){
      const shade=c.createLinearGradient(0,0,360,280);
      shade.addColorStop(0,'#ffc467');shade.addColorStop(1,'#e6557d');
      c.globalAlpha=Math.max(0,Math.sin((t+5)*Math.PI/60)*.15);c.fillStyle=shade;c.fillRect(0,0,360,280);
    }
    if(night>0){
      c.globalAlpha=night*.57;c.fillStyle='#071433';c.fillRect(0,0,360,280);c.globalAlpha=night;
      for(let k=0;k<28;k++){
        const x=10+(k*79)%340,y=10+(k*61)%250+1.75*Math.sin(t+k);
        const pulse=.63+.34*Math.cos(k*6.8+t*.27);
        halo(c,x,y,5*pulse,'#fff69e70');disk(c,x,y,pulse,pulse,'#fff9a7');
      }
      for(const o of w.objects)if(o.i===12)halo(c,o.x,o.y,45,'#ffd25aad');
    }
    c.globalAlpha=1;
    for(const p of w.town.sites){
      if(p.kind==='hearth')halo(c,p.x,p.y,36+night*22,'#ffb54e8f');
      paintSite(c,p.kind,p.x,p.y,1,p.stock,t);
    }
    if(w.town.active){
      const p=w.town.active;paintSite(c,p.kind,p.x,p.y,1,0,t,p);
    }
    for(const id of projectPeople){
      const a=projectAgent(w,id),job=townJob(w,id,urgentNeed(a,w.objects));
      if(!job)continue;
      const o=job.point;
      c.strokeStyle=color[id];c.lineWidth=1.65;c.setLineDash([1.5,5]);c.lineDashOffset=-t;
      c.lineCap='round';c.beginPath();c.moveTo(a.x,a.y);c.lineTo(o.x,o.y);c.stroke();
      if(job.stage==='load'){c.setLineDash([]);c.beginPath();c.arc(o.x,o.y,16,0,Math.PI*2);c.stroke()}
    }
    c.restore();
  }
  function parcels(c,w,hit){
    const p=w.town.active;if(!p||w.aid.active)return;
    for(const a of hit){
      if(!p[a.role].taken||p[a.role].placed!==null)continue;
      const x=a.x+(a.x<320?15:-15),y=Math.max(14,a.y-15);
      c.save();c.translate(x,y);
      disk(c,0,0,9.5,9.5,color[a.role]);
      shape(c,'M-6 -3L0 -6L6 -3V4L0 7L-6 4Z','#b8773e','#58482e',1);
      shape(c,'M-6 -3L0 -6L6 -3L0 0Z','#ffd38e');
      shape(c,'M-3 -4L3 -1V5M-6 -3L0 0V7','','#fff1b6',1.1);c.restore();
    }
  }
  window.townArt={drawMap,parcels,paintSite,phase};
})();

window.makeTownView=({el,text,all,buttons,select,metrics,display,go,clock,notify,icon})=>{
  const {paintSite,phase}=window.townArt,map=$('townMap'),mc=map.getContext('2d');
  const labels={well:'badgeWell',garden:'badgeGarden',hearth:'badgeHearth'};
  const day=n=>1+Math.floor(n/120);
  const built=kind=>s.town.sites.find(p=>p.kind===kind);
  const find=kind=>townSites(s).find(p=>p.kind===kind);
  const countVisits=()=>s.town.sites.reduce((n,p)=>n+p.visits.A+p.visits.B,0);
  let kind='well',spot=null,manual=false,eventsKey='',badgeKey='',oldClock=null,previous=null;
  function reset(){
    kind='well';spot=previous=null;manual=false;oldClock=null;eventsKey=badgeKey='';
  }
  for(const b of all('[data-build]')){
    const c=b.querySelector('canvas').getContext('2d');
    paintSite(c,b.dataset.build,72,77,2.7);
  }
  function home(){
    const v=s.town,p=v.active,last=v.sites[v.sites.length-1],x=p||last;
    const key=x?.kind||'all';
    if(key!==badgeKey){
      badgeKey=key;
      const c=$('townBadge').getContext('2d');c.clearRect(0,0,216,144);
      if(x)paintSite(c,x.kind,108,84,3);
      else{
        paintSite(c,'garden',58,72,2.2);paintSite(c,'well',152,77,2);
        paintSite(c,'hearth',103,106,2.2);
      }
    }
    text('townSummary',p?townPlans[p.kind].label+' · Строим вместе':'Поселение · '+v.sites.length+' из 3');
    text('townSubtitle',p?'Доставлено материалов — '+townPlaced(p)+' из 2':v.sites.length?phase(s.tick)+' · Посещений — '+countVisits():'Колодец, сад и очаг');
  }
  function open(which){
    const v=s.town;
    kind=which||v.active?.kind||townKinds.find(k=>!built(k)&&!townCheck(s,k))||townKinds.find(k=>!built(k))||'well';
    manual=false;spot=null;previous=v.active;go('town');
  }
  window.openTownSite=k=>{if(townKinds.includes(k))open(k)};
  $('openTown').onclick=()=>open();
  $('townBack').onclick=()=>go('home');
  $('townClock').onclick=()=>{paused=!paused;clock();if(paused)persistWorld();render()};
  buttons('build',k=>{kind=k;manual=false;spot=null;render()});
  $('smartPlace').onclick=()=>{manual=false;spot=townSpot(s);render()};
  $('townAuto').onchange=()=>{
    const v=s.town;v.auto=$('townAuto').checked;
    if(v.auto&&!v.active)v.next=s.tick+12;
    draw();
  };
  $('buildTown').onclick=()=>{
    if(!startTown(s,kind,spot)){
      notify(townCheck(s,kind)||'Подбери другое место на карте');render();return;
    }
    previous=s.town.active;spot=null;manual=false;draw();
    notify(paused?'Место выбрано. Сними мир с паузы.':'A и B распределили работу');
  };
  $('followTown').onclick=()=>{if(paused){paused=false;clock()}go('home')};
  $('cancelTown').onclick=()=>{
    if(s.town.active?.kind!==kind||!confirm('Отменить стройку? Вклады в неё будут потеряны. Предметы останутся на карте.'))return;
    cancelTown(s);manual=false;spot=null;draw();
  };
  function missing(){
    const p=s.town.active;
    if(built(kind)||p&&p.kind!==kind)return null;
    return townPlans[kind].roles.find((r,i)=>{
      const done=p&&projectPeople.some(id=>p[id].role===i&&p[id].taken);
      return !done&&!townSource(s,s,r);
    });
  }
  $('townSupply').onclick=()=>{
    const r=missing();if(!r)return;
    const pt=availablePosition(s);
    if(!placeObject(s,r.from[0],pt.x,pt.y)){notify('На карте нет свободного места для предмета');return}
    note('Для стройки добавлен предмет «'+types[r.from[0]][0]+'»');draw();
  };
  map.addEventListener('click',e=>{
    const rect=map.getBoundingClientRect();
    const pos={x:Math.round((e.clientX-rect.left)*360/rect.width),y:Math.round((e.clientY-rect.top)*280/rect.height)};
    const at=townSites(s).find(b=>townRange(pos,b)<23);
    if(at){kind=at.kind;spot=null;manual=false;render();return}
    if(s.town.active||built(kind)){notify('Выбери свободный проект');return}
    if(!townSpotOK(s,pos)){notify('Нужно свободное место чуть дальше от края и предметов');return}
    spot=pos;manual=true;render();
  });
  function drawMini(p){
    const free=!p&&!s.town.active;
    if(free&&!manual&&(!spot||!townSpotOK(s,spot)))spot=townSpot(s);
    mc.setTransform(3,0,0,3,0,0);mc.drawImage($('world'),0,0,360,280);
    const o=p||(free?spot:null);
    if(o){
      mc.save();
      const ok=p||townSpotOK(s,o);mc.strokeStyle=ok?'#bcffdc':'#ffa68b';
      mc.lineWidth=1.8;mc.setLineDash([4,4]);mc.beginPath();mc.arc(o.x,o.y,24,0,2*Math.PI);
      mc.stroke();mc.setLineDash([]);
      if(free){
        mc.fillStyle='#101d26b0';mc.fill();
        mc.globalAlpha=.93;paintSite(mc,kind,o.x,o.y,1);
      }
      mc.restore();
    }
    $('smartPlace').hidden=!free;
    text('placeHint',p?(p.built===null?'Цветные линии показывают путь каждого.':'На карте выделено выбранное место.'):
      free?(manual?'Место выбрано. Можно коснуться другой точки.':'Коснись поляны или оставь предложенное место.'):'Сейчас идёт другая стройка.');
  }
  function history(){
    const v=s.town,key=JSON.stringify(v.events);
    text('townVisits','Посещений · '+countVisits());
    if(key===eventsKey)return;
    eventsKey=key;
    const list=$('townHistory');list.replaceChildren();
    if(!v.events.length)list.append(el('p','Здесь появятся первые вклады A и B. После открытия ты увидишь, кому пригодилась постройка.','muted'));
    for(const e of v.events){
      const row=el('div',null,'townEntry');
      row.append(el('small','День '+day(e.tick)+' · такт '+e.tick),el('span',townDescription(e)));
      list.append(row);
    }
  }
  function render(){
    const v=s.town;
    if(v.active&&v.active!==previous){kind=v.active.kind;manual=false;spot=null}
    previous=v.active;
    const p=find(kind),d=townPlans[kind],done=!!built(kind),working=!!p&&!done;
    if(oldClock!==paused){
      oldClock=paused;icon($('townClock'),paused?'play':'pause');
      $('townClock').setAttribute('aria-label',paused?'Продолжить':'Пауза');
    }
    text('townDay','День '+day(s.tick)+' · '+(paused?'На паузе':phase(s.tick)));
    text('townCount','Готово '+v.sites.length+' из 3');
    $('townAuto').checked=v.auto;
    select('build',kind);
    for(const k of townKinds){
      const site=built(k),def=townPlans[k];
      text(labels[k],v.active?.kind===k?'Стройка':site?(def.interval?'Запас '+site.stock+'/2':'Открыт'):def.word);
    }
    drawMini(p);
    text('townTitle',d.label);
    text('townStatus',done?'Построено · день '+day(p.built):working?(p.by==='user'?'Твой проект':'Идея '+display(p.by)):d.benefit);
    text('townInfo',done?d.interval?(p.stock===2?'Обе порции готовы.':'Следующая порция через '+intentDuration(p.next-s.tick)+'.')+' '+d.word+' снижается максимум на '+d.effect+' ед. за посещение.':
      'У огня можно отдохнуть в любое время. Усталость снижается максимум на '+d.effect+' ед.':
      working?'Доставлено материалов — '+townPlaced(p)+' из 2. Осталось '+intentDuration(Math.max(0,townDeadline-s.tick+p.start))+'.':d.purpose);
    $('townStats').hidden=!done;
    if(done)metrics('townStats',[[p.visits.A,'Визиты A'],[p.visits.B,'Визиты B'],[Math.round(p.relief),'Снижено, ед.']]);
    $('townMeter').hidden=!working;
    $('townJobs').hidden=!p;
    if(working)$('townMeter').firstElementChild.style.width=townProgress(p)*25+'%';
    if(p)for(const id of projectPeople){
      const r=p[id],name=d.roles[r.role].title;
      let stage;
      if(r.placed!==null)stage='Доставлено · такт '+r.placed;
      else if(!townJobText(s,id))stage=r.taken?'Материал с собой · перерыв':'Жду возможности';
      else if(townJob(s,id,urgentNeed(projectAgent(s,id),s.objects)).stage==='visit')stage='Перерыв';
      else stage=r.taken?'Несу на место':'В пути';
      text('town'+id,name+' · '+stage);
    }
    const need=missing();
    const problem=done?'':working?(need?'Ждём предмет «'+types[need.from[0]][0]+'».':''):
      townCheck(s,kind)||(!townSpotOK(s,spot)?'Подбери свободную точку. Если места нет, убери лишний предмет с карты.':'');
    $('townProblem').hidden=!problem;text('townProblem',problem);
    $('buildTown').hidden=!!p||!!v.active||!!need;$('buildTown').disabled=!!problem;
    $('followTown').hidden=!working;text('followTown',paused?'Продолжить на карте':'Наблюдать на карте');
    $('cancelTown').hidden=!working;
    $('townSupply').hidden=!need;
    if(need)text('townSupply','Добавить на карту · '+types[need.from[0]][0]);
    history();
  }
  return {render,reset,home};
};
