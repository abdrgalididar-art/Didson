/* Genesis 17.0: finite civil material transformations, abstract fictional world mechanics. */
(function(root){
'use strict';
const MAX_EVENTS=96,MAX_JOBS=4,GRAIN_CAP=2,RENEW=120,STEP=8,TTL=480;
const typeList=[
 {i:40,label:'Зерно',icon:'🌾',group:'explore',material:'органика',mass:.5,hardness:1,temperature:20,length:1,flexibility:0,tensile:1},
 {i:41,label:'Мука',icon:'🌾',group:'explore',material:'органика',mass:.45,hardness:.5,temperature:20,length:1,flexibility:0,tensile:0},
 {i:42,label:'Деревянная деталь',icon:'🪵',group:'explore',material:'дерево',mass:.7,hardness:5,temperature:20,length:3,flexibility:0,tensile:1},
 {i:43,label:'Обожжённая глина',icon:'🏺',group:'explore',material:'керамика',mass:.8,hardness:6,temperature:20,length:1,flexibility:0,tensile:1}
].map(Object.freeze);
const types=Object.freeze(typeList);
const properties=Object.freeze(Object.fromEntries(types.map(t=>[t.i,t])));
const recipes=Object.freeze({
 mill:Object.freeze({label:'Переработка зерна',inputs:Object.freeze([40]),output:41,equipment:Object.freeze(['support']),steps:3}),
 shape:Object.freeze({label:'Обработка дерева',inputs:Object.freeze([8,25,34]),output:42,equipment:Object.freeze(['support','fastener']),steps:4}),
 fire:Object.freeze({label:'Обработка глины у очага',inputs:Object.freeze([27]),output:43,hearth:true,steps:5})
});
const validId=id=>typeof id==='string'&&/^(?:[AB]|C[1-9][0-9]{0,5})$/.test(id);
const uid=v=>Number.isSafeInteger(v)&&v>0;
const validTick=t=>Number.isSafeInteger(t)&&t>=0;
const count=(x,max=1000000)=>Number.isSafeInteger(x)&&x>=0?Math.min(max,x):0;
const point=o=>o&&Number.isFinite(o.x)&&Number.isFinite(o.y)&&o.x>=0&&o.x<=360&&o.y>=0&&o.y<=280;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const contact=(a,b)=>point(a)&&point(b)&&distance(a,b)<=11;
const ready=a=>point(a)&&[a.hunger,a.thirst,a.fatigue].every(x=>Number.isFinite(x)&&x>=0&&x<58);
const finiteNeeds=a=>point(a)&&[a.hunger,a.thirst,a.fatigue].every(x=>Number.isFinite(x)&&x>=0&&x<=100);
const knownSource=s=>point(s)&&['grove','garden'].includes(s.kind);
const validPartIds=ids=>Array.isArray(ids)&&ids.length>=2&&ids.length<=3&&ids.every(uid)&&new Set(ids).size===ids.length;
const equipmentKey=e=>e&&validPartIds(e.ids)&&typeof e.kind==='string'?e.kind+'|'+e.ids.slice().sort((a,b)=>a-b).join(','):null;
const increment=(x)=>Math.min(1000000,count(x)+1);
const charge=(a,cost)=>{a.fatigue=Math.min(100,a.fatigue+cost)};
function log(state,event){
 state.events.unshift(event);state.events.length=Math.min(state.events.length,MAX_EVENTS);
}
function restore(old,tick,objects=[],actorIds=null){
 if(!validTick(tick))throw new TypeError('Invalid time');
 const out={grain:{stock:old?count(old.grain?.stock,GRAIN_CAP):GRAIN_CAP,next:old&&validTick(old.grain?.next)?Math.min(tick+RENEW,old.grain.next):tick+RENEW},
   jobs:{},harvested:count(old?.harvested),transformed:count(old?.transformed),cancelled:count(old?.cancelled),counts:Object.fromEntries(Object.keys(recipes).map(k=>[k,count(old?.counts?.[k])])),events:[],lastHarvest:{}};
 const actorSet=actorIds?new Set(actorIds.filter(validId)):null;
 const accepted=new Set(),usedTools=new Set();
 for(const [actorId,j] of Object.entries(old?.jobs||{}).slice(0,MAX_JOBS*2)){
   if(Object.keys(out.jobs).length>=MAX_JOBS||!validId(actorId)||(actorSet&&!actorSet.has(actorId))||!j||!recipes[j.kind]||!uid(j.inputUid)||accepted.has(j.inputUid)||!validTick(j.started)||j.started>tick||tick-j.started>TTL)continue;
   const r=recipes[j.kind],input=objects.find(o=>o.uid===j.inputUid&&o.i===j.inputType&&point(o));
   if(!input||!r.inputs.includes(j.inputType)||j.outputType!==r.output||!validTick(j.lastWork)||j.lastWork<j.started||j.lastWork>tick)continue;
   const work=Math.min(count(j.work),r.steps-1,Math.floor((j.lastWork-j.started)/STEP));
   if(r.hearth){
     if(!point(j.station)||j.station.kind!=='hearth')continue;
     out.jobs[actorId]={kind:j.kind,inputUid:j.inputUid,inputType:j.inputType,outputType:r.output,started:j.started,lastWork:j.lastWork,work,station:{kind:'hearth',x:j.station.x,y:j.station.y},tool:null};
   }else{
     if(!j.tool||!r.equipment.includes(j.tool.kind)||!validPartIds(j.tool.ids)||j.tool.ids.includes(j.inputUid)||usedTools.has(equipmentKey(j.tool))||!point(j.tool)||!j.tool.ids.every(id=>objects.some(o=>o.uid===id&&point(o))))continue;
     out.jobs[actorId]={kind:j.kind,inputUid:j.inputUid,inputType:j.inputType,outputType:r.output,started:j.started,lastWork:j.lastWork,work,tool:{kind:j.tool.kind,ids:j.tool.ids.slice().sort((a,b)=>a-b),x:j.tool.x,y:j.tool.y},station:null};
     usedTools.add(equipmentKey(j.tool));
   }
   accepted.add(j.inputUid);
 }
 for(const [id,t] of Object.entries(old?.lastHarvest||{}).slice(0,16))if(validId(id)&&(!actorSet||actorSet.has(id))&&validTick(t)&&t<=tick)out.lastHarvest[id]=t;
 const unique=new Set();
 for(const e of (Array.isArray(old?.events)?old.events.slice(0,MAX_EVENTS):[])){
   if(!e||!validId(e.actor)||!validTick(e.tick)||e.tick>tick||!uid(e.uid)||!['harvest','transform','cancel'].includes(e.event))continue;
   if(e.event==='harvest'&&e.outputType!==40)continue;
   if(e.event!=='harvest'&&(!recipes[e.kind]||!recipes[e.kind].inputs.includes(e.inputType)||e.outputType!==recipes[e.kind].output))continue;
   const key=e.event+'|'+e.actor+'|'+e.uid+'|'+e.tick;if(unique.has(key))continue;unique.add(key);
   out.events.push({event:e.event,actor:e.actor,tick:e.tick,uid:e.uid,...(e.event==='harvest'?{outputType:40}:{kind:e.kind,inputType:e.inputType,outputType:e.outputType})});
 }
 return out;
}
function reserved(state){return new Set(Object.values(state?.jobs||{}).map(j=>j.inputUid).filter(uid))}
function renew(state,tick,source){
 if(!state?.grain||!validTick(tick)||!knownSource(source)||tick<state.grain.next)return false;
 const n=1+Math.floor((tick-state.grain.next)/RENEW);
 state.grain.stock=Math.min(GRAIN_CAP,state.grain.stock+n);state.grain.next=tick+RENEW;return true;
}
function harvest(state,ctx){
 const {tick,actorId,actor,source,spawn}=ctx||{};
 if(!state?.grain||!validTick(tick)||!validId(actorId)||!ready(actor)||!knownSource(source)||!contact(actor,source)||typeof spawn!=='function'||state.jobs[actorId])return {status:'blocked'};
 renew(state,tick,source);
 if(state.grain.stock<=0||(validTick(state.lastHarvest[actorId])&&tick-state.lastHarvest[actorId]<STEP))return {status:'depleted'};
 // The caller creates an actual distinct physical object, or returns null when full.
 const output=spawn(40,actor.x,actor.y);
 if(!output||output.i!==40||!uid(output.uid)||!contact(actor,output))return {status:'no-space'};
 state.grain.stock--;state.lastHarvest[actorId]=tick;state.harvested=increment(state.harvested);charge(actor,2);
 const event={event:'harvest',actor:actorId,tick,uid:output.uid,outputType:40};log(state,event);
 return {status:'complete',event,output};
}
function equipmentCheck(technology,r,e,actor,input,tick){
 if(!e||!r.equipment.includes(e.kind)||!validPartIds(e.ids)||e.ids.includes(input.uid)||!contact(actor,e)||!contact(input,e)||!Array.isArray(e.items))return false;
 for(const id of e.ids){
   const o=e.items.filter(o=>o.id===id);
   if(o.length!==1||!point(o[0])||distance(e,o[0])>24)return false;
 }
 try{
   const measured=technology.trial({kind:e.kind,ids:e.ids,prediction:null},e.items,tick);
   return !!measured.qualified;
 }catch{return false}
}
function hearthCheck(hearth,actor,input){return hearth?.kind==='hearth'&&contact(actor,hearth)&&contact(input,hearth)}
function create(technology=root.GenesisTechnology){
 function begin(state,ctx){
   const {tick,actorId,actor,input,equipment,hearth,blocked}=ctx||{},r=recipes[ctx?.kind];
   if(!state||!r||!validTick(tick)||!validId(actorId)||!ready(actor)||!input||!uid(input.uid)||!r.inputs.includes(input.i)||!contact(actor,input)||state.jobs[actorId]||Object.keys(state.jobs).length>=MAX_JOBS||reserved(state).has(input.uid)||(blocked instanceof Set&&blocked.has(input.uid)))return {status:'blocked'};
   let tool=null,station=null;
   if(r.hearth){if(!hearthCheck(hearth,actor,input))return {status:'equipment'};station={kind:'hearth',x:hearth.x,y:hearth.y}}
   else{
     if(!technology||!equipmentCheck(technology,r,equipment,actor,input,tick)||Object.values(state.jobs).some(j=>equipmentKey(j.tool)===equipmentKey(equipment)))return {status:'equipment'};
     tool={kind:equipment.kind,ids:equipment.ids.slice().sort((a,b)=>a-b),x:equipment.x,y:equipment.y};
   }
   const job={kind:ctx.kind,inputUid:input.uid,inputType:input.i,outputType:r.output,started:tick,lastWork:tick,work:0,tool,station};
   state.jobs[actorId]=job;return {status:'started',job};
 }
 function cancel(state,actorId,tick){
   const j=state?.jobs?.[actorId];if(!j||!validTick(tick)||tick<j.started)return false;
   delete state.jobs[actorId];state.cancelled=increment(state.cancelled);
   log(state,{event:'cancel',actor:actorId,tick,uid:j.inputUid,kind:j.kind,inputType:j.inputType,outputType:j.outputType});return true;
 }
 function advance(state,ctx){
   const {tick,actorId,actor,input,equipment,hearth,transform}=ctx||{},j=state?.jobs?.[actorId],r=j&&recipes[j.kind];
   if(!j||!r||!validTick(tick)||tick<j.lastWork)return {status:'idle'};
   if(tick-j.started>TTL||!input||input.uid!==j.inputUid||input.i!==j.inputType){cancel(state,actorId,tick);return {status:'cancelled'}}
   if(!finiteNeeds(actor)||!ready(actor))return {status:'needs'};
   if(!contact(actor,input))return {status:'contact'};
   if(r.hearth){if(!hearthCheck(hearth,actor,input)||hearth.x!==j.station.x||hearth.y!==j.station.y)return {status:'equipment'}}
   else if(!technology||equipmentKey(equipment)!==equipmentKey(j.tool)||equipment.x!==j.tool.x||equipment.y!==j.tool.y||!equipmentCheck(technology,r,equipment,actor,input,tick))return {status:'equipment'};
   if(tick-j.lastWork<STEP)return {status:'waiting',job:j};
   // No remote progress, no credit for repeated same tick, and actual fatigue paid each step.
   if(j.work+1<r.steps){j.work++;j.lastWork=tick;charge(actor,2);return {status:'working',job:j}}
   if(typeof transform!=='function')return {status:'blocked'};
   const identity=input.uid,at={x:input.x,y:input.y};
   // Completion is committed only when the caller changes this exact physical item,
   // retaining its UID/location. No synthetic processed output is counted.
   let converted=false;
   try{converted=transform(input,r.output)===true}catch{}
   if(!converted||input.uid!==identity||input.i!==r.output||input.x!==at.x||input.y!==at.y){
     input.uid=identity;input.i=j.inputType;input.x=at.x;input.y=at.y;return {status:'blocked'};
   }
   j.work++;j.lastWork=tick;charge(actor,2);delete state.jobs[actorId];
   state.transformed=increment(state.transformed);state.counts[j.kind]=increment(state.counts[j.kind]);
   const event={event:'transform',actor:actorId,tick,uid:identity,kind:j.kind,inputType:j.inputType,outputType:r.output};log(state,event);
   return {status:'complete',event,output:input};
 }
 function maintain(state,tick,actorIds,source){
   if(!state||!validTick(tick)||!Array.isArray(actorIds))return false;
   const alive=new Set(actorIds.filter(validId));
   for(const [id,j] of Object.entries(state.jobs))if(!alive.has(id)||tick-j.started>TTL)cancel(state,id,tick);
   for(const id of Object.keys(state.lastHarvest))if(!alive.has(id))delete state.lastHarvest[id];
   return renew(state,tick,source);
 }
 return {begin,advance,cancel,maintain};
}
// Technology may load after this script: resolve it at action time in the default browser API.
const api={types,properties,recipes,restore,reserved,renew,harvest,
 begin:(state,ctx)=>create(root.GenesisTechnology).begin(state,ctx),
 advance:(state,ctx)=>create(root.GenesisTechnology).advance(state,ctx),
 cancel:(state,id,tick)=>create(root.GenesisTechnology).cancel(state,id,tick),
 maintain:(state,tick,actorIds,source)=>create(root.GenesisTechnology).maintain(state,tick,actorIds,source),create,MAX_EVENTS,MAX_JOBS,RENEW,STEP,TTL,GRAIN_CAP};
root.GenesisMaterials=Object.freeze(api);
if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis==='object'?globalThis:this);
