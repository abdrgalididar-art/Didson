/* Genesis 16.0: physical apples, soil, watering and heat-based cooking.
 * Existing gifts remain physical; only actual eating, planting and cooking consume ingredients.
 */
(function(root){
'use strict';
const APPLE=0,WATER=1,BREAD=21,EDIBLES=[0,20,21,22],DRINKS=[1,23],GROWTH=180,COOK=90,TIMEOUT=720,TREES=4,POTS=2;
const profile=i=>i>=50?root.GenesisAtlas?.at(i):null;
const edible=i=>EDIBLES.includes(i)||profile(i)?.group==='food';
const drinkable=i=>DRINKS.includes(i)||profile(i)?.group==='water';
const eligible=o=>o&&(edible(o.i)||drinkable(o.i));
const crop=i=>!!root.GenesisAtlas?.isCrop(i);
const grow=t=>root.GenesisAtlas?.grow(t)??GROWTH;
const validId=id=>typeof id==='string'&&/^(?:A|B|C[1-9][0-9]{0,5})$/.test(id);
const uid=x=>Number.isSafeInteger(x)&&x>0&&x<=1000000000;
const tickOK=(x,t)=>Number.isSafeInteger(x)&&x>=0&&x<=t;
const count=x=>Number.isSafeInteger(x)&&x>0?Math.min(x,1000000):0;
const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=17&&p.x<=343&&p.y>=18&&p.y<=261;
const dist=(a,b)=>a&&b?Math.hypot(a.x-b.x,a.y-b.y):Infinity;
const at=(a,b)=>dist(a,b)<=7;
const rawApple=o=>o?.i===APPLE&&!o.foodPrepared;
const blank=()=>({eat:0,drink:0,plant:0,water:0,harvest:0,cook:0});
const refId=x=>typeof x==='string'&&/^p[0-9]{1,12}$/.test(x);
const recipeTypes=r=>r==='pie'?[APPLE,WATER,BREAD]:r==='stew'?[APPLE,WATER]:null;
function restore(old,tick){
 const f={serial:uid(old?.serial)?old.serial:0,treeSerial:count(old?.treeSerial),trees:[],jobs:{},pots:[],skills:{},next:{},nextCook:{},stats:{...blank(),lost:count(old?.stats?.lost),sourceFruit:count(old?.stats?.sourceFruit),sourceWater:count(old?.stats?.sourceWater)},sourceNext:{fruit:0,water:0},log:[]};
 for(const k of Object.keys(blank()))f.stats[k]=count(old?.stats?.[k]);
 for(const k of ['fruit','water'])if(Number.isSafeInteger(old?.sourceNext?.[k])&&old.sourceNext[k]>=0&&old.sourceNext[k]<=tick+TIMEOUT)f.sourceNext[k]=old.sourceNext[k];
 const seen=new Set(),seeds=new Set();
 for(const t of (Array.isArray(old?.trees)?old.trees:[]).slice(0,TREES)){
  if(!t||!uid(t.id)||seen.has(t.id)||!point(t)||!validId(t.planter)||!uid(t.seed)||seeds.has(t.seed)||!tickOK(t.planted,tick))continue;
  seen.add(t.id);seeds.add(t.seed);f.treeSerial=Math.max(f.treeSerial,t.id);f.serial=Math.max(f.serial,t.seed);
  const watered=tickOK(t.watered,tick)&&t.watered>=t.planted?t.watered:null;
  const mature=!!t.mature,harvests=count(t.harvests);
  if(t.fruit!=null&&!crop(t.fruit))continue;
  f.trees.push({...(crop(t.fruit)?{fruit:t.fruit}:{}),id:t.id,x:t.x,y:t.y,planter:t.planter,seed:t.seed,planted:t.planted,watered,mature,ripe:watered!==null&&tick-watered>=grow(t),harvests});
 }
 for(const [id,j] of Object.entries(old?.jobs||{}).slice(0,12)){
  if(!validId(id)||!j||!tickOK(j.start,tick)||tick-j.start>TIMEOUT||!['plant','water','cook','harvest','source'].includes(j.kind))continue;
  const x={kind:j.kind,start:j.start};
  if(j.kind==='plant'||j.kind==='cook'){
   const types=j.kind==='plant'?[APPLE]:recipeTypes(j.recipe);
   if(!types||!Array.isArray(j.ids)||j.ids.length!==types.length||!j.ids.every(uid)||new Set(j.ids).size!==j.ids.length||!point(j.target)||!Number.isInteger(j.index)||j.index<0||j.index>types.length||!['fetch','carry','finish'].includes(j.stage))continue;
   Object.assign(x,{ids:j.ids.slice(),target:{x:j.target.x,y:j.target.y},index:j.index,stage:j.stage});if(j.kind==='cook')x.recipe=j.recipe;
  }else if(j.kind==='source'){
   if(!['fruit','water'].includes(j.resource)||Object.values(f.jobs).some(o=>o.kind==='source'&&o.resource===j.resource))continue;x.resource=j.resource;
   if(j.cook){
    const v=j.cook;if(j.resource!=='water'||!point(v.target)||!Array.isArray(v.ids)||v.ids.length<1||v.ids.length>2||!v.ids.every(uid)||new Set(v.ids).size!==v.ids.length)continue;
    x.cook={target:{x:v.target.x,y:v.target.y},ids:v.ids.slice()};x.ids=v.ids.slice();
   }
  }else{
   if(!seen.has(j.tree))continue;x.tree=j.tree;
   if(j.kind==='water'){
    if(!['fetch','carry'].includes(j.stage)||j.source!=='spring'&&(!uid(j.water)||j.source!=='object'))continue;
    x.stage=j.stage;x.source=j.source;if(x.source==='object')x.water=j.water;
   }
  }
  f.jobs[id]=x;
 }
 const potIds=new Set();
 for(const p of (Array.isArray(old?.pots)?old.pots:[]).slice(0,POTS)){
  const types=recipeTypes(p?.recipe);
  if(!types||!validId(p.actor)||!point(p)||!tickOK(p.start,tick)||!Array.isArray(p.ingredients)||p.ingredients.length!==types.length||!p.ingredients.every(uid)||new Set(p.ingredients).size!==p.ingredients.length||p.ingredients.some(i=>potIds.has(i)||seeds.has(i)))continue;
  p.ingredients.forEach(i=>{potIds.add(i);f.serial=Math.max(f.serial,i)});
  const refs=Array.isArray(p.refs)&&p.refs.length===types.length?p.refs.map((r,i)=>({i:types[i],foodUid:p.ingredients[i],...(refId(r?.provenanceId)?{provenanceId:r.provenanceId}:{})})):p.ingredients.map((foodUid,i)=>({i:types[i],foodUid}));
  f.pots.push({actor:p.actor,x:p.x,y:p.y,start:p.start,recipe:p.recipe,ingredients:p.ingredients.slice(),refs});
 }
 for(const [id,s] of Object.entries(old?.skills||{}).slice(0,12))if(validId(id))f.skills[id]=Object.fromEntries(Object.keys(blank()).map(k=>[k,count(s?.[k])]));
 for(const [id,next] of Object.entries(old?.next||{}).slice(0,12))if(validId(id)&&Number.isSafeInteger(next)&&next>=0&&next<=tick+TIMEOUT)f.next[id]=next;
 for(const [id,next] of Object.entries(old?.nextCook||{}).slice(0,12))if(validId(id)&&Number.isSafeInteger(next)&&next>=0&&next<=tick+TIMEOUT)f.nextCook[id]=next;
 for(const e of (Array.isArray(old?.log)?old.log:[]).slice(0,64)){
  if(!e||!validId(e.actor)||!tickOK(e.tick,tick)||!['eat','drink','plant','water','harvest','cook-start','cook','lost','source-fruit','source-water'].includes(e.kind))continue;
  const x={kind:e.kind,actor:e.actor,tick:e.tick};
  for(const key of ['object','tree','output'])if(uid(e[key]))x[key]=e[key];
  if(recipeTypes(e.recipe))x.recipe=e.recipe;
  if(edible(e.type)||drinkable(e.type))x.type=e.type;
  if(Array.isArray(e.ingredients)&&e.ingredients.length<=3&&e.ingredients.every(uid))x.ingredients=e.ingredients.slice();
  f.log.push(x);
 }
 return f;
}
function record(w,id,kind,extra={}){
 root.GenesisBehavior?.foodEvent(w,id,kind,extra);
 const f=w.life.foodSystem;
 f.log.unshift({kind,actor:id,tick:w.tick,...extra});f.log.length=Math.min(64,f.log.length);
 if(Object.hasOwn(blank(),kind)){const s=f.skills[id]||(f.skills[id]=blank());s[kind]++;f.stats[kind]++}
 else if(kind==='lost')f.stats.lost++;
 else if(kind==='source-fruit')f.stats.sourceFruit++;else if(kind==='source-water')f.stats.sourceWater++;
}
function ids(w){
 const f=w.life?.foodSystem;if(!f)return;
 const consumed=new Set([...f.trees.map(t=>t.seed),...f.pots.flatMap(p=>p.ingredients)]);
 const used=new Set(),live=new Set();
 for(const o of w.objects||[]){
  if(!eligible(o))continue;
  if(uid(o.foodUid)&&!used.has(o.foodUid)){used.add(o.foodUid);live.add(o.foodUid);f.serial=Math.max(f.serial,o.foodUid)}
  else delete o.foodUid;
 }
 // A restored consumed input that is also visible is contradictory. Keep the physical gift, discard that project.
 f.trees=f.trees.filter(t=>!live.has(t.seed));
 f.pots=f.pots.filter(p=>!p.ingredients.some(i=>live.has(i)));
 for(const o of w.objects||[]){
  if(!eligible(o)||uid(o.foodUid))continue;
  do{f.serial=f.serial%1000000000+1}while(used.has(f.serial)||consumed.has(f.serial));
  used.add(f.serial);o.foodUid=f.serial;
 }
}
function label(o){
 if(o?.special==='family')return 'Семейная книга рецептов';
 if(o?.special==='spear')return 'Копьё';
 if(o?.foodPrepared==='pie')return 'Яблочный пирог';
 if(o?.foodPrepared==='stew')return 'Тушёное яблоко';
 return null;
}
function find(w,key){return (w.objects||[]).find(o=>o.foodUid===key)}
function reserved(w,o,except=null){
 if(root.GenesisConflict?.reserved(w,o))return true;
 if(root.GenesisKitchen?.reserved(w,o))return true;
 if(!o||!uid(o.foodUid))return false;
 const f=w.life?.foodSystem;return !!f&&Object.entries(f.jobs).some(([id,j])=>id!==except&&(j.ids?.includes(o.foodUid)||j.water===o.foodUid));
}
function available(w,id,o,options){
 return eligible(o)&&!reserved(w,o,id)&&!options?.reserved?.(o)&&(!w.aid?.active||root.aidResource?.(w)!==o);
}
function remove(w,o,id,reason){const i=w.objects.indexOf(o);if(i<0)return false;root.GenesisProvenance?.consume?.(w,o,id,reason);w.objects.splice(i,1);return true}
function normalRoom(w){const base=w.objects.filter(o=>o.supplyReserve!==true);return base.length<46&&base.filter(o=>o.workshopRaw!==true).length<40}
function reserveRoom(w){return w.objects.length<52&&w.objects.filter(o=>o.supplyReserve===true).length<6}
function room(w){return normalRoom(w)||reserveRoom(w)}
function spawn(w,i,x,y,metadata){
 if(!room(w)||!point({x,y}))return null;
 const o={i,x,y,...metadata,...(!normalRoom(w)?{supplyReserve:true}:{})};w.objects.push(o);ids(w);return o;
}
function groveSoil(w,p){return point(p)&&dist(p,w.life?.grove)<=30}
function plot(w,f){
 if(f.trees.length>=TREES||!w.life?.grove)return null;
 const g=w.life.grove;
 for(const [dx,dy] of [[18,0],[-18,0],[0,18],[0,-18],[12,12],[-12,-12]]){
  const p={x:g.x+dx,y:g.y+dy};
  if(!groveSoil(w,p)||f.trees.some(t=>dist(t,p)<10)||Object.values(f.jobs).some(j=>j.kind==='plant'&&dist(j.target,p)<10))continue;
  return p;
 }
 return null;
}
function hearth(w,target=null){
 return (w.town?.sites||[]).find(s=>s.kind==='hearth'&&point(s)&&(!target||dist(s,target)<1))||null;
}
function clear(w,id,delay=60,lost=false){
 const f=w.life.foodSystem,j=f.jobs[id];
 if(lost&&j?.kind==='water'&&j.source==='spring'&&j.stage==='carry')record(w,id,'lost');
 delete f.jobs[id];f.next[id]=w.tick+delay;
}
function goal(a,id,k){if(id.startsWith('C'))a.goal=k}
function move(a,target,walk){walk(a,target);return at(a,target)}
function takeNearby(w,a,id,o,walk,kind){
 root.GenesisBehavior?.intend(w,id,kind,o);
 goal(a,id,kind==='eat'?'food':'water');
 if(!move(a,o,walk))return true;
 if(!remove(w,o,id,kind==='eat'?'food':'water'))return false;
 const key=kind==='eat'?'hunger':'thirst',relief=o.foodPrepared==='pie'?95:(root.GenesisAtlas?.relief(o.i)??65);
 a[key]=Math.max(0,a[key]-relief);
 const counter=kind==='eat'?'food':'water';if(id.startsWith('C'))a[counter]=count(a[counter])+1;
 record(w,id,kind,{object:o.foodUid,type:o.i,...(o.foodPrepared?{recipe:o.foodPrepared}:{})});
 return true;
}
function carry(a,o,target,walk){
 if(!at(a,o)){move(a,o,walk);return false}
 // Rejoin the exact physical item first, then let it follow the carrier.
 move(a,target,walk);o.x=a.x;o.y=a.y;
 if(!at(a,target))return false;
 o.x=target.x;o.y=target.y;return true;
}
function sourcePoint(w,k){return k==='fruit'?w.life.grove:w.life.spring}
function sourceMissing(w,k){return !(w.objects||[]).some(k==='fruit'?rawApple:o=>o.i===WATER)}
function canSource(w,f,k){
 const p=sourcePoint(w,k);
 return room(w)&&point(p)&&Number.isInteger(p.supply)&&p.supply>1&&sourceMissing(w,k)&&w.tick>=(f.sourceNext[k]||0)&&!Object.values(f.jobs).some(j=>j.kind==='source'&&j.resource===k);
}
function cookJob(w,apple,water,bread,target){
 return {kind:'cook',recipe:bread?'pie':'stew',ids:[apple.foodUid,water.foodUid,...(bread?[bread.foodUid]:[])],target:{x:target.x,y:target.y},start:w.tick,index:0,stage:'fetch'};
}
function cookInputs(w,a,id,j,options){
 if(!j.cook||!hearth(w,j.cook.target))return null;
 const apple=find(w,j.cook.ids[0]);
 if(!apple||!rawApple(apple)||!available(w,id,apple,options))return null;
 const bread=j.cook.ids.length>1?find(w,j.cook.ids[1]):null;
 return {apple,bread:bread?.i===BREAD&&!bread.foodPrepared&&available(w,id,bread,options)?bread:null,target:j.cook.target};
}
function perform(w,a,id,j,walk,options){
 if(j.kind!=='cook')root.GenesisBehavior?.foodRoute(w,id,j);
 const f=w.life.foodSystem;
 if(w.tick-j.start>TIMEOUT){clear(w,id,60,true);return false}
 if(j.kind==='source'){
  const k=j.resource,p=sourcePoint(w,k),inputs=j.cook?cookInputs(w,a,id,j,options):null;
  if(j.cook&&!inputs){clear(w,id,60);return false}
  // A physical water item appearing while travelling replaces a collection plan, not the source stock.
  if(inputs){
   const water=nearest(w,a,id,o=>o.i===WATER,options);
   if(water){f.jobs[id]=cookJob(w,inputs.apple,water,inputs.bread,inputs.target);return true}
  }
  if(!point(p)||!room(w)||!sourceMissing(w,k)||!Number.isInteger(p.supply)||p.supply<=1){clear(w,id,60);return false}
  goal(a,id,'gather');
  if(!move(a,p,walk))return true;
  // A real finite grove/spring portion becomes exactly one physical object at the source.
  const resource=k==='fruit'?'food':'water';if(root.GenesisGovernance&&!root.GenesisGovernance.canHarvest(w,w.life.population,a,id,resource,'production')){clear(w,id,60);return false;}
  const before=p.supply;
  const o=spawn(w,k==='fruit'?(root.GenesisAtlas?.wild(w,f)??APPLE):WATER,p.x,p.y,{foodOrigin:k==='fruit'?'grove':'spring'});
  if(!o){clear(w,id,60);return false}
  p.supply--;root.GenesisGovernance?.recordAllocation(w,w.life.population,a,id,resource,'production',before,p.supply);f.sourceNext[k]=w.tick+120;
  root.GenesisProvenance?.natural?.(w,o,id,k==='fruit'?'grove':'spring','regenerative',{before,after:p.supply});
  record(w,id,k==='fruit'?'source-fruit':'source-water',{output:o.foodUid});
  a.fatigue=Math.min(100,a.fatigue+2);
  if(inputs){f.jobs[id]=cookJob(w,inputs.apple,o,inputs.bread,inputs.target);return true}
  if(k==='fruit'&&f.trees.length&&w.life.behavior&&root.GenesisBehavior?.expertise(w,id).prefer==='cook'&&Math.max(a.hunger,a.thirst,a.fatigue)<36){
    const plan=planCook(w,a,id,options,o);
    if(plan){startCook(w,id,plan);return true}
  }
  // A gatherer may keep surplus fruit to start a small orchard. It stays on the map
  // until the ordinary planting route physically delivers it to vacant soil.
  const variety=crop(o.i)&&!f.trees.some(t=>t.fruit===o.i);
  if(k==='fruit'&&p.supply>=1&&f.trees.length<(variety?TREES:3)&&Math.max(a.hunger,a.thirst,a.fatigue)<(variety||w.life.kitchen&&!f.trees.length?46:36)&&
      (f.trees.length===0||f.trees.some(t=>t.watered!==null||t.harvests>0))&&
      !Object.values(f.jobs).some(other=>other.kind==='plant')&&
      (w.life.spring?.supply>1||nearest(w,a,id,x=>x.i===WATER,options))&&
      (variety||score(w,id,'cooking')<=score(w,id,'gardening')+2)){
    const soil=plot(w,f);
    if(soil){f.jobs[id]={kind:'plant',ids:[o.foodUid],target:soil,start:w.tick,index:0,stage:'fetch'};return true}
  }
  clear(w,id,24);return true;
 }
 if(j.kind==='plant'||j.kind==='cook'){
  const isCook=j.kind==='cook';
  // A missing loaf must not strand the apple and water. Never count it as
  // delivered. It can still be replaced by an actual free loaf at the hearth.
  if(isCook&&j.recipe==='pie'){
   const bread=find(w,j.ids[2]);
   if(!bread||bread.i!==BREAD||bread.foodPrepared||!available(w,id,bread,options)){
    j.ids.length=2;j.recipe='stew';j.index=Math.min(2,j.index);
    if(j.index===2)j.stage='finish';
   }
  }
  if(isCook&&j.recipe==='stew'&&j.stage!=='finish'&&j.index<2){
    // Include bread baked during the trip, but never send a tired cook across
    // the whole map for it. The exact UID must still make the journey.
    const loaf=nearest(w,a,id,x=>x.i===BREAD&&!x.foodPrepared&&dist(x,j.target)<=32,options);
    if(loaf){j.ids.push(loaf.foodUid);j.recipe='pie'}
  }
  if(isCook)root.GenesisBehavior?.foodRoute(w,id,j);
  const types=isCook?recipeTypes(j.recipe):[APPLE];
  if(isCook?!hearth(w,j.target):!groveSoil(w,j.target)||f.trees.length>=TREES){clear(w,id);return false}
  const inputs=j.ids.map(find.bind(null,w));
  if(new Set(j.ids).size!==types.length||inputs.length!==types.length){clear(w,id);return false}
  if(inputs.some((o,index)=>!o||(o.i!==types[index]&&(isCook||!crop(o.i)))||o.foodPrepared||!available(w,id,o,options))){clear(w,id);return false}
  goal(a,id,'gather');
  if(j.index<inputs.length){
   const o=inputs[j.index];
   if(j.stage==='fetch'){
    if(!move(a,o,walk))return true;j.stage='carry';return true;
   }
   if(!carry(a,o,j.target,walk))return true;
   j.index++;j.stage=j.index<inputs.length?'fetch':'finish';return true;
  }
  if(!move(a,j.target,walk))return true;
  if(inputs.some(o=>!at(o,j.target))){j.index=inputs.findIndex(o=>!at(o,j.target));j.stage='fetch';return true}
  if(isCook){
   if(f.pots.length>=POTS){clear(w,id,120);return false}
   // A loaf may have been baked while the cook was collecting water. Only
   // unclaimed bread already at this hearth may be folded into this meal.
   if(j.recipe==='stew'){
    const loaf=nearest(w,a,id,x=>x.i===BREAD&&!x.foodPrepared&&at(x,j.target),options);
    if(loaf){inputs.push(loaf);j.ids.push(loaf.foodUid);j.recipe='pie'}
   }
   // Both/all distinct physical ingredients are at the actual hearth. Remove exactly these.
   const refs=inputs.map(o=>({i:o.i,foodUid:o.foodUid,...(refId(o.provenanceId)?{provenanceId:o.provenanceId}:{})}));
   for(const o of inputs)remove(w,o,id,'material');
   f.pots.push({actor:id,x:j.target.x,y:j.target.y,start:w.tick,recipe:j.recipe,ingredients:j.ids.slice(),refs});
   record(w,id,'cook-start',{recipe:j.recipe,ingredients:j.ids.slice()});
  }else{
   if(f.trees.some(t=>dist(t,j.target)<10)){clear(w,id);return false}
   remove(w,inputs[0],id,'material');
   const tree={...(crop(inputs[0].i)?{fruit:inputs[0].i}:{}),id:++f.treeSerial,x:j.target.x,y:j.target.y,planter:id,seed:j.ids[0],planted:w.tick,watered:null,mature:false,ripe:false,harvests:0};
   f.trees.push(tree);record(w,id,'plant',{object:tree.seed,tree:tree.id,...(tree.fruit?{type:tree.fruit}:{})});
  }
  a.fatigue=Math.min(100,a.fatigue+3);clear(w,id,24);
  if(!isCook && Math.max(a.thirst,a.hunger,a.fatigue)<(w.life.kitchen?46:36)){
   const water=nearest(w,a,id,o=>o.i===WATER,options);
   if(water||w.life.spring?.supply>1)f.jobs[id]={kind:'water',tree:f.treeSerial,start:w.tick,source:water?'object':'spring',...(water?{water:water.foodUid}:{}),stage:'fetch'};
  }
  return true;
 }
 const t=f.trees.find(t=>t.id===j.tree);
 if(!t||!groveSoil(w,t)){clear(w,id,60,true);return false}
 goal(a,id,'gather');
 if(j.kind==='harvest'){
  if(!t.ripe){clear(w,id);return false}
  if(!move(a,t,walk))return true;
  const apple=spawn(w,t.fruit??APPLE,t.x,t.y,{foodOrigin:'tree'});
  if(!apple){clear(w,id,60);return false}
  t.mature=true;t.ripe=false;t.watered=null;t.harvests++;if(root.GenesisProvenance?.harvest)root.GenesisProvenance.harvest(w,apple,id,t);else root.GenesisProvenance?.natural?.(w,apple,id,'tree','regenerative',{before:1,after:0});record(w,id,'harvest',{tree:t.id,output:apple.foodUid,...(t.fruit?{type:t.fruit}:{})});
  a.fatigue=Math.min(100,a.fatigue+2);clear(w,id,24);
  // A harvested apple may start an actual reserved cooking plan immediately, instead of always losing
  // the chance during the cooldown between watering and harvesting.
  if(Math.max(a.hunger,a.thirst,a.fatigue)<36){
   const plan=planCook(w,a,id,options,apple);
   if(plan)startCook(w,id,plan);
   else if(w.life.kitchen&&w.life.spring?.supply>1&&w.life.population?.members.length){
    f.jobs[id]={kind:'water',tree:t.id,start:w.tick,source:'spring',stage:'fetch'};
   }
  }
  return true;
 }
 if(t.watered!==null||t.ripe){clear(w,id,60,true);return false}
 if(j.source==='spring'){
  if(j.stage==='fetch'){
   const spring=w.life.spring;
   if(!spring||!move(a,spring,walk))return true;
   if(!(spring.supply>1)){clear(w,id,60);return false}
   // One natural portion becomes carried water; never refill from an abstract counter.
   if(root.GenesisGovernance&&!root.GenesisGovernance.canHarvest(w,w.life.population,a,id,'water','production')){clear(w,id,60);return false;}const before=spring.supply;spring.supply--;root.GenesisGovernance?.recordAllocation(w,w.life.population,a,id,'water','production',before,spring.supply);j.stage='carry';return true;
  }
  if(!move(a,t,walk))return true;
 }else{
  const water=find(w,j.water);
  if(!water||water.i!==WATER||options?.reserved?.(water)){clear(w,id);return false}
  if(j.stage==='fetch'){if(!move(a,water,walk))return true;j.stage='carry';return true}
  if(!carry(a,water,t,walk))return true;
  if(!remove(w,water,id,'water')){clear(w,id);return false}
 }
 t.watered=w.tick;t.ripe=false;record(w,id,'water',{tree:t.id,...(j.water?{object:j.water}:{})});
 a.fatigue=Math.min(100,a.fatigue+2);clear(w,id,24);return true;
}
function nearest(w,a,id,filter,options){return (w.objects||[]).filter(o=>available(w,id,o,options)&&filter(o)).sort((x,y)=>dist(a,x)-dist(a,y)||x.foodUid-y.foodUid)[0]}
function score(w,id,skill){
 try{return Number(root.GenesisVocations?.score(w,w.life.population,id,skill))||0}catch{return 0}
}
function planCook(w,a,id,options,apple=null){
 const f=w.life.foodSystem,fire=hearth(w);
 if(!fire||w.tick<(f.nextCook[id]||0)||f.pots.some(p=>p.actor===id))return null;
 // Bounded opportunity for novices, not a fixed occupation: one preparation route at a time
 // and at most two concurrent real pots. Gardening and survival can continue for everyone else.
 if(f.pots.length+Object.values(f.jobs).filter(j=>j.kind==='cook'||j.cook).length>=POTS||Object.values(f.jobs).some(j=>j.kind==='cook'||j.cook))return null;
 apple=apple||nearest(w,a,id,rawApple,options);
 if(!rawApple(apple)||!available(w,id,apple,options))return null;
 const water=nearest(w,a,id,o=>o.i===WATER,options),bread=nearest(w,a,id,o=>o.i===BREAD&&!o.foodPrepared,options);
 const garden=score(w,id,'gardening'),cooking=score(w,id,'cooking');
 const preference=w.life.behavior&&root.GenesisBehavior?.expertise(w,id).prefer;
 const learning=root.GenesisLifePlans?.metric(w.life.population,id)==='cook';
 const novice=!(f.skills[id]?.cook),soil=plot(w,f);
 // Establish at least one orchard unless cooking is a learned stronger preference.
 // Thereafter an untried recipe competes fairly even against a mature orchard's constant wet/ripe work.
 const skilledCook=preference==='cook';
 if(!f.trees.length&&soil&&((!skilledCook&&cooking<=garden+2)||
   (w.life.kitchen?.meals&&!learning&&!Object.values(f.jobs).some(q=>q.kind==='plant'))))return null;
 // While the first tree is getting established, use another fruit for
 // planting if we have a source of water. An experienced cook keeps priority.
 if(w.life.behavior&&f.trees.length===1&&soil&&!skilledCook&&!learning&&f.stats.harvest<2&&(water||w.life.spring?.supply>1)&&!Object.values(f.jobs).some(o=>o.kind==='plant'))return null;
 if(preference==='plant'&&!learning&&soil&&f.trees.length<2&&!Object.values(f.jobs).some(job=>job.kind==='plant'))return null;
 // After the first harvest, pass on fruit for a second planting if there is
 // no bread and the community has already learned to cook.
 if(!learning&&!skilledCook&&!bread&&f.trees.length===1&&f.trees[0].harvests&&soil&&garden>=cooking&&
    f.stats.cook>0&&!Object.values(f.jobs).some(job=>job.kind==='plant'))return null;
 if(!learning&&!skilledCook&&!novice&&soil&&cooking+2<garden&&f.stats.harvest<=2*f.stats.cook+2)return null;
 if(water)return cookJob(w,apple,water,bread,fire);
 if(canSource(w,f,'water')){
  const inputs=[apple.foodUid,...(bread?[bread.foodUid]:[])];
  return {kind:'source',resource:'water',start:w.tick,ids:inputs.slice(),cook:{ids:inputs,target:{x:fire.x,y:fire.y}}};
 }
 return null;
}
function startCook(w,id,j){
 const f=w.life.foodSystem;f.jobs[id]=j;f.nextCook[id]=w.tick+360;
}
function action(w,a,id,walk,options={}){
 const f=w.life?.foodSystem;if(!f||!validId(id)||typeof walk!=='function')return false;
 ids(w);
 const max=Math.max(a.hunger,a.thirst,a.fatigue);
 // Real immediate need overrides non-urgent gardening, and no food/plant/cook counter is awarded for travel.
 if(max>=48){
  const kind=a.hunger>=a.thirst?'eat':'drink',need=kind==='eat'?a.hunger:a.thirst;
  if(need>=48&&need>=a.fatigue){
   const o=nearest(w,a,id,x=>(kind==='eat'?edible:drinkable)(x.i)&&(!f.jobs[id]||max>=78||!reserved(w,x)),options);
   const natural=kind==='eat'?w.life.grove:w.life.spring;
   const nearerNatural=o&&natural&&Number.isFinite(natural.supply)&&natural.supply>(id.startsWith('C')?1:0)&&dist(a,natural)+15<dist(a,o);
   if(o&&!nearerNatural){if(f.jobs[id]&&reserved(w,o))clear(w,id,60,true);return takeNearby(w,a,id,o,walk,kind)}
  }
  return false;
 }
 if(f.jobs[id])return perform(w,a,id,f.jobs[id],walk,options);
 if(max>=36||w.tick<(f.next[id]||0)||(id.startsWith('C')&&w.tick-(a.born||0)<360))return false;
 const harvest=f.trees.find(t=>{
  if(!t.ripe||Object.values(f.jobs).some(j=>j.kind==='harvest'&&j.tree===t.id))return false;
  // A short first opportunity for a gardener with a harvest goal. Other
  // residents may take over if the grower is absent, busy or hungry.
  const p=w.life.population,owner=f.log.find(e=>e.kind==='water'&&e.tree===t.id&&e.tick===t.watered)?.actor;
  if(!p?.lifeplans||!owner||owner===id||w.tick-t.watered>grow(t)+180)return true;
  const gardener=p.members.find(c=>c.id===owner);
  return !gardener||root.GenesisLifePlans?.metric(p,owner)!=='harvest'||!!f.jobs[owner]||
   Math.max(gardener.hunger,gardener.thirst,gardener.fatigue)>=38;
 });
 const dry=f.trees.find(t=>t.watered===null&&!t.ripe&&!Object.values(f.jobs).some(j=>j.kind==='water'&&j.tree===t.id));
 const apple=nearest(w,a,id,rawApple,options),water=nearest(w,a,id,o=>o.i===WATER,options);

 // Plant a new variety only if nobody has already claimed its seed or plot.
 const fruit=f.trees.length<TREES&&nearest(w,a,id,o=>crop(o.i)&&!f.trees.some(t=>t.fruit===o.i)&&
    !Object.values(f.jobs).some(j=>j.kind==='plant'&&find(w,j.ids[0])?.i===o.i),options);
 if(fruit&&(water||w.life.spring?.supply>1)&&!harvest&&(!dry||f.trees.some(t=>t.harvests>0))){
  const soil=plot(w,f);
  if(soil){const job=f.jobs[id]={kind:'plant',ids:[fruit.foodUid],target:soil,start:w.tick,index:0,stage:'fetch'};
   return perform(w,a,id,job,walk,options)}
 }
 const task=root.GenesisLifePlans?.metric(w.life.population,id);
 const gardening=task==='water'||task==='plant'||task==='harvest';
 const wantsHarvest=task==='harvest'&&harvest&&room(w);
 const wantsWater=task==='water'&&dry&&(water||w.life.spring?.supply>1);
 let j=(!gardening||(!wantsHarvest&&!wantsWater&&task!=='plant'))?planCook(w,a,id,options,apple):null;
 if(j){startCook(w,id,j);return perform(w,a,id,j,walk,options)}
 if(task==='plant'&&apple&&plot(w,f)&&(water||w.life.spring?.supply>1))j={kind:'plant',ids:[apple.foodUid],target:plot(w,f),start:w.tick,index:0,stage:'fetch'};
 else if(!wantsWater&&harvest&&room(w))j={kind:'harvest',tree:harvest.id,start:w.tick};
 else if(dry&&(water||w.life.spring?.supply>1))j={kind:'water',tree:dry.id,start:w.tick,source:water?'object':'spring',...(water?{water:water.foodUid}:{}),stage:'fetch'};
 else if(!apple&&canSource(w,f,'fruit'))j={kind:'source',resource:'fruit',start:w.tick};
 else if(apple){
  const soil=plot(w,f);
  if(soil&&(water||w.life.spring?.supply>1))j={kind:'plant',ids:[apple.foodUid],target:soil,start:w.tick,index:0,stage:'fetch'};
 }
 if(!j){f.next[id]=w.tick+36;return false}
 f.jobs[id]=j;return perform(w,a,id,j,walk,options);
}
function after(w){
 const f=w.life?.foodSystem;if(!f)return;
 ids(w);
 const alive=new Set(['A','B',...(w.life.population?.members||[]).map(x=>x.id)]);
 for(const [id,j] of Object.entries(f.jobs))if(!alive.has(id)||w.tick-j.start>TIMEOUT){clear(w,id,60,true)}
 for(const id of Object.keys(f.skills))if(!alive.has(id))delete f.skills[id];
 for(const id of Object.keys(f.next))if(!alive.has(id))delete f.next[id];
 for(const id of Object.keys(f.nextCook))if(!alive.has(id))delete f.nextCook[id];
 for(const t of f.trees){
  if(!groveSoil(w,t)||t.watered===null||t.ripe)continue;
  if(root.GenesisEcology&&w.life.ecology?root.GenesisEcology.growth(w,t,grow(t)):w.tick-t.watered>=grow(t)){t.mature=true;t.ripe=true}
 }
 f.pots=f.pots.filter(p=>{
  if(!hearth(w,p)){record(w,p.actor,'lost',{recipe:p.recipe,ingredients:p.ingredients.slice()});return false}
  if(w.tick-p.start<COOK)return true;
  const o=spawn(w,p.recipe==='pie'?BREAD:APPLE,p.x,p.y,{foodPrepared:p.recipe,foodOrigin:'cook'});
  if(!o)return true; // Wait for an open physical slot, never delete unrelated gifts.
  root.GenesisProvenance?.produce?.(w,o,p.refs||p.ingredients,p.actor,p.recipe);
  record(w,p.actor,'cook',{recipe:p.recipe,ingredients:p.ingredients.slice(),output:o.foodUid});return false;
 });
}
// A team collects one real portion at a time. Respect the same finite
// sources, governance, room and cooldown as an independent cook.
function collect(w,a,id,i){
 const f=w.life.foodSystem,k=i===0?'fruit':'water',p=sourcePoint(w,k);
 if(![0,1].includes(i)||!validId(id)||!at(a,p)||!canSource(w,f,k))return null;
 const resource=i===0?'food':'water',before=p.supply;
 if(root.GenesisGovernance&&!root.GenesisGovernance.canHarvest(w,w.life.population,a,id,resource,'production'))return null;
 const source=i===0?'grove':'spring',o=spawn(w,i,p.x,p.y,{foodOrigin:source});
 if(!o)return null;
 p.supply--;f.sourceNext[k]=w.tick+120;
 root.GenesisGovernance?.recordAllocation(w,w.life.population,a,id,resource,'production',before,p.supply);
 root.GenesisProvenance?.natural(w,o,id,source,'regenerative',{before,after:p.supply});
 record(w,id,'source-'+k,{output:o.foodUid});
 a.fatigue=Math.min(100,a.fatigue+2);return o;
}
// A shared serving uses one existing two-ingredient recipe. Its two halves
// together relieve at most the same hunger as the whole dish.
function share(w,j,reader,cook,fire){
 const fruit=find(w,j.apple),water=find(w,j.water),pan=w.objects.find(o=>o.i===49&&o.uid===j.pan);
 if(w.life.kitchen?.job!==j||j.phase!=='stir'||!hearth(w,fire)||!rawApple(fruit)||water?.i!==WATER||
    [fruit,water,pan,reader,cook].some(x=>!at(x,fire)))return false;
 const refs=[fruit,water],ingredients=[j.apple,j.water];
 remove(w,fruit,j.reader,'material');remove(w,water,j.cook,'material');
 const o=spawn(w,APPLE,fire.x,fire.y,{foodPrepared:'stew',foodOrigin:'cook'});
 root.GenesisProvenance?.produce?.(w,o,refs,j.cook,'stew');
 record(w,j.cook,'cook',{recipe:'stew',ingredients,output:o.foodUid});
 root.GenesisProvenance?.transfer(w,o,j.reader,'resident');
 remove(w,o,j.cook,'food');
 reader.hunger=Math.max(0,reader.hunger-32.5);cook.hunger=Math.max(0,cook.hunger-32.5);
 return true;
}
const api={restore,action,after,collect,share,ensureIds:ids,label,reserved,GROWTH,COOK};root.GenesisFood=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
