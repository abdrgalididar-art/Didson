/* Genesis 24.0 — physical civil logistics. Storage entries are references, never duplicate items. */
(function(root){
'use strict';
const MAX_JOBS=4,MAX_STATIONS=8,MAX_CAP=12,MAX_LOG=96,MAX_CANDIDATES=64,MAX_WAYPOINTS=12,SPEED=3.2,REACH=5,STORE_REACH=7,TTL=900;
const validTick=x=>Number.isSafeInteger(x)&&x>=0;
const validUID=x=>Number.isSafeInteger(x)&&x>0;
const validActor=id=>typeof id==='string'&&/^(?:[AB]|C[1-9][0-9]{0,5})$/.test(id);
const validStationId=id=>typeof id==='string'&&/^[A-Za-z0-9_-]{1,24}$/.test(id);
const finite=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max;
const point=o=>!!o&&finite(o.x,0,360)&&finite(o.y,0,280);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
const count=(x,max=1000000)=>Number.isSafeInteger(x)&&x>=0?Math.min(x,max):0;
const total=x=>finite(x,0,1e9)?x:0;
const inc=x=>Math.min(1000000,count(x)+1);
const stationValid=s=>point(s)&&validStationId(s.id)&&Number.isSafeInteger(s.capacity)&&s.capacity>0&&s.capacity<=MAX_CAP&&s.active!==false&&(!Number.isFinite(s.condition)||s.condition>=.4);
const objectValid=o=>point(o)&&validUID(o.uid)&&Number.isInteger(o.i)&&o.i>=0;
const actorValid=a=>point(a)&&[a.hunger,a.thirst,a.fatigue].every(x=>finite(x,0,100));
const ready=a=>actorValid(a)&&Math.max(a.hunger,a.thirst,a.fatigue)<58;
function massOf(cargo,mass){
  let m=typeof mass==='function'?mass(cargo):mass;
  if(m===undefined)m=cargo?.mass;
  return finite(m,.0001,1000)?m:null;
}
function stationsOf(stations){
 const map=new Map();
 for(const s of (Array.isArray(stations)?stations.slice(0,MAX_STATIONS):[]))if(stationValid(s)&&!map.has(s.id))map.set(s.id,s);
 return map;
}
function objectsOf(objects){
 const map=new Map();
 for(const o of (Array.isArray(objects)?objects.slice(0,MAX_CANDIDATES):[]))if(objectValid(o)){
   // Duplicate physical identities are invalid rather than hiding an ambiguity.
   if(map.has(o.uid))map.set(o.uid,null);else map.set(o.uid,o);
 }
 return map;
}
function log(state,event){
 state.log.unshift(event);state.log.length=Math.min(state.log.length,MAX_LOG);
}
function route(from,to){
 if(!point(from)||!point(to))return [];
 const d=dist(from,to);if(d<.0001)return [];
 const n=Math.min(MAX_WAYPOINTS,Math.max(1,Math.ceil(d/40)));
 return Array.from({length:n},(_,i)=>({x:from.x+(to.x-from.x)*(i+1)/n,y:from.y+(to.y-from.y)*(i+1)/n}));
}
function storesFor(state,id){return state.stores[id]||(state.stores[id]=[])}
function storedIds(state,id){return (state?.stores?.[id]||[]).map(o=>o.uid)}
function storedAt(state,uid){
 for(const [id,entries] of Object.entries(state.stores))if(entries.some(e=>e.uid===uid))return id;
 return null;
}
function releaseStored(state,uid,stationId=null){
 if(!state||!validUID(uid))return false;
 const id=stationId||storedAt(state,uid);
 if(!id||!state.stores[id])return false;
 const n=state.stores[id].length;state.stores[id]=state.stores[id].filter(e=>e.uid!==uid);return state.stores[id].length!==n;
}
function reserved(state){return new Set(Object.values(state?.jobs||{}).map(j=>j.uid).filter(validUID))}
function occupied(state,id,exceptActor=null){
 return (state.stores[id]?.length||0)+Object.entries(state.jobs).filter(([a,j])=>a!==exceptActor&&j.destinationId===id).length;
}
function restore(old,tick,objects=[],actorIds=null,stations=[]){
 if(!validTick(tick))throw new TypeError('Invalid time');
 const state={jobs:{},stores:{},delivered:count(old?.delivered),cancelled:count(old?.cancelled),released:count(old?.released),
   distance:total(old?.distance),loadDistance:total(old?.loadDistance),effort:total(old?.effort),log:[]};
 const live=Array.isArray(actorIds)?new Set(actorIds.filter(validActor)):null,map=stationsOf(stations),physical=objectsOf(objects),stored=new Set();
 for(const [id,entries] of Object.entries(old?.stores||{}).slice(0,MAX_STATIONS)){
   const s=map.get(id);if(!s||!Array.isArray(entries))continue;
   const list=[];
   for(const e of entries.slice(0,MAX_CAP)){
     const o=physical.get(e?.uid);
     if(!o||stored.has(e.uid)||!validTick(e.tick)||e.tick>tick||!validActor(e.actor)||dist(o,s)>STORE_REACH||list.length>=s.capacity)continue;
     list.push({uid:e.uid,tick:e.tick,actor:e.actor});stored.add(e.uid);
   }
   if(list.length)state.stores[id]=list;
 }
 const jobs=new Set();
 for(const [id,j] of Object.entries(old?.jobs||{}).slice(0,MAX_JOBS*2)){
   const s=map.get(j?.destinationId),o=physical.get(j?.uid);
   if(Object.keys(state.jobs).length>=MAX_JOBS||!validActor(id)||(live&&!live.has(id))||!j||!o||o.i!==j.type||jobs.has(j.uid)||!s||occupied(state,s.id)>=s.capacity||
       !['pickup','carry'].includes(j.phase)||!validTick(j.started)||j.started>tick||tick-j.started>TTL||!validTick(j.last)||j.last<j.started||j.last>tick||!finite(j.mass,.0001,1000))continue;
   const source=storedAt(state,j.uid);
   if(source===s.id||source&&source!==j.sourceId||j.phase==='carry'&&source)continue;
   const sourceId=validStationId(j.sourceId)&&j.sourceId!==s.id?j.sourceId:null;
   // Never trust a saved path or position. Rejoin real cargo after reload; route rebuilt on contact.
   const picked=validTick(j.picked)&&j.picked>=j.started&&j.picked<=j.last?j.picked:null;
   const walked=Math.min(total(j.walked),(j.last-j.started)*SPEED);
   state.jobs[id]={uid:j.uid,type:j.type,sourceId,destinationId:s.id,phase:'pickup',started:j.started,last:j.last,mass:j.mass,
     walked,carried:picked===null?0:Math.min(walked,total(j.carried),(j.last-picked)*SPEED),effort:Math.min(total(j.effort),(j.last-j.started)*.9),waypoints:[],at:0,picked};
   jobs.add(j.uid);
 }
 const seen=new Set();
 for(const e of (Array.isArray(old?.log)?old.log.slice(0,MAX_LOG):[])){
   if(!e||!['start','pickup','deliver','cancel','release'].includes(e.event)||!validUID(e.uid)||!validTick(e.tick)||e.tick>tick||!validActor(e.actor)||!validStationId(e.station))continue;
   const key=e.event+'|'+e.actor+'|'+e.uid+'|'+e.tick; if(seen.has(key))continue;seen.add(key);
   state.log.push({event:e.event,actor:e.actor,uid:e.uid,station:e.station,tick:e.tick,distance:total(e.distance),effort:total(e.effort),duration:count(e.duration,TTL),reason:typeof e.reason==='string'?e.reason.slice(0,32):''});
 }
 return state;
}
function permitted(state,cargo,sourceId,blocked){
 if(!objectValid(cargo)||reserved(state).has(cargo.uid)||(blocked instanceof Set&&blocked.has(cargo.uid)))return false;
 const source=storedAt(state,cargo.uid);
 return !source||source===sourceId;
}
function plan(state,ctx){
 const {tick,actorId,actor,objects,stations,blocked,stationId,filter,priority,sourceId,mass}=ctx||{};
 if(!state||!validTick(tick)||!validActor(actorId)||!ready(actor)||state.jobs[actorId]||Object.keys(state.jobs).length>=MAX_JOBS)return null;
 const map=stationsOf(stations),physical=objectsOf(objects),destinations=[...map.values()].filter(s=>(!stationId||s.id===stationId)&&s.id!==sourceId&&occupied(state,s.id)<s.capacity);
 let best=null;
 for(const cargo of physical.values()){
   if(!cargo||!permitted(state,cargo,sourceId,blocked)||(typeof filter==='function'&&!filter(cargo)))continue;
   if(sourceId&&storedAt(state,cargo.uid)!==sourceId)continue;
   if(massOf(cargo,mass)===null)continue;
   for(const destination of destinations){
     if(dist(cargo,destination)<=STORE_REACH)continue; // no credit for cargo already there
     const d=dist(actor,cargo)+dist(cargo,destination);
     const bonus=typeof priority==='function'?clamp(Number(priority(cargo,destination))||0,-1000,1000):0;
     const score=bonus-d;
     if(!best||score>best.score+1e-9||Math.abs(score-best.score)<=1e-9&&(cargo.uid<best.uid||cargo.uid===best.uid&&destination.id<best.destinationId))
       best={uid:cargo.uid,destinationId:destination.id,sourceId:storedAt(state,cargo.uid),distance:d,score};
   }
 }
 return best;
}
function begin(state,ctx){
 const {tick,actorId,actor,cargo,destinationId,objects,stations,blocked,sourceId,mass}=ctx||{},dest=stationsOf(stations).get(destinationId);
 if(!state||!validTick(tick)||!validActor(actorId)||!ready(actor)||state.jobs[actorId]||Object.keys(state.jobs).length>=MAX_JOBS||!dest||
    occupied(state,dest.id)>=dest.capacity||!permitted(state,cargo,sourceId,blocked)||objectsOf(objects).get(cargo?.uid)!==cargo||dist(cargo,dest)<=STORE_REACH||sourceId===dest.id)return {status:'blocked'};
 const load=massOf(cargo,mass);if(load===null)return {status:'blocked'};
 const source=storedAt(state,cargo.uid);
 if(sourceId&&source!==sourceId)return {status:'blocked'};
 const j={uid:cargo.uid,type:cargo.i,sourceId:source,destinationId:dest.id,phase:'pickup',started:tick,last:tick,mass:load,
   walked:0,carried:0,effort:0,waypoints:[],at:0,picked:null};
 state.jobs[actorId]=j;
 log(state,{event:'start',actor:actorId,tick,uid:j.uid,station:dest.id,distance:0,effort:0,duration:0});
 return {status:'started',job:j};
}
function cancel(state,id,tick,reason='cancelled'){
 const j=state?.jobs?.[id];if(!j||!validTick(tick)||tick<j.started)return false;
 delete state.jobs[id];state.cancelled=inc(state.cancelled);
 log(state,{event:'cancel',actor:id,tick,uid:j.uid,station:j.destinationId,distance:j.carried,effort:j.effort,duration:Math.min(TTL,tick-j.started),reason:String(reason).slice(0,32)});
 return true;
}
const loadCost=(d,mass)=>Math.min(.9,d*.022*(1+mass*.14));
function spend(state,j,actor,d,carrying,factor=1){
 if(d<=0)return;
 const effort=carrying?Math.min(.9,loadCost(d,j.mass)*(finite(factor,.32,1.65)?factor:1)):Math.min(.9,d*.016);
 actor.fatigue=Math.min(100,actor.fatigue+effort);
 j.walked=total(j.walked+d);j.effort=total(j.effort+effort);
 state.effort=total(state.effort+effort);
 if(carrying){j.carried=total(j.carried+d);state.distance=total(state.distance+d);state.loadDistance=total(state.loadDistance+d*j.mass)}
}
function move(actor,point,cargo=null){
 const d=dist(actor,point);if(d<1e-9)return 0;
 const k=Math.min(SPEED,d)/d;
 let dx=(point.x-actor.x)*k,dy=(point.y-actor.y)*k;
 // Keep actor and actual cargo in the world, without shifting their relative offset.
 if(cargo){
   let scale=1;
   for(const [pos,delta,max] of [[cargo.x,dx,360],[cargo.y,dy,280],[actor.x,dx,360],[actor.y,dy,280]]){
     if(delta>0)scale=Math.min(scale,(max-pos)/delta);
     if(delta<0)scale=Math.min(scale,pos/-delta);
   }
   dx*=Math.max(0,scale);dy*=Math.max(0,scale);
 }
 actor.x+=dx;actor.y+=dy;
 if(cargo){cargo.x+=dx;cargo.y+=dy}
 return Math.hypot(dx,dy);
}
function advance(state,ctx){
 const {tick,actorId,actor,cargo,objects,stations,blocked,mass}=ctx||{},j=state?.jobs?.[actorId];
 if(!j||!validTick(tick)||tick<j.last)return {status:'idle'};
 if(tick===j.last)return {status:'waiting',job:j}; // at most one physical movement per simulation tick
 const dest=stationsOf(stations).get(j.destinationId),physical=objectsOf(objects);
 if(tick-j.started>TTL||!dest||!cargo||physical.get(j.uid)!==cargo||cargo.i!==j.type||(blocked instanceof Set&&blocked.has(j.uid))){
   cancel(state,actorId,tick,'missing-or-expired');return {status:'cancelled'};
 }
 const actualMass=massOf(cargo,mass);
 if(actualMass===null||Math.abs(actualMass-j.mass)>1e-8){cancel(state,actorId,tick,'cargo-changed');return {status:'cancelled'}}
 if(!ready(actor))return {status:'needs',job:j};
 j.last=tick;
 if(j.phase==='carry'&&dist(actor,cargo)>REACH){j.phase='pickup';j.waypoints=[];j.at=0}
 if(j.phase==='pickup'){
   if(dist(actor,cargo)>REACH){const d=move(actor,cargo);spend(state,j,actor,d,false);return {status:'pickup',job:j}}
   // Physical contact releases old storage occupancy. The cargo remains where it is.
   if(j.sourceId)releaseStored(state,j.uid,j.sourceId);
   j.phase='carry';j.waypoints=route(cargo,dest);j.at=0;
   if(j.picked===null){
     j.picked=tick;
     log(state,{event:'pickup',actor:actorId,tick,uid:j.uid,station:dest.id,distance:j.carried,effort:j.effort,duration:tick-j.started});
   }
   return {status:'picked',job:j};
 }
 if(occupied(state,dest.id,actorId)>=dest.capacity){cancel(state,actorId,tick,'storage-full');return {status:'cancelled'}}
 if(dist(cargo,dest)<=STORE_REACH&&dist(actor,dest)<=STORE_REACH+REACH&&j.carried>0){
   const entries=storesFor(state,dest.id);
   if(storedAt(state,j.uid)){cancel(state,actorId,tick,'duplicate-storage');return {status:'cancelled'}}
   entries.push({uid:j.uid,tick,actor:actorId});delete state.jobs[actorId];state.delivered=inc(state.delivered);
   const event={event:'deliver',actor:actorId,tick,uid:j.uid,station:dest.id,distance:j.carried,effort:j.effort,duration:tick-j.started};log(state,event);
   return {status:'complete',event,cargo,destination:dest};
 }
 // If a station moved or the waypoints were lost, recompute from actual cargo.
 const end=j.waypoints.at(-1);
 if(!end||dist(end,dest)>.001||j.at>=j.waypoints.length){j.waypoints=route(cargo,dest);j.at=0}
 while(j.at<j.waypoints.length-1&&dist(cargo,j.waypoints[j.at])<SPEED)j.at++;
 const goal=j.waypoints[j.at]||dest;
 // Translate the actor by the cargo-to-waypoint vector, preserving the actual gap.
 const actorGoal={x:clamp(actor.x+goal.x-cargo.x,0,360),y:clamp(actor.y+goal.y-cargo.y,0,280)};
 const d=move(actor,actorGoal,cargo);spend(state,j,actor,d,true,ctx.loadFactor);
 // A boundary collision cannot teleport cargo. Release it if no physical step possible.
 if(d<1e-6&&dist(cargo,dest)>STORE_REACH){cancel(state,actorId,tick,'route-blocked');return {status:'cancelled'}}
 return {status:'carry',job:j};
}
function maintain(state,tick,objects,actorIds,stations){
 if(!state||!validTick(tick))return false;
 const physical=objectsOf(objects),live=Array.isArray(actorIds)?new Set(actorIds.filter(validActor)):null,map=stationsOf(stations);
 for(const [id,j] of Object.entries(state.jobs))
   if((live&&!live.has(id))||!physical.get(j.uid)||!map.has(j.destinationId)||tick-j.started>TTL)cancel(state,id,tick,'inactive-or-expired');
 const seen=new Set();
 for(const [id,entries] of Object.entries(state.stores)){
   const s=map.get(id),kept=[];
   for(const e of entries){
     const o=physical.get(e.uid);
     if(s&&o&&dist(o,s)<=STORE_REACH&&!seen.has(e.uid)&&kept.length<s.capacity){kept.push(e);seen.add(e.uid)}
     else{state.released=inc(state.released);log(state,{event:'release',actor:e.actor,tick,uid:e.uid,station:id,distance:0,effort:0,duration:0,reason:'moved-or-inactive'})}
   }
   if(kept.length)state.stores[id]=kept;else delete state.stores[id];
 }
 return true;
}
const api=Object.freeze({loadCost,restore,plan,begin,advance,cancel,maintain,reserved,storedIds,releaseStored,route,MAX_JOBS,MAX_CAP,MAX_LOG,MAX_STATIONS,MAX_WAYPOINTS,SPEED,TTL,STORE_REACH});
root.GenesisLogistics=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis==='object'?globalThis:this);
