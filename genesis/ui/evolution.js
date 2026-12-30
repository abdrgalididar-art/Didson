/* Genesis 30 — bounded, individual feedback from existing physical activities.
 * Never issues jobs or modifies actors, stocks, objects, skills, births or deaths. */
(function(root){
'use strict';
const ACTIVITIES=['food','technology','materials','workshop','exchange','economy','territories','logistics','culture','invention','apprentice','regional','chains'];
const ID=/^C[1-9][0-9]{0,5}$/, MAX=1000000, WINDOW=160, AGE=7200, MAX_CONTEXTS=12, MAX_LOG=48;
const num=(v,max=MAX)=>Number.isFinite(v)&&v>=0?Math.min(v,max):0;
const count=v=>Math.floor(num(v)), time=(v,t)=>Number.isSafeInteger(v)&&v>=0&&v<=t;
const dist=(a,b)=>[a?.x,a?.y,b?.x,b?.y].every(Number.isFinite)?Math.hypot(a.x-b.x,a.y-b.y):Infinity;
const safe=c=>ID.test(c?.id||'')&&[c.hunger,c.thirst,c.fatigue,c.health].every(Number.isFinite)&&Math.max(c.hunger,c.thirst,c.fatigue)<43&&c.health>=60;
const adult=(w,c)=>Number.isFinite(c.born)&&w.tick-c.born>=360;
const inc=(x,n=1)=>Math.min(MAX,num(x)+n);
const known=k=>ACTIVITIES.includes(k);
const season=w=>{const k=root.GenesisEcology?.season?.(w.tick)?.id;return ['spring','summer','autumn','winter'].includes(k)?k:'unknown'};
function context(w,p,c){
 const nearby=[w.life?.grove,w.life?.spring].filter(s=>dist(c,s)<=32&&Number.isFinite(s.supply));
 const scarce=nearby.some(s=>s.supply<=1), plenty=nearby.some(s=>s.supply>=2);
 const territory=(p.territories?.outposts||[]).some(s=>s.condition>=.4&&dist(c,s)<=32)?'outpost':dist(c,w.life?.camp)<=32?'camp':'wild';
 return territory+':'+(scarce?'scarce':plenty?'supplied':'unknown')+':'+season(w);
}
const goodContext=k=>typeof k==='string'&&/^(camp|outpost|wild):(scarce|supplied|unknown):(spring|summer|autumn|winter|unknown)$/.test(k);
const val=(o,k)=>Number.isFinite(o?.[k])&&o[k]>=0?num(o[k]):0;
const sum=(o,keys)=>keys.reduce((n,k)=>n+val(o,k),0);
const logOf=(s,list,id,tick,kinds)=>new Set((s?.[list]||[]).slice(0,100).filter(e=>e.actor===id&&e.tick===tick&&kinds.includes(e.event||e.kind)).map(e=>[e.event||e.kind,e.uid??e.token??e.outpost??e.cell??e.fixture??e.recipe??'',e.tick].join('|')));
// Counters only from the actor's own existing evidence. Rolling log events are compared as keys at the current tick, not counted as a lifetime total.
function evidence(w,p,c,k){
 const id=c.id,l=w.life||{}, books=l.workshopEvolution||l.workshop||l.workshopevolution;
 let n=0,failed=0,events=new Set();
 switch(k){
 case 'food':n=sum(l.foodSystem?.skills?.[id],['harvest','cook']);break;
 case 'technology':events=logOf(l.technology,'log',id,w.tick,['build','repair','upgrade','produce','built','repaired']);n=(l.technology?.tools||[]).filter(x=>x.creator===id).length;break;
 case 'materials':events=logOf(l.materials,'events',id,w.tick,['harvest','transform']);break;
 case 'workshop':n=sum(books?.books?.[id],['wood','panel']);failed=val(books?.books?.[id],'failed');break;
 case 'exchange':n=sum(p.exchange?.accounts?.[id],['gathered','gave','tradeRelief']);break;
 case 'economy':n=sum(p.community?.accounts?.[id],['food','water']);break;
 case 'territories':n=(p.territories?.people?.[id]?.visited||[]).length;events=logOf(p.territories,'log',id,w.tick,['build','repair','rest']);break;
 case 'logistics':events=logOf(l.logistics||p.logistics,'log',id,w.tick,['deliver']);break;
 case 'culture':n=Object.values(p.culture?.books?.[id]?.words||{}).filter(x=>x?.confirmed!=null).length;break;
 case 'invention':n=val(p.invention?.books?.[id],'correct');failed=val(p.invention?.books?.[id],'incorrect');break;
 case 'apprentice':n=Object.values(p.apprentice?.profiles?.[id]?.skills||{}).reduce((n,x)=>n+val(x,'lessons'),0);break;
 case 'regional':n=sum(p.regional?.people?.[id]?.stats,['strategies','exchanges']);failed=val(p.regional?.people?.[id]?.stats,'failed');break;
 case 'chains':events=logOf(l.chains||p.chains,'events',id,w.tick,['bread','fixture','repair','use']);break;
 }
 return {n:num(n),failed,events};
}
const blank=()=>({wins:0,misses:0,cost:0,attempts:0,last:0,run:0,runCost:0});
function clean(x,t){const b=blank();for(const k of ['wins','misses','attempts'])b[k]=count(x?.[k]);b.cost=num(x?.cost,MAX*8);b.last=time(x?.last,t)?x.last:0;
 if(time(x?.run,WINDOW-1)&&x.run<=b.attempts&&time(x.last,t)){
  b.run=x.run;b.runCost=num(x.runCost,b.run*8);
 }
 return b}
function fresh(){return {all:{},contexts:{},last:null,pending:{},born:null,parent:null}}
function row(v,k,t){const r=v[k]||(v[k]=blank());r.last=t;return r}
function restore(old,tick,members=[]){
 const v={version:1,people:{},archive:[],log:[],stats:{success:count(old?.stats?.success),failed:count(old?.stats?.failed)}};
 for(const c of members.slice(0,10)){
  if(!ID.test(c.id))continue;const raw=old?.people?.[c.id],m=fresh();m.born=c.born;m.parent=typeof c.parent==='string'?c.parent.slice(0,24):null;
  for(const a of ACTIVITIES)if(raw?.all?.[a])m.all[a]=clean(raw.all[a],tick);
  for(const [k,b] of Object.entries(raw?.contexts||{}).filter(([k])=>goodContext(k)).slice(0,MAX_CONTEXTS)){m.contexts[k]={};for(const a of ACTIVITIES)if(b?.[a])m.contexts[k][a]=clean(b[a],tick)}
  v.people[c.id]=m;
 }
 for(const x of (Array.isArray(old?.archive)?old.archive:[]).slice(0,24))if(ID.test(x?.id||'')&&time(x.tick,tick))v.archive.push({id:x.id,tick:x.tick,born:time(x.born,tick)?x.born:null,success:count(x.success),failed:count(x.failed)});
 for(const x of (Array.isArray(old?.log)?old.log:[]).slice(0,MAX_LOG))if(ID.test(x?.id||'')&&known(x.activity)&&goodContext(x.context)&&time(x.tick,tick)&&['success','no-result'].includes(x.kind))v.log.push({id:x.id,activity:x.activity,context:x.context,tick:x.tick,kind:x.kind,cost:num(x.cost,WINDOW*8)});
 return v;
}
// JSON cannot carry a Set of event keys. Rebuild the baseline from the
// restored world, so a pending action can only benefit from new evidence.
function resume(w,raw){
 const p=w.life?.population,v=p?.evolution;if(!v)return;
 for(const c of p.members){
  const m=v.people[c.id],prior=raw?.people?.[c.id];
  if(!m||!prior||prior.born!==c.born)continue;
  const last=prior.last;
  if(known(last?.activity)&&last.tick===m.all[last.activity]?.last&&time(last.tick,w.tick)&&last.tick>=c.born)
   m.last={tick:last.tick,activity:last.activity};
  for(const k of ACTIVITIES){
   const q=prior.pending?.[k];
   if(!q||!time(q.tick,w.tick)||q.tick<c.born||w.tick-q.tick>180||!goodContext(q.context)||
     m.all[k]?.last!==q.tick||m.contexts[q.context]?.[k]?.last!==q.tick||!m.all[k].attempts)continue;
   m.pending[k]={tick:q.tick,context:q.context,evidence:evidence(w,p,c,k)};
  }
 }
}
function person(w,p,c){if(!p.evolution.people[c.id]){const r=fresh();r.born=c.born;r.parent=c.parent||null;p.evolution.people[c.id]=r}return p.evolution.people[c.id]}
function contextRows(m,k){if(!m.contexts[k]){
 if(Object.keys(m.contexts).length>=MAX_CONTEXTS){const old=Object.keys(m.contexts).sort((a,b)=>Math.max(0,...Object.values(m.contexts[a]).map(r=>r.last))-Math.max(0,...Object.values(m.contexts[b]).map(r=>r.last)))[0];delete m.contexts[old]}
 m.contexts[k]={}}return m.contexts[k]}
function before(w,p,c,activity){if(!p?.evolution||!safe(c)||!adult(w,c)||!known(activity))return null;return {id:c.id,tick:w.tick,activity,context:context(w,p,c),evidence:evidence(w,p,c,activity),x:c.x,y:c.y,hunger:c.hunger,thirst:c.thirst,fatigue:c.fatigue}}
function log(v,x){v.log.unshift(x);v.log.length=Math.min(MAX_LOG,v.log.length)}
function record(w,p,c,k,handled,b){
 if(!b||!p?.evolution||!known(k)||b.id!==c.id||b.tick!==w.tick||b.activity!==k||!goodContext(b.context))return false;
 const v=p.evolution,m=person(w,p,c);if(m.last?.tick===w.tick)return false;
 const now=evidence(w,p,c,k);
 const delta=now.n-b.evidence.n;
 const earned=(delta>0&&delta<=60)||[...now.events].some(e=>!b.evidence.events.has(e));
 // False/no-op calls are not failed work; only actual selected, handled work accrues effort.
 const failedOutcome=now.failed>b.evidence.failed&&now.failed-b.evidence.failed<=5;if(!handled&&!earned&&!failedOutcome)return false;m.last={tick:w.tick,activity:k};m.pending[k]={tick:w.tick,context:b.context,evidence:now};
 const cost=Math.min(8,Math.max(0,c.fatigue-b.fatigue)+Math.max(0,c.hunger-b.hunger)+Math.max(0,c.thirst-b.thirst)+Math.min(8,dist(c,b))*.15);
 const rows=[row(m.all,k,w.tick),row(contextRows(m,b.context),k,w.tick)];
 let failed=false;
 for(const r of rows){r.attempts=inc(r.attempts);r.run++;r.runCost+=cost;
  if(earned){r.wins=inc(r.wins);r.cost=inc(r.cost,r.runCost);r.run=0;r.runCost=0}
  else if(failedOutcome||r.run>=WINDOW){r.misses=inc(r.misses);r.cost=inc(r.cost,r.runCost);r.run=0;r.runCost=0;if(r===rows[0])failed=true}
 }
 if(earned||failed){const kind=earned?'success':'no-result';v.stats[earned?'success':'failed']=inc(v.stats[earned?'success':'failed']);log(v,{id:c.id,activity:k,context:b.context,tick:w.tick,kind,cost})}
 return earned;
}
function learned(r,t){if(!r||r.wins+r.misses<2)return 0;const samples=r.wins+r.misses;
 const freshness=Math.max(.25,1-Math.max(0,t-r.last)/AGE);
 const reliability=Math.min(1,samples/5),cost=Math.min(2,r.cost/Math.max(1,samples)/45);
 return freshness*reliability*Math.max(-3,Math.min(3,(r.wins-r.misses)*3/samples-cost));}
function score(w,p,c,k){
 if(!p?.evolution||!safe(c)||!adult(w,c)||!known(k))return 0;
 const m=p.evolution.people[c.id];if(!m)return 0;
 const global=learned(m.all[k],w.tick),local=learned(m.contexts[context(w,p,c)]?.[k],w.tick);
 return Math.max(-3,Math.min(3,global*.35+local*.65));
}
function rank(w,p,c,available){const list=Array.isArray(available)?available.slice():[];return list.map((a,i)=>({a,i,s:score(w,p,c,typeof a==='string'?a:a?.key)})).sort((a,b)=>b.s-a.s||a.i-b.i).map(x=>x.a)}
function after(w,p){if(!p?.evolution)return;const live=new Set(p.members.map(c=>c.id));for(const c of p.members)if(ID.test(c.id)){const m=person(w,p,c);for(const [k,q] of Object.entries(m.pending)){if(w.tick-q.tick>180){delete m.pending[k];continue}const e=evidence(w,p,c,k),d=e.n-q.evidence.n,earned=d>0&&d<=60||[...e.events].some(x=>!q.evidence.events.has(x));q.evidence=e;if(!earned)continue;const v=p.evolution;for(const r of [row(m.all,k,w.tick),row(contextRows(m,q.context),k,w.tick)]){r.wins=inc(r.wins);r.cost=inc(r.cost,r.runCost);r.run=0;r.runCost=0}v.stats.success=inc(v.stats.success);log(v,{id:c.id,activity:k,context:q.context,tick:w.tick,kind:'success',cost:0});delete m.pending[k]}}for(const id of Object.keys(p.evolution.people))if(!live.has(id)){const m=p.evolution.people[id],v=p.evolution;v.archive.unshift({id,tick:w.tick,born:m.born,success:Object.values(m.all).reduce((n,r)=>inc(n,r.wins),0),failed:Object.values(m.all).reduce((n,r)=>inc(n,r.misses),0)});v.archive.length=Math.min(24,v.archive.length);delete v.people[id]}}
function summary(p,id){const m=p?.evolution?.people?.[id];return m?{born:m.born,parent:m.parent,all:m.all,contexts:m.contexts}:null}
function status(w,p){return p?.evolution?{stats:p.evolution.stats,log:p.evolution.log,archive:p.evolution.archive,people:p.members.map(c=>({id:c.id,context:context(w,p,c),scores:Object.fromEntries(ACTIVITIES.map(k=>[k,score(w,p,c,k)])),...summary(p,c.id)}))}:null}
const api={restore,resume,before,record,after,score,rank,summary,status,context,activities:ACTIVITIES};root.GenesisEvolution=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
