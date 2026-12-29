// The observer only reads the world. Its drawings and filters cannot advance the simulation.
(()=>{
  'use strict';
  function oval(g,x,y,rx,ry,color){
    g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,0,0,2*Math.PI);g.fill();
  }
  function path(g,points,color,width){
    g.strokeStyle=color;g.lineWidth=width;g.beginPath();
    points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();
  }
  function place(g,kind,o,v){
    g.save();g.translate(o.x,o.y);
    oval(g,0,7,17,6,'#0823258a');
    if(kind==='grove'){
      path(g,[[0,9],[0,-4]],'#935533',5);
      path(g,[[1,7],[1,-3]],'#d79658',1.4);
      for(const [x,y,r] of [[-7,-3,7],[7,-4,7],[0,-9,8]]){
        oval(g,x,y+2,r+1,r,'#1d5239');oval(g,x,y,r,r,'#449659');oval(g,x-1,y-2,r*.84,r*.58,'#89c451');
      }
      for(const [x,y] of [[-7,-5],[6,-3],[1,-11]].slice(0,o.supply)){
        oval(g,x,y,2.9,3.2,'#ffb34e');oval(g,x-.5,y-1,1.1,1.3,'#ffeab4');
      }
    }else if(kind==='spring'){
      oval(g,0,2,16,10,'#538d73');oval(g,0,2,14,8,'#266876');
      oval(g,0,2,7+o.supply*2,4+o.supply,'#54bfcf');
      for(const [x,y,r] of [[-9,-4,4],[-2,-7,5],[7,-6,4],[12,5,3],[-9,7,3]]){
        oval(g,x,y,r,r*.78,'#779697');oval(g,x,y-1.3,r*.85,r*.48,'#b1c9ac');
      }
      path(g,[[-8,2],[-4,3],[-2,2]],'#aff7ed',1.2);path(g,[[2,5],[6,4]],'#aff7ed',1.3);
      path(g,[[11,-3],[12,-11],[13,-4],[17,-8]],'#80bb68',2);
    }else{
      g.fillStyle='#633e2b';g.fillRect(-14,-6,28,16);
      g.fillStyle='#b07548';g.fillRect(-13,-5,26,13);
      g.fillStyle='#f7c281';g.fillRect(-13,-8,26,3);
      for(const x of [-11,9]){g.fillStyle='#603f30';g.fillRect(x,-8,2,17)}
      path(g,[[-14,0],[14,0]],'#573826',2);
      g.fillStyle='#ffda78';g.fillRect(-2,-2,4,5);
      const dots=v.stock.food.map(()=>'#ffd078').concat(v.stock.water.map(()=>'#9fe6ff'));
      dots.forEach((color,i)=>oval(g,(i-(dots.length-1)/2)*5,-12,1.9,1.9,color));
    }
    g.restore();
  }
  function land(g,w){
    const v=w.life;if(!v)return;
    g.save();g.lineCap='round';
    for(const k of ['spring','grove','camp'])place(g,k,v[k],v);
    for(const id of projectPeople){
      const a=projectAgent(w,id),goal=lifeDestination(w,id)||lifeRoute(w,id);
      if(!goal||!lifeTask(w,id)||Math.max(a.hunger,a.thirst,a.fatigue)>=62)continue;
      const color=id==='A'?'#92f0d3':'#ffcf8c';
      g.setLineDash([1,6]);g.lineDashOffset=-(w.tick%7);g.globalAlpha=.8;
      path(g,[[a.x,a.y],[goal.x,goal.y]],color,2);
      g.setLineDash([]);g.lineWidth=1.2;g.beginPath();g.arc(goal.x,goal.y,17,0,2*Math.PI);g.stroke();
    }
    g.restore();
  }
  function parcels(g,w,hit){
    if(!w.life)return;
    g.save();g.font='14px "Noto Color Emoji","Apple Color Emoji",sans-serif';
    g.textAlign='center';g.textBaseline='middle';
    for(const a of hit){
      const id=a.role,t=w.life.active,h=w.life.haul[id];
      const item=t?.stage==='carry'&&t.lead===id?types[t.i][1]:h?.stage==='bring'?(h.kind==='food'?'🍐':'💧'):null;
      if(!item)continue;
      const x=Math.max(11,Math.min(349,a.x+(a.x<320?14:-14))),y=a.y<26?a.y+16:a.y-16;
      oval(g,x,y,10.5,10.5,'#10272b');g.fillStyle='#fff';g.fillText(item,x,y);
    }
    g.restore();
  }
  window.lifeArt={land,parcels};

  window.makeObserver=({el,text,buttons,select,metrics,display,go,clock,icon,day})=>{
    let filter='all',key='',logs='',oldPause;
    const pair=r=>r?types[r.i][0]+' и '+types[r.j][0].toLowerCase():'';
    const say=(r,value)=>(value?lifeGood:lifeBad)[r.act];
    const stages=['seek','carry','test','invite','check'];
    const phase=t=>({seek:'Идёт за образцом',carry:'Переносит образец',test:'Проверяет догадку',invite:'Ищет соседа',check:'Повторяет опыт'})[t.stage];
    const actor=t=>t.stage==='check'?otherPerson(t.lead):t.lead;
    const onBreak=t=>{
      const id=actor(t),a=projectAgent(s,id);
      return !lifeTask(s,id)||Math.max(a.hunger,a.thirst,a.fatigue)>=62;
    };
    function picture(id,t){
      const box=$(id),key=t?t.i+'-'+t.j:'none';
      if(box.dataset.items===key)return;
      box.dataset.items=key;
      box.replaceChildren(el('span',t?types[t.i][1]:'🔍'),el('i',t?'＋':'·'),el('span',t?types[t.j][1]:'🌱'));
    }
    function home(){
      const v=s.life,t=v.active,r=v.book[0];
      picture('labBadge',t||r);
      text('labTitle',t?display(actor(t))+' · '+(onBreak(t)?'отложил опыт':phase(t).toLowerCase()):r?'Опыты · '+v.trials:'Опыты и запасы');
      text('labBrief',t?pair(t):r?pair(r)+' · '+say(r,r.positive).toLowerCase():'A и B осматривают поляну');
    }
    function events(v){
      const f=v.stock.food.length,h=v.stock.water.length;
      text('stockNow','Еда '+f+' · Вода '+h);
      text('stockList','В роще плодов — '+v.grove.supply+' из 3. В роднике воды — '+v.spring.supply+' из 3.'+
        (v.planted?' До урожая осталось '+intentDuration(v.planted-s.tick)+'.':''));
      text('stockStats','Взяли из тайника — '+v.used+' · Из запасов соседа — '+v.shared+' · Урожаев после полива — '+v.crops+' · Вклад A: '+Object.values(v.labor?.A||{}).join('/')+' · Вклад B: '+Object.values(v.labor?.B||{}).join('/')+' (еда/вода/сад/ремонт) · Доставлено сырья: '+(v.production?.delivered||0)+' · Собрано инструментов: '+(v.production?.made||0)+' · Жителей: '+(2+(v.population?.members.length||0))+' · Рождения: '+(v.population?.births||0)+' · Умерло: '+(v.population?.deaths||0)+' · Общий фонд: '+(v.population?.community?.stock.food.length||0)+' еды, '+(v.population?.community?.stock.water.length||0)+' воды · Вклад: '+(v.population?.community?.stored||0)+' · Получено помощи: '+(v.population?.community?.received||0)+' · Передано навыков: '+(v.population?.community?.lessons||0)+' · Сооружения: '+(v.population?.civic?.built||0)+' · Обслуживания: '+(v.population?.civic?.maintained||0)+(v.population?.civic?.active?' · Строят '+GenesisCivilization.labels[v.population.civic.active.kind]+' ('+v.population.civic.active.work+'/8)':''));
      const k=JSON.stringify(v.log.slice(0,8));if(k===logs)return;
      logs=k;
      const box=$('stockEvents');box.replaceChildren();
      for(const e of v.log.slice(0,8)){
        const item=e.item==='food'?'еду':'воду';
        const event={store:'оставил '+item+' в тайнике',take:'забрал '+item+' из тайника',share:'взял '+item+' из запаса соседа',plant:'полил сад',harvest:'дождался урожая',stop:'отложил сбор'};
        const row=el('div');row.append(el('small','Такт '+e.tick),el('span',display(e.who)+' '+event[e.kind]));box.append(row);
      }
    }
    function diary(v){
      const box=$('observations'),prev=box.querySelector('details[open]')?.dataset.tick;
      const k=filter+'-'+v.trials+'-'+v.checks+'-'+v.book[0]?.shared;
      if(k===key)return;
      key=k;box.replaceChildren();
      const rows=v.book.filter(r=>filter==='all'||(filter==='check'?r.verified!==null:r.guess!==r.positive));
      text('labCount',rows.length+' из '+v.book.length);
      if(!rows.length)box.append(el('p',v.book.length?'Нет опытов по этому фильтру.':'Здесь появятся первые результаты. Существа сами решают, когда начать.','muted'));
      for(const r of rows){
        const other=display(otherPerson(r.lead)),row=el('details',null,'trialRow');
        row.dataset.tick=r.tick;row.open=String(r.tick)===prev;
        const header=el('summary'),head=el('div'),tag=el('small','День '+day(r.tick)+' · '+display(r.lead)+(r.verified!==null?' и '+other:''));
        const badge=el('span',types[r.i][1]+types[r.j][1],'sample');
        head.append(tag,el('b',pair(r)),el('span',say(r,r.positive),r.guess===r.positive?'confirmed':'surprise'));
        header.append(badge,head);row.append(header);
        row.append(el('p','Такт '+r.start+' · '+display(r.lead)+' предположил, что '+say(r,r.guess).toLowerCase()+'. Начальное расстояние — '+r.distance+'.'),
          el('p','Такт '+r.tick+' · '+say(r,r.positive)+'. '+(r.guess===r.positive?'Прогноз совпал.':'Прогноз не совпал.')+(r.carry?' Тактов в пути с предметом — '+r.carry+'.':'')));
        row.append(el('p',r.shared===null?'Передача опыта пока не отмечена.':'Такт '+r.shared+' · '+other+' узнал о результате.'));
        if(r.verified!==null)row.append(el('p','Такт '+r.verified+' · '+other+' самостоятельно повторил опыт. Результат совпал.','confirmed'));
        box.append(row);
      }
    }
    function render(){
      const v=s.life,t=v.active,r=v.book[0],x=t||r;
      if(oldPause!==paused){
        oldPause=paused;icon($('labClock'),paused?'play':'pause');
        $('labClock').setAttribute('aria-label',paused?'Продолжить':'Пауза');
      }
      picture('labPair',x);
      text('labDay','День '+day(s.tick));
      text('labPhase',t?lifeTypes[t.act]:r?'Последний опыт':'Наблюдение');
      text('labNames',x?pair(x):'Знакомство с миром');
      const waiting=t&&onBreak(t);
      text('labDoing',t?display(actor(t))+' · '+(waiting?'Отложил опыт':phase(t)):r?display(r.lead)+' · '+say(r,r.positive):'A и B ищут знакомые и новые предметы.');
      const n=t?stages.indexOf(t.stage):r?.verified!=null?4:r?2:-1;
      [...$('labSteps').children].forEach((bar,i)=>bar.classList.toggle('reached',i<=n));
      text('labGuess',t?(['invite','check'].includes(t.stage)?'Результат · '+say(r,r.positive):'Прогноз · '+say(t,t.guess)):r?r.verified!==null?'Оба проверили результат':r.shared!==null?'Сосед узнал о результате':'Опыт одного существа':'Выбор → Перенос → Опыт → Встреча → Повтор');
      metrics('labTotals',[[v.trials,'Опытов'],[v.checks,'Повторов'],[v.shared,'Из запаса соседа']]);
      events(v);diary(v);
    }
    function reset(){oldPause=undefined;key=logs='';filter='all';select('proof',filter);$('stores').open=false}
    $('labClock').onclick=()=>{paused=!paused;clock();persistWorld();render()};
    buttons('proof',f=>{filter=f;select('proof',f);render()});
    $('labBack').onclick=()=>go('home');
    window.openGenesisLab=(stock=false)=>{
      $('stores').open=stock;go('lab');
      if(stock)$('stores').scrollIntoView({block:'center'});
    };
    $('openLab').onclick=()=>window.openGenesisLab();
    return {home,render,reset};
  };
})();
