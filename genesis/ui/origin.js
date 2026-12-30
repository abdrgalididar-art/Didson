/* Genesis 32.0: solo-origin history and bounded social groups from observed encounters. */
(function(root){
'use strict';
const MAX=1000000,EVENTS=64,PAIRS=28,GROUPS=4;
const kinds=['encounter','help','lesson','exchange','conflict','formed','dissolved'];
const valid=id=>id==='A'||id==='B'||typeof id==='string'&&/^C[1-9][0-9]{0,5}$/.test(id);
const time=(n,t)=>Number.isSafeInteger(n)&&n>=0&&n<=t;
const cnt=n=>Number.isSafeInteger(n)&&n>=0?Math.min(n,MAX):0;
const inc=n=>Math.min(MAX,cnt(n)+1);
const cap=(n,a,b)=>Math.min(b,Math.max(a,n));
const statKeys=['encounters','contacts','help','lessons','exchange','conflicts','formed','dissolved'];
const dist=(a,b)=>a&&b&&[a.x,a.y,b.x,b.y].every(Number.isFinite)?Math.hypot(a.x-b.x,a.y-b.y):Infinity;
const key=(a,b)=>[a,b].sort().join('.');
const actors=(w)=>[['A',w],...((w.life?.origin?.joined!==null&&w.peer)?[['B',w.peer]]:[]),
 ...(w.life?.origin?.joined!==null?(w.life?.population?.members||[]).filter(c=>valid(c.id)&&c.health>0).slice(0,6).map(c=>[c.id,c]):[])];
function start(tick=0){return {active:true,started:tick,joined:null,lastTick:null,serial:0,
 solo:{contacts:0,distinct:[],last:null},stats:Object.fromEntries(statKeys.map(k=>[k,0])),pairs:{},groups:[],events:[]}}
function emptyPair(){return {contacts:0,encounters:0,dwell:0,nearSince:null,lastNear:null,lastEvidence:null,lastConflict:null,help:0,lessons:0,exchange:0,conflicts:0,trust:0,met:false}}
function restore(old,tick){
 if(old?.active!==true)return null;
 const s=start(time(old.started,tick)?old.started:tick);
 s.joined=time(old.joined,tick)&&old.joined>=s.started?old.joined:null;
 s.solo.contacts=cnt(old.solo?.contacts);
 s.solo.distinct=[...new Set((Array.isArray(old.solo?.distinct)?old.solo.distinct:[]).filter(i=>Number.isInteger(i)&&i>=0&&i<=255))].slice(0,64);
 const last=old.solo?.last;
 if(last&&time(last.tick,tick)&&Number.isInteger(last.type)&&last.type>=0&&last.type<=255&&typeof last.kind==='string'&&last.kind.length<=32)s.solo.last={tick:last.tick,type:last.type,kind:last.kind};
 // No restored social history may introduce a second person before real entry.
 if(s.joined===null)return s;
 s.lastTick=time(old.lastTick,tick)&&old.lastTick>=s.joined?old.lastTick:null;s.serial=cnt(old.serial);
 for(const k of statKeys)s.stats[k]=cnt(old.stats?.[k]);
 for(const [id,p] of Object.entries(old.pairs||{}).slice(0,PAIRS)){
  const [a,b,...extra]=id.split('.');if(extra.length||!valid(a)||!valid(b)||a===b||id!==key(a,b)||!p)continue;
  const r=emptyPair();
  for(const k of ['contacts','encounters','dwell','help','lessons','exchange','conflicts'])r[k]=cnt(p[k]);
  for(const k of ['nearSince','lastNear','lastEvidence','lastConflict'])if(time(p[k],tick)&&p[k]>=s.joined)r[k]=p[k];
  r.dwell=Math.min(r.dwell,r.contacts);r.trust=Number.isFinite(p.trust)?cap(p.trust,-100,100):0;r.met=p.met===true&&r.dwell>=3&&r.nearSince!==null;
  s.pairs[id]=r;
 }
 const occupied=new Set();
 for(const g of (Array.isArray(old.groups)?old.groups:[]).slice(0,GROUPS)){
  if(!g||typeof g.id!=='string'||!/^G[1-9][0-9]{0,6}$/.test(g.id)||!time(g.formed,tick)||g.formed<s.joined||!time(g.last,tick)||g.last<g.formed||!Array.isArray(g.members))continue;
  const members=[...new Set(g.members.filter(valid))].sort();
  if(members.length<2||members.length>8||members.some(id=>occupied.has(id)))continue;
  members.forEach(id=>occupied.add(id));s.serial=Math.max(s.serial,cnt(Number(g.id.slice(1))));
  s.groups.push({id:g.id,members,formed:g.formed,last:g.last});
 }
 for(const e of (Array.isArray(old.events)?old.events:[]).slice(0,EVENTS)){
  if(!e||!kinds.includes(e.kind)||!time(e.tick,tick)||e.tick<s.joined||!Array.isArray(e.actors))continue;
  const ids=[...new Set(e.actors.filter(valid))].sort();if(ids.length<2||ids.length>8)continue;
  s.events.push({kind:e.kind,tick:e.tick,actors:ids,...(typeof e.group==='string'&&/^G[1-9][0-9]{0,6}$/.test(e.group)?{group:e.group}:{})});
 }
 return s;
}
function join(w){const s=w.life?.origin;if(!s||s.joined!==null||!w.peer)return false;s.joined=w.tick;return true}
function log(s,kind,tick,ids,group=null){
 const e={kind,tick,actors:[...ids].sort()};if(group)e.group=group;
 s.events.unshift(e);s.events.length=Math.min(EVENTS,s.events.length);
}
function currentTrust(w,a,b){
 if(key(a,b)==='A.B')return Math.min(Number(w.trust)||0,Number(w.peer?.trust)||0);
 const s=w.life?.population?.social?.relations||{};
 const one=Number(s[a+'.'+b]?.trust)||0,two=Number(s[b+'.'+a]?.trust)||0;
 return Math.min(one,two);
}
function pair(s,a,b){const k=key(a,b);return s.pairs[k]||(s.pairs[k]=emptyPair())}
function facts(w,s,live){
 const p=w.life.population||{},seen=new Set();
 function emit(kind,a,b){
  if(!live.has(a)||!live.has(b)||a===b)return;
  const eventKey=kind+'|'+key(a,b);if(seen.has(eventKey))return;seen.add(eventKey);
  const r=pair(s,a,b),f=kind==='lesson'?'lessons':kind==='conflict'?'conflicts':kind;
  r[f]=inc(r[f]);s.stats[f]=inc(s.stats[f]);r.lastEvidence=w.tick;if(kind==='conflict')r.lastConflict=w.tick;
  log(s,kind,w.tick,[a,b]);
 }
 // Only this actual post-step tick; saved historical receipts are not replayed.
 for(const e of (w.aid?.history||[]))if(e.tick===w.tick&&e.result==='served'&&Number.isFinite(e.before)&&e.before>e.after)emit('help','A','B');
 for(const e of (w.relationship?.history||[]))if(e.tick===w.tick&&e.kind==='conflict')emit('conflict','A','B');
 for(const e of (w.peer?.relationship?.history||[]))if(e.tick===w.tick&&e.kind==='conflict')emit('conflict','A','B');
 for(const e of (p.social?.log||[]))if(e.tick===w.tick){
  if(e.kind==='transfer')emit('help',e.actor,e.peer);
  if(e.kind==='lesson')emit('lesson',e.actor,e.peer);
  if(e.kind==='contest')emit('conflict',e.actor,e.peer);
 }
 for(const e of (p.exchange?.log||[]))if(e.tick===w.tick&&e.kind==='trade')emit('exchange',e.actor,e.peer);
 for(const e of (p.apprentice?.log||[]))if(e.tick===w.tick)emit('lesson',e.learner,e.teacher);
}
function updateGroups(w,s,live){
 const adjacency=Object.fromEntries([...live].map(id=>[id,[]]));
 const sameGroup=(a,b)=>s.groups.some(g=>g.members.includes(a)&&g.members.includes(b));
 for(const [id,r] of Object.entries(s.pairs)){
  const [a,b]=id.split('.');if(!live.has(a)||!live.has(b))continue;
  const positive=r.help+r.lessons+r.exchange>0||r.trust>=15;
  const fresh=r.lastNear!==null&&w.tick-r.lastNear<=90;
  const sufficient=(r.encounters>=2&&r.contacts>=12)||r.dwell>=60;
  const conflicted=r.trust<-12||r.lastConflict!==null&&w.tick-r.lastConflict<=180&&r.conflicts>=3&&r.conflicts>r.help+r.lessons+r.exchange+1;
  const keep=sameGroup(a,b)&&positive&&((r.encounters>=2&&r.contacts>=12)||r.contacts>=60)&&r.lastNear!==null&&w.tick-r.lastNear<=480&&!conflicted;
  if((positive&&fresh&&sufficient&&!conflicted)||keep){adjacency[a].push(b);adjacency[b].push(a);}
 }
 const checked=new Set(),components=[];
 for(const a of [...live].sort()){
  if(checked.has(a))continue;const members=[],q=[a];checked.add(a);
  while(q.length){const x=q.shift();members.push(x);for(const b of adjacency[x])if(!checked.has(b)){checked.add(b);q.push(b)}}
  if(members.length>=2)components.push(members.sort());
 }
 const same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
 const next=[];
 for(const members of components.slice(0,GROUPS)){
  const old=s.groups.find(g=>same(g.members,members));
  if(old){next.push({...old,last:w.tick});continue}
  if(s.serial>=MAX)continue;
  const g={id:'G'+(++s.serial),members,formed:w.tick,last:w.tick};next.push(g);s.stats.formed=inc(s.stats.formed);log(s,'formed',w.tick,members,g.id);
 }
 for(const g of s.groups)if(!next.some(x=>x.id===g.id)){
  s.stats.dissolved=inc(s.stats.dissolved);log(s,'dissolved',w.tick,g.members,g.id);
 }
 s.groups=next;
}
function after(w){
 const s=w.life?.origin;
 if(!s?.active||s.joined===null||!w.peer||!time(w.tick,Number.MAX_SAFE_INTEGER)||w.tick<s.joined||s.lastTick!==null&&w.tick<=s.lastTick)return false;
 const list=actors(w),live=new Set(list.map(([id])=>id)),prior=s.lastTick;s.lastTick=w.tick;
 for(const id of Object.keys(s.pairs)){const [a,b]=id.split('.');if(!live.has(a)||!live.has(b))delete s.pairs[id]}
 for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
  const [a,aa]=list[i],[b,bb]=list[j],r=pair(s,a,b),near=dist(aa,bb)<=24;
  r.trust=cap(currentTrust(w,a,b),-100,100);
  if(!near){r.dwell=0;r.nearSince=null;r.met=false;continue}
  if(r.lastNear===null||prior!==w.tick-1||r.lastNear!==w.tick-1){r.dwell=0;r.nearSince=w.tick;r.met=false}
  r.contacts=inc(r.contacts);r.dwell=inc(r.dwell);r.lastNear=w.tick;s.stats.contacts=inc(s.stats.contacts);
  if(!r.met&&r.dwell>=3){r.met=true;r.encounters=inc(r.encounters);s.stats.encounters=inc(s.stats.encounters);log(s,'encounter',w.tick,[a,b]);}
 }
 facts(w,s,live);updateGroups(w,s,live);return true;
}
function status(w){
 const s=w.life?.origin;if(!s)return null;
 return {active:s.active,started:s.started,joined:s.joined,solo:{...s.solo,distinct:s.solo.distinct.slice(),last:s.solo.last?{...s.solo.last}:null},stats:{...s.stats},groups:s.groups.map(g=>({...g,members:g.members.slice()})),events:s.events.slice(0,16).map(e=>({...e,actors:e.actors.slice()}))};
}
const api={start,restore,join,after,status};root.GenesisOrigin=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
