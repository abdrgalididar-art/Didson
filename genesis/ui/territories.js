/* Genesis 23.0: physically surveyed territories, material-funded rest outposts.
 * No new map objects, food, water, or abstract inventory is manufactured here.
 */
(function(root){
'use strict';
const CELLS=24,COLS=6,ROWS=4,MAX_OUTPOSTS=2,WORK=24,TIMEOUT=1200;
const stone=[3,33,43,45],wood=[8,25,34,42,44];
const valid=id=>typeof id==='string'&&/^C[1-9][0-9]{0,5}$/.test(id);
const partId=n=>Number.isSafeInteger(n)&&n>0;
const cellOk=n=>Number.isInteger(n)&&n>=0&&n<CELLS;
const time=(n,t)=>Number.isSafeInteger(n)&&n>=0&&n<=t;
const num=(n,lo,hi,d=lo)=>Number.isFinite(n)?Math.max(lo,Math.min(hi,n)):d;
const count=n=>Number.isSafeInteger(n)&&n>=0?Math.min(1000000,n):0;
const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=17&&p.x<=343&&p.y>=18&&p.y<=261;
const dist=(a,b)=>a&&b?Math.hypot(a.x-b.x,a.y-b.y):Infinity;
const center=i=>({x:15+((i%COLS)+.5)*330/COLS,y:15+(Math.floor(i/COLS)+.5)*250/ROWS});
const at=(a,b)=>dist(a,b)<=7;
const statKeys=['salvaged','surveys','built','rests','repairs','cancelled','travelTicks'];
const actors=p=>(p.members||[]).map(c=>c.id);
const outId=x=>typeof x==='string'&&/^O[1-9][0-9]{0,5}$/.test(x);
const provenance=x=>typeof x==='string'&&/^p[0-9]{1,15}$/.test(x);
function surveyRecord(x,tick){
 if(!x||!cellOk(x.cell)||!valid(x.actor)||!time(x.tick,tick)||!point(x)||dist(x,center(x.cell))>7)return null;
 const r={cell:x.cell,actor:x.actor,tick:x.tick,x:x.x,y:x.y,distance:num(x.distance,0,100000),travelTicks:count(x.travelTicks),elapsed:count(x.elapsed),conditions:{}};
 for(const k of ['water','food'])if(Number.isInteger(x.conditions?.[k])&&x.conditions[k]>=0&&x.conditions[k]<=3)r.conditions[k]=x.conditions[k];
 for(const k of ['moisture','fertility','temperature'])if(Number.isFinite(x.conditions?.[k]))r.conditions[k]=num(x.conditions[k],k==='temperature'?-50:0,k==='temperature'?60:2);
 return r;
}
function restore(old,tick,members=[]){
 const p={version:1,serial:count(old?.serial),people:{},surveys:[],outposts:[],jobs:{},stats:{distance:num(old?.stats?.distance,0,1000000000)},log:[]};
 for(const k of statKeys)p.stats[k]=count(old?.stats?.[k]);
 const live=new Set(members.slice(0,10).map(c=>c.id).filter(valid));
 for(const id of live){
  const m=old?.people?.[id];
  p.people[id]={visited:[...new Set((Array.isArray(m?.visited)?m.visited.slice(0,CELLS):[]).filter(cellOk))],next:Math.round(num(m?.next,0,tick+TIMEOUT,tick+60)),distance:num(m?.distance,0,1000000000),travelTicks:count(m?.travelTicks)};
 }
 for(const x of (Array.isArray(old?.surveys)?old.surveys:[]).slice(0,CELLS)){
  const r=surveyRecord(x,tick);if(r&&!p.surveys.some(s=>s.cell===r.cell))p.surveys.push(r);
 }
 const used=new Set(),outIds=new Set();
 for(const b of (Array.isArray(old?.outposts)?old.outposts:[]).slice(0,MAX_OUTPOSTS)){
  if(!b||!outId(b.id)||outIds.has(b.id)||!cellOk(b.cell)||!point(b)||dist(b,center(b.cell))>7||!time(b.built,tick)||!valid(b.creator)||!Array.isArray(b.parts)||b.parts.length!==2||!b.parts.every(partId)||new Set(b.parts).size!==2||b.parts.some(i=>used.has(i)))continue;
  outIds.add(b.id);b.parts.forEach(i=>used.add(i));p.serial=Math.max(p.serial,Number(b.id.slice(1)));
  p.outposts.push({id:b.id,cell:b.cell,x:b.x,y:b.y,built:b.built,creator:b.creator,condition:num(b.condition,0,1,1),uses:count(b.uses),repairs:count(b.repairs),parts:b.parts.slice(),provenanceParts:(Array.isArray(b.provenanceParts)?b.provenanceParts:[]).filter(provenance).slice(0,2),capacity:3});
 }
 for(const id of live){
  const j=old?.jobs?.[id];
  if(!j||!time(j.start,tick)||tick-j.start>TIMEOUT||!['survey','build','repair'].includes(j.kind))continue;
  const r={kind:j.kind,start:j.start,distance:num(j.distance,0,100000),travelTicks:count(j.travelTicks)};
  if(j.kind==='survey'){if(!cellOk(j.cell))continue;r.cell=j.cell}
  else{
   if(!Array.isArray(j.ids)||j.ids.length!==(j.kind==='build'?2:1)||!j.ids.every(partId)||new Set(j.ids).size!==j.ids.length||j.ids.some(x=>used.has(x))||!point(j.target)||!Number.isInteger(j.index)||j.index<0||j.index>j.ids.length||!['fetch','carry','work'].includes(j.stage))continue;
   if(j.kind==='build'){
    if(!cellOk(j.cell)||!p.people[id].visited.includes(j.cell)||!p.surveys.some(x=>x.cell===j.cell)||dist(j.target,center(j.cell))>7)continue;
    r.cell=j.cell;
   }else if(!outIds.has(j.outpost)||dist(j.target,p.outposts.find(b=>b.id===j.outpost))>1)continue;
   else r.outpost=j.outpost;
   j.ids.forEach(x=>used.add(x));Object.assign(r,{ids:j.ids.slice(),target:{x:j.target.x,y:j.target.y},index:j.index,stage:j.stage,work:Math.min(WORK,count(j.work),tick-j.start)});
  }
  p.jobs[id]=r;
 }
 for(const e of (Array.isArray(old?.log)?old.log:[]).slice(0,64)){
  if(!e||!['survey','build','rest','repair','cancel','salvage'].includes(e.kind)||!valid(e.actor)||!time(e.tick,tick))continue;
  const v={kind:e.kind,actor:e.actor,tick:e.tick};if(cellOk(e.cell))v.cell=e.cell;if(outId(e.outpost))v.outpost=e.outpost;
  if(Array.isArray(e.parts)&&e.parts.every(partId))v.parts=e.parts.slice(0,e.kind==='salvage'?3:2);
  if(Number.isFinite(e.distance))v.distance=num(e.distance,0,100000);
  if(Number.isSafeInteger(e.elapsed))v.elapsed=count(e.elapsed);
  p.log.push(v);
 }
 return p;
}
function state(w,p,c){
 const t=p.territories;if(!t)return null;
 return t.people[c.id]||(t.people[c.id]={visited:[],next:w.tick+60,distance:0,travelTicks:0});
}
function log(w,p,id,kind,extra={}){
 const t=p.territories;t.log.unshift({kind,actor:id,tick:w.tick,...extra});t.log.length=Math.min(64,t.log.length);
}
function reserved(p,except=null){
 return new Set(Object.entries(p?.territories?.jobs||{}).filter(([id])=>id!==except).flatMap(([,j])=>j.ids||[]));
}
function external(w,p,id){
 const v=w.life||{},r=reserved(p,id);
 for(const t of [...(w.craftTools||[]),...(v.technology?.tools||[])])for(const i of (t.ids||[]))r.add(i);
 for(const j of Object.values(v.production?.jobs||{}))if(partId(j?.uid))r.add(j.uid);
 for(const i of (v.population?.civic?.active?.ids||[]))r.add(i);
 for(const i of [v.active?.left,v.active?.right])if(partId(i))r.add(i);
 for(const i of (v.technology?.job?.ids||[]))r.add(i);
 for(const j of [...Object.values(v.materialRoutes||{}),...Object.values(v.workshopRoutes||{})])if(partId(j?.uid))r.add(j.uid);
 for(const i of root.GenesisMaterials?.reserved(v.materials)||[])r.add(i);
 for(const i of root.GenesisWorkshopEvolution?.reserved(v.workshopEvolution)||[])r.add(i);
 for(const i of root.GenesisLogistics?.reserved(v.logistics)||[])r.add(i);
 for(const j of Object.values(v.chainRoutes||{}))for(const i of j.ids||[])r.add(i);
 for(const i of root.GenesisChains?.reserved(v.chains)||[])r.add(i);
 return r;
}
function find(w,i){return (w.objects||[]).find(o=>o.uid===i)}
function move(w,p,c,target,walk,j=null){
 const before={x:c.x,y:c.y};walk(c,target);const d=dist(before,c);
 if(Number.isFinite(d)&&d>0){
  const m=state(w,p,c),t=p.territories;m.distance=Math.min(1000000000,m.distance+d);m.travelTicks++;t.stats.distance=Math.min(1000000000,t.stats.distance+d);t.stats.travelTicks++;
  if(j){j.distance+=d;j.travelTicks++}
  c.fatigue=Math.min(100,c.fatigue+d*.018);
 }
 return at(c,target);
}
function close(w,p,c,kind=null,delay=120){
 const t=p.territories,j=t.jobs[c.id],m=state(w,p,c);
 if(kind==='cancel'){t.stats.cancelled++;log(w,p,c.id,'cancel',{...(j?.cell!==undefined?{cell:j.cell}:{}),...(j?.outpost?{outpost:j.outpost}:{})})}
 delete t.jobs[c.id];m.next=w.tick+delay;
}
function field(w,c){
 const r={};
 if(dist(c,w.life.spring)<=32&&Number.isInteger(w.life.spring?.supply))r.water=Math.max(0,Math.min(3,w.life.spring.supply));
 if(dist(c,w.life.grove)<=32&&Number.isInteger(w.life.grove?.supply))r.food=Math.max(0,Math.min(3,w.life.grove.supply));
 const e=root.GenesisEcology?.conditions?.(w,c);
 for(const k of ['moisture','fertility','temperature'])if(Number.isFinite(e?.[k]))r[k]=e[k];
 return r;
}
function survey(w,p,c,j,walk){
 const t=p.territories,target=center(j.cell),m=state(w,p,c);c.goal='explore';
 if(!move(w,p,c,target,walk,j))return true;
 // No observation of a distant source. The actual cell contact supplies the measured record.
 const data={cell:j.cell,actor:c.id,tick:w.tick,x:c.x,y:c.y,distance:j.distance,travelTicks:j.travelTicks,elapsed:w.tick-j.start,conditions:field(w,c)};
 const atIndex=t.surveys.findIndex(x=>x.cell===j.cell);
 if(atIndex>=0)t.surveys[atIndex]=data;else t.surveys.push(data);
 if(!m.visited.includes(j.cell))m.visited.push(j.cell);
 c.fatigue=Math.min(100,c.fatigue+.5);t.stats.surveys++;
 log(w,p,c.id,'survey',{cell:j.cell,distance:j.distance,elapsed:w.tick-j.start});close(w,p,c,null,120);return true;
}
function suitable(w,t,s){
 const camp=w.life.camp;
 return s&&point(s)&&dist(s,camp)>=65&&!t.outposts.some(b=>dist(s,b)<55)&&!Object.values(t.jobs).some(j=>j.kind==='build'&&dist(s,j.target)<55)&&
  (w.objects||[]).every(o=>dist(o,s)>=8)&&(!w.town||!(w.town.sites||[]).some(b=>dist(s,b)<24));
}
function parts(w,p,c,options,repair=false){
 const blocked=external(w,p,c.id);
 const free=(o,types)=>o&&partId(o.uid)&&types.includes(o.i)&&!blocked.has(o.uid)&&!options?.reserved?.(o);
 const a=(w.objects||[]).filter(o=>free(o,repair?stone.concat(wood):stone)).sort((x,y)=>dist(c,x)-dist(c,y)||x.uid-y.uid)[0];
 if(!a)return null;if(repair)return [a.uid];
 const b=(w.objects||[]).filter(o=>free(o,wood)&&o.uid!==a.uid).sort((x,y)=>dist(c,x)-dist(c,y)||x.uid-y.uid)[0];
 return b?[a.uid,b.uid]:null;
}
// Keep one free pair for an actual surveyed site. Existing jobs retain custody.
function demand(w){
 const p=w.life?.population,t=p?.territories;
 if(!t||!p.lifeplans||!t.surveys.length||t.outposts.length+Object.values(t.jobs).filter(j=>j.kind==='build').length>=MAX_OUTPOSTS)return false;
 return p.members.some(c=>w.tick-c.born>=360&&c.health>=65&&!t.jobs[c.id]&&
  t.surveys.some(s=>t.people[c.id]?.visited.includes(s.cell)&&suitable(w,t,s)));
}
function earmark(w,taken){
 if(!demand(w))return null;
 const available=(types)=>w.objects.find(o=>partId(o.uid)&&types.includes(o.i)&&!taken.has(o.uid));
 const a=available(stone),b=available(wood);
 if(a)taken.add(a.uid);
 if(b)taken.add(b.uid);
 return !a?3:!b?25:null;
}
// Reuse only an idle duplicate. A builder must reach it and all its original
// parts must still be present. Active equipment is never a source of materials.
function salvage(w,p,c,walk){
 const v=w.life,t=v.technology;
 if(!t||!p.lifeplans||!t.tools?.length)return false;
 const taken=external(w,p,c.id);
 const missing=[stone,wood].filter(group=>!w.objects.some(o=>group.includes(o.i)&&partId(o.uid)&&!taken.has(o.uid)));
 if(!missing.length)return false;
 const busy=new Set([v.chains,v.workshopEvolution,v.materials].flatMap(s=>Object.values(s?.jobs||{}).flatMap(j=>j.tool?.ids||[])));
 const candidates=t.tools.filter(x=>x.uses===0&&!x.successes&&w.tick-x.tick>=720&&w.tick-x.last>=600&&
  t.tools.some(y=>y!==x&&y.kind===x.kind&&y.condition>=.2)&&
  x.ids.every(uid=>!busy.has(uid)&&dist(find(w,uid),x)<=24)&&
  x.ids.some(uid=>missing.some(group=>group.includes(find(w,uid).i))));
 const tool=candidates.sort((a,b)=>dist(c,a)-dist(c,b)||a.tick-b.tick)[0];
 if(!tool)return false;
 c.goal='gather';
 if(!at(c,tool)){move(w,p,c,tool,walk);return true}
 t.tools.splice(t.tools.indexOf(tool),1);t.dismantled=count((t.dismantled||0)+1);
 t.maintenance.unshift({action:'dismantle',actor:c.id,kind:tool.kind,tick:w.tick});t.maintenance.length=Math.min(64,t.maintenance.length);
 c.fatigue=Math.min(100,c.fatigue+4);
 p.territories.stats.salvaged=count(p.territories.stats.salvaged+1);
 log(w,p,c.id,'salvage',{parts:tool.ids.slice()});
 return true;
}
function pickSurvey(w,p,c,m){
 const t=p.territories,claimed=new Set(Object.values(t.jobs).filter(j=>j.kind==='survey').map(j=>j.cell));
 let best=null,d=Infinity;
 for(let i=0;i<CELLS;i++){
  if(claimed.has(i)||t.surveys.some(s=>s.cell===i))continue;
  const q=dist(c,center(i))+(m.visited.includes(i)?80:0);
  if(q<d){best=i;d=q}
 }
 if(best!==null)return best;
 // If a promising cell was surveyed by an older generation, a living resident must personally visit it before building.
 if(t.outposts.length<MAX_OUTPOSTS){
  const s=t.surveys.filter(s=>!m.visited.includes(s.cell)&&!claimed.has(s.cell)&&suitable(w,t,s)).sort((a,b)=>dist(c,a)-dist(c,b))[0];
  if(s)return s.cell;
 }
 return null;
}
function buildPlan(w,p,c,m,options){
 const t=p.territories;
 // Repair has physical cost; a single real stone or wooden part is reused.
 const failing=t.outposts.filter(b=>b.condition<.55&&!Object.values(t.jobs).some(j=>j.kind==='repair'&&j.outpost===b.id)).sort((a,b)=>dist(c,a)-dist(c,b))[0];
 if(failing){const ids=parts(w,p,c,options,true);if(ids)return {kind:'repair',outpost:failing.id,target:{x:failing.x,y:failing.y},ids,index:0,stage:'fetch',work:0,start:w.tick,distance:0,travelTicks:0}}
 if(t.outposts.length+Object.values(t.jobs).filter(j=>j.kind==='build').length>=MAX_OUTPOSTS)return null;
 const site=t.surveys.filter(s=>m.visited.includes(s.cell)&&suitable(w,t,s))
  .sort((a,b)=>((b.conditions.water!==undefined||b.conditions.food!==undefined)?1:0)-((a.conditions.water!==undefined||a.conditions.food!==undefined)?1:0)||dist(c,a)-dist(c,b))[0];
 if(!site)return null;const ids=parts(w,p,c,options);if(!ids)return null;
 return {kind:'build',cell:site.cell,target:{x:site.x,y:site.y},ids,index:0,stage:'fetch',work:0,start:w.tick,distance:0,travelTicks:0};
}
function execute(w,p,c,j,walk){
 const t=p.territories,blocked=external(w,p,c.id),items=j.ids.map(i=>find(w,i)),repair=j.kind==='repair';
 const b=repair?t.outposts.find(b=>b.id===j.outpost):null;
 if((repair?!b||dist(b,j.target)>1:!t.surveys.some(s=>s.cell===j.cell)||!state(w,p,c).visited.includes(j.cell)||t.outposts.length>=MAX_OUTPOSTS)||
    items.some((o,i)=>!o||blocked.has(o.uid)||!(repair?stone.concat(wood):i===0?stone:wood).includes(o.i))){
  close(w,p,c,'cancel',120);return false;
 }
 c.goal='gather';
 if(j.index<items.length){
  const o=items[j.index];
  if(j.stage==='fetch'){
   if(!move(w,p,c,o,walk,j))return true;j.stage='carry';return true;
  }
  if(!at(c,o)){move(w,p,c,o,walk,j);return true}
  const arrived=move(w,p,c,j.target,walk,j);
  o.x=c.x;o.y=c.y;
  if(!arrived)return true;o.x=j.target.x;o.y=j.target.y;
  j.index++;j.stage=j.index<items.length?'fetch':'work';return true;
 }
 if(items.some(o=>!at(o,j.target))){j.index=items.findIndex(o=>!at(o,j.target));j.stage='fetch';j.work=0;return true}
 if(!repair&&(dist(j.target,w.life.camp)<65||t.outposts.some(b=>dist(j.target,b)<55)||(w.town?.sites||[]).some(b=>dist(j.target,b)<24)||w.objects.some(o=>!j.ids.includes(o.uid)&&dist(o,j.target)<8))){close(w,p,c,'cancel',120);return false}
 if(!move(w,p,c,j.target,walk,j))return true;
 j.work++;c.fatigue=Math.min(100,c.fatigue+.20);
 if(j.work<(repair?12:WORK))return true;
 // At completion, validate material still present at site and consume precisely these UIDs once.
 const provenanceParts=items.map(o=>o.provenanceId).filter(provenance);
 for(const o of items){root.GenesisProvenance?.consume?.(w,o,c.id,'building');const index=w.objects.indexOf(o);if(index>=0)w.objects.splice(index,1)}
 if(repair){b.condition=Math.min(1,b.condition+.5);b.repairs++;t.stats.repairs++;log(w,p,c.id,'repair',{outpost:b.id,parts:j.ids.slice(),distance:j.distance,elapsed:w.tick-j.start})}
 else{
  const b={id:'O'+(++t.serial),cell:j.cell,x:j.target.x,y:j.target.y,built:w.tick,creator:c.id,condition:1,uses:0,repairs:0,parts:j.ids.slice(),provenanceParts,capacity:3};
  t.outposts.push(b);t.stats.built++;log(w,p,c.id,'build',{outpost:b.id,cell:b.cell,parts:j.ids.slice(),distance:j.distance,elapsed:w.tick-j.start});
  root.GenesisProvenance?.outpost?.(w,b,items,c.id);
 }
 root.GenesisVocations?.record(w,p,c.id,'building',repair?1:3);
 close(w,p,c,null,240);return true;
}
function action(w,p,c,walk,options={}){
 const t=p.territories,m=state(w,p,c);if(!t||!m||typeof walk!=='function')return false;
 const max=Math.max(c.hunger,c.thirst,c.fatigue);
 if(c.fatigue>=48&&c.fatigue>=c.hunger&&c.fatigue>=c.thirst){
  const home=root.GenesisLegacy?.home(w,c.id);
  const walkCost=b=>dist(c,b)-(b.id===home?15:0);
  const b=t.outposts.filter(b=>b.condition>=.4&&walkCost(b)+10<dist(c,w.life.camp)).sort((a,b)=>walkCost(a)-walkCost(b))[0];
  if(b){c.goal='rest';if(move(w,p,c,b,walk)){c.fatigue=Math.max(0,c.fatigue-50);b.condition=Math.max(0,b.condition-.06);b.uses++;t.stats.rests++;log(w,p,c.id,'rest',{outpost:b.id})}return true}
 }
 if(max>=45||c.health<65||p.community?.jobs?.[c.id])return false;
 const old=t.jobs[c.id];
 if(old){
  if(w.tick-old.start>TIMEOUT){close(w,p,c,'cancel',120);return false}
  return old.kind==='survey'?survey(w,p,c,old,walk):execute(w,p,c,old,walk);
 }
 if(max>=36||w.tick<m.next||w.tick-c.born<360)return false;
 const task=root.GenesisLifePlans?.metric(p,c.id);
 const surveying=task==='visited'&&t.outposts.length<MAX_OUTPOSTS;
 let j=surveying?null:buildPlan(w,p,c,m,options);
 if(!j&&!surveying&&demand(w)&&t.surveys.some(s=>m.visited.includes(s.cell)&&suitable(w,t,s))&&salvage(w,p,c,walk)){
  // Assign the released parts atomically while they are available. Fetching starts next tick.
  const fresh=buildPlan(w,p,c,m,options);if(fresh)t.jobs[c.id]=fresh;return true;
 }
 if(!j){const cell=pickSurvey(w,p,c,m);if(cell===null){m.next=w.tick+240;return false}j={kind:'survey',cell,start:w.tick,distance:0,travelTicks:0}}
 t.jobs[c.id]=j;return j.kind==='survey'?survey(w,p,c,j,walk):execute(w,p,c,j,walk);
}
function after(w,p){
 const t=p.territories;if(!t)return;
 const live=new Set(actors(p));
 for(const id of Object.keys(t.jobs))if(!live.has(id)||w.tick-t.jobs[id].start>TIMEOUT){delete t.jobs[id];t.stats.cancelled++}
 for(const id of Object.keys(t.people))if(!live.has(id))delete t.people[id];
}
function status(w,p){
 const t=p.territories;if(!t)return null;
 return {surveyed:t.surveys.length,total:CELLS,stats:t.stats,outposts:t.outposts.map(b=>({...b})),jobs:Object.entries(t.jobs).map(([actor,j])=>({actor,...j}))};
}
const api={restore,action,after,demand,earmark,reserved,center,status,CELLS,WORK};root.GenesisTerritories=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
