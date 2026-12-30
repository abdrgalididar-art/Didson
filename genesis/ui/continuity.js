// Daily observations use existing counters. Reading the journal never advances
// the simulation, reserves resources or credits anyone with a completed job.
(function(root){
'use strict';
const DAY=120,HISTORY=101,LIMIT=48,MAX=1000000;
const measures=['born','died','fruit','bread','cooked','completed','trades','trips','lessons','used','moved'];
const valid=(n,max=MAX)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
const safe=n=>valid(n)?n:0;
const reasons=['no-progress','timeout','needs','unavailable'];
const allowed=(o,k)=>typeof k==='string'&&!!o&&Object.hasOwn(o,k);
const stock=(v,p,kind)=>(v.stock?.[kind]?.length||0)+(p.community?.stock?.[kind]?.length||0);
function point(w){
 const v=w.life,p=v.population||{},h=v.continuity;
 return {tick:w.tick,people:(v.origin?.joined===null?1:2)+(p.members?.length||0),
   food:stock(v,p,'food'),water:stock(v,p,'water'),born:safe(p.births),died:safe(p.deaths),
   fruit:safe(v.foodSystem?.stats.harvest),bread:safe(v.chains?.baked),cooked:safe(v.foodSystem?.stats.cook),
   completed:safe(p.lifeplans?.stats.completed),trades:safe(p.exchange?.trades),trips:safe(p.regional?.stats.journeys),
   lessons:h.lessons,used:h.used,moved:safe(v.logistics?.delivered)};
}
function clean(e,t,serial){
 if(!valid(e?.tick,t)||!['retry','abandon','resume'].includes(e.kind)||typeof e.actor!=='string'||
    !/^C[1-9][0-9]{0,5}$/.test(e.actor)||+e.actor.slice(1)>serial||!allowed(root.GenesisLifePlans?.goals,e.goal)||
    !valid(e.stage,root.GenesisLifePlans.goals[e.goal].stages.length-1)||!valid(e.since,e.tick))return null;
 if(e.kind!=='resume'&&!reasons.includes(e.reason))return null;
 return {tick:e.tick,kind:e.kind,actor:e.actor,goal:e.goal,stage:e.stage,since:e.since,
   reason:e.kind==='resume'?null:e.reason,wait:e.kind!=='resume'&&allowed(root.GenesisLifePlans.waits,e.wait)?e.wait:null};
}
function restore(w,old){
 const t=w.tick,h=w.life.continuity={since:t,lessons:0,used:0,days:[],events:[]};
 if(valid(old?.since,t)&&valid(old.lessons)&&valid(old.used)&&Array.isArray(old.days)){
  h.since=old.since;h.lessons=old.lessons;h.used=old.used;
  let right=point(w);
  for(const d of old.days.slice(-HISTORY).reverse()){
   if(!valid(d?.tick,t)||d.tick<h.since||d.tick!==h.since&&d.tick%DAY||d.tick<=t-HISTORY*DAY||
     (h.days.length&&d.tick>=right.tick)||!valid(d.people,12)||!d.people||!valid(d.food,32)||!valid(d.water,32)||
     measures.some(k=>!valid(d[k],right[k])))continue;
   const item={tick:d.tick,people:d.people,food:d.food,water:d.water};
   for(const k of measures)item[k]=d[k];
   h.days.unshift(item);right=item;
  }
  for(const e of (Array.isArray(old.events)?old.events:[]).slice(0,LIMIT)){
   const r=clean(e,t,w.life.population?.serial||0);
   if(r&&r.tick>=h.since&&r.tick<=(h.events.at(-1)?.tick??t))h.events.push(r);
  }
 }
 if(!h.days.length){h.since=t;h.days.push(point(w))}
}
function lesson(w,applied){
 const h=w.life?.continuity;if(!h)return;
 const k=applied?'used':'lessons';h[k]=Math.min(MAX,h[k]+1);
}
function plan(w,e,pl){
 const h=w.life?.continuity;if(!h||!e)return;
 const done=e.kind==='stage'&&pl.retries>0;
 if(!done&&e.kind!=='retry'&&e.kind!=='abandon')return;
 const row=clean({...e,kind:done?'resume':e.kind,since:pl.since,wait:pl.blocked},w.tick,w.life.population.serial);
 if(row){h.events.unshift(row);h.events.length=Math.min(LIMIT,h.events.length)}
}
function after(w){
 const h=w.life?.continuity;if(!h||w.tick%DAY||h.days.at(-1)?.tick>=w.tick)return;
 h.days.push(point(w));if(h.days.length>HISTORY)h.days.shift();
}
function report(w,range=10){
 const h=w.life?.continuity;if(!h)return null;
 const now=point(w),start=Math.max(h.since,w.tick-DAY*([10,30,100].includes(range)?range:10));
 const days=h.days.filter(x=>x.tick>=start&&x.tick<w.tick).map(x=>({...x}));days.push(now);
 const first=days[0],totals=Object.fromEntries(measures.map(k=>[k,Math.max(0,now[k]-first[k])]));
 const waits=[];
 for(const c of w.life.population?.members||[]){
  const p=w.life.population.lifeplans?.people[c.id]?.plan;
  if(!p||w.tick-p.lastProgress<2*DAY)continue;
  waits.push({actor:c.id,goal:p.kind,stage:p.stage,since:p.lastProgress,wait:p.blocked,tick:w.tick,kind:'open'});
 }
 waits.sort((a,b)=>a.since-b.since);
 return {since:h.since,now,first,totals,days,waits,events:h.events.filter(e=>e.tick>=first.tick).map(e=>({...e}))};
}
root.GenesisContinuity={restore,lesson,plan,after,report};
})(globalThis);
