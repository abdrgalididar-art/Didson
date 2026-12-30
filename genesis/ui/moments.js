// UI projection of actual actions. The animation clock is independent of the
// simulation clock. Seeking, posing or opening the journal cannot grant XP.
window.GenesisMoments=(()=>{
  'use strict';
  const ink='#0b2b2a',cream='#fff0c0',mint='#b5f9d8',sky='#b8def4';
  const api=window.GenesisBehavior,layer=$('gesture'),g=layer.getContext('2d');
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const words={
    probe:['Подходит поближе','Осмотрел находку','Присматривается к материалу'],
    bend:['Изучает материал','Согнул и отпустил','Проверил гибкость материала'],
    weigh:['Изучает материал','Взвесил в руке','Оценил массу и твёрдость'],
    vessel:['Осматривает ёмкость','Проверил вместимость','Прикинул, сколько можно унести'],
    spoon:['Тянется к ложке','Изучил ложку','Знакомится с кухонной утварью'],
    look:['Рассматривает сковороду','Осмотрел сковороду','Сначала нужно понять, как её держать'],
    clink:['Берётся за сковороду','Сковорода звякнула','В следующий раз возьмётся осторожнее'],
    stir:['Хочет попробовать готовить','Попробовал помешивать','Это проба движения. Продукты целы'],
    leaf:['Хочет открыть книгу','Перелистнул страницы','Запомнил движение с рисунка'],
    copy:['Вспомнил рисунок в книге','Повторил движение с рисунка','Этот жест пригодится у сковороды'],
    bounce:['Идёт к мячу','Подбросил мяч','Проверил, как мяч отскакивает'],
    roll:['Хочет покатить мяч','Покатил мяч','Мяч сменил место на поляне'],
    sit:['Ищет место для отдыха','Отдохнул на стуле','Усталость уменьшилась'],
    toss:['Хочет поиграть с яблоком','Подбросил и поймал яблоко','Пока сыт. Яблоко осталось на поляне'],
    eat:['Проголодался','Поел','Еда утолила голод'],
    drink:['Хочет пить','Напился','Жажда уменьшилась'],
    plant:['Выбирает место для яблони','Посадил яблоню','Для роста деревцу нужна вода'],
    water:['Собирается полить дерево','Полил дерево','Теперь плодам нужно время'],
    harvest:['Идёт за урожаем','Собрал яблоко','Плод можно съесть, посадить или приготовить'],
    bake:['Собирает всё для пирога','Поставил пирог на огонь','Яблоко, вода и хлеб уже у очага'],
    simmer:['Готовится тушить яблоко','Поставил яблоко тушиться','Яблоко и вода уже у очага'],
    pie:['Следит за очагом','Испёк яблочный пирог','Пирог готов и лежит у очага'],
    stew:['Следит за очагом','Приготовил тушёное яблоко','Блюдо готово без хлеба'],
    stone:['Присматривается к камню','Изучил камень','Изучает свойства твёрдых вещей'],
    rope:['Тянется к верёвке','Изучил верёвку','Присматривается к материалам для очага']
  };
  const goal={
    leaf:'Интересно, что внутри',copy:'Хочется повторить знакомый жест',look:'Пока только знакомится с ней',
    clink:'Пробует удержать её за ручку',stir:'Хочет потренироваться перед готовкой',
    sit:'Пора передохнуть',toss:'Пока сыт',eat:'Сначала нужно утолить голод',drink:'Вода сейчас важнее других дел',
    plant:'Для посадки нужна свободная земля',water:'У дерева ещё сухая земля',harvest:'На дереве созрел плод',
    bake:'Нужны яблоко, вода, хлеб и очаг',simmer:'Можно обойтись без хлеба',bounce:'Любопытно, как он отскакивает',
    roll:'Уже знает, как мяч отскакивает'
  };
  function latest(w){
    const b=w.life?.behavior;if(!b)return null;
    const last=b.recent[0];
    if(last&&w.tick-last.tick<=4)return last;
    const ids=['A','B',...w.life.population.members.map(m=>m.id)];
    const current=ids.map(id=>api.intent(w,id)).filter(Boolean);
    return current.find(r=>['plant','simmer','bake','harvest','water'].includes(r.kind))||current[0]||last||null;
  }
  const eaten={0:'Съел яблоко',20:'Съел грушу',21:'Съел хлеб',22:'Съел кокос',pie:'Съел яблочный пирог',stew:'Съел тушёное яблоко'};
  function title(e){
    if(e.i>=50&&window.GenesisAtlas?.at(e.i)){
      const label=types[e.i][0];
      const row={plant:['Несёт на посадку','Посадил семена'],harvest:['Идёт за урожаем','Собрал урожай'],drink:['Хочет пить','Выпил сок']};
      const verb=(row[e.kind]||words[e.kind])?.[e.aim?0:1];
      if(verb)return verb+' · '+label;
    }
    if(!e.aim&&e.kind==='eat')return eaten[e.recipe||e.i]||'Поел';
    if(!e.aim&&e.kind==='drink')return e.i===23?'Выпил чай':'Выпил воды';
    return words[e.kind]?.[e.aim?0:1]||'Осматривается';
  }
  const reason=e=>e.kind==='harvest'&&e.i>=50?'Свежий плод можно съесть или посадить':e.aim?(goal[e.kind]||'Изучает предметы на поляне'):words[e.kind]?.[2]||'';
  function pose(w,id){
    const row=w.life?.behavior?.recent.find(e=>e.actor===id);
    return row&&w.tick-row.tick<=3?row.kind:null;
  }
  function contactText(w,last){
    const event=w.life?.behavior?.recent.find(e=>e.actor==='A'&&e.tick===last.tick&&e.i===last.type);
    return event?title(event):'';
  }
  function caption(w){
    const supper=window.GenesisSupper.caption(w);
    if(window.GenesisParley.caption(w)||supper||window.GenesisGreeting.caption(w))return;
    const e=latest(w),node=$('focusMoment');
    const earlier=e&&!e.aim&&w.tick-e.tick>5;
    const label=e?(earlier?'Было · ':'')+e.actor+' · '+title(e):'Житель осматривается';
    const sub=earlier?'Открыть историю поступков':e?reason(e):'Здесь появится история поступков';
    const phase=!e?'idle':e.aim?'intent':w.tick-e.tick>5?'last':'result';
    if(node.dataset.phase===phase&&$('focusAction').textContent===label)return;
    node.dataset.phase=phase;
    $('focusAction').textContent=label;$('focusReason').textContent=sub;
    $('focusIcon').textContent=e?.aim?'···':e?'✓':'·';
    node.setAttribute('aria-label',label+'. '+sub+'. Открыть поступки жителей');
  }
  function report(w,box){
    box.replaceChildren();
    window.GenesisGreeting.report(w,box);
    const records=w.life?.behavior?.recent||[];
    function add(tag,t,parent=box){
      const n=document.createElement(tag);n.textContent=t;parent.append(n);return n;
    }
    if(!records.length&&!box.childElementCount)add('p','Здесь появятся завершённые действия. Положи книгу или мяч рядом с жителем и понаблюдай.');
    for(const e of records){
      const row=add('div','');row.className='momentRow';
      add('span',e.actor,row);
      const copy=add('div','',row);
      add('b',title(e),copy);add('small',reason(e),copy);
      add('time','День '+(1+Math.floor(e.tick/120)),row);
    }
  }
  function oval(x,y,rx,ry,fill,a=0){
    g.fillStyle=fill;g.beginPath();g.ellipse(x,y,rx,ry,a,0,2*Math.PI);g.fill();
  }
  function path(d,color,width=1.5){
    g.strokeStyle=color;g.lineWidth=width;g.stroke(new Path2D(d));
  }
  function spark(x,y,k){
    g.save();g.translate(x,y);g.scale(k,k);
    path('M-3 0H3M0 -3V3','#fffad2',1.5);g.restore();
  }
  function ring(x,y,r,color,width){
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.strokeStyle=color;g.lineWidth=width;g.stroke();
  }
  function icon(i,x,y,scale,rot=0){
    g.save();g.translate(x,y);g.rotate(rot);if(!window.glade.item(g,i,0,0,scale)&&types[i]){
      g.font=(19*scale)+'px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(types[i][1],0,1);
    }
    g.restore();
  }
  function steam(t){
    for(let n=-1;n<=1;n++){
      const k=(t+.27*(n+1))%1;
      g.save();g.translate(n*5,-6-k*9);g.globalAlpha*=1-k;
      path('M0 0q3 -2 0 -4q-3 -2 0 -4','#fff4d2',1.6);g.restore();
    }
  }
  function outcome(e,p){
    const swing=Math.sin(p*2*Math.PI),bounce=Math.sin(p*Math.PI);
    switch(e.kind){
      case 'leaf':case 'copy':{
        icon(5,0,2,1.04);
        const x=9*Math.cos(p*Math.PI);
        g.fillStyle='#fff8db';g.beginPath();g.moveTo(0,-4);g.lineTo(x,-8-5*bounce);g.lineTo(x,6-3*bounce);g.lineTo(0,9);g.fill();
        if(e.kind==='copy'){
          g.beginPath();g.ellipse(4,-4,9,4,-.3,0,Math.PI*2*p);g.strokeStyle=ink;g.lineWidth=1.5;g.stroke();
          oval(4+9*Math.cos(6.28*p),-4+4*swing,3.5,3,mint);
        }
        break;
      }
      case 'stir':case 'look':case 'clink':{
        const clink=e.kind==='clink';
        icon(49,0,3,1.02,clink ? .31*Math.sin(24*p)*(1-p):swing*.24);
        if(e.kind==='stir')icon(48,1+5*swing,-4+2*Math.cos(p*6.28),.67,.3*swing);
        if(clink){spark(-10,-7,.6+bounce);spark(7,-11,.8+bounce*.6);path('M-14 8q-4 -6 0 -12M12 -3q4 4 1 9','#fff6c0')}
        break;
      }
      case 'toss':case 'bounce':case 'roll':
        icon(e.i,e.kind==='roll'?20*p-10:0,7-16*bounce,.7,5*p);oval(0,12,8-3*bounce,1.6,'#fff5ca77');break;
      case 'weigh':case 'probe':case 'vessel':case 'bend':{
          icon(e.i,3*swing,-2-6*bounce,.88,e.kind==='bend'?swing*.85:.32*swing);
        break;
      }
      case 'eat':case 'drink':
        icon(e.recipe||e.i,2*swing,2-5*bounce,.93-.38*p,-.55*bounce);
        for(let n=-1;n<=1;n++)oval(5+n*5,-3-5*p+n*3,1.3,1.3,cream);
        break;
      case 'plant':case 'water':case 'harvest':
        icon(e.kind==='plant'?'sprout':'tree',0,4,.6+.35*p);
        if(e.kind==='water')for(const n of [-1,1])icon(1,7*n,-12+13*p,.35);
        if(e.kind==='harvest')icon(e.i,7,-6+10*p,.6);
        break;
      case 'pie':case 'stew':case 'bake':case 'simmer':
        icon(['pie','bake'].includes(e.kind)?'pie':'stew',0,5,1);steam(p);break;
      case 'sit':
        icon(47,-2,3,.86);path('M4 -9h4l-4 4h4 M8 -14h5l-5 5h5',cream,1.5);break;
      default:icon(e.i,0,-2*bounce,1,.4*swing);
    }
  }
  let frame=0,lastFrame=0,key='',start=0,snapshot=null,shown=null;
  function clear(){g.setTransform(3,0,0,3,0,0);g.clearRect(0,0,360,280)}
  function draw(now){
    frame=0;
    if(!snapshot||snapshot.w!==s||document.hidden||$('home').hidden)return;
    const {e,a}=snapshot;
    const fixed=paused||reduced.matches;
    if(!fixed&&now-lastFrame<38){frame=requestAnimationFrame(draw);return}
    lastFrame=now;clear();
    if(snapshot.meet){
      window.GenesisGreeting.paint(g,snapshot.w,snapshot.meet,snapshot.hit,now-start,fixed);
      if(!fixed)frame=requestAnimationFrame(draw);
      return;
    }
    const p=fixed ? .42:Math.max(0,Math.min(1,(now-start)/1450));
    const wave=Math.sin((now-start)/220);
    g.save();g.lineCap='round';g.lineJoin='round';
    if(e.aim){
      const dist=Math.hypot(e.x-a.x,e.y-a.y);
      if(dist>34){
        g.save();g.setLineDash([1.4,5]);g.lineDashOffset=fixed?0:-(now-start)/130;
        g.beginPath();g.moveTo(a.x,a.y);g.lineTo(e.x,e.y);g.strokeStyle='#f3ffe3bd';g.lineWidth=1.4;g.stroke();g.restore();
        ring(e.x,e.y,16+(fixed?0:wave*1.5),'#fff8c1bc',1.5);
      }
    }
    const dir=a.y<63?1:-1;
    const x=Math.max(22,Math.min(338,a.x+(a.x>300?-21:21)));
    const y=Math.max(22,Math.min(258,a.y+dir*37+(fixed?0:wave*1.6)));
    g.translate(x,y);
    const color=e.aim?cream:mint;
    oval((a.x-x)*.56,-dir*19,2.2,2.2,ink);
    oval((a.x-x)*.55,-dir*18.7,1.45,1.45,color);
    oval(0,2,18.8,18.8,'#0a272779');
    oval(0,0,18,18,e.aim?'#294240ed':'#102f32fa');
    ring(0,0,17.8,color,1.4);
    if(e.aim)icon(e.recipe||e.i,0,0,.93);
    else{
      outcome(e,p);
      spark(15,-12,.8+Math.sin(p*3.14)*.6);spark(-17,7,.65+Math.sin(p*3.14)*.5);
    }
    g.restore();
    if(!fixed&&(e.aim||p<1))frame=requestAnimationFrame(draw);
  }
  function paint(w,hit){
    const meet=window.GenesisParley.focus(w)||window.GenesisSupper.focus(w)||window.GenesisGreeting.focus(w);
    if(meet&&meet.kind!=='interrupted'){
      if(frame)cancelAnimationFrame(frame);
      frame=0;
      const next='meeting-'+meet.kind+'-'+meet.tick,now=performance.now();
      if(next!==key||shown!==w){start=now;key=next}
      shown=w;snapshot={w,meet,hit};draw(now);return;
    }
    window.GenesisGreeting.reset();
    const event=latest(w);
    const active=event&&(event.aim||w.tick-event.tick<=4);
    const a=active&&(['pie','stew'].includes(event.kind)?event:hit.find(x=>x.role===event.actor)||w.life.population.members.find(x=>x.id===event.actor));
    if(frame)cancelAnimationFrame(frame);
    frame=0;
    if(!a||!words[event.kind]){
      snapshot=null;key='';clear();shown=w;return;
    }
    const next=event.actor+'-'+event.kind+'-'+(event.aim?'aim':event.tick);
    const now=performance.now();
    if(next!==key||shown!==w){
      if(shown===w&&event.kind==='clink'&&!event.aim&&event.tick===w.tick&&!paused&&!document.hidden&&
         !$('home').hidden&&!$('meadowMusic').paused&&$('musicSwitch').getAttribute('aria-pressed')==='true'){
        const sound=$('panClink');sound.volume=.26;sound.currentTime=0;sound.play().catch(()=>{});
      }
      start=now;key=next;
    }
    shown=w;snapshot={w,e:event,a};draw(now);
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)$('panClink').pause()});
  return {paint,pose,caption,contactText,report};
})();
