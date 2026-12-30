/* Genesis 8.0: bounded, modelled asexual lineages; founders retain their original minds. */
(function(root){
'use strict';
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const num=(v,lo,hi,fallback=lo)=>Number.isFinite(v)?clamp(v,lo,hi):fallback;
const count=v=>Number.isSafeInteger(v)&&v>=0?Math.min(v,1000000):0;
const lineage=id=>id==='A'||id==='B'||typeof id==='string'&&/^C[1-9][0-9]{0,5}$/.test(id);
const traits=['curiosity','caution'];
const maxPopulation=6;
const safeTraits=t=>Object.fromEntries(traits.map(k=>[k,num(t?.[k],.5,1.5,1)]));
function restore(old,tick,expanded=false){
  const p={serial:count(old?.serial),births:count(old?.births),deaths:count(old?.deaths),next:Math.round(num(old?.next,0,tick+1200,tick+600)),members:[],history:[],founderBirths:{A:Math.round(num(old?.founderBirths?.A,0,tick)),B:Math.round(num(old?.founderBirths?.B,0,tick))}};
  const seen=new Set();
  for(const c of (Array.isArray(old?.members)?old.members.slice(0,expanded?10:maxPopulation):[])){
    if(!c||typeof c.id!=='string'||!/^C[1-9][0-9]{0,5}$/.test(c.id)||seen.has(c.id)||!lineage(c.parent)||c.id===c.parent||!Number.isSafeInteger(c.born)||c.born<0||c.born>tick)continue;
    seen.add(c.id);p.serial=Math.max(p.serial,Number(c.id.slice(1)));
    p.members.push({id:c.id,parent:c.parent,generation:Math.max(1,count(c.generation)),born:c.born,x:num(c.x,15,345,180),y:num(c.y,15,265,140),
      hunger:num(c.hunger,0,100,20),thirst:num(c.thirst,0,100,20),fatigue:num(c.fatigue,0,100,10),health:num(c.health,0,100,100),
      traits:safeTraits(c.traits),goal:['food','water','rest','explore','gather'].includes(c.goal)?c.goal:'explore',lastBirth:Math.round(num(c.lastBirth,0,tick,c.born)),
      food:count(c.food),water:count(c.water),observations:count(c.observations)});
    if(root.GenesisPersonality)p.members.at(-1).mind=root.GenesisPersonality.restore(c.mind,p.members.at(-1),tick);
  }
  for(const e of (Array.isArray(old?.history)?old.history.slice(0,48):[])){
    if(e&&['birth','death'].includes(e.kind)&&lineage(e.id)&&lineage(e.parent)&&Number.isSafeInteger(e.tick)&&e.tick>=0&&e.tick<=tick)p.history.push({kind:e.kind,id:e.id,parent:e.parent,tick:e.tick,generation:Math.max(1,count(e.generation))});
  }
  if(root.GenesisCivilization)p.civic=root.GenesisCivilization.restore(old?.civic,tick,p.members);
  if(root.GenesisEconomy)p.community=root.GenesisEconomy.restore(old?.community,tick,p.members,p.civic?.buildings.some(b=>b.kind==='store')?6:4);
  if(root.GenesisInvention)p.invention=root.GenesisInvention.restore(old?.invention,tick,p.members);
  if(root.GenesisSociety)p.social=root.GenesisSociety.restore(old?.social,tick,p.members);
  if(root.GenesisCulture)p.culture=root.GenesisCulture.restore(old?.culture,tick,p.members);
  if(root.GenesisAdaptation)p.adaptation=root.GenesisAdaptation.restore(old?.adaptation,tick,p.members);
  if(root.GenesisVocations)p.vocations=root.GenesisVocations.restore(old?.vocations,tick,p.members);
  if(root.GenesisApprentice)p.apprentice=root.GenesisApprentice.restore(old?.apprentice,tick,p.members);
  if(root.GenesisExchange)p.exchange=root.GenesisExchange.restore(old?.exchange,tick,p.members);
  if(root.GenesisHistory)p.history22=root.GenesisHistory.restore(old?.history22,tick,p.members);
  if(root.GenesisTerritories)p.territories=root.GenesisTerritories.restore(old?.territories,tick,p.members);
  if(root.GenesisGovernance)p.governance=root.GenesisGovernance.restore(old?.governance,tick,p.members);
  if(root.GenesisLifePlans)p.lifeplans=root.GenesisLifePlans.restore(old?.lifeplans,tick,p.members);
  if(root.GenesisEvolution)p.evolution=root.GenesisEvolution.restore(old?.evolution,tick,p.members);
  if(root.GenesisRegionalCulture)p.regional=root.GenesisRegionalCulture.restore(old?.regional,tick,p.members);
  return p;
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function walk(c,point){
  const d=distance(c,point);
  if(d<=7)return true;
  const step=Math.min(d,3.2);c.x+=step*(point.x-c.x)/d;c.y+=step*(point.y-c.y)/d;return false;
}
function event(p,kind,c,tick){
  p.history.unshift({kind,id:c.id,parent:c.parent,generation:c.generation,tick});p.history.length=Math.min(48,p.history.length);
}
function parentCandidates(w,p){
  return [{id:'A',lastBirth:p.founderBirths.A,x:w.x,y:w.y,hunger:w.hunger,thirst:w.thirst,fatigue:w.fatigue,traits:w.traits},
    {id:'B',lastBirth:p.founderBirths.B,x:w.peer.x,y:w.peer.y,hunger:w.peer.hunger,thirst:w.peer.thirst,fatigue:w.peer.fatigue,traits:w.peer.traits},...p.members];
}
function birthStatus(w,p){
  if(p.members.length>=(w.life.realms?10:maxPopulation))return {state:'full'};
  if(p.serial>=999999)return {state:'limit'};
  if(w.tick<p.next)return {state:'wait',ticks:p.next-w.tick};
  const stock=w.life.stock;
  if(!stock.food.length||!stock.water.length)return {state:'stock',food:!stock.food.length,water:!stock.water.length};
  const parents=parentCandidates(w,p);
  const parent=parents.filter(a=>distance(a,w.life.camp)<20&&Math.max(a.hunger,a.thirst,a.fatigue)<50&&(a.health??100)>75&&w.tick-(a.lastBirth??0)>=600&&w.tick-(a.born??0)>=360).sort((a,b)=>(a.lastBirth??0)-(b.lastBirth??0))[0];
  return parent?{state:'ready',parent:parent.id}:{state:'parent'};
}
function birth(w,p){
  const status=birthStatus(w,p);
  if(status.state!=='ready')return;
  const parent=parentCandidates(w,p).find(x=>x.id===status.parent);
  w.life.stock.food.shift();w.life.stock.water.shift();
  const id='C'+(++p.serial), inherited=safeTraits(parent.traits);
  for(const k of traits)inherited[k]=clamp(inherited[k]+((p.serial%3)-1)*.05,.5,1.5);
  const c={id,parent:parent.id,generation:(parent.generation||0)+1,born:w.tick,x:clamp(parent.x+8,15,345),y:clamp(parent.y+8,15,265),hunger:20,thirst:20,fatigue:10,health:100,traits:inherited,goal:'explore',lastBirth:w.tick,food:0,water:0,observations:0};
  if(parent.generation)parent.lastBirth=w.tick;else p.founderBirths[parent.id]=w.tick;
  if(root.GenesisPersonality)c.mind=root.GenesisPersonality.restore(null,c,w.tick);
  p.members.push(c);p.births++;p.next=w.tick+600;event(p,'birth',c,w.tick);root.GenesisHistory?.birth(w,p,c);
}
// Plans rank only optional, uncommitted activities. Actual jobs and survival stay first.
function plannedTurn(w,p,c,walk){const v=w.life,id=c.id,max=Math.max(c.hunger,c.thirst,c.fatigue),tried=new Set();
 const territory=()=>p.territories&&root.GenesisTerritories.action(w,p,c,walk,{reserved:o=>root.lifeReserved(w).has(o.uid)});
 const activities={territories:territory,regional:()=>p.regional&&root.GenesisRegionalCulture.action(w,p,c,walk),exchange:()=>p.exchange&&root.GenesisExchange.action(w,p,c,walk),food:()=>root.GenesisFood?.action(w,c,id,walk),technology:()=>root.techAction?.(w,c,id)||root.techMaintain?.(w,c,id),chains:()=>root.chainAction?.(w,c,id),logistics:()=>root.logisticsAction?.(w,c,id),workshop:()=>root.workshopAction?.(w,c,id),materials:()=>root.materialAction?.(w,c,id),governance:()=>p.governance&&root.GenesisGovernance.action(w,p,c,walk),adaptation:()=>p.adaptation&&root.GenesisAdaptation.action(w,p,c,walk),culture:()=>p.culture&&!p.invention?.jobs[id]&&root.GenesisCulture.action(w,p,c,walk),invention:()=>p.invention&&root.GenesisInvention.action(w,p,c,walk),apprentice:()=>p.apprentice&&root.GenesisApprentice.action(w,p,c,walk),economy:()=>p.community&&root.GenesisEconomy.action(w,p,c,walk),personality:()=>c.mind&&root.GenesisPersonality.action(w,p,c,walk),rest:()=>root.techRest?.(w,c,id)};
 const plans=root.GenesisLifePlans;
 const attempt=(key,fn=activities[key])=>{if(tried.has(key)||!fn)return false;tried.add(key);const pl=p.lifeplans?.people[id]?.plan,stage=pl&&root.GenesisLifePlans.goals[pl.kind]?.stages[pl.stage];const b=stage?.activity===key&&!pl.blocked?plans.before(w,p,c):null;const eb=p.evolution?root.GenesisEvolution.before(w,p,c,key):null;const handled=!!fn();if(b)root.GenesisLifePlans.record(w,p,c,key,handled,b);if(eb)root.GenesisEvolution.record(w,p,c,key,handled,eb);return handled;};
 const fallback=()=>{const [kind,level,source]=[['food',c.hunger,v.grove],['water',c.thirst,v.spring],['rest',c.fatigue,v.camp]].sort((a,b)=>b[1]-a[1])[0];if(level>=48){c.goal=kind;if(walk(c,source)){if(kind==='rest')c.fatigue=Math.max(0,c.fatigue-55);else if(source.supply>1){const before=source.supply;source.supply--;root.GenesisGovernance?.recordAllocation(w,p,c,id,kind,'direct',before,source.supply);if(kind==='food'){c.hunger=Math.max(0,c.hunger-55);c.food++}else{c.thirst=Math.max(0,c.thirst-55);c.water++}}}return;}
 if(attempt('personality'))return;c.goal='explore';const i=Math.floor((w.tick+c.born)/75)%3,point=[v.camp,v.grove,v.spring][i];if(walk(c,point)&&w.tick%75===0)c.observations++;};
 if(max>=48){plans.pause(w,p,c,'needs');if(c.fatigue>=c.hunger&&c.fatigue>=c.thirst&&(attempt('regional')||attempt('territories')))return;if(attempt('exchange')||attempt('food')||attempt('rest')||attempt('adaptation')||attempt('economy'))return;fallback();return;}
 const active=[['chains',v.chains?.jobs[id]||v.chainRoutes?.[id]],['logistics',v.logistics?.jobs[id]],['territories',p.territories?.jobs[id]],['regional',p.regional?.routes[id]],['technology',v.technology?.job?.actor===id],['exchange',p.exchange?.jobs[id]||[p.exchange?.offer?.a,p.exchange?.offer?.b].includes(id)],['food',v.foodSystem?.jobs[id]],['workshop',v.workshopEvolution?.jobs[id]||v.workshopRoutes?.[id]],['materials',v.materials?.jobs[id]||v.materialRoutes?.[id]],['invention',p.invention?.jobs[id]],['culture',p.culture?.routes?.[id]],['apprentice',p.apprentice?.profiles[id]?.plan],['economy',p.community?.jobs[id]]];
 for(const [key,job] of active)if(job){
   const pl=p.lifeplans.people[id]?.plan;
   if(pl)plans.pause(w,p,c,plans.goals[pl.kind].stages[pl.stage].activity===key?null:'work');
   if(attempt(key))return;
 }
 if(v.realms&&root.GenesisRealms.act(w,c,walk))return;
 if(root.GenesisKitchen?.action(w,c,id)){plans.pause(w,p,c,'work');return}
 if(max>=38)plans.pause(w,p,c,'needs');
 if(max>=38&&(attempt('food')||attempt('adaptation')||attempt('economy')))return;
 const available=['territories',...(p.regional?['regional']:[]),'exchange','food','governance','chains','logistics','workshop','materials','technology','culture','invention','apprentice','economy','adaptation','personality'];
 // An unoccupied traveller at camp can rest before a long departure.
 if(v.kitchen&&p.territories?.outposts.length&&max>=31&&max<48&&distance(c,v.camp)<=7&&c.fatigue===max){
   c.fatigue=Math.max(0,c.fatigue-55);c.goal='rest';return
 }
 const preferred=plans.choose(w,p,c,available),guide=plans.guide(w,p,c,preferred);
 // Respond only to travellers within sight. This merely moves the listener:
 // a transfer still requires the original courier, report and physical meeting.
 if(max<34&&p.regional&&root.GenesisRegionalCulture.meet?.(w,p,c,walk))return;
 // Residents already at a station can carry a fresh local report on their next trip.
 const readyToTravel=v.meeting?max<33:max<29&&w.tick%6===c.born%6;
 if(readyToTravel&&p.regional&&p.territories?.outposts.length&&
   !Object.keys(p.regional.routes).length&&
   root.GenesisRegionalCulture.canDepart(w,p,c)&&attempt('regional'))return;
 // Idle couriers can walk to a nearby station for news after a lull.
 if(v.meeting&&p.regional&&max<28&&p.territories?.outposts.some(x=>x.condition>=.4)&&p.members.length>1&&
    !guide.priority&&!Object.keys(p.regional.routes).length&&w.tick-c.born>=360&&
    !p.regional.log.some(e=>e.kind==='arrive'&&w.tick-e.tick<240)&&w.tick>=(p.regional.people[id]?.next||0)){
    const camp=v.camp;
    if(distance(c,camp)>10&&distance(c,camp)<65){c.goal='explore';walk(c,camp);return}
 }
 // A resident with an imminent delivery or building inspection avoids embarking
 // on another long errand during a short pause in the project.
 const goal=v.meeting?plans.metric(p,c.id):null;
 if(v.meeting&&max<36&&guide.wait==='later'&&
   (goal==='deliveries'||goal==='inspection'&&p.regional?.people?.[id]?.next-w.tick<24||
    goal==='outposts'&&p.territories?.people?.[id]?.next-w.tick<24)){
    c.goal='explore';return;
 }
 if(v.kitchen&&max<36&&!guide.priority&&!goal&&w.tick-c.born>=360&&
     v.foodSystem?.trees.some(t=>t.ripe||t.watered===null)&&attempt('food'))return;
 const order=available.map((key,i)=>{
   const weight=key===guide.priority?20:0;
   const commitment=guide.wait?0:plans.score(w,p,c,key);
   const experience=p.evolution?root.GenesisEvolution.score(w,p,c,key):0;
   return {key,rank:weight+commitment+experience-i*.25+(key==="logistics"&&!guide.priority&&!guide.wait?(root.GenesisLearning?.interest(w,c)||0):0)};
 }).sort((a,b)=>b.rank-a.rank);
 for(const {key} of order){
   if(key===preferred&&key!==guide.priority&&guide.wait&&guide.wait!=='hearth'&&guide.wait!=='growing')continue;
   if(key==='regional'&&key!==guide.priority&&w.tick%12!==c.born%12)continue;
   if(key==='territories'&&key!==guide.priority&&(max>=32||w.tick%12!==c.born%12))continue;
   // Needs and existing jobs have already run. Keep a builder or courier
   // free for a committed trip instead of starting a new trip to the grove.
   if(v.kitchen&&key==='food'&&max<36&&goal&&!['plant','water','harvest','cook'].includes(goal)&&p.members.length>1)continue;
   if(v.meeting&&key==='food'&&max<36&&['deliveries','regionalLessons','outposts','regionalVisits','inspection'].includes(goal))continue;
   if(attempt(key))return;
 }
 fallback();
}

function tick(w){
  if(!w.life?.population)return;
  const p=w.life.population, v=w.life;
  root.GenesisHistory?.before(w,p);
  for(const c of p.members){
    const before=c.mind&&root.GenesisPersonality.begin(c);
    if(before)before.work=(p.community?.accounts[c.id]?.food||0)+(p.community?.accounts[c.id]?.water||0);
    try{
    c.hunger=clamp(c.hunger+.12,0,100);c.thirst=clamp(c.thirst+.18,0,100);c.fatigue=clamp(c.fatigue+.10,0,100);
    if(Math.max(c.hunger,c.thirst,c.fatigue)>=93)c.health=Math.max(0,c.health-.22);
    else if(Math.max(c.hunger,c.thirst,c.fatigue)<45)c.health=Math.min(100,c.health+.1);
    if(root.GenesisConflict?.action(w,c,c.id)||root.GenesisPacts?.act(w,c,walk)){
      if(p.lifeplans)root.GenesisLifePlans.pause(w,p,c,'work');
      continue;
    }
    if(v.realms&&root.GenesisRealms.feed(w,c))continue;
    if(p.lifeplans){plannedTurn(w,p,c,walk);continue;}
    const territory=()=>p.territories&&root.GenesisTerritories.action(w,p,c,walk,{reserved:o=>root.lifeReserved(w).has(o.uid)});
    if(c.fatigue>=48&&c.fatigue>=c.hunger&&c.fatigue>=c.thirst&&territory())continue;
    if((v.chains?.jobs[c.id]||v.chainRoutes?.[c.id])&&root.chainAction(w,c,c.id))continue;
    if(v.logistics?.jobs[c.id]&&root.logisticsAction(w,c,c.id))continue;
    if(p.territories?.jobs[c.id]&&Math.max(c.hunger,c.thirst,c.fatigue)<45&&territory())continue;
    if(w.life.technology?.job?.actor===c.id&&Math.max(c.hunger,c.thirst,c.fatigue)<48&&root.techAction?.(w,c,c.id))continue;
    if(p.territories&&Math.max(c.hunger,c.thirst,c.fatigue)<32&&w.tick%12===c.born%12&&!v.foodSystem?.jobs[c.id]&&!v.materialRoutes?.[c.id]&&!v.materials?.jobs[c.id]&&!v.workshopRoutes?.[c.id]&&!v.workshopEvolution?.jobs[c.id]&&!p.invention?.jobs[c.id]&&!p.community?.jobs[c.id]&&!p.exchange?.jobs[c.id]&&!v.logistics?.jobs[c.id]&&territory())continue;
    if(p.exchange&&root.GenesisExchange.action(w,p,c,walk))continue;
    if(root.GenesisFood?.action(w,c,c.id,walk))continue;
    if(root.techRest?.(w,c,c.id))continue;
    if(p.governance&&!v.foodSystem?.jobs[c.id]&&!v.materialRoutes?.[c.id]&&!v.workshopRoutes?.[c.id]&&!p.territories?.jobs[c.id]&&root.GenesisGovernance.action(w,p,c,walk))continue;
    if(root.chainAction?.(w,c,c.id))continue;
    if(root.logisticsAction?.(w,c,c.id))continue;
    if(root.workshopAction?.(w,c,c.id))continue;
    if(root.materialAction?.(w,c,c.id))continue;
    if(root.techMaintain?.(w,c,c.id))continue;
    if(p.adaptation&&Math.max(c.hunger,c.thirst,c.fatigue)>=38&&root.GenesisAdaptation.action(w,p,c,walk))continue;
    if(p.culture&&!p.invention?.jobs[c.id]&&root.GenesisCulture.action(w,p,c,walk))continue;
    if(p.invention&&root.GenesisInvention.action(w,p,c,walk))continue;
    if(p.apprentice&&p.apprentice.profiles[c.id]?.plan&&!v.materialRoutes?.[c.id]&&!v.materials?.jobs[c.id]&&!v.foodSystem?.jobs[c.id]&&root.GenesisApprentice.action(w,p,c,walk))continue;
    if(p.community&&root.GenesisEconomy.action(w,p,c,walk))continue;
    const needs=[['food',c.hunger,v.grove],['water',c.thirst,v.spring],['rest',c.fatigue,v.camp]].sort((a,b)=>b[1]-a[1]);
    const [kind,level,source]=needs[0];
    if(level>=48){
      c.goal=kind;
      if(walk(c,source)){
        if(kind==='rest')c.fatigue=Math.max(0,c.fatigue-55);
        else if(source.supply>1){const before=source.supply;source.supply--;root.GenesisGovernance?.recordAllocation(w,p,c,c.id,kind,'direct',before,source.supply);if(kind==='food'){c.hunger=Math.max(0,c.hunger-55);c.food++}else{c.thirst=Math.max(0,c.thirst-55);c.water++}}
      }
    }else{
      if(p.adaptation&&Math.max(c.hunger,c.thirst,c.fatigue)<38&&root.GenesisAdaptation.action(w,p,c,walk))continue;
      if(p.apprentice&&root.GenesisApprentice.action(w,p,c,walk))continue;
      if(c.mind&&root.GenesisPersonality.action(w,p,c,walk))continue;
      c.goal='explore';
      const i=Math.floor((w.tick+c.born)/75)%3,point=[v.camp,v.grove,v.spring][i];
      if(walk(c,point)&&w.tick%75===0)c.observations++;
    }
    }finally{if(before)root.GenesisPersonality.after(w,p,c,before)}
  }
  p.members=p.members.filter(c=>{if(c.health>0&&w.tick-c.born<9000)return true;p.deaths++;event(p,'death',c,w.tick);root.GenesisHistory?.death(w,p,c);return false});
  birth(w,p);
  if(p.community)root.GenesisEconomy.after(w,p);
  if(p.civic)root.GenesisCivilization.tick(w,p);
  if(p.invention)root.GenesisInvention.after(w,p);
  if(p.social)root.GenesisSociety.after(w,p);
  if(p.culture)root.GenesisCulture.after(w,p);
  if(p.adaptation)root.GenesisAdaptation.after(w,p);
  if(p.exchange)root.GenesisExchange.after(w,p);
  if(p.territories)root.GenesisTerritories.after(w,p);
}
const api={restore,tick,maxPopulation,birthStatus};root.GenesisPopulation=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
