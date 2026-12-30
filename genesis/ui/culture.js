/* Genesis 14.0: grounded symbolic vocabulary and community practices.
 * All observations, lessons and commitments are simulated physical events.
 * This is a bounded model of cultural transmission, not natural language/AI.
 */
(function(root){
'use strict';
const CAP=12, LOG=72, ARCHIVE=36, COOLDOWN=24, LEARN_WINDOW=100;
const kinds=['food','water'], sites={food:'grove',water:'spring',camp:'camp'}, syllables=['ka','ta','mi','so','lu','na','ri','fe','bo','ze','ha','vi'];
const validId=x=>typeof x==='string'&&(/^(?:[AB]|C[1-9][0-9]{0,5})$/).test(x);
const validKey=k=>typeof k==='string'&&(Object.hasOwn(sites,k)||/^o(?:[0-9]|[1-9][0-9]{1,2})$/.test(k));
const validWord=x=>typeof x==='string'&&/^[a-z]{4,8}$/.test(x);
const time=(v,t)=>Number.isSafeInteger(v)&&v>=0&&v<=t;
const count=x=>Number.isSafeInteger(x)&&x>=0?Math.min(1000000,x):0;
const distance=(a,b)=>a&&b&&[a.x,a.y,b.x,b.y].every(Number.isFinite)?Math.hypot(a.x-b.x,a.y-b.y):Infinity;
const needs=c=>Math.max(c.hunger??100,c.thirst??100,c.fatigue??100);
const blank=()=>({words:{},observations:{}});
function records(old,tick){
  if(!old||typeof old!=='object')return blank();
  const b=blank();
  for(const [k,o] of Object.entries(old.observations||{}).slice(0,CAP)){
    if(validKey(k)&&o&&time(o.last,tick))b.observations[k]={n:Math.max(1,Math.min(2,count(o.n))),last:o.last};
  }
  for(const [k,v] of Object.entries(old.words||{}).slice(0,CAP)){
    if(!validKey(k)||!v||!validWord(v.word)||!validId(v.source)||!time(v.heard,tick))continue;
    const confirmed=time(v.confirmed,tick)&&v.confirmed>=v.heard&&(b.observations[k]?.n||0)>=2?v.confirmed:null;
    b.words[k]={word:v.word,source:v.source,heard:v.heard,confirmed};
  }
  return b;
}
function validEvidence(a,tick){
  const seen=new Set();
  return (Array.isArray(a)?a:[]).slice(0,8).filter(e=>{
    if(!e||!validId(e.actor)||!time(e.tick,tick))return false;
    const k=e.actor+':'+e.tick;if(seen.has(k))return false;seen.add(k);return true;
  }).map(e=>({actor:e.actor,tick:e.tick}));
}
const isPractice=a=>a.length>=3&&new Set(a.map(e=>e.actor)).size>=2;
function restore(old,tick,members){
  const ids=new Set((members||[]).slice(0,10).map(c=>c.id));
  const v={books:{},routes:{},archive:[],traditions:{},log:[],coined:count(old?.coined),taught:count(old?.taught),confirmed:count(old?.confirmed),inherited:count(old?.inherited),initiatives:count(old?.initiatives)};
  for(const id of ids){
    if(!validId(id))continue;
    v.books[id]=records(old?.books?.[id],tick);
    const r=old?.routes?.[id];if(r&&validKey(r.key)&&time(r.start,tick)&&tick-r.start<LEARN_WINDOW)v.routes[id]={key:r.key,start:r.start};
  }
  for(const e of (Array.isArray(old?.archive)?old.archive:[]).slice(0,ARCHIVE)){
    if(e&&validId(e.actor)&&validKey(e.key)&&validWord(e.word)&&time(e.tick,tick)&&validId(e.source))v.archive.push({actor:e.actor,key:e.key,word:e.word,tick:e.tick,source:e.source,generation:count(e.generation)});
  }
  for(const k of kinds){
    const t=old?.traditions?.[k], evidence=validEvidence(t?.evidence,tick);
    if(t&&time(t.tick,tick)&&evidence.every(x=>x.tick<=t.tick)&&isPractice(evidence))v.traditions[k]={tick:t.tick,evidence,initiatives:count(t.initiatives)};
  }
  for(const e of (Array.isArray(old?.log)?old.log:[]).slice(0,LOG)){
    if(!e||!['coin','hear','confirm','tradition','initiative'].includes(e.kind)||!validId(e.actor)||!validKey(e.key)||!time(e.tick,tick))continue;
    v.log.push({kind:e.kind,actor:e.actor,key:e.key,tick:e.tick,word:validWord(e.word)?e.word:null,source:validId(e.source)?e.source:null});
  }
  return v;
}
function book(v,c){return v.books[c.id]||(v.books[c.id]=blank())}
function log(v,kind,c,key,tick,word=null,source=null){v.log.unshift({kind,actor:c.id||c,key,tick,word,source});v.log.length=Math.min(LOG,v.log.length)}
function coin(c,key){
  let h=2166136261;for(const k of c.id+':'+key)h=Math.imul(h^k.charCodeAt(0),16777619)>>>0;
  return syllables[h%12]+syllables[Math.floor(h/12)%12]+syllables[Math.floor(h/144)%12];
}
function tangible(w,key){
  if(Object.hasOwn(sites,key)){
    const s=w.life?.[sites[key]];return s&&Number.isFinite(s.x)&&Number.isFinite(s.y)?s:null;
  }
  if(!validKey(key))return null;
  const i=Number(key.slice(1));
  return (w.objects||[]).find(o=>o.i===i&&Number.isFinite(o.x)&&Number.isFinite(o.y))||null;
}
function nearby(w,c){
  const results=[];
  for(const k of Object.keys(sites)){const p=tangible(w,k);if(distance(c,p)<=10)results.push({k,d:distance(c,p)})}
  const seen=new Set();
  for(const o of (w.objects||[]).slice(0,32)){
    const k='o'+o.i;if(!validKey(k)||seen.has(k)||distance(c,o)>10)continue;seen.add(k);results.push({k,d:distance(c,o)});
  }
  return results.sort((a,b)=>a.d-b.d||a.k.localeCompare(b.k));
}
function archive(v,c,k,e,tick){
  v.archive.unshift({actor:c.id,key:k,word:e.word,tick,source:e.source,generation:count(c.generation)});
  v.archive.length=Math.min(ARCHIVE,v.archive.length);
}
function observe(w,p,c){
  const v=p.culture,b=book(v,c);
  // Only a currently encountered object/place is evidence. Independent observations
  // must span different simulation times; repeated UI rendering cannot teach.
  for(const {k} of nearby(w,c)){
    let o=b.observations[k];
    if(o&&(o.n>=2||w.tick-o.last<COOLDOWN))continue;
    if(!o&&Object.keys(b.observations).length>=CAP)continue;
    b.observations[k]={n:Math.min(2,(o?.n||0)+1),last:w.tick};
    if(b.observations[k].n<2)break;
    let e=b.words[k];
    if(!e){
      if(Object.keys(b.words).length>=CAP)break;
      e=b.words[k]={word:coin(c,k),source:c.id,heard:w.tick,confirmed:w.tick};
      v.coined++;log(v,'coin',c,k,w.tick,e.word);archive(v,c,k,e,w.tick);
    }else if(e.confirmed===null){
      e.confirmed=w.tick;v.confirmed++;if(e.source===c.parent)v.inherited++;
      log(v,'confirm',c,k,w.tick,e.word,e.source);archive(v,c,k,e,w.tick);
    }
    break;
  }
}
function teach(w,p,learner){
  const v=p.culture,b=book(v,learner);
  if(Object.keys(b.words).length>=CAP||needs(learner)>50)return;
  // Parent is preferred, never globally broadcast. No credit for a heard word alone.
  const teachers=p.members.filter(c=>c.id!==learner.id&&needs(c)<=50&&distance(c,learner)<=14)
    .sort((a,b)=>(b.id===learner.parent)-(a.id===learner.parent)||distance(a,learner)-distance(b,learner)||a.id.localeCompare(b.id));
  for(const c of teachers){
    const learned=Object.entries(book(v,c).words).find(([k,e])=>!b.words[k]&&e.confirmed!==null);
    if(!learned)continue;
    const [k,e]=learned;
    // An already independently observed referent permits an immediate confirmation,
    // but otherwise the route/ordinary observations must supply the evidence.
    const confirmed=(b.observations[k]?.n||0)>=2?w.tick:null;
    b.words[k]={word:e.word,source:c.id,heard:w.tick,confirmed};
    v.taught++;log(v,'hear',learner,k,w.tick,e.word,c.id);
    if(confirmed!==null){v.confirmed++;if(c.id===learner.parent)v.inherited++;log(v,'confirm',learner,k,w.tick,e.word,c.id);archive(v,learner,k,b.words[k],w.tick)}
    return;
  }
}
function establishTraditions(w,p){
  const v=p.culture, ledger=p.community?.log;
  if(!Array.isArray(ledger))return;
  for(const k of kinds){
    if(v.traditions[k])continue;
    const candidates=ledger.filter(e=>e?.kind==='store'&&e.resource===k&&time(e.tick,w.tick)&&w.tick-e.tick<=2400);
    const evidence=validEvidence(candidates,w.tick);
    if(!isPractice(evidence))continue;
    v.traditions[k]={tick:w.tick,evidence,initiatives:0};
    log(v,'tradition',evidence[0].actor,k,w.tick);
  }
}
function practice(w,p,c){
  const v=p.culture,b=book(v,c),e=p.community;
  if(!e||!e.jobs||!e.stock||e.jobs[c.id]||needs(c)>=36||w.tick-c.born<360||(w.tick+c.born)%60!==0)return false;
  const known=k=>b.words[k]?.confirmed!==null&&b.words[k]?.confirmed!==undefined;
  if(!known('camp'))return false;
  const k=kinds.filter(k=>v.traditions[k]&&known(k)&&(e.stock[k]?.length??Infinity)<2&&tangible(w,k)?.supply>1)
    .sort((a,b)=>e.stock[a].length-e.stock[b].length||a.localeCompare(b))[0];
  if(!k)return false;
  // This is a real job, not a donation. GenesisEconomy alone can record actual
  // pickup/delivery, obeying capacity, source supply and urgent needs.
  e.jobs[c.id]={kind:k,phase:'get'};v.traditions[k].initiatives++;v.initiatives++;
  log(v,'initiative',c,k,w.tick,b.words[k].word);return true;
}
function action(w,p,c,walk){
  const v=p.culture;if(!v||typeof walk!=='function')return false;
  if(needs(c)>=38||p.community?.jobs?.[c.id]){delete v.routes[c.id];return false}
  if(practice(w,p,c)){delete v.routes[c.id];return false} // allow economy to run this real job immediately
  const b=book(v,c);let route=v.routes[c.id];
  if(route&&(w.tick-route.start>=LEARN_WINDOW||b.words[route.key]?.confirmed!==null)){delete v.routes[c.id];route=null}
  if(!route){
    if((w.tick+c.born)%120!==0)return false;
    const pending=Object.entries(b.words).find(([k,e])=>e.confirmed===null&&tangible(w,k));
    if(!pending)return false;
    route=v.routes[c.id]={key:pending[0],start:w.tick};
  }
  const target=tangible(w,route.key);
  if(!target){delete v.routes[c.id];return false}
  c.goal='explore';walk(c,target);
  // No fabricated observation: after() later measures actual proximity.
  return true;
}
function after(w,p){
  const v=p.culture;if(!v)return;
  const ids=new Set(p.members.map(c=>c.id));
  for(const id of Object.keys(v.books))if(!ids.has(id)){delete v.books[id];delete v.routes[id]}
  for(const id of Object.keys(v.routes))if(!ids.has(id))delete v.routes[id];
  for(const c of p.members){book(v,c);if(w.tick%12===0&&needs(c)<=62)observe(w,p,c)}
  if(w.tick%30===0){for(const c of p.members)teach(w,p,c);establishTraditions(w,p)}
}
const api={restore,action,after};root.GenesisCulture=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
