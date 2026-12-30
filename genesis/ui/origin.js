/* Genesis 32.1: persistent group identities and bounded social groups from observed encounters. */
(function(root){
'use strict';
const MAX=1000000,EVENTS=64,PAIRS=66,GROUPS=6;
const kinds=['encounter','help','lesson','exchange','conflict','formed','dissolved','join','leave','split','merge'];
const validGroup=id=>typeof id==='string'&&/^G[1-9][0-9]{0,6}$/.test(id)&&+id.slice(1)<=MAX;
const reasons=['near','trust','cooperation','away','conflict','missing','links','supply','practice','trade','resource','membership'];
const state=w=>w.life?.origin||w.life?.community;
function community(raw,tick){
 const prior=restore(raw,tick);
 if(prior&&prior.joined===prior.started&&prior.lastTick!==null)return prior;
 // Both founders already live here. Do not replay old receipts or invent an arrival.
 const current=start(tick);current.joined=current.lastTick=tick;return current;
}
const valid=id=>id==='A'||id==='B'||typeof id==='string'&&/^C[1-9][0-9]{0,5}$/.test(id);
const time=(n,t)=>Number.isSafeInteger(n)&&n>=0&&n<=t;
const cnt=n=>Number.isSafeInteger(n)&&n>=0?Math.min(n,MAX):0;
const inc=n=>Math.min(MAX,cnt(n)+1);
const cap=(n,a,b)=>Math.min(b,Math.max(a,n));
const statKeys=['encounters','contacts','help','lessons','exchange','conflicts','formed','dissolved','joins','leaves','splits','merges'];
const dist=(a,b)=>a&&b&&[a.x,a.y,b.x,b.y].every(Number.isFinite)?Math.hypot(a.x-b.x,a.y-b.y):Infinity;
const key=(a,b)=>a<b?a+'.'+b:b+'.'+a;
const actors=(w)=>[['A',w],...((state(w)?.joined!==null&&w.peer)?[['B',w.peer]]:[]),
 ...(state(w)?.joined!==null?(w.life?.population?.members||[]).filter(c=>valid(c.id)&&c.health>0).slice(0,10).map(c=>[c.id,c]):[])];
function start(tick=0){return {active:true,started:tick,joined:null,lastTick:null,serial:0,
 solo:{contacts:0,distinct:[],last:null},stats:Object.fromEntries(statKeys.map(k=>[k,0])),pairs:{},groups:[],events:[]}}
function emptyPair(){return {contacts:0,encounters:0,dwell:0,nearSince:null,lastNear:null,lastEvidence:null,lastConflict:null,help:0,lessons:0,exchange:0,conflicts:0,trust:0,met:false}}
function restore(old,tick){
 if(old?.active!==true)return null;
 const s=start(time(old.started,tick)?old.started:tick);
 s.joined=time(old.joined,tick)&&old.joined>=s.started?old.joined:null;
 s.solo.contacts=cnt(old.solo?.contacts);
 s.solo.distinct=[...new Set((Array.isArray(old.solo?.distinct)?old.solo.distinct:[]).filter(i=>Number.isInteger(i)&&i>=0&&i<1000))].slice(0,64);
 const last=old.solo?.last;
 if(last&&time(last.tick,tick)&&Number.isInteger(last.type)&&last.type>=0&&last.type<1000&&typeof last.kind==='string'&&last.kind.length<=32)s.solo.last={tick:last.tick,type:last.type,kind:last.kind};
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
  if(!g||!validGroup(g.id)||s.groups.some(x=>x.id===g.id)||!time(g.formed,tick)||g.formed<s.joined||!time(g.last,tick)||g.last<g.formed||!Array.isArray(g.members))continue;
  const members=[...new Set(g.members.filter(valid))].sort();
  if(members.length<2||members.length>12||members.some(id=>occupied.has(id)))continue;
  members.forEach(id=>occupied.add(id));s.serial=Math.max(s.serial,cnt(Number(g.id.slice(1))));
  s.groups.push({id:g.id,members,formed:g.formed,last:g.last});
 }
 for(const e of (Array.isArray(old.events)?old.events:[]).slice(0,EVENTS)){
  if(!e||!kinds.includes(e.kind)||!time(e.tick,tick)||e.tick<s.joined||!Array.isArray(e.actors))continue;
  const ids=[...new Set(e.actors.filter(valid))].sort();if(ids.length<2||ids.length>12)continue;
  const event={kind:e.kind,tick:e.tick,actors:ids};
  if(validGroup(e.group))event.group=e.group;
  if(validGroup(e.other)&&e.other!==e.group)event.other=e.other;
  if(ids.includes(e.member))event.member=e.member;
  if(ids.includes(e.from)&&ids.includes(e.to)&&e.from!==e.to){event.from=e.from;event.to=e.to}
  if(reasons.includes(e.reason))event.reason=e.reason;
  s.events.push(event);
 }
 return s;
}
function join(w){const s=w.life?.origin;if(!s||s.joined!==null||!w.peer)return false;s.joined=w.tick;return true}
function log(s,kind,tick,ids,group=null,meta={}){
 const e={kind,tick,actors:[...ids].sort()};if(group)e.group=group;Object.assign(e,meta);
 s.events.unshift(e);s.events.length=Math.min(EVENTS,s.events.length);
}
function currentTrust(w,a,b){
 if((a==='A'&&b==='B')||(a==='B'&&b==='A'))return Math.min(Number(w.trust)||0,Number(w.peer?.trust)||0);
 const s=w.life?.population?.social?.relations||{};
 const one=Number(s[a+'.'+b]?.trust)||0,two=Number(s[b+'.'+a]?.trust)||0;
 return Math.min(one,two);
}
function pair(s,a,b){const k=key(a,b);return s.pairs[k]||(s.pairs[k]=emptyPair())}
function facts(w,s,live){
 const p=w.life.population||{},seen=new Set();
 function emit(kind,a,b,directed=false,reason='resource'){
  if(!live.has(a)||!live.has(b)||a===b)return;
  const eventKey=kind+'|'+(directed?a+'>'+b:key(a,b));if(seen.has(eventKey))return;seen.add(eventKey);
  const r=pair(s,a,b),f=kind==='lesson'?'lessons':kind==='conflict'?'conflicts':kind;
  r[f]=inc(r[f]);s.stats[f]=inc(s.stats[f]);r.lastEvidence=w.tick;if(kind==='conflict')r.lastConflict=w.tick;
  log(s,kind,w.tick,[a,b],null,directed?{from:a,to:b,reason}:{reason});
 }
 const choice=root.GenesisConflict?.receipt(w);
 if(choice?.kind==='share')emit('help',choice.a,choice.b,true,'supply');
 else if(choice&&['quarrel','victory','capture'].includes(choice.kind))emit('conflict',choice.a,choice.b);
 const lesson=root.GenesisKitchen?.lesson(w);
 if(lesson)emit('lesson',lesson.reader,lesson.cook,true,'practice');
 if(root.GenesisMeeting?.taught(w))emit('lesson','A','B',true,'practice');
 // Only this actual post-step tick; saved historical receipts are not replayed.
 for(const e of (w.aid?.history||[]))if(e.tick===w.tick&&e.result==='served'&&Number.isFinite(e.before)&&e.before>e.after)emit('help',e.caller==='A'?'B':'A',e.caller==='A'?'A':'B',e.caller==='A'||e.caller==='B','supply');
 for(const e of (w.relationship?.history||[]))if(e.tick===w.tick&&e.kind==='conflict')emit('conflict','A','B');
 for(const e of (w.peer?.relationship?.history||[]))if(e.tick===w.tick&&e.kind==='conflict')emit('conflict','A','B');
 for(const e of (p.social?.log||[]))if(e.tick===w.tick){
  if(e.kind==='transfer')emit('help',e.peer,e.actor,true,'supply');
  if(e.kind==='lesson')emit('lesson',e.peer,e.actor,true,'practice');
  if(e.kind==='contest')emit('conflict',e.actor,e.peer);
 }
 for(const e of (p.exchange?.log||[]))if(e.tick===w.tick&&e.kind==='trade')emit('exchange',e.actor,e.peer,false,'trade');
 for(const e of (p.apprentice?.log||[]))if(e.tick===w.tick)emit('lesson',e.teacher,e.learner,true,'practice');
}
function updateGroups(w,s,live){
 const adjacency=Object.fromEntries([...live].map(id=>[id,[]]));
 const sameGroup=(a,b)=>s.groups.some(g=>g.members.includes(a)&&g.members.includes(b));
 // A connection through a third neighbour cannot put a captive back with the
 // former captor. Keep existing unrelated links until both choose to reconcile.
 const barred=Object.entries(w.life?.conflict?.memory||{}).filter(([,m])=>m.freed).map(([k])=>k.split('.'));
 const component=id=>{
  const seen=new Set([id]);
  for(const node of seen)for(const next of adjacency[node])seen.add(next);
  return seen;
 };
 for(const [id,r] of Object.entries(s.pairs)){
  const [a,b]=id.split('.');if(!live.has(a)||!live.has(b))continue;
  if(root.GenesisPacts?.separated(w,a,b))continue;
  if(root.GenesisConflict?.apart(w,a)||root.GenesisConflict?.apart(w,b)||root.GenesisConflict?.avoids(w,a,b))continue;
  const positive=r.help+r.lessons+r.exchange>0||r.trust>=15;
  const fresh=r.lastNear!==null&&w.tick-r.lastNear<=90;
  const sufficient=(r.encounters>=2&&r.contacts>=12)||r.dwell>=60;
  const conflicted=r.trust<-12||r.lastConflict!==null&&w.tick-r.lastConflict<=180&&r.conflicts>=3&&r.conflicts>r.help+r.lessons+r.exchange+1;
  const keep=sameGroup(a,b)&&positive&&((r.encounters>=2&&r.contacts>=12)||r.contacts>=60)&&r.lastNear!==null&&w.tick-r.lastNear<=480&&!conflicted;
  if((positive&&fresh&&sufficient&&!conflicted)||keep){
   if(barred.length){
    const left=component(a),right=component(b);
    if(barred.some(([x,y])=>left.has(x)&&right.has(y)||left.has(y)&&right.has(x)))continue;
   }
   adjacency[a].push(b);adjacency[b].push(a);
  }
 }
 const checked=new Set(),components=[];
 for(const a of [...live].sort()){
  if(checked.has(a))continue;const members=[],q=[a];checked.add(a);
  while(q.length){const x=q.shift();members.push(x);for(const b of adjacency[x])if(!checked.has(b)){checked.add(b);q.push(b)}}
  if(members.length>=2)components.push(members.sort());
 }
 // A group survives as long as at least two of its members stay together.
 // Keep the largest continuing core. Ties favour the older group, then stable IDs.
 const prior=s.groups,now=w.tick;
 if(prior.length===components.length&&prior.every((g,i)=>g.members.length===components[i].length&&
     g.members.every((id,j)=>id===components[i][j]))){
  for(const g of prior)g.last=now;return;
 }
 const links=[];
 for(const g of prior)for(const members of components){
  const size=g.members.filter(id=>members.includes(id)).length;
  if(size>=2)links.push({g,members,size});
 }
 links.sort((a,b)=>b.size-a.size||a.g.formed-b.g.formed||+a.g.id.slice(1)-(+b.g.id.slice(1)));
 const inherited=new Map(),kept=new Set();
 for(const {g,members} of links)if(!kept.has(g)&&!inherited.has(members)){
  inherited.set(members,g);kept.add(g);
 }
 function change(kind,ids,group,extra){
  const field={join:'joins',leave:'leaves',merge:'merges',split:'splits'}[kind]||kind;
  s.stats[field]=inc(s.stats[field]);log(s,kind,now,ids,group,extra);
 }
 function cause(ids,leaving){
  if(leaving&&ids.some(id=>!live.has(id)))return 'missing';
  const edges=ids.flatMap((id,i)=>ids.slice(i+1).map(other=>s.pairs[key(id,other)])).filter(Boolean);
  if(!leaving)return edges.some(r=>r.help+r.exchange+r.lessons>0)?'cooperation':'trust';
  if(edges.some(r=>r.trust < -12||r.lastConflict!==null&&now-r.lastConflict<=180&&r.conflicts>=3&&r.conflicts>r.help+r.lessons+r.exchange+1))return 'conflict';
  return edges.every(r=>r.lastNear===null||now-r.lastNear>480)?'away':'links';
 }
 const next=[];
 for(const members of components){
  const old=inherited.get(members);
  if(!old&&s.serial>=MAX)continue;
  const group={id:old?.id||'G'+(++s.serial),members,formed:old?.formed??now,last:now};
  next.push(group);
  const parents=links.filter(x=>x.members===members).map(x=>x.g);
  if(!old){
   if(parents.length)change('split',members,group.id,{other:parents[0].id,reason:'membership'});
   else change('formed',members,group.id,{reason:cause(members,false)});
  }
  for(const g of parents)if(g!==old&&!kept.has(g)){
   change('merge',members,group.id,{other:g.id,reason:'membership'});
  }
  if(old)for(const id of members){
   if(old.members.includes(id)||parents.some(g=>!kept.has(g)&&g.members.includes(id)))continue;
   const edges=adjacency[id].map(k=>s.pairs[key(id,k)]);
   const reason=edges.some(r=>r.help+r.exchange+r.lessons>0)?'cooperation':'trust';
   change('join',members,group.id,{member:id,reason});
  }
 }
 for(const g of prior){
  const continued=next.find(x=>x.id===g.id);
  if(!continued){
   if(!links.some(x=>x.g===g))change('dissolved',g.members,g.id,{reason:cause(g.members,true)});
   continue;
  }
  for(const id of g.members){
   if(continued.members.includes(id)||links.some(x=>x.g===g&&x.members.includes(id)&&!inherited.has(x.members)))continue;
   const left=continued.members.filter(x=>g.members.includes(x));
   const related=left.map(x=>s.pairs[key(id,x)]).filter(Boolean);
   const reason=!live.has(id)?'missing':related.every(r=>r.lastNear===null||now-r.lastNear>480)?'away':
    related.some(r=>r.trust < -12||r.lastConflict!==null&&now-r.lastConflict<=180&&r.conflicts>=3&&r.conflicts>r.help+r.exchange+r.lessons+1)?'conflict':'links';
   change('leave',g.members,g.id,{member:id,reason});
  }
 }
 s.groups=next;
}
function after(w){
 const s=state(w);
 if(!s?.active||s.joined===null||!w.peer||!time(w.tick,Number.MAX_SAFE_INTEGER)||w.tick<s.joined||s.lastTick!==null&&w.tick<=s.lastTick)return false;
 const list=actors(w),live=new Set(list.map(([id])=>id)),prior=s.lastTick;s.lastTick=w.tick;
 for(const id of Object.keys(s.pairs)){const [a,b]=id.split('.');if(!live.has(a)||!live.has(b))delete s.pairs[id]}
 for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
  const [a,aa]=list[i],[b,bb]=list[j],r=pair(s,a,b),near=dist(aa,bb)<=24;
  r.trust=cap(currentTrust(w,a,b),-100,100);
  if(!near){r.dwell=0;r.nearSince=null;r.met=false;continue}
  if(r.lastNear===null||prior!==w.tick-1||r.lastNear!==w.tick-1){r.dwell=0;r.nearSince=w.tick;r.met=false}
  r.contacts=inc(r.contacts);r.dwell=inc(r.dwell);r.lastNear=w.tick;s.stats.contacts=inc(s.stats.contacts);
  if(!r.met&&r.dwell>=3){r.met=true;r.encounters=inc(r.encounters);s.stats.encounters=inc(s.stats.encounters);log(s,'encounter',w.tick,[a,b],null,{reason:'near'});}
 }
 facts(w,s,live);root.GenesisPacts?.crews(w);updateGroups(w,s,live);return true;
}
function status(w){
 const s=state(w);if(!s)return null;
 return {active:s.active,started:s.started,joined:s.joined,solo:{...s.solo,distinct:s.solo.distinct.slice(),last:s.solo.last?{...s.solo.last}:null},stats:{...s.stats},groups:s.groups.map(g=>({...g,members:g.members.slice()})),events:s.events.slice(0,16).map(e=>({...e,actors:e.actors.slice()}))};
}
const api={start,restore,join,after,status,community};root.GenesisOrigin=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
