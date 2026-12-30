/* Genesis 28.0: station-specific experience carried by real travellers and learned in person.
 * It does not mint resources, words, routes, skills or completed work. Existing economy/outposts perform the work.
 */
(function(root){
'use strict';
const MAX_KNOWLEDGE=12,MAX_ROUTE=480,WAIT=100,REPORT_AGE=1440,OBSERVE=120;
const validId=id=>typeof id==='string'&&/^C[1-9][0-9]{0,5}$/.test(id);
const validStation=x=>x==='camp'||typeof x==='string'&&/^O[1-9][0-9]{0,5}$/.test(x);
const seasonIds=['spring','summer','autumn','winter'];
const tickOk=(n,t)=>Number.isSafeInteger(n)&&n>=0&&n<=t;
const count=x=>Number.isSafeInteger(x)&&x>=0?Math.min(1000000,x):0;
const num=(x,a,b,d=a)=>Number.isFinite(x)?Math.max(a,Math.min(b,x)):d;
const dist=(a,b)=>a&&b?Math.hypot(a.x-b.x,a.y-b.y):Infinity;
const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=15&&p.x<=345&&p.y>=15&&p.y<=265;
const statsKeys=['observations','journeys','exchanges','strategies','restGuides','failed','travelTicks'];
function report(old,tick){
 if(!old||!validStation(old.station)||!validId(old.actor)||!tickOk(old.tick,tick)||!point(old))return null;
 const r={station:old.station,actor:old.actor,tick:old.tick,x:old.x,y:old.y,season:seasonIds.includes(old.season)?old.season:null,foodObjects:count(old.foodObjects),waterObjects:count(old.waterObjects)};
 r.foodObjects=Math.min(46,r.foodObjects);r.waterObjects=Math.min(46,r.waterObjects);
 if(old.station!=='camp'&&Number.isFinite(old.condition))r.condition=num(old.condition,0,1);
 for(const k of ['spring','grove'])if(Number.isInteger(old[k])&&old[k]>=0&&old[k]<=3)r[k]=old[k];
 for(const k of ['moisture','fertility','temperature'])if(Number.isFinite(old[k]))r[k]=num(old[k],k==='temperature'?-50:0,k==='temperature'?60:2);
 return r;
}
function lesson(x,tick){
 const r=report(x?.report,tick);
 if(!r||!validId(x.teacher)||x.teacher!==r.actor||!validStation(x.destination)||r.station===x.destination||!tickOk(x.learned,tick)||x.learned<r.tick||!Number.isFinite(x.distance)||x.distance<=0||!Number.isSafeInteger(x.travelTicks)||x.travelTicks<=0)return null;
 return {report:r,teacher:x.teacher,destination:x.destination,learned:x.learned,distance:num(x.distance,0,100000),travelTicks:count(x.travelTicks),used:x.used===true};
}
function person(old,tick,id=null){
 const m={observations:{},knowledge:[],next:Math.round(num(old?.next,0,tick+MAX_ROUTE,tick+60)),strategyNext:Math.round(num(old?.strategyNext,0,tick+MAX_ROUTE)),stats:{distance:num(old?.stats?.distance,0,1000000000)}};
 for(const k of statsKeys)m.stats[k]=count(old?.stats?.[k]);
 for(const [k,x] of Object.entries(old?.observations||{}).slice(0,3)){const r=report(x,tick);if(r&&r.station===k&&(!id||r.actor===id))m.observations[k]=r}
 for(const x of (Array.isArray(old?.knowledge)?old.knowledge:[]).slice(0,MAX_KNOWLEDGE)){const l=lesson(x,tick);if(l&&l.teacher!==id&&!m.knowledge.some(k=>k.report.station===l.report.station&&k.report.tick===l.report.tick))m.knowledge.push(l)}
 const g=old?.guide;if(g&&validStation(g.station)&&g.station!=='camp'&&tickOk(g.start,tick)&&tick-g.start<=MAX_ROUTE)m.guide={station:g.station,start:g.start};
 return m;
}
function restore(old,tick,members=[]){
 const p={version:1,people:{},routes:{},stats:{distance:num(old?.stats?.distance,0,1000000000)},log:[]};
 for(const k of statsKeys)p.stats[k]=count(old?.stats?.[k]);
 for(const c of members.slice(0,10))if(validId(c.id))p.people[c.id]=person(old?.people?.[c.id],tick,c.id);
 for(const id of Object.keys(p.people)){
  const x=old?.routes?.[id],r=report(x?.report,tick);
  if(!r||r.actor!==id||!validStation(x.origin)||x.origin!==r.station||!validStation(x.destination)||x.origin===x.destination||!tickOk(x.start,tick)||x.start<r.tick||tick-x.start>MAX_ROUTE)continue;
  const arrived=tickOk(x.arrived,tick)&&x.arrived>=x.start&&tick-x.arrived<=WAIT?x.arrived:null;
  p.routes[id]={origin:x.origin,destination:x.destination,report:r,start:x.start,arrived,distance:num(x.distance,0,100000),travelTicks:count(x.travelTicks)};
 }
 for(const e of (Array.isArray(old?.log)?old.log:[]).slice(0,64)){
  if(!e||!['observe','arrive','exchange','strategy','rest-guide','failed'].includes(e.kind)||!validId(e.actor)||!tickOk(e.tick,tick))continue;
  const r={kind:e.kind,actor:e.actor,tick:e.tick};
  for(const k of ['origin','destination','station'])if(validStation(e[k]))r[k]=e[k];
  if(validId(e.receiver))r.receiver=e.receiver;
  if(['food','water'].includes(e.resource))r.resource=e.resource;
  if(Number.isFinite(e.distance))r.distance=num(e.distance,0,100000);
  if(Number.isSafeInteger(e.travelTicks))r.travelTicks=count(e.travelTicks);
  if(tickOk(e.observed,tick))r.observed=e.observed;
  p.log.push(r);
 }
 return p;
}
function stations(w,p){
 const a=[];
 if(point(w.life?.camp))a.push({id:'camp',x:w.life.camp.x,y:w.life.camp.y,active:true});
 for(const b of (p.territories?.outposts||[]).slice(0,2))if(validStation(b.id)&&point(b))a.push({id:b.id,x:b.x,y:b.y,condition:num(b.condition,0,1,0),active:b.condition>=.4});
 return a;
}
function get(w,p,id){return stations(w,p).find(x=>x.id===id)}
function here(w,p,c){return stations(w,p).filter(s=>dist(c,s)<=12).sort((a,b)=>dist(c,a)-dist(c,b))[0]||null}
function state(w,p,c){const v=p.regional;return v.people[c.id]||(v.people[c.id]=person(null,w.tick,c.id))}
const maxNeed=c=>Math.max(c.hunger,c.thirst,c.fatigue);
function inc(v,m,k,n=1){v.stats[k]=Math.min(1000000000,v.stats[k]+n);m.stats[k]=Math.min(1000000000,m.stats[k]+n)}
function log(w,p,id,kind,extra={}){
 const r=p.regional;r.log.unshift({kind,actor:id,tick:w.tick,...extra});r.log.length=Math.min(64,r.log.length);
}
function currentSeason(w){const s=root.GenesisEcology?.season?.(w.tick);return seasonIds.includes(s?.id)?s.id:null}
function observe(w,p,c){
 const station=here(w,p,c);if(!station||maxNeed(c)>62)return;
 const v=p.regional,m=state(w,p,c),old=m.observations[station.id],season=currentSeason(w);
 if(old&&w.tick-old.tick<OBSERVE&&old.season===season)return;
 const nearby=(w.objects||[]).filter(o=>dist(c,o)<=22);
 const r={station:station.id,actor:c.id,tick:w.tick,x:c.x,y:c.y,season,
  foodObjects:nearby.filter(o=>[0,20,21,22].includes(o.i)).length,waterObjects:nearby.filter(o=>[1,23].includes(o.i)).length};
 if(station.id!=='camp')r.condition=station.condition;
 for(const k of ['spring','grove']){
  const s=w.life[k];if(dist(c,s)<=32&&Number.isInteger(s?.supply)&&s.supply>=0&&s.supply<=3)r[k]=s.supply;
 }
 const env=root.GenesisEcology?.conditions?.(w,c);
 for(const k of ['moisture','fertility','temperature'])if(Number.isFinite(env?.[k]))r[k]=env[k];
 m.observations[station.id]=r;inc(v,m,'observations');log(w,p,c.id,'observe',{station:station.id});
}
function fresh(w,k){const now=currentSeason(w);return w.tick-k.learned<=REPORT_AGE&&w.tick-k.report.tick<=REPORT_AGE*2&&(!now||!k.report.season||now===k.report.season)}
function localRest(w,p,c,walk){
 const v=p.regional,m=state(w,p,c);
 if(c.fatigue<48||c.fatigue<c.hunger||c.fatigue<c.thirst){delete m.guide;return false}
 if(w.tick<m.strategyNext&&!m.guide)return false;
 if(!m.guide){
  const candidates=m.knowledge.filter(k=>fresh(w,k)&&!k.used&&k.report.station!=='camp'&&k.report.condition>=.4).map(k=>({k,s:get(w,p,k.report.station)}))
   .filter(x=>x.s&&dist(c,x.s)+10<dist(c,w.life.camp)).sort((a,b)=>dist(c,a.s)-dist(c,b.s));
  if(!candidates.length)return false;
  m.guide={station:candidates[0].s.id,start:w.tick};
 }
 const station=get(w,p,m.guide.station);if(!station||w.tick-m.guide.start>MAX_ROUTE){delete m.guide;m.strategyNext=w.tick+120;return false}
 c.goal='rest';walk(c,station);
 if(dist(c,station)<=7){
  delete m.guide;m.strategyNext=w.tick+120;
  // This is guidance only. Territory action must perform actual rest and condition wear.
  if(station.active){inc(v,m,'restGuides');log(w,p,c.id,'rest-guide',{station:station.id})}
  return false;
 }
 return true;
}
function strategy(w,p,c){
 const v=p.regional,m=state(w,p,c),e=p.community;
 if(!e?.jobs||!e?.stock||e.jobs[c.id]||maxNeed(c)>=36||w.tick<m.strategyNext)return false;
 const cap=typeof root.GenesisCivilization?.capacity==='function'?root.GenesisCivilization.capacity(p):4;
 for(const k of m.knowledge.filter(x=>!x.used&&fresh(w,x))){
  // A distant source shortage can redirect the next actual contribution to another known usable resource.
  const r=k.report;
  const absent=r.spring!==undefined&&r.spring<=1?'water':r.grove!==undefined&&r.grove<=1?'food':null;
  if(!absent)continue;
  const alt=absent==='water'?'food':'water',source=alt==='food'?w.life.grove:w.life.spring;
  if(!(source?.supply>1)||!Array.isArray(e.stock[alt])||e.stock[alt].length>=cap)continue;
  e.jobs[c.id]={kind:alt,phase:'get'};k.used=true;m.strategyNext=w.tick+300;
  inc(v,m,'strategies');log(w,p,c.id,'strategy',{origin:r.station,destination:k.destination,resource:alt,observed:r.tick});
  return true; // assignment only; caller returns false so actual economy executes collection
 }
 return false;
}
function abandon(w,p,c,reason=true){
 const v=p.regional,m=state(w,p,c),r=v.routes[c.id];
 if(reason&&r){inc(v,m,'failed');log(w,p,c.id,'failed',{origin:r.origin,destination:r.destination,distance:r.distance,travelTicks:r.travelTicks})}
 delete v.routes[c.id];m.next=w.tick+180;
}
function route(w,p,c,r,walk){
 const v=p.regional,m=state(w,p,c),destination=get(w,p,r.destination);
 if(!destination||w.tick-r.start>MAX_ROUTE||r.arrived!==null&&w.tick-r.arrived>WAIT){abandon(w,p,c);return false}
 c.goal='explore';
 const before={x:c.x,y:c.y};walk(c,destination);const d=dist(before,c);
 if(Number.isFinite(d)&&d>0){r.distance+=d;r.travelTicks++;inc(v,m,'distance',d);inc(v,m,'travelTicks');c.fatigue=Math.min(100,c.fatigue+d*.014)}
 if(dist(c,destination)>7)return true;
 if(r.arrived===null){r.arrived=w.tick;inc(v,m,'journeys');log(w,p,c.id,'arrive',{origin:r.origin,destination:r.destination,distance:r.distance,travelTicks:r.travelTicks,observed:r.report.tick})}
 // The report was carried from a different actual contact point; there must be a real travelled route.
 if(r.distance<=0||r.travelTicks<=0){abandon(w,p,c);return false}
 const listener=p.members.find(b=>b.id!==c.id&&dist(b,c)<=14&&dist(b,destination)<=14&&maxNeed(b)<=62&&
  !state(w,p,b).knowledge.some(k=>k.report.station===r.origin&&k.report.tick>=r.report.tick));
 if(!listener){
  // An unattended outpost can be surveyed. Carry that new observation home on
  // a separate real journey, without granting credit for the missed meeting.
  const freshReport=m.observations[destination.id];
  if(p.lifeplans&&r.origin==='camp'&&destination.id!=='camp'&&w.tick-r.arrived>=24&&
     freshReport&&freshReport.tick>=r.arrived&&maxNeed(c)<32&&
     !Object.values(v.routes).some(x=>x.origin===destination.id&&x.destination==='camp')){
    abandon(w,p,c);
    v.routes[c.id]={origin:destination.id,destination:'camp',report:{...freshReport},start:w.tick,arrived:null,distance:0,travelTicks:0};
  }
  return true;
 }
 const other=state(w,p,listener);
 const learned={report:{...r.report},teacher:c.id,destination:r.destination,learned:w.tick,distance:r.distance,travelTicks:r.travelTicks,used:false};
 other.knowledge=other.knowledge.filter(k=>k.report.station!==r.origin);
 other.knowledge.unshift(learned);other.knowledge.length=Math.min(MAX_KNOWLEDGE,other.knowledge.length);
 inc(v,m,'exchanges');other.stats.exchanges++;
 log(w,p,c.id,'exchange',{origin:r.origin,destination:r.destination,receiver:listener.id,distance:r.distance,travelTicks:r.travelTicks,observed:r.report.tick});
 abandon(w,p,c,false);return true;
}
// Only a nearby resident who still lacks the carried report may approach.
function canDepart(w,p,c){
 const origin=here(w,p,c),v=p.regional;
 if(!origin||w.tick<(v.people[c.id]?.next||0)||w.tick-c.born<360||p.members.length<2)return false;
 const last=v.log.find(e=>e.actor===c.id&&['failed','exchange'].includes(e.kind));
 if(last&&w.tick-last.tick<360)return false;
 return origin.id!=='camp'||!v.log.some(e=>e.origin==='camp'&&w.tick-e.tick<480);
}
function meet(w,p,c,walk){
 const v=p.regional;
 if(!v||maxNeed(c)>=34||c.health<65||v.routes[c.id]||p.community?.jobs?.[c.id])return false;
 for(const [id,r] of Object.entries(v.routes)){
  const visitor=p.members.find(a=>a.id===id);
  if(!visitor||visitor===c||r.arrived===null||w.tick-r.arrived>WAIT||dist(c,visitor)>48)continue;
  const post=get(w,p,r.destination);
  if(!post||dist(visitor,post)>7||state(w,p,c).knowledge.some(k=>k.report.station===r.origin&&k.report.tick>=r.report.tick))continue;
  c.goal='explore';
  if(dist(c,post)>7)walk(c,post);
  return true;
 }
 return false;
}
function action(w,p,c,walk){
 const v=p.regional;if(!v||!validId(c.id)||typeof walk!=='function')return false;
 const m=state(w,p,c);observe(w,p,c);
 if(maxNeed(c)>=38)return localRest(w,p,c,walk);
 if(p.community?.jobs?.[c.id]||c.health<65)return false;
 const r=v.routes[c.id];if(r)return route(w,p,c,r,walk);
 if(strategy(w,p,c))return false;
 if(w.tick<m.next||w.tick-c.born<360||maxNeed(c)>=34)return false;
 const origin=here(w,p,c),report=origin&&m.observations[origin.id];
 const task=root.GenesisLifePlans?.metric(p,c.id);
 if(task==='inspection'){
  const own=p.territories?.outposts.find(o=>o.creator===c.id&&o.built>=p.lifeplans.people[c.id].plan.started&&(!m.observations[o.id]||m.observations[o.id].tick<=o.built));
  if(own){c.goal='explore';walk(c,own);return true}
 }
 if(!origin&&(task==='regionalVisits'||task==='regionalLessons')){
  const station=stations(w,p).filter(s=>s.active).sort((a,b)=>dist(c,a)-dist(c,b))[0];
  if(station){c.goal='explore';walk(c,station);return true}
 }
 if(!report||w.tick-report.tick>OBSERVE*2){m.next=w.tick+60;return false}
 const destinations=stations(w,p).filter(s=>s.id!==origin.id&&s.active&&dist(s,origin)>=30&&!Object.values(v.routes).some(x=>x.origin===origin.id&&x.destination===s.id));
 if(!destinations.length){m.next=w.tick+60;return false}
 // Prefer a destination where a listener is currently present, but still require actual arrival and contact.
 destinations.sort((a,b)=>Number(p.members.some(c=>dist(c,b)<=14))-Number(p.members.some(c=>dist(c,a)<=14))||dist(c,a)-dist(c,b));
 const j=v.routes[c.id]={origin:origin.id,destination:destinations[0].id,report:{...report},start:w.tick,arrived:null,distance:0,travelTicks:0};
 return route(w,p,c,j,walk);
}
function after(w,p){
 const v=p.regional;if(!v)return;
 const live=new Set(p.members.map(c=>c.id));
 for(const id of Object.keys(v.people))if(!live.has(id))delete v.people[id];
 for(const [id,r] of Object.entries(v.routes)){
  const c=p.members.find(c=>c.id===id);
  if(!c){delete v.routes[id];v.stats.failed++;continue}
  if(w.tick-r.start>MAX_ROUTE||r.arrived!==null&&w.tick-r.arrived>WAIT)abandon(w,p,c);
 }
 if(w.tick%12===0)for(const c of p.members)observe(w,p,c);
}
function status(w,p){const v=p.regional;if(!v)return null;return {stations:stations(w,p),stats:v.stats,routes:Object.entries(v.routes).map(([actor,r])=>({actor,...r})),people:Object.fromEntries(Object.entries(v.people).map(([id,m])=>[id,{observations:Object.values(m.observations),knowledge:m.knowledge,stats:m.stats}]))}}
const api={restore,action,after,status,stations,meet,canDepart};root.GenesisRegionalCulture=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
