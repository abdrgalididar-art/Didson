// A view of the two founders. All text and drawings come from the simulation's
// current phase or an actual receipt. The view never writes to either resident.
window.GenesisGreeting=(()=>{
  'use strict';
  const mint='#a5f6ce',gold='#ffdf92',coral='#ff9d82',ink='#113334';
  const labels={
    notice:['B заметил A','У края поляны появился второй житель'],
    approach:['A и B идут навстречу','B присматривается к движениям A'],
    show:['A показывает жест','B внимательно смотрит'],
    wait:['B задумался','Пауза перед ответом'],
    assist:['B спешит на помощь','Нужно донести запас до A'],
    greet:['A и B поздоровались','B ответил на приветствие'],
    imitate:['B повторил жест A','B запомнил новое движение'],
    retreat:['B отошёл в сторону','B держится на расстоянии'],
    dispute:['A и B поспорили','Доверие уменьшилось'],
    help:['B помог A','Запас передан'],
    recognize:['A и B узнали друг друга','Снова встретились на поляне'],
    wary:['B насторожился','A и B встретились снова'],
    interrupted:['Встреча прервалась','У жителей появились другие дела']
  };
  const reasons={
    fear:'B почувствовал угрозу и решил отойти',
    caution:'B пока предпочитает наблюдать издалека',
    anger:'Раздражение помешало B ответить мирно',
    scarcity:'Оба голодны, а еды на двоих не хватает',
    curiosity:'B заинтересовался и запомнил движение',
    welcome:'B ответил на жест дружелюбно',
    kindness:'Они помнят прошлую помощь',
    food:'B принёс еду, и A утолил голод',
    water:'B принёс воду, и A напился',
    memory:'Они помнят прошлую встречу',
    tension:'После ссоры B держится настороже',
    needs:'Пора поесть, попить или отдохнуть',
    busy:'Пришлось вернуться к начатому делу',
    failed:'Передать запас не удалось'
  };
  const demo={stir:'A показывает, как помешивать',leaf:'A показывает, как листать книгу',
    roll:'A показывает, как катить мяч',bounce:'A показывает, как подбросить мяч',
    spoon:'A показывает, как держать ложку',look:'A показывает, как взять сковороду',wave:'A машет рукой'};
  const learned={stir:'Теперь B знает, как помешивать',leaf:'B запомнил жест с книгой',
    roll:'B понял, как катить мяч',bounce:'B понял, как подбрасывать мяч',
    spoon:'B запомнил, как держать ложку',look:'B запомнил, как взять сковороду'};
  const focus=w=>{
    const m=w.life?.meeting;
    if(!m||w.life.origin?.joined===null)return null;
    if(m.phase!=='done')return {kind:m.phase,tick:m.since,motion:m.motion,why:m.why,pending:true};
    const e=m.recent[0];return e&&w.tick-e.tick<=7?e:null;
  };
  const isWarm=e=>e.conflict?e.warm:!['dispute','retreat','wary','interrupted'].includes(e.kind);
  const headline=e=>e.kind==='show'?demo[e.motion]:e.kind==='retreat'&&e.pending?'B отходит в сторону':labels[e.kind][0];
  const reason=e=>e.kind==='assist'?(e.why==='food'?'B хочет принести еду для A':'B хочет принести воду для A'):reasons[e.why]||labels[e.kind][1];
  function caption(w){
    const e=focus(w),b=$('focusMoment');
    if(!e){delete b.dataset.meeting;return false}
    const text=headline(e),why=reason(e);
    if(b.dataset.meeting===e.kind&&$('focusAction').textContent===text&&$('focusReason').textContent===why)return true;
    b.dataset.meeting=e.kind;b.dataset.phase=isWarm(e)?'meeting':'caution';
    $('focusAction').textContent=text;$('focusReason').textContent=why;
    $('focusIcon').textContent=e.kind==='dispute'?'!':e.kind==='wait'?'···':'A B';
    b.setAttribute('aria-label',text+'. '+why+'. Открыть историю встречи');
    return true;
  }
  function report(w,box){
    const m=w.life?.meeting;
    if(!m)return;
    function add(tag,txt,where){
      const n=document.createElement(tag);n.textContent=txt;where.append(n);return n;
    }
    const current=focus(w);
    const first=m.first||current;
    if(!first&&!m.recent.length)return;
    const area=add('section','',box);area.className='meetings';
    function row(e,header){
      const part=add('div','',area);part.className='meetingCard';part.dataset.tone=isWarm(e)?'warm':'caution';
      add('small',header+' · День '+(1+Math.floor(e.tick/120)),part);
      add('b',headline(e),part);
      add('p',reason(e),part);
      if(e.kind==='imitate')add('p',learned[e.motion],part);
    }
    if(m.first||current?.pending)row(first,'Первая встреча');
    for(const e of m.recent.filter(x=>x.tick!==m.first?.tick).slice(0,2))row(e,'Новая встреча');
    if(w.life.behavior?.recent.length)add('h3','Другие поступки',area);
  }
  // Both cues live on the existing transparent gesture canvas.
  let spots=[],seen=null;
  const reset=()=>{spots=[];seen=null};
  function hit(w,x,y){
    const e=window.GenesisParley.focus(w)||window.GenesisSupper.focus(w)||focus(w);
    return !!e&&seen===w&&spots.some(p=>Math.hypot(p.x-x,p.y-y)<19&&p.tick===e.tick);
  }
  function paint(g,w,e,actors,time,fixed){
    const point=id=>actors.find(v=>v.role===id)||w.life.population.members.find(c=>c.id===id);
    const a=point(e.reader||'A'),b=point(e.cook||'B');
    reset();if(!a||!b)return;
    seen=w;
    const t=fixed ? .4:(time%1650)/1650,beat=Math.sin(2*Math.PI*t);
    const dy=Math.min(a.y,b.y)<60?1:-1;
    const dir=a.x<=b.x?1:-1;
    const warm=isWarm(e),accent=warm?gold:coral;
    const lift=(actor,side)=>({
      x:Math.max(20,Math.min(340,actor.x+side*9)),y:Math.max(21,Math.min(259,actor.y+dy*(37+beat*1.6))),tick:e.tick
    });
    const left=lift(a,-dir),right=lift(b,dir);
    if(Math.hypot(left.x-right.x,left.y-right.y)<39){
      left.y=Math.min(259,Math.max(21,left.y+dy*30));
      if(Math.hypot(left.x-right.x,left.y-right.y)<39)left.x=right.x>180?right.x-42:right.x+42;
    }
    const line=(d,color,width=1.55)=>{g.strokeStyle=color;g.lineWidth=width;g.stroke(new Path2D(d))};
    const fill=(d,color)=>{g.fillStyle=color;g.fill(new Path2D(d))};
    const dot=(x,y,r,color)=>{g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=color;g.fill()};
    function item(i,x=0,y=0,size=.82,angle=0){
      g.save();g.translate(x,y);g.rotate(angle);window.glade.item(g,i,0,0,size);g.restore();
    }
    function sign(what,color,shift){
      switch(what){
        case 'timber':item(25,0,1,.86,beat*.2);break;
        case 'spear':
          g.scale(shift,1);g.rotate(.3*beat);
          line('M-9 10L6 -5','#ffce8b',2.5);line('M1 -3L4 0M-1 -1L2 2',coral,1.4);
          fill('M10 -10L6 -1L1 -6Z','#fffae8');break;
        case 'guard':
          g.translate(-shift*1.4*beat,0);
          fill('M-9 -6L0 -10L9 -6Q10 5 0 11Q-10 5 -9 -6',gold);
          fill('M0 -7L6 -4Q6 4 0 7Z','#9f5f3b');break;
        case 'captive':
          line('M-7 -2V-5A7 7 0 0 1 7 -5V-2',coral,2.3);
          fill('M-10 -3H10V9H-10Z',coral);dot(0,1.5,2,ink);line('M0 1V6',ink,2);break;
        case 'eye':
          fill('M-11 0Q0 -14 11 0Q0 14 -11 0',color);dot(shift*2,0,4.3,ink);dot(shift*2+1,-1,1.15,'white');break;
        case 'wave':
          g.rotate(.25*beat);
          fill('M-4 10Q-9 6 -10 -1Q-10 -4 -7 -2L-5 1L-7 -8Q-6 -11 -4 -8L-2 -2L-2 -10Q0 -13 1 -10L1 -3L3 -9Q6 -10 6 -7L5 -1L8 -5Q11 -6 10 -2L8 5Q6 11 -4 10',color);
          line('M-11 -9L-13 -6 M9 -9L11 -8',mint);break;
        case 'wait':for(let n=0;n<3;n++)dot((n-1)*7,-2*Math.sin(t*6.28-n*1.3),1.9,color);break;
        case 'stir':item(49,0,4,.76);item(48,1+5*beat,-4+1.8*Math.cos(t*6.28),.62,beat*.4);break;
        case 'leaf':item(5);line('M0 7L'+(beat*8)+' 4V-8L0 -6','#fffbce',1.7);break;
        case 'spoon':item(48,0,0,.86,beat*.5);break;
        case 'look':item(49,0,1,.86,beat*.46);break;
        case 'bounce':case 'roll':item(7,what==='roll'?6*beat:0,what==='roll'?0:5-11*Math.sin(Math.PI*t),.68,t*6.28);break;
        case 'alarm':fill('M-1 -11L-8 2H-1L-4 12L8 -3H2L6 -11Z',coral);break;
        case 'away':g.scale(shift,1);line('M-9 -6L-3 0L-9 6M0 -6L6 0L0 6',color,2.6);break;
        case 'heart':g.scale(1+beat*.07,1+beat*.07);fill('M0 9C-20 -3 -7 -14 0 -6C7 -14 20 -3 0 9Z',color);break;
        case 'water':item(1,0,beat,1);break;
        case 'apple':item(0,0,beat,1);break;
        case 'steam':case 'half':
          item('stew',0,4,.88);
          for(const dx of [-4,1,6]){
            const y=-4-Math.sin(t*6.283+dx)*1.5;
            line('M'+dx+' '+y+'q-2 -3 0 -6','#fff2c9',1.4);
          }
          break;
        case 'aid':item(e.why==='water'?1:0);break;
      }
    }
    function bubble(p,who,what,color,shift){
      spots.push(p);g.save();g.translate(p.x,p.y);
      dot((who.x-p.x)*.55,-dy*19,2.1,ink);dot((who.x-p.x)*.55,-dy*19,1.3,color);
      dot(0,2,17,'#05272977');dot(0,0,17,color);dot(0,0,15.5,ink);
      sign(what,color,shift);g.restore();
    }
    const k=e.kind;
    g.save();g.lineCap='round';g.lineJoin='round';
    if(e.conflict&&k==='duel'){
      const cx=(a.x+b.x)/2,cy=(a.y+b.y)/2;
      g.save();g.translate(cx,cy);g.rotate(beat*.3);
      for(let n=0;n<8;n++){
        g.rotate(Math.PI/4);
        line('M0 '+(10+3*beat)+'L0 '+(18+beat*4),n%2?coral:gold,2);
      }
      g.restore();
    }
    if(e.conflict&&e.pending||k==='approach'||k==='notice'||k==='assist'||e.dish&&['teach','share','show'].includes(k)){
      g.save();g.setLineDash([1,6]);g.lineDashOffset=-t*21;
      g.strokeStyle=e.conflict&&!warm?'#ffa484dc':'#fff5cfad';g.lineWidth=1.6;g.beginPath();g.moveTo(right.x,right.y);
      g.quadraticCurveTo((left.x+right.x)/2,(left.y+right.y)/2+dy*19,left.x,left.y);
      g.stroke();g.restore();
    }
    const both=e.pictures||{show:[e.motion,'eye'],wait:[e.motion,'wait'],greet:['wave','wave'],imitate:[e.motion,e.motion],
      approach:['wave','eye'],notice:['eye','eye'],dispute:['alarm','alarm'],retreat:['eye','away'],
      wary:['eye','away'],help:['heart','heart'],assist:['wait','aid'],recognize:['heart','wave']}[k];
    if(both){
      bubble(left,a,both[0],warm?mint:coral,both[0]==='away'?-dir:dir);
      bubble(right,b,both[1],accent,both[1]==='away'?dir:-dir);
      if(e.dish&&k==='share'){
        const x=(left.x+right.x)/2,y=(left.y+right.y)/2;
        for(let n=0;n<12;n++){
          const angle=n*Math.PI/6,r=29+13*t;
          g.save();g.translate(x+Math.cos(angle)*r*1.55,y+Math.sin(angle)*r);
          g.globalAlpha=.9*(1-t);g.scale(.7+.35*beat,.7+.35*beat);
          fill('M0 -5L1 -1L4 0L1 1L0 5L-1 1L-4 0L-1 -1Z',n%2?gold:mint);g.restore();
        }
      }
      if(!e.pending&&warm){
        const r=3+beat*.9;g.translate((left.x+right.x)/2,(left.y+right.y)/2);
        line('M-'+r+' 0H'+r+'M0 -'+r+'V'+r,'#fffadd',1.8);
      }
    }
    g.restore();
  }
  return {focus,caption,report,paint,reset,hit};
})();
