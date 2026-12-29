/* Genesis 20.0: fictional civil process evolution: real components, qualified equipment, work, wear and proof. */
(function(root){
'use strict';
const types=Object.freeze([
 Object.freeze({i:44,label:'Калиброванная деревянная деталь',icon:'🪵',group:'explore',material:'дерево',mass:.64,hardness:6.5,temperature:20,length:3.6,flexibility:0,tensile:1}),
 Object.freeze({i:45,label:'Керамическая опорная панель',icon:'▧',group:'explore',material:'керамика',mass:.78,hardness:7.5,temperature:20,length:2.4,flexibility:0,tensile:1})
]);
const properties=Object.freeze(Object.fromEntries(types.map(t=>[t.i,t])));
const recipes=Object.freeze({
 wood:Object.freeze({label:'Калибровка деревянной детали',input:42,output:44,steps:4,quality:.51,wear:.035,fatigue:2,equipment:Object.freeze(['support','fastener']),advanced:false}),
 panel:Object.freeze({label:'Формирование опорной панели',input:43,output:45,steps:6,quality:.64,wear:.045,fatigue:3,equipment:Object.freeze(['support','fastener']),advanced:true})
});
const STEP=12,TTL=540,MAX_JOBS=3,MAX_EVENTS=96,MAX_PRODUCTS=46;
const validId=id=>typeof id==='string'&&/^(?:[AB]|C[1-9][0-9]{0,5})$/.test(id);
const uid=n=>Number.isSafeInteger(n)&&n>0;
const tickOK=n=>Number.isSafeInteger(n)&&n>=0;
const cap=(n,a,b)=>Math.min(b,Math.max(a,n));
const count=n=>Number.isSafeInteger(n)&&n>=0?Math.min(1000000,n):0;
const inc=n=>Math.min(1000000,count(n)+1);
const finite=(n,a,b)=>Number.isFinite(n)&&n>=a&&n<=b;
const point=o=>o&&finite(o.x,0,360)&&finite(o.y,0,280);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const contact=(a,b)=>point(a)&&point(b)&&dist(a,b)<=11;
const ready=a=>point(a)&&[a.hunger,a.thirst,a.fatigue].every(n=>finite(n,0,58));
const partsOK=xs=>Array.isArray(xs)&&xs.length>=2&&xs.length<=3&&xs.every(uid)&&new Set(xs).size===xs.length;
const key=(kind,ids)=>kind+'|'+ids.slice().sort((a,b)=>a-b).join(',');
const recipeByOutput=i=>Object.values(recipes).find(r=>r.output===i);
function log(s,e){s.events.unshift(e);s.events.length=Math.min(MAX_EVENTS,s.events.length)}
function book(){return {wood:0,panel:0,failed:0,best:0}}
function proof(raw,tick,objects){
 if(!raw||!uid(raw.uid)||!validId(raw.actor)||!tickOK(raw.tick)||raw.tick>tick||!recipes[raw.kind])return null;
 const r=recipes[raw.kind],o=objects.find(x=>x.uid===raw.uid&&x.i===r.output&&point(x));
 if(!o||raw.inputType!==r.input||raw.outputType!==r.output||!finite(raw.quality,r.quality,1)||!partsOK(raw.equipmentIds)||raw.equipmentIds.includes(raw.uid))return null;
 if(r.advanced&&(!uid(raw.upstream)||!raw.equipmentIds.includes(raw.upstream)))return null;
 return {uid:raw.uid,actor:raw.actor,tick:raw.tick,kind:raw.kind,inputType:r.input,outputType:r.output,quality:raw.quality,equipmentIds:raw.equipmentIds.slice(),upstream:r.advanced?raw.upstream:null};
}
function restore(old,tick,objects=[],actorIds=null){
 const ids=actorIds?new Set(actorIds.filter(validId)):null;
 const s={jobs:{},products:{},books:{},completed:count(old?.completed),failed:count(old?.failed),cancelled:count(old?.cancelled),
  counts:{wood:count(old?.counts?.wood),panel:count(old?.counts?.panel)},events:[],next:{}};
 const proofs=Object.values(old?.products||{}).slice(0,MAX_PRODUCTS*2);
 // Old product evidence remains useful only while the corresponding physical object exists.
 for(const raw of proofs){
  const p=proof(raw,tick,objects);if(p&&Object.keys(s.products).length<MAX_PRODUCTS)s.products[p.uid]=p;
 }
 for(const [id,b] of Object.entries(old?.books||{}).slice(0,16)){
  if(!validId(id)||(ids&&!ids.has(id)))continue;
  s.books[id]={wood:count(b?.wood),panel:count(b?.panel),failed:count(b?.failed),best:finite(b?.best,0,1)?b.best:0};
 }
 for(const [id,t] of Object.entries(old?.next||{}).slice(0,16))if(validId(id)&&(!ids||ids.has(id))&&tickOK(t)&&t<=tick+TTL)s.next[id]=t;
 const reserved=new Set(),used=new Set();
 for(const [id,j] of Object.entries(old?.jobs||{}).slice(0,MAX_JOBS*2)){
  const r=recipes[j?.kind];
  if(!r||!validId(id)||(ids&&!ids.has(id))||Object.keys(s.jobs).length>=MAX_JOBS||!uid(j.inputUid)||j.inputType!==r.input||!objects.some(x=>x.uid===j.inputUid&&x.i===r.input&&point(x))||
   !tickOK(j.started)||j.started>tick||tick-j.started>TTL||!tickOK(j.last)||j.last<j.started||j.last>tick||
   !j.tool||!r.equipment.includes(j.tool.kind)||!partsOK(j.tool.ids)||!point(j.tool)||j.tool.ids.includes(j.inputUid)||
   !j.tool.ids.every(i=>objects.some(x=>x.uid===i&&point(x)))||reserved.has(j.inputUid)||used.has(key(j.tool.kind,j.tool.ids)))continue;
  const work=Math.min(r.steps-1,count(j.work),Math.floor((j.last-j.started)/STEP));
  const quality=finite(j.quality,0,work)?j.quality:0;
  if(r.advanced&&(!uid(j.upstream)||!j.tool.ids.includes(j.upstream)||s.products[j.upstream]?.outputType!==44))continue;
  s.jobs[id]={kind:j.kind,inputUid:j.inputUid,inputType:r.input,started:j.started,last:j.last,work,quality,
   tool:{kind:j.tool.kind,ids:j.tool.ids.slice(),x:j.tool.x,y:j.tool.y},upstream:r.advanced?j.upstream:null};
  reserved.add(j.inputUid);used.add(key(j.tool.kind,j.tool.ids));
 }
 for(const e of (Array.isArray(old?.events)?old.events.slice(0,MAX_EVENTS):[])){
  const r=recipes[e?.kind];if(!r||!['complete','failed','cancel'].includes(e.event)||!validId(e.actor)||!tickOK(e.tick)||e.tick>tick||!uid(e.uid)||e.inputType!==r.input||e.outputType!==r.output)continue;
  const quality=e.event==='cancel'?null:finite(e.quality,0,1)?e.quality:null;
  if(e.event==='complete'&&(quality===null||quality<r.quality)||e.event==='failed'&&(quality===null||quality>=r.quality))continue;
  s.events.push({event:e.event,actor:e.actor,tick:e.tick,uid:e.uid,kind:e.kind,inputType:r.input,outputType:r.output,quality});
 }
 return s;
}
function reserved(s){return new Set(Object.values(s?.jobs||{}).map(j=>j.inputUid))}
function equipmentReserved(s){return new Set(Object.values(s?.jobs||{}).flatMap(j=>j.tool.ids))}
function inspect(technology,r,e,actor,input,tick){
 const d=e?.device,items=e?.items,condition=d?.condition;
 if(!technology||!d||!r.equipment.includes(d.kind)||!partsOK(d.ids)||d.ids.includes(input.uid)||!finite(condition,.32,1)||
   !contact(actor,d)||!contact(input,d)||!Array.isArray(items))return null;
 for(const id of d.ids){
  const found=items.filter(o=>o?.id===id);
  if(found.length!==1||!point(found[0])||dist(found[0],d)>24)return null;
 }
 try{
  const m=technology.trial({kind:d.kind,ids:d.ids,prediction:null},items,tick);
  if(!m.qualified||!finite(m.measurement,0,1))return null;
  return {device:d,items,measurement:m.measurement};
 }catch{return null}
}
function create(technology=root.GenesisTechnology){
 function begin(s,ctx){
  const {tick,actorId,actor,input,equipment,blocked}=ctx||{},r=recipes[ctx?.kind];
  if(!s||!r||!tickOK(tick)||!validId(actorId)||!ready(actor)||!input||!uid(input.uid)||input.i!==r.input||!contact(actor,input)||
    s.jobs[actorId]||Object.keys(s.jobs).length>=MAX_JOBS||reserved(s).has(input.uid)||(blocked instanceof Set&&blocked.has(input.uid))||tick<(s.next[actorId]||0))return {status:'blocked'};
  const q=inspect(technology,r,equipment,actor,input,tick);
  if(!q)return {status:'equipment'};
  const d=q.device;
  if(d.ids.some(i=>equipmentReserved(s).has(i)))return {status:'equipment'};
  let upstream=null;
  if(r.advanced){
   // A previous workshop success must survive as a physical component of this actual generation of equipment.
   upstream=d.ids.find(id=>s.products[id]?.outputType===44&&q.items.some(x=>x.id===id&&x.i===44))||null;
   if(!upstream)return {status:'knowledge'};
  }
  s.jobs[actorId]={kind:ctx.kind,inputUid:input.uid,inputType:r.input,started:tick,last:tick,work:0,quality:0,
   tool:{kind:d.kind,ids:d.ids.slice(),x:d.x,y:d.y},upstream};
  return {status:'started',job:s.jobs[actorId]};
 }
 function finish(s,id,tick,event,quality=null){
  const j=s.jobs[id],r=recipes[j.kind],b=s.books[id]||(s.books[id]=book());
  delete s.jobs[id];s.next[id]=tick+60;
  if(event==='complete'){
   s.completed=inc(s.completed);s.counts[j.kind]=inc(s.counts[j.kind]);b[j.kind]=inc(b[j.kind]);b.best=Math.max(b.best,quality);
  }else if(event==='failed'){s.failed=inc(s.failed);b.failed=inc(b.failed);b.best=Math.max(b.best,quality)}
  else s.cancelled=inc(s.cancelled);
  log(s,{event,actor:id,tick,uid:j.inputUid,kind:j.kind,inputType:r.input,outputType:r.output,quality});
 }
 function cancel(s,id,tick){if(!s?.jobs?.[id]||!tickOK(tick)||tick<s.jobs[id].started)return false;finish(s,id,tick,'cancel');return true}
 function advance(s,ctx){
  const {tick,actorId,actor,input,equipment,transform}=ctx||{},j=s?.jobs?.[actorId],r=j&&recipes[j.kind];
  if(!j||!r||!tickOK(tick)||tick<j.last)return {status:'idle'};
  if(tick-j.started>TTL||!input||input.uid!==j.inputUid||input.i!==r.input){cancel(s,actorId,tick);return {status:'cancelled'}}
  if(!ready(actor))return {status:'needs'};
  if(!contact(actor,input))return {status:'contact'};
  const d=equipment?.device;
  if(!d||!partsOK(d.ids)||key(d.kind,d.ids)!==key(j.tool.kind,j.tool.ids)||d.x!==j.tool.x||d.y!==j.tool.y)return {status:'equipment'};
  const q=inspect(technology,r,equipment,actor,input,tick);
  if(!q){
   // Physically present but exhausted equipment cannot finish the operation; spent time/energy/wear remain spent.
   if(j.work>0&&contact(actor,d)&&contact(input,d)&&finite(d.condition,0,.319999999)){
    const quality=cap(j.quality/r.steps,0,r.quality-.000001);finish(s,actorId,tick,'failed',quality);return {status:'failed',quality};
   }
   return {status:'equipment'};
  }
  if(r.advanced&&(!s.products[j.upstream]||!q.items.some(x=>x.id===j.upstream&&x.i===44)))return {status:'knowledge'};
  if(tick-j.last<STEP)return {status:'waiting'};
  // Every actual stage costs energy and wears this actual stored tool, not a copy.
  const b=s.books[actorId]||book(),observed=Math.min(.08,count(b[j.kind])*.015);
  const sample=cap(q.measurement*(.55+.45*d.condition)+observed,0,1);
  const nextWork=j.work+1,qualitySum=j.quality+sample,quality=qualitySum/r.steps;
  if(nextWork===r.steps&&quality>=r.quality){
   if(typeof transform!=='function')return {status:'blocked'};
   const from=input.i,identity=input.uid,x=input.x,y=input.y;
   let converted=false;try{converted=transform(input,r.output)===true}catch{}
   if(!converted||input.uid!==identity||input.i!==r.output||input.x!==x||input.y!==y){
    input.uid=identity;input.i=from;input.x=x;input.y=y;return {status:'blocked'};
   }
   s.products[identity]={uid:identity,actor:actorId,tick,kind:j.kind,inputType:r.input,outputType:r.output,quality,equipmentIds:d.ids.slice(),upstream:j.upstream};
   // The input component is physically consumed into the improved product (same identity).
   actor.fatigue=Math.min(100,actor.fatigue+r.fatigue);d.condition=Math.max(0,d.condition-r.wear);
   finish(s,actorId,tick,'complete',quality);return {status:'complete',output:input,quality,proof:s.products[identity]};
  }
  actor.fatigue=Math.min(100,actor.fatigue+r.fatigue);d.condition=Math.max(0,d.condition-r.wear);
  j.work=nextWork;j.quality=qualitySum;j.last=tick;
  if(nextWork===r.steps){finish(s,actorId,tick,'failed',quality);return {status:'failed',quality}}
  return {status:'working',job:j};
 }
 function maintain(s,tick,actorIds,objects){
  if(!s||!tickOK(tick)||!Array.isArray(actorIds)||!Array.isArray(objects))return false;
  const ids=new Set(actorIds.filter(validId));
  for(const [id,j] of Object.entries(s.jobs))if(!ids.has(id)||tick-j.started>TTL||!objects.some(o=>o.uid===j.inputUid&&o.i===j.inputType))cancel(s,id,tick);
  for(const id of Object.keys(s.books))if(!ids.has(id))delete s.books[id];
  for(const id of Object.keys(s.next))if(!ids.has(id))delete s.next[id];
  for(const [id,p] of Object.entries(s.products))if(!objects.some(o=>o.uid===p.uid&&o.i===p.outputType))delete s.products[id];
  return true;
 }
 return {begin,advance,cancel,maintain};
}
const api={types,properties,recipes,restore,reserved,equipmentReserved,STEP,TTL,MAX_JOBS,MAX_EVENTS,create,
 begin:(s,c)=>create(root.GenesisTechnology).begin(s,c),advance:(s,c)=>create(root.GenesisTechnology).advance(s,c),
 cancel:(s,id,t)=>create(root.GenesisTechnology).cancel(s,id,t),maintain:(s,t,ids,objects)=>create(root.GenesisTechnology).maintain(s,t,ids,objects)};
root.GenesisWorkshopEvolution=Object.freeze(api);if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis==='object'?globalThis:this);
