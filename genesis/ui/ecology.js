/* Genesis 21.0 — deterministic seasons, finite renewable sources and local orchard ecology.
 * Source stock is not a physical inventory: extracting an apple/water still requires existing Food actions.
 * No gift is removed and no physical object created by this module.
 */
(function(root){
'use strict';
const PERIOD=1440,CAP=3;
const SEASONS=[
 {id:'spring',label:'Весна',temp:17,moisture:1.10,fertility:1.05,water:0.88,fruit:0.92,growth:1.08},
 {id:'summer',label:'Лето',temp:28,moisture:.84,fertility:1.00,water:1.15,fruit:1.10,growth:1.08},
 {id:'autumn',label:'Осень',temp:14,moisture:1.12,fertility:1.08,water:.96,fruit:.90,growth:1.00},
 {id:'winter',label:'Зима',temp:5,moisture:.92,fertility:.95,water:1.12,fruit:1.14,growth:.86},
];
const keys=new Set(SEASONS.map(s=>s.id));
const BASE={spring:46,grove:68};
const num=(v,lo,hi,d=lo)=>Number.isFinite(v)?Math.max(lo,Math.min(hi,v)):d;
const count=x=>Number.isSafeInteger(x)&&x>=0?Math.min(1000000,x):0;
const validTick=(n,t)=>Number.isSafeInteger(n)&&n>=0&&n<=t;
const dist=(a,b)=>a&&b&&[a.x,a.y,b.x,b.y].every(Number.isFinite)?Math.hypot(a.x-b.x,a.y-b.y):Infinity;
function season(tick){
 const k=Math.floor(Math.max(0,Number.isFinite(tick)?tick:0)/PERIOD);
 return SEASONS[k%SEASONS.length];
}
function restore(old,tick){
 const f={version:1,since:validTick(old?.since,tick)?old.since:tick,lastSeason:keys.has(old?.lastSeason)?old.lastSeason:season(tick).id,
  growth:{},stats:{spring:count(old?.stats?.spring),grove:count(old?.stats?.grove),cycles:count(old?.stats?.cycles),transitions:count(old?.stats?.transitions)},log:[]};
 for(const [id,g] of Object.entries(old?.growth||{}).slice(0,4)){
  if(!/^[1-9][0-9]{0,9}$/.test(id)||!g||!validTick(g.watered,tick)||!validTick(g.last,tick)||g.last<g.watered||!Number.isFinite(g.progress)||g.progress<0)continue;
  f.growth[id]={watered:g.watered,last:g.last,progress:num(g.progress,0,1440),credited:g.credited===true};
 }
 for(const e of (Array.isArray(old?.log)?old.log:[]).slice(0,24)){
  if(e&&validTick(e.tick,tick)&&keys.has(e.from)&&keys.has(e.to)&&e.from!==e.to)f.log.push({tick:e.tick,from:e.from,to:e.to});
 }
 return f;
}
function interval(w,k,tick=w.tick,stock=null){
 const base=BASE[k];if(!base)return null;
 const s=season(tick),factor=k==='spring'?s.water:s.fruit;
 // Moderate variation only. When reserve is at its protected floor or below,
 // recovery cannot be slower than the old-world baseline; no sudden stock evaporation.
 const supply=num(stock===null?w.life?.[k]?.supply:stock,0,CAP);
 return Math.max(32,Math.round(base*Math.min(supply<=1?1:1.25,factor)));
}
function renew(w){
 const e=w.life?.ecology;if(!e)return false;
 for(const k of Object.keys(BASE)){
  const p=w.life[k];if(!p)continue;
  if(!Number.isFinite(p.supply))continue; // never synthesize a missing historical stock
  p.supply=Math.floor(num(p.supply,0,CAP));
  if(!Number.isSafeInteger(p.next)||p.next<0){p.next=w.tick+interval(w,k);continue}
  if(w.tick<p.next)continue;
  // At most one actual portion per due event, including after long offline simulation.
  const before=p.supply;p.supply=Math.min(CAP,before+1);
  if(p.supply>before)e.stats[k]=Math.min(1000000,e.stats[k]+1);
  p.next=w.tick+interval(w,k,w.tick,before);
 }
 return true;
}
function conditions(w,t,tick=w.tick){
 const s=season(tick),soilDistance=dist(t,w.life?.grove),waterDistance=dist(t,w.life?.spring);
 // Existing grove soil is the suitable planting site; near-spring plots retain moisture better.
 // Distance influences rate but does not turn existing valid soil into an arbitrary dead zone.
 const soil=num(1.06-Math.min(60,soilDistance)*.003,0.88,1.06,.88);
 const moisture=num((.96+(1-Math.min(300,waterDistance)/300)*.10)*s.moisture,.80,1.18,.80);
 const fertility=num(soil*s.fertility,.80,1.18,.80);
 const rate=num(s.growth*moisture*fertility,.62,1.28,.62);
 return {season:s.id,temperature:s.temp,moisture,fertility,rate};
}
function growth(w,t,base=180){
 const e=w.life?.ecology;
 if(!e||!t||!Number.isSafeInteger(t.id)||t.id<=0||!validTick(t.watered,w.tick)||!validTick(t.planted,w.tick)||t.watered<t.planted)return false;
 base=num(base,60,1440,180);
 const id=String(t.id);let g=e.growth[id];
 if(!g||g.watered!==t.watered){
  // On migration preserve growth the old world has already earned; subsequent progress is ecological.
  const earned=t.watered<=e.since?Math.min(base,Math.max(0,e.since-t.watered)):0;
  const start=Math.max(t.watered,Math.min(w.tick,e.since));
  g=e.growth[id]={watered:t.watered,last:start,progress:earned,credited:false};
 }
 if(g.progress<base&&g.last<w.tick){
  // Integrate at season boundaries, not per tick; a saved jump cannot amplify time.
  // Actual world tick is source of truth. A mature cycle needs at most ceil(base/.62) simulated ticks.
  let at=Math.max(g.last,w.tick-Math.ceil(base/.62)-1);
  while(at<w.tick&&g.progress<base){
   const boundary=(Math.floor(at/PERIOD)+1)*PERIOD,end=Math.min(w.tick,boundary);
   g.progress=Math.min(base,g.progress+(end-at)*conditions(w,t,at).rate);at=end;
  }
  g.last=w.tick;
 }
 if(g.progress>=base&&!g.credited){g.credited=true;e.stats.cycles=Math.min(1000000,e.stats.cycles+1)}
 return g.progress>=base;
}
function after(w){
 const e=w.life?.ecology;if(!e)return;
 const now=season(w.tick).id;
 if(now!==e.lastSeason){
  e.log.unshift({tick:w.tick,from:e.lastSeason,to:now});e.log.length=Math.min(24,e.log.length);
  e.lastSeason=now;e.stats.transitions=Math.min(1000000,e.stats.transitions+1);
 }
 const trees=w.life.foodSystem?.trees||[],ids=new Set(trees.filter(t=>validTick(t.watered,w.tick)).map(t=>String(t.id)));
 for(const id of Object.keys(e.growth))if(!ids.has(id))delete e.growth[id];
}
function status(w){
 const e=w.life?.ecology,s=season(w.tick),trees=w.life?.foodSystem?.trees||[];
 return {season:s.id,label:s.label,temperature:s.temp,remaining:PERIOD-w.tick%PERIOD,
  sources:Object.fromEntries(Object.keys(BASE).map(k=>[k,{stock:w.life?.[k]?.supply??null,interval:interval(w,k)}])),
  trees:trees.map(t=>{const g=e?.growth?.[String(t.id)],c=conditions(w,t);
   return {id:t.id,moisture:Math.round(c.moisture*100),fertility:Math.round(c.fertility*100),rate:Math.round(c.rate*100),progress:t.ripe?100:Math.min(100,Math.round((g?.progress||0)/(root.GenesisAtlas?.grow(t)??180)*100)),watered:t.watered!==null}}),
  stats:e?.stats||null};
}
const api={restore,renew,growth,after,status,interval,conditions,season,PERIOD,CAP};root.GenesisEcology=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
