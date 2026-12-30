/* Genesis 29.0: deterministic integrity audit and conservative orphan-job recovery. */
(function(root){
'use strict';
const CADENCE=240,MAX_LOG=48,MAX_ISSUES=48,MAX_RECOVERY=24,MAX_COUNT=1000000000;
const valid=id=>id==='A'||id==='B'||typeof id==='string'&&/^C[1-9][0-9]{0,5}$/.test(id);
const uid=n=>Number.isSafeInteger(n)&&n>0;
const time=n=>Number.isSafeInteger(n)&&n>=0;
const count=n=>Number.isSafeInteger(n)&&n>=0?Math.min(MAX_COUNT,n):0;
const inc=n=>Math.min(MAX_COUNT,count(n)+1);
const object=o=>o&&typeof o==='object'&&!Array.isArray(o);
const array=a=>Array.isArray(a)?a:[];
const values=o=>object(o)?Object.values(o):[];
const fields=['objects','scannedObjects','uidObjects','members','residents','jobs','scannedJobs','refs','historyEntries','serializedBytes','issues','recoverable','truncated'];
function fresh(){return {audits:0,recovered:0,attempts:0,lastTick:null,last:null,peaks:Object.fromEntries(fields.map(k=>[k,0])),lastIssues:[],log:[]}}
function cleanIssue(e){
 if(!e||typeof e.module!=='string'||e.module.length>32||typeof e.reason!=='string'||e.reason.length>32)return null;
 const out={module:e.module,reason:e.reason,owner:valid(e.owner)?e.owner:typeof e.owner==='string'?e.owner.slice(0,24):null,
  recoverable:e.recoverable===true};
 if(uid(e.ref)||typeof e.ref==='string'&&e.ref.length<=32)out.ref=e.ref;
 return out;
}
function restore(old,tick){
 const s=fresh();
 for(const k of ['audits','recovered','attempts'])s[k]=count(old?.[k]);
 s.lastTick=time(old?.lastTick)&&old.lastTick<=tick?old.lastTick:null;
 if(s.lastTick!==null&&old?.last&&object(old.last)){
  s.last=Object.fromEntries(fields.map(k=>[k,k==='serializedBytes'&&old.last[k]===null?null:count(old.last[k])]));
  if(uid(old.last.objectCap))s.last.objectCap=old.last.objectCap;
  if(uid(old.last.memberCap))s.last.memberCap=old.last.memberCap;
  s.last.jobsByModule={};
  for(const [k,n] of Object.entries(old.last.jobsByModule||{}).slice(0,32))if(/^[A-Za-z0-9-]{1,32}$/.test(k))s.last.jobsByModule[k]=count(n);
 }
 for(const k of fields)s.peaks[k]=count(old?.peaks?.[k]);
 s.lastIssues=array(old?.lastIssues).slice(0,MAX_ISSUES).map(cleanIssue).filter(Boolean);
 for(const e of array(old?.log).slice(0,MAX_LOG)){
  const issue=cleanIssue(e);if(issue&&time(e.tick)&&e.tick<=tick&&e.recovered===true)s.log.push({...issue,tick:e.tick,recovered:true});
 }
 return s;
}
const encoder=typeof TextEncoder==='function'?new TextEncoder():null;
function byteLength(text){
 if(encoder)return encoder.encode(text).length;
 // Deterministic UTF-8 length, even in a VM harness without TextEncoder.
 let n=0;for(let i=0;i<text.length;i++){const cp=text.charCodeAt(i);if(cp<=127)n++;else if(cp<=2047)n+=2;else if(cp>=0xd800&&cp<=0xdbff&&text.charCodeAt(i+1)>=0xdc00&&text.charCodeAt(i+1)<=0xdfff){n+=4;i++}else n+=3}return n;
}
function serializedBytes(w){
 try{return byteLength(JSON.stringify(w))}catch{return null}
}
function locate(w,p){
 const v=w.life||{},out=[];
 const add=(name,state,field,ttl,start,refs,mode=null,owner=null)=>{if(object(state)&&object(state[field]))out.push({name,state,field,ttl,start,refs,mode,owner})};
 const physical=(j,...ks)=>ks.flatMap(k=>Array.isArray(j[k])?j[k]:uid(j[k])?[j[k]]:[]).filter(uid);
 const equipment=j=>array(j.tool?.ids).filter(uid);
 add('materials',v.materials,'jobs',480,'started',j=>[...physical(j,'inputUid'),...equipment(j)],'materials');
 add('workshopEvolution',v.workshopEvolution,'jobs',540,'started',j=>[...physical(j,'inputUid'),...equipment(j)],'workshop');
 add('chains',v.chains,'jobs',480,'started',j=>[...physical(j,'ids'),...equipment(j)],'chains');
 add('materialRoutes',v,'materialRoutes',480,'start',j=>physical(j,'uid'),'route');
 add('workshopRoutes',v,'workshopRoutes',540,'start',j=>physical(j,'uid'),'route');
 add('chainRoutes',v,'chainRoutes',480,'start',j=>physical(j,'ids'),'route');
 add('food',v.foodSystem,'jobs',null,'start',()=>[]);
 const logistics=v.logistics||p.logistics;
 add('logistics',logistics,'jobs',900,'started',j=>physical(j,'uid'),'logistics');
 add('exchange',p.exchange,'jobs',180,'start',()=>[],'exchange');
 add('territories',p.territories,'jobs',1200,'start',j=>physical(j,'ids'),'territories');
 add('regional',p.regional,'routes',480,'start',()=>[],'regional');
 add('governance',p.governance,'proposals',180,'tick',()=>[],'governance',(key,j)=>j.proposer);
 const plans=p.lifeplans||p.lifePlans;
 // Personal long plans may carry a reserved physical job in other modules. Audit-only unless a known explicit cancellation is offered.
 add('lifeplans',plans,'plans',null,'start',()=>[],null);
 add('lifeplans',plans,'jobs',null,'start',j=>physical(j,'uid','ids'),null);
 add('invention',p.invention,'jobs',null,'start',j=>physical(j,'uid','ids'),null);
 add('community',p.community,'jobs',null,'start',()=>[],null);
 add('production',v.production,'jobs',null,'start',j=>physical(j,'uid'),null);
 return out;
}
function canRecover(d,j,reason,w,p){
 if(!['dead-owner','expired','missing-ref','missing-destination'].includes(reason))return false;
 if(d.mode==='materials')return typeof root.GenesisMaterials?.cancel==='function';
 if(d.mode==='workshop')return typeof root.GenesisWorkshopEvolution?.cancel==='function';
 if(d.mode==='chains')return typeof root.GenesisChains?.cancel==='function';
 if(d.mode==='logistics')return typeof root.GenesisLogistics?.cancel==='function';
 if(d.mode==='territories'||d.mode==='regional'||d.mode==='governance'||d.mode==='route')return true;
 if(d.mode==='exchange'){
  // An extant carried/stored token has custody state; only its own exchange module may abandon it.
  const token=array(p.exchange?.tokens).find(t=>t.id===j.token);
  return !token&&(j.kind==='gather'||j.kind==='recover'||j.kind==='deliver');
 }
 return false;
}
function inspect(w,p,opts){
 const issues=[],work=[],objects=array(w.objects),uidMap=new Map();let totalIssues=0,totalRecoverable=0,truncated=0;const live=new Set(['A','B',...array(p.members).map(c=>c.id).filter(valid)]);
 const add=(module,owner,reason,ref,recoverable,d=null,key=null,j=null)=>{
  const issue={module,owner:owner??null,reason,recoverable};if(ref!==undefined&&ref!==null)issue.ref=ref;
  totalIssues++;if(issues.length<MAX_ISSUES)issues.push(issue);if(recoverable){totalRecoverable++;if(work.length<MAX_RECOVERY*2)work.push({d,key,j,issue});}
 };
 const objectScanComplete=objects.length<=256;
 if(!objectScanComplete){truncated+=objects.length-256;add('world',null,'audit-limit',null,false);}
 for(const o of objects.slice(0,256)){
  if(!o||!uid(o.uid))continue;
  if(uidMap.has(o.uid))add('world',null,'duplicate-uid',o.uid,false);
  uidMap.set(o.uid,o);
 }
 const references=new Map(),jobsByModule={};let jobs=0,scannedJobs=0,refs=0;
 const stations=new Set(['camp',...array(p.territories?.outposts).map(o=>o.id)]);
 for(const d of locate(w,p)){
  let checked=0;const map=d.state[d.field];
  for(const key in map){
   if(!Object.prototype.hasOwnProperty.call(map,key))continue;const j=map[key];
   if(j===null||j===undefined)continue;
   jobs++;jobsByModule[d.name]=(jobsByModule[d.name]||0)+1;
   if(checked++>=32){truncated++;if(checked===33)add(d.name,null,'audit-limit',null,false);continue;}scannedJobs++;
   if(!object(j)){add(d.name,key,'invalid-job',null,false);continue}
   const owner=d.owner?d.owner(key,j):key;
   const flag=(reason,ref)=>add(d.name,owner,reason,ref,canRecover(d,j,reason,w,p),d,key,j);
   if(!live.has(owner))flag('dead-owner',owner);
   const started=j[d.start];
   if(d.ttl!==null&&time(started)&&started<=w.tick&&w.tick-started>=(d.mode==='exchange'||d.mode==='governance'?d.ttl:d.ttl+1))flag('expired',started);
   if(d.ttl!==null&&(!time(started)||started>w.tick))flag('invalid-start',null);
   for(const ref of [...new Set(d.refs(j))]){
    refs++;if(!uidMap.has(ref)){if(objectScanComplete)flag('missing-ref',ref);continue}
    const prior=references.get(ref);
    if(prior&&prior!==d.name+'|'+key)add(d.name,owner,'shared-reservation',ref,false);
    else references.set(ref,d.name+'|'+key);
   }
   if(d.mode==='exchange'&&['deliver','recover'].includes(j.kind)&&typeof j.token==='string'&&!array(p.exchange?.tokens).some(t=>t.id===j.token))flag('missing-ref',j.token);
   if(d.mode==='territories'&&j.kind==='repair'&&typeof j.outpost==='string'&&!stations.has(j.outpost))flag('missing-destination',j.outpost);
   if(d.mode==='regional'&&typeof j.destination==='string'&&!stations.has(j.destination))flag('missing-destination',j.destination);
   // Logistics may define additional storage station IDs; only use an explicit verified station list.
   if(d.mode==='logistics'&&Array.isArray(opts.stations)&&typeof j.destinationId==='string'&&!opts.stations.some(x=>x.id===j.destinationId))flag('missing-destination',j.destinationId);
  }
 }
 // Technology has a single work job, distinct from durable tool parts.
 const t=w.life?.technology;
 if(object(t?.job)){
  jobs++;scannedJobs++;jobsByModule.technology=1;const j=t.job;
  if(!live.has(j.actor))add('technology',j.actor,'dead-owner',j.actor,false);
  if(time(j.start)&&w.tick-j.start>650)add('technology',j.actor,'expired',j.start,false);
  for(const ref of array(j.ids).filter(uid)){refs++;if(objectScanComplete&&!uidMap.has(ref))add('technology',j.actor,'missing-ref',ref,false)}
 }
 // 27.0 life plans are preferences, not work ownership; report invalid/expired plans but never cancel physical jobs from them.
 const people=(p.lifeplans||p.lifePlans)?.people;
 if(object(people)){let checked=0;for(const id in people){
  if(!Object.prototype.hasOwnProperty.call(people,id))continue;const plan=people[id]?.plan;if(!plan)continue;
  jobs++;jobsByModule.lifeplans=(jobsByModule.lifeplans||0)+1;
  if(checked++>=16){truncated++;continue;}scannedJobs++;
  if(!live.has(id))add('lifeplans',id,'dead-owner',id,false);
  if(!time(plan.started)||plan.started>w.tick)add('lifeplans',id,'invalid-start',null,false);
  else if(w.tick-plan.started>7200)add('lifeplans',id,'expired',plan.started,false);
  if(time(plan.limit)&&w.tick>=plan.limit)add('lifeplans',id,'stage-overdue',plan.limit,false);
 }}
 // Historical receipts deliberately retain consumed IDs. Count entries, never repair history.
 const states=[w.life?.materials,w.life?.workshopEvolution,w.life?.chains,w.life?.logistics,p.logistics,p.exchange,p.territories,p.governance,p.regional,p.lifeplans||p.lifePlans,p.invention,p.social,p.culture,w.life?.technology];
 let historyEntries=0;const seen=new Set();
 for(const s of states){if(!s||seen.has(s))continue;seen.add(s);for(const name of ['events','log','history','archive','demos'])historyEntries+=array(s[name]).length}
 const metrics={objects:objects.length,scannedObjects:Math.min(objects.length,256),uidObjects:uidMap.size,members:array(p.members).length,residents:live.size,jobs,scannedJobs,refs,historyEntries,serializedBytes:opts.serialize===false?null:serializedBytes(w),issues:totalIssues,recoverable:totalRecoverable,truncated,jobsByModule};
 if(uid(opts.objectCap))metrics.objectCap=opts.objectCap;
 if(uid(opts.memberCap))metrics.memberCap=opts.memberCap;
 return {report:{tick:w.tick,metrics,issues:issues.slice(0,MAX_ISSUES)},work};
}
function audit(w,p=w.life?.population||{},opts={}){return inspect(w,p,opts).report}
function safeCancel(w,p,x){
 const {d,key,j,issue}=x;
 if(d.state[d.field][key]!==j)return false;
 const tick=w.tick;
 try{
  if(d.mode==='materials')return root.GenesisMaterials.cancel(d.state,key,tick)===true;
  if(d.mode==='workshop')return root.GenesisWorkshopEvolution.cancel(d.state,key,tick)===true;
  if(d.mode==='chains')return root.GenesisChains.cancel(d.state,key,tick)===true;
  if(d.mode==='logistics')return root.GenesisLogistics.cancel(d.state,key,tick,'integrity-'+issue.reason)===true;
  if(!canRecover(d,j,issue.reason,w,p))return false;
  // These jobs contain references only, not separate cargo entities. Dropping the bookkeeping
  // releases the reservation and leaves every physical object and all completed history untouched.
  if(d.mode==='exchange'||d.mode==='territories'||d.mode==='regional'||d.mode==='governance'||d.mode==='route'){
   delete d.state[d.field][key];
   if(d.mode==='territories'&&object(d.state.stats))d.state.stats.cancelled=inc(d.state.stats.cancelled);
   if(d.mode==='regional'&&object(d.state.stats))d.state.stats.failed=inc(d.state.stats.failed);
   if(d.mode==='governance'&&object(d.state.next))d.state.next[key]=tick+60;
   return true;
  }
 }catch{}
 return false;
}
// Called after the carrier itself has released a timed-out job. Audit
// recovery must never discard the private portion to fix a reference.
function exchangeTimeout(w,id,started){
 const s=w.life?.healthcheck;
 if(!s||!valid(id)||!time(started)||w.life.population?.exchange?.jobs[id])return;
 s.attempts=inc(s.attempts);s.recovered=inc(s.recovered);
 s.log.unshift({module:'exchange',owner:id,reason:'expired',recoverable:true,ref:started,tick:w.tick,recovered:true});
 s.log.length=Math.min(MAX_LOG,s.log.length);
}
function recover(w,p=w.life?.population||{},opts={}){
 const s=w.life?.healthcheck;if(!s)return {attempted:0,recovered:0};
 const {work}=inspect(w,p,{...opts,serialize:false}),seen=new Set();let attempted=0,recovered=0;
 for(const x of work){
  const key=x.d.name+'|'+x.d.field+'|'+x.key;if(seen.has(key))continue;seen.add(key);
  if(attempted>=MAX_RECOVERY)break;
  attempted++;if(safeCancel(w,p,x)){
   recovered++;s.log.unshift({...x.issue,tick:w.tick,recovered:true});s.log.length=Math.min(MAX_LOG,s.log.length);
  }
 }
 s.attempts=Math.min(MAX_COUNT,count(s.attempts)+attempted);s.recovered=Math.min(MAX_COUNT,count(s.recovered)+recovered);
 return {attempted,recovered};
}
function after(w,p=w.life?.population||{},opts={}){
 const s=w.life?.healthcheck;if(!s||!time(w.tick)||s.lastTick!==null&&w.tick-s.lastTick<CADENCE)return null;
 if(opts.recover!==false)recover(w,p,opts);
 const r=audit(w,p,opts);s.audits=inc(s.audits);s.lastTick=w.tick;s.last=r.metrics;s.lastIssues=r.issues;
 for(const k of fields)if(Number.isSafeInteger(r.metrics[k]))s.peaks[k]=Math.max(count(s.peaks[k]),r.metrics[k]);
 return r;
}
function status(w){
 const s=w.life?.healthcheck;if(!s)return null;
 return {audits:s.audits,recovered:s.recovered,attempts:s.attempts,lastTick:s.lastTick,last:s.last?{...s.last,jobsByModule:{...s.last.jobsByModule}}:null,
  peaks:{...s.peaks},issues:s.lastIssues.map(x=>({...x})),log:s.log.slice(0,12).map(x=>({...x}))};
}
const api={restore,audit,recover,exchangeTimeout,after,status,serializedBytes,byteLength,CADENCE,MAX_LOG,MAX_ISSUES};root.GenesisHealthcheck=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
