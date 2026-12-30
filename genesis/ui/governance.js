/* Genesis 25.0: revisable local conservation rules, grounded in observed source shortages. */
(function(root){
'use strict';
const kinds=['food','water'],sources={food:'grove',water:'spring'};
const WINDOW=240,COOLDOWN=45,TERM=720,PROPOSAL_TTL=180,MAX_LOG=72;
const purposes=['reserve','production','direct','private'];
const valid=id=>id==='A'||id==='B'||typeof id==='string'&&/^C[1-9][0-9]{0,5}$/.test(id);
const safe=(n,t)=>Number.isSafeInteger(n)&&n>=0&&n<=t;
const count=n=>Number.isSafeInteger(n)&&n>=0?Math.min(1000000,n):0;
const inc=n=>Math.min(1000000,count(n)+1);
const point=a=>a&&Number.isFinite(a.x)&&Number.isFinite(a.y)&&a.x>=0&&a.x<=360&&a.y>=0&&a.y<=280;
const distance=(a,b)=>point(a)&&point(b)?Math.hypot(a.x-b.x,a.y-b.y):Infinity;
const norm=k=>k==='grove'?'food':k==='spring'?'water':k;
const need=(a,k)=>k==='food'?a.hunger:a.thirst;
const maxNeed=a=>Math.max(a.hunger,a.thirst,a.fatigue);
const ids=p=>new Set(['A','B',...(p.members||[]).map(x=>x.id).filter(valid)]);
const actor=(w,p,id)=>id==='A'?w:id==='B'?w.peer:p.members?.find(x=>x.id===id);
const adult=(w,a,id)=>id==='A'||id==='B'||w.tick-a.born>=360;
const alive=a=>a&&point(a)&&[a.hunger,a.thirst,a.fatigue].every(Number.isFinite)&&(a.health??100)>0;
const resource=(w,k)=>w.life?.[sources[k]];
const fresh=t=>({floor:1,since:t,expires:null,proposer:null,yes:[],no:[]});
const blank=()=>({yes:0,no:0,shortages:0,deferrals:0,allocations:0,protected:0,bypasses:0});
function restore(old,tick,members){
 const live=ids({members}),s={rules:{},proposals:{},opinions:{},log:[],seen:{},next:{food:tick,water:tick},tick,
  observed:count(old?.observed),deferred:count(old?.deferred),allocations:count(old?.allocations),bypasses:count(old?.bypasses),
  meetings:count(old?.meetings),agreements:count(old?.agreements),rejections:count(old?.rejections),reviews:count(old?.reviews)};
 for(const k of kinds){
  const r=old?.rules?.[k];s.rules[k]=fresh(r?.floor===1&&safe(r.since,tick)?r.since:tick);
  if(r&&r.floor===2&&safe(r.since,tick)&&Number.isSafeInteger(r.expires)&&r.expires>tick&&r.expires<=r.since+TERM&&valid(r.proposer)){
   const yes=[...new Set((Array.isArray(r.yes)?r.yes:[]).filter(valid))].slice(0,12),no=[...new Set((Array.isArray(r.no)?r.no:[]).filter(x=>valid(x)&&!yes.includes(x)))].slice(0,12);
   if(yes.length>=2&&yes.length>no.length)s.rules[k]={floor:2,since:r.since,expires:r.expires,proposer:r.proposer,yes,no};
  }
  const q=old?.proposals?.[k];
  if(q&&[1,2].includes(q.floor)&&q.floor!==s.rules[k].floor&&live.has(q.proposer)&&safe(q.tick,tick)&&tick-q.tick<PROPOSAL_TTL&&['shortage','review'].includes(q.reason))
   s.proposals[k]={floor:q.floor,proposer:q.proposer,tick:q.tick,reason:q.reason};
  const n=old?.next?.[k];if(Number.isSafeInteger(n)&&n>=0&&n<=tick+TERM)s.next[k]=n;
 }
 for(const id of live){
  s.opinions[id]=Object.fromEntries(kinds.map(k=>[k,Object.fromEntries(Object.entries(blank()).map(([f])=>[f,count(old?.opinions?.[id]?.[k]?.[f])]))]));
 }
 for(const e of (Array.isArray(old?.log)?old.log.slice(0,MAX_LOG):[])){
  if(!e||!safe(e.tick,tick)||!kinds.includes(e.resource)||!['shortage','deferred','propose','agree','reject','expire','allocation','bypass'].includes(e.kind))continue;
  const out={kind:e.kind,resource:e.resource,tick:e.tick};
  if(valid(e.actor))out.actor=e.actor;
  if(['propose','agree','reject'].includes(e.kind)&&[1,2].includes(e.floor))out.floor=e.floor;
  if(['agree','reject'].includes(e.kind)){
   out.yes=[...new Set((Array.isArray(e.yes)?e.yes:[]).filter(valid))].slice(0,12);
   out.no=[...new Set((Array.isArray(e.no)?e.no:[]).filter(x=>valid(x)&&!out.yes.includes(x)))].slice(0,12);
  }
  if(['shortage','deferred','allocation','bypass'].includes(e.kind)&&Number.isSafeInteger(e.stock)&&e.stock>=0&&e.stock<=12)out.stock=e.stock;
  if(purposes.includes(e.purpose))out.purpose=e.purpose;
  s.log.push(out);
 }
 for(const [key,t] of Object.entries(old?.seen||{}).slice(0,64)){
  const [id,k,reason,...rest]=key.split('|');
  if(!rest.length&&live.has(id)&&kinds.includes(k)&&['shortage','deferred','allocation'].includes(reason)&&safe(t,tick)&&tick-t<=WINDOW)s.seen[key]=t;
 }
 return s;
}
function opinion(s,id,k){return (s.opinions[id]||(s.opinions[id]=Object.fromEntries(kinds.map(x=>[x,blank()]))))[k]}
function log(s,e){s.log.unshift(e);s.log.length=Math.min(MAX_LOG,s.log.length)}
function evidence(s,w,id,k,kind,stock,purpose){
 const key=[id,k,kind].join('|'),last=s.seen[key];
 if(safe(last,w.tick)&&w.tick-last<COOLDOWN)return false;
 s.seen[key]=w.tick;const o=opinion(s,id,k);
 if(kind==='shortage'){s.observed=inc(s.observed);o.shortages=inc(o.shortages)}
 else{s.deferred=inc(s.deferred);o.deferrals=inc(o.deferrals)}
 log(s,{kind,resource:k,tick:w.tick,actor:id,stock,purpose});return true;
}
function canHarvest(w,p,a,id,k,purpose='reserve'){
 k=norm(k);const s=p?.governance,src=resource(w,k);
 if(!s||!kinds.includes(k))return true;
 if(!valid(id)||!alive(a)||actor(w,p,id)!==a||!src||distance(a,src)>11||!Number.isInteger(src.supply))return true;
 // The original simulation retains responsibility for minimum stock and physical harvesting legality.
 if(src.supply<=1&&need(a,k)>=48)evidence(s,w,id,k,'shortage',src.supply,purposes.includes(purpose)?purpose:'reserve');
 const r=s.rules[k],protect=r.floor===2&&r.expires>w.tick;
 if(!protect||purpose==='direct'||need(a,k)>=75)return true;
 if(src.supply<=r.floor&&src.supply>1){
  evidence(s,w,id,k,'deferred',src.supply,purposes.includes(purpose)?purpose:'reserve');return false;
 }
 return true;
}
function recordAllocation(w,p,a,id,k,purpose,before,after){
 k=norm(k);const s=p?.governance,src=resource(w,k);
 if(!s||!kinds.includes(k)||!purposes.includes(purpose)||!valid(id)||actor(w,p,id)!==a||!alive(a)||distance(a,src)>11||
  !Number.isInteger(before)||!Number.isInteger(after)||after<0||before-after!==1||src.supply!==after)return false;
 const key=[id,k,'allocation'].join('|');if(s.seen[key]===w.tick)return false;s.seen[key]=w.tick;
 const o=opinion(s,id,k),r=s.rules[k],protect=r.floor===2&&r.expires>w.tick;
 o.allocations=inc(o.allocations);s.allocations=inc(s.allocations);
 const bypass=protect&&after<r.floor&&(purpose==='direct'||need(a,k)>=75);
 if(bypass){o.bypasses=inc(o.bypasses);s.bypasses=inc(s.bypasses);log(s,{kind:'bypass',resource:k,tick:w.tick,actor:id,stock:after,purpose})}
 else if(protect&&after>=r.floor)o.protected=inc(o.protected);
 return true;
}
function recent(s,w,k,kind){return s.log.filter(e=>e.resource===k&&e.kind===kind&&w.tick-e.tick<=WINDOW)}
function propose(w,p,k,floor,reason,events){
 const s=p.governance,live=ids(p);
 const e=events.find(x=>live.has(x.actor)&&alive(actor(w,p,x.actor)));if(!e)return false;
 s.proposals[k]={floor,reason,tick:w.tick,proposer:e.actor};s.next[k]=w.tick+PROPOSAL_TTL;
 log(s,{kind:'propose',resource:k,tick:w.tick,actor:e.actor,floor});return true;
}
function attend(w,p){
 const camp=w.life?.camp;
 return [...ids(p)].map(id=>({id,a:actor(w,p,id)})).filter(x=>alive(x.a)&&adult(w,x.a,x.id)&&maxNeed(x.a)<75&&distance(x.a,camp)<=20);
}
function vote(w,p,k,q,x){
 const s=p.governance,short=recent(s,w,k,'shortage'),defer=recent(s,w,k,'deferred');
 const mineShort=short.some(e=>e.actor===x.id),mineDeferred=defer.some(e=>e.actor===x.id);
 // Distinct individual votes use actual experience, not generated personalities or arbitrary reputation.
 if(q.floor===2)return mineShort||(!mineDeferred&&short.length>=2&&need(x.a,k)<65);
 return mineDeferred||(!mineShort&&defer.length>=2&&(resource(w,k)?.supply||0)>=2);
}
function meet(w,p,k){
 const s=p.governance,q=s.proposals[k];if(!q||w.tick<=q.tick)return;
 const visitors=attend(w,p),host=visitors.find(x=>x.id===q.proposer);
 // A live proposer and a physically local, consenting group must actually meet.
 if(!host)return;
 const participants=visitors.filter(x=>distance(host.a,x.a)<=20);
 if(participants.length<2)return;
 const yes=[],no=[];
 for(const x of participants){
  const agree=vote(w,p,k,q,x);(agree?yes:no).push(x.id);
  const o=opinion(s,x.id,k);o[agree?'yes':'no']=inc(o[agree?'yes':'no']);
 }
 s.meetings=inc(s.meetings);
 const accepted=yes.length>=2&&yes.length>no.length;
 if(accepted){
  s.agreements=inc(s.agreements);if(q.reason==='review')s.reviews=inc(s.reviews);
  s.rules[k]=q.floor===2?{floor:2,since:w.tick,expires:w.tick+TERM,proposer:q.proposer,yes,no}:fresh(w.tick);
 }else s.rejections=inc(s.rejections);
 log(s,{kind:accepted?'agree':'reject',resource:k,tick:w.tick,actor:q.proposer,floor:q.floor,yes,no});
 delete s.proposals[k];s.next[k]=w.tick+120;
}
function after(w,p){
 const s=p?.governance;if(!s)return;
 s.tick=w.tick;
 if(w.tick%12!==0)return;
 const live=ids(p);
 for(const id of Object.keys(s.opinions))if(!live.has(id))delete s.opinions[id];
 for(const [key,t] of Object.entries(s.seen))if(!live.has(key.split('|')[0])||w.tick-t>WINDOW)delete s.seen[key];
 for(const k of kinds){
  const r=s.rules[k],src=resource(w,k);
  if(r.floor===2&&r.expires<=w.tick){s.rules[k]=fresh(w.tick);log(s,{kind:'expire',resource:k,tick:w.tick})}
  if(src&&Number.isInteger(src.supply)&&src.supply<=1){
   for(const id of live){const a=actor(w,p,id);if(alive(a)&&need(a,k)>=55&&distance(a,src)<=11)evidence(s,w,id,k,'shortage',src.supply,'direct')}
  }
  const q=s.proposals[k];if(q&&(!live.has(q.proposer)||w.tick-q.tick>=PROPOSAL_TTL)){
   delete s.proposals[k];s.next[k]=w.tick+60;
  }
  if(!s.proposals[k]&&w.tick>=s.next[k]){
   const short=recent(s,w,k,'shortage'),defer=recent(s,w,k,'deferred'),active=s.rules[k];
   if(active.floor===1&&short.length>=2)propose(w,p,k,2,'shortage',short);
   else if(active.floor===2&&w.tick-active.since>=120&&defer.length>=2&&(src?.supply||0)>=2&&short.length<=1)
    propose(w,p,k,1,'review',defer);
  }
  meet(w,p,k);
 }
}
function action(w,p,c,walk,actorId=c?.id){
 const s=p?.governance;
 if(!s||!alive(c)||!adult(w,c,actorId)||maxNeed(c)>=48||typeof walk!=='function'||!point(w.life?.camp))return false;
 if(p.community?.jobs?.[actorId]||p.invention?.jobs?.[actorId]||p.exchange?.jobs?.[actorId]||p.apprentice?.profiles?.[actorId]?.plan)return false;
 // Only interested participants may choose to approach an already existing proposal; work and urgent needs remain available.
 const q=kinds.map(k=>({k,q:s.proposals[k]})).find(x=>x.q&&(x.q.proposer===actorId||recent(s,w,x.k,'shortage').some(e=>e.actor===actorId)||recent(s,w,x.k,'deferred').some(e=>e.actor===actorId)));
 if(!q||distance(c,w.life.camp)>90||distance(c,w.life.camp)<=12)return false;
 if(actorId.startsWith('C'))c.goal='explore';walk(c,w.life.camp);return true;
}
function status(p){const s=p?.governance;if(!s)return null;return {rules:s.rules,proposals:s.proposals,observed:s.observed,deferred:s.deferred,allocations:s.allocations,bypasses:s.bypasses,meetings:s.meetings,agreements:s.agreements,rejections:s.rejections,reviews:s.reviews,opinions:s.opinions,log:s.log.slice(0,16)}}
const api={restore,after,action,canHarvest,recordAllocation,status,TERM};root.GenesisGovernance=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
