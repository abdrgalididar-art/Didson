/* Genesis 10.0: autonomous civic decisions, material construction and upkeep. */
(function(root){
'use strict';
const kinds=['store','water','grove'], cost={store:[25,30],water:[3,25],grove:[25,30]}, labels={store:'Общественный склад',water:'Водосборник',grove:'Уход за рощей'};
const valid=id=>id==='A'||id==='B'||typeof id==='string'&&/^C[1-9][0-9]{0,5}$/.test(id);
const finite=(v,lo,hi,d=lo)=>Number.isFinite(v)?Math.max(lo,Math.min(hi,v)):d;
const integer=v=>Number.isSafeInteger(v)&&v>=0?Math.min(v,1000000):0;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const condition=(p,k)=>p?.civic?.buildings?.find(b=>b.kind===k)?.condition||0;
function capacity(p){return condition(p,'store')>=.4?6:4}
function restore(old,tick,members=[]){
  const c={built:integer(old?.built),maintained:integer(old?.maintained),next:Math.round(finite(old?.next,0,tick+180,tick+120)),buildings:[],active:null,log:[]};
  for(const b of (Array.isArray(old?.buildings)?old.buildings.slice(0,3):[])){
    if(!b||!kinds.includes(b.kind)||c.buildings.some(x=>x.kind===b.kind)||!Number.isSafeInteger(b.tick)||b.tick<0||b.tick>tick)continue;
    c.buildings.push({kind:b.kind,tick:b.tick,condition:finite(b.condition,0,1,1),x:finite(b.x,15,345),y:finite(b.y,15,265)});
  }
  c.built=c.buildings.length;
  const a=old?.active;
  if(a&&kinds.includes(a.kind)&&!c.buildings.some(b=>b.kind===a.kind)&&Number.isSafeInteger(a.start)&&a.start>=0&&a.start<=tick&&tick-a.start<=720&&Array.isArray(a.ids)&&a.ids.length===2&&new Set(a.ids).size===2&&a.ids.every(i=>Number.isSafeInteger(i)&&i>0)){
    const known=new Set(['A','B',...members.filter(m=>tick-m.born>=360).map(m=>m.id)]);
    const people=list=>[...new Set((Array.isArray(list)?list:[]).filter(id=>valid(id)&&known.has(id)))];
    const votes=people(a.votes), contributors=people(a.contributors).filter(id=>votes.includes(id));
    const possible=Math.floor(tick/12)-Math.floor(a.start/12);
    const work=votes.length>=2&&contributors.length?Math.min(8,integer(a.work),possible):0;
    c.active={kind:a.kind,start:a.start,ids:a.ids.slice(),votes,work,contributors:contributors.slice(0,work)};
  }
  for(const e of (Array.isArray(old?.log)?old.log.slice(0,48):[]))if(e&&['propose','build','repair','cancel'].includes(e.kind)&&kinds.includes(e.site)&&Number.isSafeInteger(e.tick)&&e.tick>=0&&e.tick<=tick)c.log.push({kind:e.kind,site:e.site,tick:e.tick});
  return c;
}
function record(c,kind,site,tick){c.log.unshift({kind,site,tick});c.log.length=Math.min(48,c.log.length)}
function workers(w,p){
  return [{id:'A',a:w},{id:'B',a:w.peer},...p.members.filter(a=>w.tick-a.born>=360).map(a=>({id:a.id,a}))].filter(({a})=>Math.max(a.hunger,a.thirst,a.fatigue)<48&&(a.health??100)>70&&dist(a,w.life.camp)<=24);
}
function material(w,i,used){
  return w.objects.find(o=>o.i===i&&Number.isInteger(o.uid)&&!used.has(o.uid)&&dist(o,w.life.camp)<28);
}
function validProject(w,a,blocked){
  return a.ids.every((uid,i)=>{
    const o=w.objects.find(x=>x.uid===uid);
    return o&&o.i===cost[a.kind][i]&&!blocked.has(uid)&&dist(o,w.life.camp)<=28;
  });
}
function tick(w,p){
  const c=p.civic,v=w.life,e=p.community;if(!c||!e)return;
  const people=workers(w,p);
  // Actual infrastructure effects decay unless inhabitants maintain them.
  if(w.tick%240===0)for(const b of c.buildings)b.condition=Math.max(0,b.condition-.08);
  if(w.tick%120===0){
    if(condition(p,'water')>=.4)v.spring.next=Math.min(v.spring.next,w.tick+8);
    if(condition(p,'grove')>=.4)v.grove.next=Math.min(v.grove.next,w.tick+8);
  }
  if(w.tick%24===0){
    const b=c.buildings.find(x=>x.condition<.75),who=people[0];
    if(b&&who){who.a.fatigue=Math.min(100,who.a.fatigue+3);b.condition=Math.min(1,b.condition+.2);c.maintained++;record(c,'repair',b.kind,w.tick)}
  }
  const blocked=new Set((w.craftTools||[]).flatMap(x=>x.ids));
  for(const tool of v.technology?.tools||[])for(const uid of tool.ids)blocked.add(uid);
  for(const uid of v.technology?.job?.ids||[])blocked.add(uid);
  for(const r of Object.values(v.materialRoutes||{}))if(r.uid)blocked.add(r.uid);
  for(const uid of root.GenesisMaterials?.reserved(v.materials)||[])blocked.add(uid);
  for(const r of Object.values(v.workshopRoutes||{}))if(r.uid)blocked.add(r.uid);
  for(const uid of root.GenesisWorkshopEvolution?.reserved(v.workshopEvolution)||[])blocked.add(uid);
  for(const uid of root.GenesisTerritories?.reserved(p)||[])blocked.add(uid);
  for(const uid of root.GenesisLogistics?.reserved(v.logistics)||[])blocked.add(uid);
  for(const r of Object.values(v.chainRoutes||{}))for(const i of r.ids||[])blocked.add(i);
  for(const uid of root.GenesisChains?.reserved(v.chains)||[])blocked.add(uid);
  for(const k of [v.active?.left,v.active?.right])if(Number.isInteger(k))blocked.add(k);
  for(const j of Object.values(v.production?.jobs||{}))if(Number.isInteger(j?.uid))blocked.add(j.uid);
  if(c.active){
    const a=c.active;
    if(w.tick-a.start>720||!validProject(w,a,blocked)){
      record(c,'cancel',a.kind,w.tick);c.active=null;c.next=w.tick+120;return;
    }
    if(w.tick%12!==0)return;
    // Residents opt in only while rested and present; refusal/absence never incurs a cost.
    for(const x of people)if(!a.votes.includes(x.id))a.votes.push(x.id);
    if(a.votes.length<2)return;
    const participant=people.find(x=>a.votes.includes(x.id)&&!a.contributors.includes(x.id))||people.find(x=>a.votes.includes(x.id));
    if(!participant)return;
    participant.a.fatigue=Math.min(100,participant.a.fatigue+3);a.work=Math.min(8,a.work+1);if(!a.contributors.includes(participant.id))a.contributors.push(participant.id);
    if(a.work<8||a.contributors.length<2)return;
    // Consume actual components once, after collective work; gift objects or sample stocks are not fabricated.
    const components=w.objects.filter(o=>a.ids.includes(o.uid));const ordered=a.ids.map(uid=>components.find(o=>o.uid===uid));
    for(const component of ordered)root.GenesisProvenance?.consume(w,component,participant.id,'building');
    w.objects=w.objects.filter(o=>!a.ids.includes(o.uid));
    for(const id of ['A','B'])v.seen[id]=v.seen[id].filter(uid=>!a.ids.includes(uid));
    const i=kinds.indexOf(a.kind);c.buildings.push({kind:a.kind,tick:w.tick,condition:1,x:Math.max(15,Math.min(345,v.camp.x+24+i*12)),y:Math.max(15,Math.min(265,v.camp.y-16))});
    root.GenesisProvenance?.build(w,c.buildings.at(-1),ordered,participant.id);
    for(const id of a.contributors)root.GenesisVocations?.record(w,p,id,'building');
    c.built++;record(c,'build',a.kind,w.tick);c.active=null;c.next=w.tick+240;return;
  }
  if(w.tick<c.next||p.members.length<2||e.stored<6||people.length<1)return;
  const priorities=e.stock.water.length<e.stock.food.length?['water','store','grove']:['store','grove','water'];
  for(const kind of priorities){
    if(c.buildings.some(b=>b.kind===kind))continue;
    const reserved=new Set(blocked),parts=[];
    for(const i of cost[kind]){const o=material(w,i,reserved);if(!o)break;parts.push(o.uid);reserved.add(o.uid)}
    if(parts.length!==2)continue;
    c.active={kind,start:w.tick,ids:parts,votes:[],work:0,contributors:[]};record(c,'propose',kind,w.tick);return;
  }
  c.next=w.tick+96;
}
const api={restore,tick,capacity,labels,validProject};root.GenesisCivilization=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
