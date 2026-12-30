// Two independent groups may send a representative each. The real private
// stores, their owners and the existing physical carrier implement the trip.
(function(root){
'use strict';
const state=w=>w.life?.pacts;
const society=w=>w.life.origin||w.life.community;
const group=(w,id)=>society(w)?.groups.find(g=>g.members.includes(id))?.id;
const pair=(w,a,b)=>society(w).pairs[[a,b].sort().join('.')];
const id=x=>typeof x==='string'&&/^C[1-9]\d{0,5}$/.test(x);
const gid=x=>typeof x==='string'&&/^G[1-9]\d{0,6}$/.test(x);
const tid=x=>typeof x==='string'&&/^E[1-9]\d{0,11}$/.test(x);
const time=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
const template=x=>x&&id(x.a)&&id(x.b)&&x.a!==x.b&&gid(x.left)&&gid(x.right)&&x.left!==x.right;
const alive=(w,i)=>w.life.population.members.find(m=>m.id===i&&m.health>0&&w.tick-m.born>=360);
const present=(w,j)=>!!(alive(w,j.a)&&alive(w,j.b)&&group(w,j.a)===j.left&&group(w,j.b)===j.right);
const need=c=>Math.max(c.hunger,c.thirst,c.fatigue);
const dist=(a,b)=>a&&b?Math.hypot(a.x-b.x,a.y-b.y):Infinity;
const active=(w,i)=>{const j=state(w)?.job;return !!j&&(i===j.a||i===j.b)};
const token=(w,n)=>w.life.population.exchange.tokens.find(t=>t.id===n);
const side=j=>({a:j.a,b:j.b,left:j.left,right:j.right});
const same=(p,a,b)=>p.left===a&&p.right===b||p.right===a&&p.left===b;
const linked=(w,x,y)=>!!state(w)?.links.some(p=>same(p,group(w,x),group(w,y)));
const point=c=>({x:Math.round(c.x*10)/10,y:Math.round(c.y*10)/10});
const waypoint=q=>Number.isFinite(q?.x)&&Number.isFinite(q.y)&&q.x>=0&&q.x<=360&&q.y>=0&&q.y<=280;
function shipment(raw,owner,kind,tick){
 if(!raw||!tid(raw.id)||raw.owner!==owner||raw.kind!==kind||!time(raw.at,tick)||
  !Number.isSafeInteger(raw.before)||raw.before<2||raw.before>3||!Array.isArray(raw.path)||!raw.path.length||raw.path.length>32||!raw.path.every(waypoint))return null;
 return {id:raw.id,owner,kind,at:raw.at,before:raw.before,path:raw.path.map(point)};
}
function routeOK(w,j){
 if(!present(w,j)||w.tick-j.start>=174)return false;
 const e=w.life.population.exchange;
 for(const [i,k] of [[j.a,'food'],[j.b,'water']]){
  const r=j[k],job=e.jobs[i];
  if(!r){if(job?.kind!=='gather'||job.resource!==k||job.start!==j.start)return false;continue}
  const t=token(w,r.id);
  if(t?.owner!==i||t.gatherer!==i||t.kind!==k||t.acquired!==r.at||r.at<j.start||t.before!==r.before||
   t.state==='carried'&&(job?.kind!=='deliver'||job.token!==r.id)||t.state==='stored'&&dist(t,w.life.camp)>12)return false;
 }
 return true;
}
function restore(w,raw){
 const s={team:[],since:0,next:0,job:null,links:[],log:[],trades:0};
 if(!raw||society(w)?.joined==null)return s;
 const t=w.tick;
 if(time(raw.next,t+1200))s.next=raw.next;
 if(time(raw.trades,1000000))s.trades=raw.trades;
 if(Array.isArray(raw.team)&&raw.team.length===2&&new Set(raw.team).size===2&&raw.team.every(i=>id(i)&&alive(w,i))&&time(raw.since,t)){
  s.team=raw.team.slice();s.since=raw.since;
 }
 for(const e of (Array.isArray(raw.log)?raw.log:[]).slice(0,24)){
  if(!template(e)||!time(e.tick,t)||!['trade','pact','end'].includes(e.kind)||s.log.some(x=>x.kind===e.kind&&x.tick===e.tick))continue;
  const row={...side(e),kind:e.kind,tick:e.tick};
  if(e.kind==='trade'){
   row.food=shipment(e.food,e.a,'food',e.tick);row.water=shipment(e.water,e.b,'water',e.tick);
   if(!row.food||!row.water||row.food.id===row.water.id)continue;
  }
  if(e.kind==='end')row.why=['conflict','apart','quiet'].includes(e.why)?e.why:'apart';
  s.log.push(row);
 }
 for(const link of (Array.isArray(raw.links)?raw.links:[]).slice(0,6)){
  if(!template(link)||!time(link.since,t)||!time(link.last,t)||link.last<link.since||!present(w,link)||s.links.some(l=>same(l,link.left,link.right)))continue;
  if(s.log.some(e=>e.kind==='trade'&&same(e,link.left,link.right)&&e.tick===link.last))
   s.links.push({...side(link),since:link.since,last:link.last});
 }
 const j=raw.job;
 if(template(j)&&time(j.start,t)){
  const copy={...side(j),start:j.start,food:shipment(j.food,j.a,'food',t),water:shipment(j.water,j.b,'water',t)};
  if((!j.food||copy.food)&&(!j.water||copy.water)&&routeOK(w,copy))s.job=copy;
 }
 return s;
}
function log(w,j,kind,details={}){
 const s=state(w);
 s.log.unshift({...side(j),kind,tick:w.tick,...details});s.log.length=Math.min(24,s.log.length);
}
function allies(w){
 const v=state(w),groups=society(w)?.groups||[];
 return (v?.links||[]).map(l=>({members:groups.filter(g=>[l.left,l.right].includes(g.id)).flatMap(g=>g.members)}));
}
// Neighbours who have actually taught or helped each other can leave the
// founders' group together. Acquaintances and newborns never count as a crew.
function crews(w){
 const s=state(w),v=w.life,org=society(w);
 if(!s||!org)return;
 if(s.team.length){
  const [a,b]=s.team,r=pair(w,a,b);
  if(!alive(w,a)||!alive(w,b)||!r||r.trust<0||r.lastNear===null||w.tick-r.lastNear>480||
   root.GenesisConflict.avoids(w,a,b)||root.GenesisConflict.apart(w,a)||root.GenesisConflict.apart(w,b)){
   s.team=[];s.since=0;s.next=Math.max(s.next,w.tick+90);
  }
  return;
 }
 if(org.groups.length!==1||w.tick%6||!v.population.territories?.outposts.length||w.tick<s.next)return;
 const residents=org.groups[0].members.filter(i=>id(i)&&alive(w,i));
 if(residents.length<3)return;
 const pairs=[];
 for(let i=0;i<residents.length;i++)for(let l=i+1;l<residents.length;l++){
  const a=residents[i],b=residents[l],r=pair(w,a,b);
  if(!r||r.trust<0||r.lastNear===null||w.tick-r.lastNear>90||r.encounters<2||r.contacts<12||
    !r.help&&!r.lessons&&!r.exchange||root.GenesisConflict.avoids(w,a,b)||root.GenesisKitchen.isMember(w,a)||root.GenesisKitchen.isMember(w,b))continue;
  pairs.push({a,b,score:r.help+r.lessons+r.exchange+r.trust*.25});
 }
 const x=pairs.sort((a,b)=>b.score-a.score)[0];
 if(x){s.team=[x.a,x.b];s.since=w.tick}
}
function separated(w,a,b){
 const team=state(w)?.team;
 return !!team?.length&&team.includes(a)!==team.includes(b);
}
function stop(w){
 const s=state(w),j=s.job;if(!j)return;
 for(const i of [j.a,j.b])root.GenesisExchange.stopTrip(w,w.life.population,i,j.start,j.food?.id,j.water?.id);
 s.job=null;s.next=w.tick+78;
}
function before(w){
 const s=state(w),p=w.life.population,e=p.exchange;
 if(!s||!e||society(w)?.joined==null)return;
 if(s.job){
  const j=s.job;
  if(!routeOK(w,j)||[j.a,j.b].some(i=>need(alive(w,i))>=61||root.GenesisConflict.apart(w,i))||
   root.GenesisConflict.avoids(w,j.a,j.b))stop(w);
  return;
 }
 if(w.tick%6||s.next>w.tick||society(w).groups.length<2||e.offer||e.tokens.length>10||w.life.grove.supply<2||w.life.spring.supply<2)return;
 const list=p.members.filter(c=>alive(w,c.id)&&group(w,c.id)&&c.health>65&&need(c)<46&&!e.jobs[c.id]&&
   !root.GenesisExchange.busy(w,p,c)&&!e.tokens.some(t=>t.owner===c.id)&&!p.regional?.routes[c.id]&&
   !root.GenesisKitchen.isMember(w,c.id)&&!root.GenesisConflict.active(w,c.id)&&!root.GenesisConflict.apart(w,c.id));
 const options=[];
 for(const a of list)for(const b of list){
  const left=group(w,a.id),right=group(w,b.id);
  if(left===right||root.GenesisConflict.avoids(w,a.id,b.id)||(pair(w,a.id,b.id)?.trust||0)<0)continue;
  const distance=dist(a,w.life.grove)+dist(b,w.life.spring);
  if(distance>410)continue;
  options.push({a:a.id,b:b.id,left,right,score:distance+2*(a.hunger+b.thirst-a.thirst-b.hunger)});
 }
 const choice=options.sort((a,b)=>a.score-b.score)[0];
 if(!choice)return;
 const start=w.tick;
 s.job={...side(choice),start,food:null,water:null};
 e.jobs[choice.a]={kind:'gather',resource:'food',start};
 e.jobs[choice.b]={kind:'gather',resource:'water',start};
}
function act(w,c,walk){
 const j=state(w)?.job;
 if(!j||!active(w,c.id))return false;
 const p=w.life.population,e=p.exchange,k=c.id===j.a?'food':'water';
 const previous=j[k]&&token(w,j[k].id);
 if(previous?.state==='stored'){walk(c,w.life.camp);return true}
 const handled=root.GenesisExchange.action(w,p,c,walk);
 const job=e.jobs[c.id],t=previous||token(w,job?.token);
 if(t&&t.kind===k&&t.owner===c.id&&t.acquired>=j.start){
  if(!j[k])j[k]={id:t.id,owner:c.id,kind:k,at:t.acquired,before:t.before,path:[point(t)]};
  const path=j[k].path;
  if(path.length<32&&(dist(path.at(-1),t)>14||t.state==='stored'&&dist(path.at(-1),t)>0))path.push(point(t));
 }
 if(!handled||!job&&t?.state!=='stored')stop(w);
 return handled;
}
function receive(w){
 const s=state(w),j=s?.job;
 if(!j||!j.food||!j.water||!routeOK(w,j)||root.GenesisConflict.avoids(w,j.a,j.b))return;
 const p=w.life.population;
 if(!root.GenesisExchange.completeTrip(w,p,j))return;
 log(w,j,'trade',{food:j.food,water:j.water});
 s.trades=Math.min(1000000,s.trades+1);
 const existing=s.links.find(l=>same(l,j.left,j.right));
 if(existing)Object.assign(existing,side(j),{last:w.tick});
 else if((pair(w,j.a,j.b)?.trust||0)>=0){
  s.links.push({...side(j),since:w.tick,last:w.tick});
  log(w,j,'pact');
 }
 s.job=null;s.next=w.tick+870;
}
function after(w){
 const s=state(w);if(!s)return;
 if(s.job&&!routeOK(w,s.job))stop(w);
 for(const l of [...s.links]){
  const a=society(w).groups.find(g=>g.id===l.left),b=society(w).groups.find(g=>g.id===l.right);
  const dispute=a&&b&&a.members.some(x=>b.members.some(y=>(pair(w,x,y)?.lastConflict??-1)>l.last));
  const why=!present(w,l)?'apart':dispute?'conflict':w.tick-l.last>=1320?'quiet':null;
  if(why){log(w,l,'end',{why});s.links.splice(s.links.indexOf(l),1)}
 }
}
root.GenesisPacts={restore,before,act,receive,after,crews,active,separated,linked,allies};
})(globalThis);
