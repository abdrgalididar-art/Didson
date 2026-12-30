/* Genesis 26.0 — civil multi-input chains with real world resources and measured workstation wear. */
(function(root){
'use strict';
const STEP=8,TTL=480,MAX_JOBS=4,MAX_FIXTURES=2,MAX_EVENTS=96,MAX_APPLIED=256;
const waterType=Object.freeze({i:46,label:'Вода для производства',icon:'💧',group:'explore',material:'вода',mass:.2,hardness:0,temperature:15,length:1,flexibility:0,tensile:0});
const types=Object.freeze([waterType]);
const properties=Object.freeze({46:waterType});
const recipes=Object.freeze({
 bread:Object.freeze({label:'Выпечка хлеба',inputs:Object.freeze([41,46]),output:21,steps:5,hearth:true}),
 fixture:Object.freeze({label:'Рабочий верстак',inputs:Object.freeze([44,45]),output:null,steps:6,equipment:Object.freeze(['support','fastener'])})
});
const uid=n=>Number.isSafeInteger(n)&&n>0;
const validTick=t=>Number.isSafeInteger(t)&&t>=0;
const validActor=id=>typeof id==='string'&&/^(?:[AB]|C[1-9][0-9]{0,5})$/.test(id);
const finite=(x,min=0,max=1000)=>Number.isFinite(x)&&x>=min&&x<=max;
const count=(x,max=1000000)=>Number.isSafeInteger(x)&&x>=0?Math.min(x,max):0;
const inc=x=>Math.min(1000000,count(x)+1);
const point=o=>o&&finite(o.x,0,360)&&finite(o.y,0,280);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const contact=(a,b)=>point(a)&&point(b)&&dist(a,b)<=11;
const actorOkay=a=>point(a)&&[a.hunger,a.thirst,a.fatigue].every(n=>finite(n,0,100));
const ready=a=>actorOkay(a)&&Math.max(a.hunger,a.thirst,a.fatigue)<58;
const validIds=ids=>Array.isArray(ids)&&ids.length===2&&ids.every(uid)&&new Set(ids).size===2;
const deviceIds=ids=>Array.isArray(ids)&&ids.length>=2&&ids.length<=3&&ids.every(uid)&&new Set(ids).size===ids.length;
const key=d=>d&&deviceIds(d.ids)&&typeof d.kind==='string'?d.kind+'|'+d.ids.slice().sort((a,b)=>a-b).join(','):'';
const stableId=v=>typeof v==='string'&&v.length>0&&v.length<=100;
const charge=(a,n)=>{a.fatigue=Math.min(100,a.fatigue+n)};
function log(s,e){s.events.unshift(e);s.events.length=Math.min(MAX_EVENTS,s.events.length)}
function liveObject(objects,id){const list=objects.filter(o=>o?.uid===id&&point(o));return list.length===1?list[0]:null}
function exactInputs(inputs,r){
 if(!Array.isArray(inputs)||inputs.length!==r.inputs.length||!validIds(inputs.map(o=>o?.uid))||!inputs.every(point))return null;
 const out=r.inputs.map(i=>inputs.find(o=>o.i===i));return out.every(Boolean)?out:null;
}
function proof(products,o){return products?.[o.uid]?.uid===o.uid&&products[o.uid].outputType===o.i&&validTick(products[o.uid].tick)}
function ref(o){return {uid:o.uid,i:o.i,...(uid(o.foodUid)?{foodUid:o.foodUid}:{}),...(stableId(o.provenanceId)?{provenanceId:o.provenanceId}:{})}}
function stationValid(station,objects){
 if(!station||!point(station)||!validIds(station.ids))return false;
 const inputs=station.ids.map(id=>liveObject(objects,id));
 return inputs.every(Boolean)&&inputs[0].i===44&&inputs[1].i===45&&inputs.every(o=>dist(o,station)<=11);
}
function fixtureContact(station,actor,objects){return stationValid(station,objects)&&contact(actor,station)&&station.ids.every(id=>contact(actor,liveObject(objects,id)))}
function restore(old,tick,objects=[],actorIds=null){
 if(!validTick(tick))throw new TypeError('Invalid time');
 const s={jobs:{},fixtures:[],events:[],applied:[],lastWater:{},serial:count(old?.serial),drawn:count(old?.drawn),baked:count(old?.baked),built:count(old?.built),used:count(old?.used),repaired:count(old?.repaired),retired:count(old?.retired),cancelled:count(old?.cancelled),effort:finite(old?.effort,0,1e7)?old.effort:0};
 const live=Array.isArray(actorIds)?new Set(actorIds.filter(validActor)):null,committed=new Set(),seen=new Set();
 for(const o of (Array.isArray(old?.fixtures)?old.fixtures.slice(0,MAX_FIXTURES):[])){
   if(!o||typeof o.id!=='string'||!/^W[1-9][0-9]{0,5}$/.test(o.id)||seen.has(o.id)||!validActor(o.creator)||!validTick(o.tick)||o.tick>tick||!finite(o.condition,0,1)||o.condition<=0||!stationValid(o,objects)||o.ids.some(id=>committed.has(id)))continue;
   seen.add(o.id);o.ids.forEach(id=>committed.add(id));s.serial=Math.max(s.serial,Number(o.id.slice(1)));
   s.fixtures.push({id:o.id,creator:o.creator,tick:o.tick,ids:o.ids.slice(),x:o.x,y:o.y,condition:o.condition,uses:count(o.uses),repairs:count(o.repairs),last:validTick(o.last)&&o.last>=o.tick&&o.last<=tick?o.last:o.tick});
 }
 const activeTools=new Set();
 for(const [id,j] of Object.entries(old?.jobs||{}).slice(0,MAX_JOBS*2)){
   const r=j&&recipes[j.kind];
   if(Object.keys(s.jobs).length>=MAX_JOBS||!r||!validActor(id)||(live&&!live.has(id))||!validIds(j.ids)||j.ids.some(uid=>committed.has(uid))||!validTick(j.started)||j.started>tick||tick-j.started>TTL||!validTick(j.lastWork)||j.lastWork<j.started||j.lastWork>tick||!point(j.station))continue;
   const inputs=exactInputs(j.ids.map(uid=>liveObject(objects,uid)),r);
   if(!inputs||inputs.some((o,i)=>o.uid!==j.ids[i]))continue;
   const work=Math.min(count(j.work),r.steps-1,Math.floor((j.lastWork-j.started)/STEP));
   let tool=null;
   if(j.kind==='fixture'){
     if(s.fixtures.length+Object.values(s.jobs).filter(x=>x.kind==='fixture').length>=MAX_FIXTURES||!j.tool||!r.equipment.includes(j.tool.kind)||!deviceIds(j.tool.ids)||j.tool.ids.some(uid=>j.ids.includes(uid))||!point(j.tool)||activeTools.has(key(j.tool))||!j.tool.ids.every(uid=>liveObject(objects,uid)))continue;
     tool={kind:j.tool.kind,ids:j.tool.ids.slice(),x:j.tool.x,y:j.tool.y};activeTools.add(key(tool));
   }
   s.jobs[id]={kind:j.kind,ids:j.ids.slice(),started:j.started,lastWork:j.lastWork,work,station:{x:j.station.x,y:j.station.y},tool};
   j.ids.forEach(uid=>committed.add(uid));
 }
 for(const [id,t] of Object.entries(old?.lastWater||{}).slice(0,16))if(validActor(id)&&(!live||live.has(id))&&validTick(t)&&t<=tick)s.lastWater[id]=t;
 const seenApplied=new Set();
 for(const e of (Array.isArray(old?.applied)?old.applied.slice(0,MAX_APPLIED):[])){
   if(!e||!uid(e.uid)||!validTick(e.tick)||e.tick>tick||!Number.isInteger(e.inputType)||!Number.isInteger(e.outputType)||e.inputType===e.outputType)continue;
   const k=e.uid+'|'+e.tick+'|'+e.inputType+'|'+e.outputType;if(seenApplied.has(k))continue;seenApplied.add(k);s.applied.push({uid:e.uid,tick:e.tick,inputType:e.inputType,outputType:e.outputType});
 }
 for(const e of (Array.isArray(old?.events)?old.events.slice(0,MAX_EVENTS):[])){
   if(!e||!validActor(e.actor)||!validTick(e.tick)||e.tick>tick||!['water','bread','fixture','use','repair','retire','cancel'].includes(e.event))continue;
   if(e.event==='water'&&uid(e.uid))s.events.push({event:e.event,tick:e.tick,actor:e.actor,uid:e.uid,outputType:46});
   else if(e.event==='bread'&&uid(e.flourUid)&&uid(e.waterUid)&&e.flourUid!==e.waterUid&&uid(e.foodUid)){
     const refs=Array.isArray(e.inputRefs)&&e.inputRefs.length===2?e.inputRefs.map((r,i)=>({uid:i===0?e.flourUid:e.waterUid,i:i===0?41:46,...(stableId(r?.provenanceId)?{provenanceId:r.provenanceId}:{})})): [{uid:e.flourUid,i:41},{uid:e.waterUid,i:46}];
     s.events.push({event:e.event,tick:e.tick,actor:e.actor,flourUid:e.flourUid,waterUid:e.waterUid,foodUid:e.foodUid,outputType:21,inputRefs:refs});
   }else if(e.event==='cancel'&&recipes[e.kind]&&validIds(e.ids))s.events.push({event:e.event,tick:e.tick,actor:e.actor,kind:e.kind,ids:e.ids.slice()});
   else if(['fixture','repair','retire'].includes(e.event)&&typeof e.fixture==='string'&&/^W[1-9][0-9]{0,5}$/.test(e.fixture))s.events.push({event:e.event,tick:e.tick,actor:e.actor,fixture:e.fixture,...(validIds(e.ids)?{ids:e.ids.slice()}:{})});
   else if(e.event==='use'&&uid(e.uid)&&typeof e.fixture==='string'&&finite(e.benefit,0,1.25)&&e.benefit>0)s.events.push({event:e.event,tick:e.tick,actor:e.actor,fixture:e.fixture,uid:e.uid,benefit:e.benefit});
 }
 return s;
}
function reserved(s){return new Set([...Object.values(s?.jobs||{}).flatMap(j=>j.ids),...(s?.fixtures||[]).flatMap(o=>o.ids)])}
function drawWater(s,ctx){
 const {tick,actorId,actor,source,sourceKind,spawn,objects}=ctx||{};
 if(!s||!validTick(tick)||!validActor(actorId)||!ready(actor)||!contact(actor,source)||(sourceKind||source.kind)!=='spring'||!Number.isSafeInteger(source.supply)||source.supply<=1||typeof spawn!=='function'||!Array.isArray(objects)||s.jobs[actorId])return {status:'blocked'};
 if(validTick(s.lastWater[actorId])&&tick-s.lastWater[actorId]<STEP)return {status:'waiting'};
 const oldIds=new Set(objects.map(o=>o.uid).filter(uid)),oldObjects=new Set(objects),oldCount=objects.length;
 let o=null;try{o=spawn(46,actor.x,actor.y)}catch{}
 if(!o||o.i!==46||!uid(o.uid)||oldIds.has(o.uid)||objects.length!==oldCount+1||liveObject(objects,o.uid)!==o||!contact(actor,o)||!Array.from(oldObjects).every(x=>objects.includes(x))){
   // A failed spawn must not leak a new physical object without a consumed water unit.
   for(let i=objects.length-1;i>=0;i--)if(!oldObjects.has(objects[i]))objects.splice(i,1);
   return {status:'no-space'};
 }
 source.supply--;s.lastWater[actorId]=tick;s.drawn=inc(s.drawn);charge(actor,2);
 const event={event:'water',tick,actor:actorId,uid:o.uid,outputType:46};log(s,event);
 return {status:'complete',output:o,event};
}
function equipmentCheck(T,r,e,actor,inputs,objects,tick){
 const d=e?.device;
 if(!T||!d||!r.equipment.includes(d.kind)||!deviceIds(d.ids)||d.ids.some(id=>inputs.some(o=>o.uid===id))||!contact(actor,d)||inputs.some(o=>!contact(o,d))||!Array.isArray(e.items)||Number.isFinite(d.condition)&&d.condition<.4)return false;
 for(const id of d.ids){
   const o=liveObject(objects,id),p=e.items.filter(x=>x.id===id);
   if(!o||p.length!==1||!point(p[0])||p[0].x!==o.x||p[0].y!==o.y||dist(o,d)>24||(p[0].i!==undefined&&p[0].i!==o.i))return false;
 }
 try{return T.trial({kind:d.kind,ids:d.ids,prediction:null},e.items,tick).qualified===true}catch{return false}
}
function hearthCheck(h,actor,inputs){return h?.kind==='hearth'&&contact(actor,h)&&inputs.every(o=>contact(o,h))}
function create(T=root.GenesisTechnology){
 function begin(s,ctx){
   const {tick,actorId,actor,objects,kind,hearth,equipment,blocked,products}=ctx||{},r=recipes[kind],inputs=r&&exactInputs(ctx?.inputs,r);
   if(!s||!r||!inputs||!Array.isArray(objects)||!validTick(tick)||!validActor(actorId)||!ready(actor)||s.jobs[actorId]||Object.keys(s.jobs).length>=MAX_JOBS||inputs.some(o=>liveObject(objects,o.uid)!==o||!contact(actor,o)||reserved(s).has(o.uid)||blocked instanceof Set&&blocked.has(o.uid)))return {status:'blocked'};
   let station,tool=null;
   if(kind==='bread'){
     if(!hearthCheck(hearth,actor,inputs))return {status:'equipment'};
     station={x:hearth.x,y:hearth.y};
   }else{
     if(s.fixtures.length+Object.values(s.jobs).filter(j=>j.kind==='fixture').length>=MAX_FIXTURES||s.serial>=999999)return {status:'capacity'};
     if(!inputs.every(o=>proof(products,o)))return {status:'knowledge'};
     if(!equipmentCheck(T,r,equipment,actor,inputs,objects,tick)||Object.values(s.jobs).some(j=>j.tool&&key(j.tool)===key(equipment.device)))return {status:'equipment'};
     const d=equipment.device;station={x:d.x,y:d.y};tool={kind:d.kind,ids:d.ids.slice(),x:d.x,y:d.y};
   }
   const job={kind,ids:inputs.map(o=>o.uid),started:tick,lastWork:tick,work:0,station,tool};s.jobs[actorId]=job;
   return {status:'started',job};
 }
 function cancel(s,actorId,tick){
   const j=s?.jobs?.[actorId];if(!j||!validTick(tick)||tick<j.started)return false;
   delete s.jobs[actorId];s.cancelled=inc(s.cancelled);log(s,{event:'cancel',actor:actorId,tick,kind:j.kind,ids:j.ids.slice()});return true;
 }
 function advance(s,ctx){
   const {tick,actorId,actor,objects,hearth,equipment,products,assignFoodUid}=ctx||{},j=s?.jobs?.[actorId],r=j&&recipes[j.kind];
   if(!j||!r||!Array.isArray(objects)||!validTick(tick)||tick<j.lastWork)return {status:'idle'};
   const inputs=exactInputs(j.ids.map(id=>liveObject(objects,id)),r);
   if(tick-j.started>TTL||!inputs||inputs.some((o,i)=>o.uid!==j.ids[i])){cancel(s,actorId,tick);return {status:'cancelled'}}
   if(!ready(actor))return {status:'needs'};
   if(!inputs.every(o=>contact(actor,o)))return {status:'contact'};
   if(j.kind==='bread'){
     if(!hearthCheck(hearth,actor,inputs)||hearth.x!==j.station.x||hearth.y!==j.station.y)return {status:'equipment'};
   }else{
     if(!ingredientsStillProven(inputs,products))return {status:'knowledge'};
     const d=equipment?.device;
     if(!d||key(d)!==key(j.tool)||d.x!==j.tool.x||d.y!==j.tool.y||!equipmentCheck(T,r,equipment,actor,inputs,objects,tick))return {status:'equipment'};
   }
   if(tick-j.lastWork<STEP)return {status:'waiting',job:j};
   if(j.work+1<r.steps){j.work++;j.lastWork=tick;charge(actor,2);return {status:'working',job:j}}
   if(j.kind==='bread'){
     const [flour,water]=inputs,waterIndex=objects.indexOf(water);
     if(waterIndex<0||typeof assignFoodUid!=='function')return {status:'blocked'};
     const inputRefs=inputs.map(ref),flourUid=flour.uid,waterUid=water.uid,foodBefore=flour.foodUid,provBefore=flour.provenanceId;
     // Exact physical transformation. Water is consumed once; flour becomes the actual
     // ordinary food object. Existing food/provenance identity is not deleted.
     flour.i=21;objects.splice(waterIndex,1);
     let assigned=false;
     try{assignFoodUid(flour);assigned=uid(flour.foodUid)&&objects.filter(o=>o.foodUid===flour.foodUid).length===1}catch{}
     if(!assigned||flour.i!==21||flour.uid!==flourUid||!objects.includes(flour)||objects.includes(water)){
       flour.i=41;flour.uid=flourUid;
       if(foodBefore===undefined)delete flour.foodUid;else flour.foodUid=foodBefore;
       if(provBefore===undefined)delete flour.provenanceId;else flour.provenanceId=provBefore;
       if(!objects.includes(water))objects.splice(Math.min(waterIndex,objects.length),0,water);
       return {status:'blocked'};
     }
     // Food ID allocated by the ordinary food ledger; provenance can be updated
     // by caller using the raw input references saved before conversion.
     s.baked=inc(s.baked);delete s.jobs[actorId];charge(actor,2);
     const event={event:'bread',actor:actorId,tick,flourUid,waterUid,foodUid:flour.foodUid,outputType:21,inputRefs};log(s,event);
     return {status:'complete',output:flour,consumed:water,event};
   }
   if(s.fixtures.length>=MAX_FIXTURES||s.serial>=999999)return {status:'capacity'};
   const station={id:'W'+(++s.serial),creator:actorId,tick,ids:j.ids.slice(),x:j.station.x,y:j.station.y,condition:1,uses:0,repairs:0,last:tick};
   if(!stationValid(station,objects))return {status:'contact'};
   s.fixtures.push(station);delete s.jobs[actorId];s.built=inc(s.built);charge(actor,2);
   const event={event:'fixture',actor:actorId,tick,fixture:station.id,ids:station.ids.slice()};log(s,event);
   return {status:'complete',fixture:station,event};
 }
 function ingredientsStillProven(inputs,products){return inputs.every(o=>proof(products,o))}
 function maintain(s,tick,actors,objects){
   if(!s||!validTick(tick)||!Array.isArray(actors)||!Array.isArray(objects))return false;
   const live=new Set(actors.filter(validActor));
   for(const [id,j] of Object.entries(s.jobs))if(!live.has(id)||tick-j.started>TTL||!exactInputs(j.ids.map(id=>liveObject(objects,id)),recipes[j.kind]))cancel(s,id,tick);
   for(const id of Object.keys(s.lastWater))if(!live.has(id))delete s.lastWater[id];
   s.fixtures=s.fixtures.filter(o=>{
     if(o.condition>0&&stationValid(o,objects))return true;
     s.retired=inc(s.retired);log(s,{event:'retire',actor:o.creator,tick,fixture:o.id,ids:o.ids.slice()});return false;
   });
   return true;
 }
 return {begin,advance,cancel,maintain};
}
// Workbench efficiency applies only after an actual persisted, successful material transformation.
function validTransformation(e,tick,actorId){
 if(!e||e.actor!==actorId||e.tick!==tick||!uid(e.uid)||!Number.isInteger(e.inputType)||!Number.isInteger(e.outputType)||e.inputType===e.outputType)return false;
 if(e.event==='transform')return (e.inputType===40&&e.outputType===41)||([8,25,34].includes(e.inputType)&&e.outputType===42)||(e.inputType===27&&e.outputType===43);
 if(e.event==='complete')return (e.inputType===42&&e.outputType===44)||(e.inputType===43&&e.outputType===45);
 return false;
}
const evidenceKey=e=>e.uid+'|'+e.tick+'|'+e.inputType+'|'+e.outputType;
function useFixture(s,ctx){
 const {tick,actorId,actor,output,event,events,objects,cost}=ctx||{};
 if(!s||!validTick(tick)||!validActor(actorId)||!actorOkay(actor)||!output||!Array.isArray(objects)||liveObject(objects,output.uid)!==output||!finite(cost,.001,10)||!validTransformation(event,tick,actorId)||event.uid!==output.uid||event.outputType!==output.i||!Array.isArray(events)||!events.some(e=>validTransformation(e,tick,actorId)&&evidenceKey(e)===evidenceKey(event)))return {status:'blocked',benefit:0};
 const signature=evidenceKey(event);
 if(s.applied.some(e=>evidenceKey(e)===signature))return {status:'duplicate',benefit:0};
 const station=s.fixtures.find(o=>o.condition>=.35&&tick-o.last>=STEP&&fixtureContact(o,actor,objects)&&contact(output,o)&&!o.ids.includes(output.uid));
 if(!station)return {status:'unavailable',benefit:0};
 const benefit=Math.min(cost,actor.fatigue,1.25*station.condition);
 if(benefit<=0)return {status:'blocked',benefit:0};
 // Apply once only to the real cost already paid by actual transformation.
 actor.fatigue=Math.max(0,actor.fatigue-benefit);
 station.condition=Math.max(0,station.condition-.04);station.uses=inc(station.uses);station.last=tick;s.used=inc(s.used);s.effort=Math.min(1e7,s.effort+benefit);
 s.applied.unshift({uid:event.uid,tick,event:event.event,inputType:event.inputType,outputType:event.outputType});s.applied.length=Math.min(MAX_APPLIED,s.applied.length);
 const use={event:'use',actor:actorId,tick,fixture:station.id,uid:output.uid,benefit};log(s,use);
 return {status:'complete',benefit,fixture:station,event:use};
}
function repairFixture(s,ctx){
 const {tick,actorId,actor,fixtureId,objects}=ctx||{},station=s?.fixtures?.find(o=>o.id===fixtureId);
 if(!station||!validTick(tick)||!validActor(actorId)||!ready(actor)||!Array.isArray(objects)||!fixtureContact(station,actor,objects)||station.condition>=.65||station.condition<=0||tick-station.last<24)return {status:'blocked'};
 station.condition=Math.min(.9,station.condition+.18);station.repairs=inc(station.repairs);station.last=tick;s.repaired=inc(s.repaired);charge(actor,5);
 const event={event:'repair',actor:actorId,tick,fixture:station.id};log(s,event);return {status:'complete',fixture:station,event};
}
const api={types,properties,recipes,restore,reserved,drawWater,
 begin:(s,c)=>create(root.GenesisTechnology).begin(s,c),advance:(s,c)=>create(root.GenesisTechnology).advance(s,c),
 cancel:(s,id,t)=>create(root.GenesisTechnology).cancel(s,id,t),maintain:(s,t,ids,objects)=>create(root.GenesisTechnology).maintain(s,t,ids,objects),
 useFixture,repairFixture,create,STEP,TTL,MAX_JOBS,MAX_FIXTURES,MAX_EVENTS,MAX_APPLIED};
root.GenesisChains=Object.freeze(api);
if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis==='object'?globalThis:this);
