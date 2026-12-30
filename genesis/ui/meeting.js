/* Genesis 35. A first meeting belongs to the two founders. Ordinary contacts
 * and actual handovers remain the authority for social history and groups. */
(function(root){
'use strict';
const phases=['notice','approach','show','wait','retreat','assist','done'];
const motions=['stir','leaf','roll','bounce','spoon','look','wave'];
const replies=['imitate','greet','retreat','dispute','help','recognize','wary','interrupted'];
const causes=['fear','caution','anger','scarcity','curiosity','welcome','kindness','food','water','memory','tension','needs','busy','failed'];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const pair=w=>(w.life.origin||w.life.community)?.pairs?.['A.B'];
const valid=(n,t)=>Number.isSafeInteger(n)&&n>=0&&n<=t;
const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
const receipt=new WeakMap();
function clean(e,tick){
  if(!e||!valid(e.tick,tick)||!replies.includes(e.kind)||!causes.includes(e.why)||!motions.includes(e.motion))return null;
  if(e.kind==='imitate'&&e.motion==='wave')return null;
  return {kind:e.kind,why:e.why,motion:e.motion,tick:e.tick,from:e.from==='A'?'A':'B'};
}
function restore(old,tick,social){
  const previous=social?.pairs?.['A.B'];
  const state={phase:'done',start:null,since:null,motion:'wave',known:!!previous?.encounters,
    first:null,recent:[],lastNear:previous?.lastNear??null,lastSeen:null,returnAt:null,learned:null};
  if(!old||social?.joined==null)return state;
  const validTime=t=>valid(t,tick)&&t>=social.joined;
  state.recent=(Array.isArray(old.recent)?old.recent:[]).slice(0,12).map(x=>clean(x,tick))
    .filter((e,i,list)=>e&&validTime(e.tick)&&!list.slice(0,i).some(p=>p?.tick===e.tick&&p.kind===e.kind)).sort((a,b)=>b.tick-a.tick);
  const first=clean(old.first,tick);
  if(first&&validTime(first.tick))state.first=first;
  if(validTime(old.lastSeen))state.lastSeen=old.lastSeen;
  if(validTime(old.lastNear))state.lastNear=old.lastNear;
  if(validTime(old.returnAt)&&tick-old.returnAt<3&&previous?.nearSince===old.returnAt)state.returnAt=old.returnAt;
  state.known=state.known||state.lastSeen!==null;
  if(state.first?.kind==='imitate')state.learned=state.first.motion;
  // Only an unfinished origin arrival can resume. Settled worlds never replay it.
  if(!state.first&&old.start===social.joined&&validTime(old.since)&&tick-old.start<=100&&
    phases.includes(old.phase)&&old.phase!=='done'&&motions.includes(old.motion)){
    state.phase=old.phase;state.start=old.start;state.since=old.since;state.motion=old.motion;
    if(state.phase==='retreat')state.why=old.why==='fear'?'fear':'caution';
    if(state.phase==='assist')state.why=old.why==='water'?'water':'food';
  }
  return state;
}
function begin(w){
  const s=w.life.origin;
  if(!s||w.tick!==s.joined||w.life.meeting?.first||w.life.meeting?.start!=null)return;
  const m=w.life.meeting=restore(null,w.tick,s);
  m.start=m.since=w.tick;m.phase='notice';
}
function phase(w,name){
  const m=w.life.meeting;m.phase=name;m.since=w.tick;
}
function record(w,kind,why,first=false,from='B'){
  const m=w.life.meeting;
  const e={kind,why,motion:first?m.motion:'wave',tick:w.tick,from};
  if(first){
    m.first=e;m.phase='done';m.start=m.since=null;m.motion='wave';delete m.why;
  }
  m.recent.unshift(e);m.recent.length=Math.min(12,m.recent.length);
  return e;
}
function impression(w){
  const b=w.peer,r=pair(w),e=b.emotions,t=b.temperament;
  const trust=Math.min(w.trust,b.trust);
  const history=(r?.help||0)+b.relationship.received;
  const threat=(r?.conflicts||0)+b.relationship.conflicts;
  const wary=!!(r?.lastConflict!=null&&w.tick-r.lastConflict<=240);
  const kindness=history>0&&history>=threat&&!wary;
  const pressure=(e.fear*.014+e.frustration*.003)+(wary ? .32 : 0)-clamp(trust,-20,30)*.009;
  const curiosity=(b.traits.curiosity-1)*.9+(t.sociability-1)*.66+(t.risk-1)*.28-
    (b.traits.caution-1)*.86+e.pleasure*.006+e.attachment*.004-pressure+(kindness ? .32 : 0);
  return {curiosity,kindness,wary,pressure,trust};
}
function choose(w,motion){
  const b=w.peer,e=b.emotions;
  const {curiosity,kindness,wary,pressure,trust}=impression(w);
  const stock=w.objects.filter(o=>[0,20,21,22].includes(o.i)&&!root.GenesisFood?.reserved(w,o)).length;
  const scarce=Math.min(w.hunger,b.hunger)>=52&&stock<2;
  const shortage=!stock&&Math.min(w.hunger,b.hunger)>=30&&Math.max(w.hunger,b.hunger)>=45;
  const anger=e.frustration*.01+(b.temperament.risk-b.traits.caution)*.55+(wary ? .24 : 0)-(kindness ? .28 : 0);
  if(e.fear>=40||trust< -12&&anger<.55)return ['retreat','fear'];
  if(shortage&&anger>.16&&b.temperament.sociability<.94)return ['dispute','scarcity'];
  if((scarce&&anger>.03)||anger>=.56&&e.frustration>=25)return ['dispute',scarce?'scarcity':'anger'];
  if(curiosity<-.25||pressure>.48)return ['retreat',wary||e.fear>=20?'fear':'caution'];
  if(motion!=='wave'&&curiosity>=.04)return ['imitate',kindness?'kindness':'curiosity'];
  return ['greet',kindness?'kindness':'welcome'];
}
function walk(a,b,speed,away=false){
  const d=dist(a,b),n=away?-speed:Math.min(speed,Math.max(0,d-21));
  const dx=d?(b.x-a.x)/d:1,dy=d?(b.y-a.y)/d:0;
  const x=clamp(a.x+n*dx,17,343),y=clamp(a.y+n*dy,18,261);
  if(away&&Math.hypot(x-a.x,y-a.y)<1){
    // Sidestep at the edge of the meadow.
    if(Math.abs(dx)>.65)a.y+=a.y>140?-speed:speed;
    else a.x+=a.x>180?-speed:speed;
  }else{a.x=x;a.y=y}
}
function committed(w){
  const v=w.life;
  return w.town.active||w.aid.active||w.projects.active||w.norms.active||w.speech.journey||v.active||
    ['A','B'].some(id=>v.haul[id]||v.foodSystem?.jobs[id]||v.production?.jobs[id]||v.materialRoutes?.[id]||
     v.chains?.jobs[id]||v.logistics?.jobs[id]||v.technology?.job?.actor===id);
}
function positive(w,lesson){
  const a=w,b=w.peer;
  for(const person of [a,b]){
    person.trust=clamp(person.trust+(lesson?4:2),-100,100);
    root.affect(person,'pleasure',lesson?5:3);root.relationshipEvent(person,w.tick,'contact');
    root.rememberEpisode(person,w.tick,'social',lesson?'B повторил жест A':'A и B обменялись приветствием');
  }
}
function respond(w,kind,why){
  const m=w.life.meeting;
  if(kind==='retreat'){m.why=why;phase(w,'retreat');return}
  if(kind==='dispute'){
    for(const person of [w,w.peer]){
      person.trust=clamp(person.trust-5,-100,100);person.relationship.conflicts++;
      root.relationshipEvent(person,w.tick,'conflict');root.affect(person,'frustration',6);
      root.rememberEpisode(person,w.tick,'social',why==='scarcity'?'Поспорили из-за еды':'Поспорили при знакомстве');
    }
  }else{
    if(kind==='imitate'){
      m.learned=m.motion;receipt.set(w,w.tick);
    }
    positive(w,kind==='imitate');
  }
  w.socialAt=w.tick;record(w,kind,why,true);
}
// This replaces only the founders' current actions. Needs, populations,
// ecology, history and the regular contact counter keep advancing.
function turn(w){
  const m=w.life?.meeting;
  if(!m||m.phase==='done'||m.phase==='assist'||!w.life.origin||w.life.origin.joined===null)return false;
  const a=w,b=w.peer,elapsed=w.tick-m.since,d=dist(a,b);
  if(w.tick-m.start>90||[a,b].some(p=>Math.max(p.hunger,p.thirst,p.fatigue)>=68)){
    record(w,'interrupted','needs',true);return false;
  }
  if(committed(w)){record(w,'interrupted','busy',true);return false}
  if(m.phase==='notice'){
    if(elapsed>=4)phase(w,'approach');
  }else if(m.phase==='approach'){
    if(d<=85&&d>19&&impression(w).curiosity>=-.1){
      for(const item of a.thirst>a.hunger?['water','food']:['food','water']){
        if(root.requestAid(w,'A',item)){m.why=item;phase(w,'assist');return false}
      }
    }
    if(d>24){
      walk(b,a,5);
      if(d>38)walk(a,b,3.6);
    }else{
      const last=w.life.behavior?.recent.find(e=>e.actor==='A'&&motions.includes(e.kind)&&w.tick-e.tick<=180);
      m.motion=last?.kind||'wave';phase(w,'show');
    }
  }else if(m.phase==='retreat'){
    if(elapsed<=7)walk(b,a,4.5,true);
    if(elapsed>=7){
      root.affect(b,'fear',-2);
      root.rememberEpisode(b,w.tick,'social','Отошёл от A и сохранил дистанцию');
      w.socialAt=w.tick;record(w,'retreat',m.why,true);
    }
  }else if(d>24){
    phase(w,'approach');m.motion='wave';
  }else if(m.phase==='show'){
    if(elapsed>=4)phase(w,'wait');
  }else if(m.phase==='wait'&&elapsed>=3){
    respond(w,...choose(w,m.motion));
  }
  return true;
}
function after(w){
  const m=w.life?.meeting;if(!m||!w.peer)return;
  const r=pair(w),near=dist(w,w.peer)<=24;
  if(m.phase==='assist'){
    const aid=w.aid.history.find(x=>x.tick===w.tick&&x.caller==='A'&&x.start===m.since);
    if(aid?.result==='served'&&aid.before>aid.after){
      record(w,'help',m.why,true);m.lastSeen=w.tick;m.known=true;
    }else if(!w.aid.active||w.aid.active.start!==m.since){
      record(w,'interrupted','failed',true);
    }
  }
  if(!near){m.returnAt=null;return}
  // A reunion requires a real absence followed by the third close tick.
  if(r?.dwell===1&&m.lastNear!==null&&w.tick-m.lastNear>=120)m.returnAt=w.tick;
  if(r?.dwell===3){
    if(m.known&&m.returnAt===w.tick-2&&m.phase==='done'&&(!m.recent.length||w.tick-m.recent[0].tick>=360)){
      const t=impression(w);
      if(t.wary||t.trust<0||t.pressure>.48)record(w,'wary','tension');
      else record(w,'recognize',t.kindness?'kindness':'memory');
    }
    m.known=true;m.lastSeen=w.tick;m.returnAt=null;
  }
  m.lastNear=w.tick;
}
// Only an idle neighbour may make this short response. A recent quarrel can
// make B step back. Gratitude can bring B a little closer on the next visit.
function reply(w,b){
  const m=w.life?.meeting,e=m?.recent[0];
  if(!e||b!==w.peer||w.tick-e.tick>5||w.tick<=e.tick||dist(w,b)>50)return false;
  if(e.kind==='wary'){walk(b,w,3,true);return true}
  if(e.kind==='recognize'&&e.why==='kindness'&&dist(w,b)>22){walk(b,w,3);return true}
  return false;
}
const api={restore,begin,turn,after,choose,reply,taught:w=>receipt.get(w)===w.tick};
root.GenesisMeeting=api;
})(globalThis);
