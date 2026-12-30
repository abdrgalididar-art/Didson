// Genesis 42 · a transport experiment is attached to a real delivery.
// No timers manufacture goods. A prototype consists of two reserved world UIDs.
// The control prices the exact same loaded steps at the ordinary unaided rate.
(function(root){
'use strict';
const labels=Object.freeze({runner:'Волокуша',sling:'Грузовая петля',rollers:'Грузовые катки'});
const isKind=k=>Object.prototype.hasOwnProperty.call(labels,k);
const person=x=>typeof x==='string'&&/^(A|B|C[1-9]\d{0,5})$/.test(x);
const ok=(x,hi=1e7)=>Number.isFinite(x)&&x>=0&&x<=hi;
const integer=(x,hi=1e7)=>Number.isSafeInteger(x)&&ok(x,hi);
const cap=(n,lo=0,hi=1)=>Math.min(hi,Math.max(n,lo));
const list=(x,n)=>Array.isArray(x)?x.slice(0,n):[];
const count=x=>integer(x)?x:0;
const dist=(a,b)=>a&&b?Math.hypot(a.x-b.x,a.y-b.y):Infinity;
const item=i=>root.GenesisAtlas.at(i);
const study=()=>root.GenesisLearning;
const eligible=i=>integer(i,999)&&item(i)?.group==='explore'&&![40,41,46].includes(i);
const signature=(k,parts)=>k+'/'+parts.join('.');
const find=(w,key)=>root.GenesisDiscoveries.find(w,key);
const at=(w,id)=>root.techActor(w,id);
const live=(w,id)=>person(id)&&!!at(w,id);
const activity=(w,id)=>w.life.fieldwork?.tasks[id];
const slots=6,minRoad=36,limit=48;
function push(a,e,n){a.unshift(e);if(a.length>n)a.length=n}
const physical=(w,t)=>t.ids.map(uid=>lifeMatch(w,uid));
const intact=(w,t)=>physical(w,t).every((p,n)=>p&&p.i===t.parts[n]);
const codes=['need','build','accepted','rejected','used','lesson','student','lost','released'];
function record(w,kind,id,extra={}){
 const v=w.life.fieldwork;
 push(v.log,{tick:w.tick,kind,id,...extra},limit);
 v.stats[kind]=Math.min(1e7,v.stats[kind]+1);
}
function mind(w,id){
 const v=w.life.fieldwork;
 return v.people[id]??={hard:0,strain:0,refused:[],known:[]};
}
// Infer how the materials interact. No named pairs, blueprint IDs or tech level.
// Bending, contact area, rolling profile and added weight all matter under load.
function evaluate(parts){
 if(!Array.isArray(parts)||parts.length!==2||!parts.every(eligible))return null;
 const rows=parts.map(item),mass=rows[0].mass+rows[1].mass;
 const firm=p=>cap(p.hardness/7)*cap(1.12-p.flexibility*.18);
 const flex=p=>cap(p.flexibility/2)*cap(.32+p.tensile/17);
 const roll=p=>{
   // Round stock can be used as a roller without first inventing a wheel.
   if(['wheel','ring','reel'].includes(p.profile))return cap(p.mobility*.7+firm(p)*.3);
   if((p.profile==='twig'&&p.family==='wood'||p.profile==='rod')&&p.length>=1.5)
     return cap(p.mobility*.43+firm(p)*.65);
   return 0;
 };
 const span=p=>cap(.32+p.length*.18);
 const grip=p=>cap(.18+p.join*.4+flex(p)*.35+p.elasticity*.15);
 const grades=rows.map((p,n)=>{
   const q=rows[1-n];
   return {runner:firm(p)*(.55+.45*span(p))*(.61+.23*grip(q)+.16*span(q)),
    sling:flex(p)*(.67+.20*grip(q)+.27*span(q)+.16*firm(q)),rollers:roll(p)*(.44+.34*firm(q)+.22*span(q))};
 });
 const weights=Object.keys(labels).map(kind=>({kind,strength:Math.max(...grades.map(g=>g[kind]))})).sort((a,b)=>b.strength-a.strength);
 const {kind,strength}=weights[0];
 if(strength<.12)return null;
 const lift=kind==='sling'?.76:kind==='rollers'?1:.86;
 const capacity=.7+strength*8+Math.min(6,(rows[0].tensile+rows[1].tensile)*.14);
 return {kind,mass,strength,capacity,key:signature(kind,parts),
   factor(load){const gain=lift*strength*cap(load/(load+1.35))*Math.min(1,capacity/load);
    return cap(1-gain+mass*.051/(1+.09*load),.32,1.65)}};
}
function validDesign(d){
 const f=evaluate(d?.parts);
 return !!f&&d.parts[0]<=d.parts[1]&&d.kind===f.kind&&d.by.length===1&&[.8,1,2,3,5,20].some(mass=>f.factor(mass)<=.94);
}
function reserve(w,set){
 const v=w.life?.fieldwork;if(!v)return;
 for(const r of v.rigs)for(const k of r.ids)set.add(k);
 for(const t of Object.values(v.tasks))for(const k of t.ids)set.add(k);
}
function addGift(w,d,items){
 const v=w.life.fieldwork;
 v.rigs.push({key:signature(d.kind,d.parts),ids:items.map(p=>p.uid),parts:d.parts.slice(),gift:true,last:w.tick,uses:0});
}
function hasSpace(w){const v=w.life.fieldwork;return v&&v.rigs.length+Object.keys(v.tasks).length<slots}
function remember(w,id,key,from){
 const m=mind(w,id);
 if(m.known.some(x=>x.key===key))return;
 push(m.known,{key,from,tick:w.tick,used:false},10);
}
// A poor mechanism and a costly walk are different failures. A learner can
// revisit a detour only if the new approach fits the observed saving per unit.
function refused(m,key,mass,road,setup){
 const bad=m.refused.find(r=>r.key===key);
 if(!bad||mass>bad.mass*1.25)return false;
 return !bad.margin||setup>=Math.max(0,road-7)*bad.margin*Math.min(1,mass/bad.mass);
}
// A positive estimate covers the detour, assembly fee and required 6% saving.
// The actual outcome is graded independently from the paid walking steps.
function estimatePractice(w,a,m,r,cargo,road,mass){
 if(!intact(w,r))return 0;
 const o=physical(w,r)[0],extra=Math.max(0,dist(a,o)+dist(o,cargo)-dist(a,cargo));
 const setup=.045+extra*.016;
 if(extra>132||m&&refused(m,r.key,mass,road,setup))return 0;
 return road*.022*(1+mass*.14)*(.94-evaluate(r.parts).factor(mass))-setup;
}
// Compare only already permitted deliveries. No reservations, marks or RNG.
function practice(w,a,id,cargo,dest,mass){
 if(!root.GenesisCharacter||!w.life.learning||Math.max(a.hunger,a.thirst,a.fatigue)>=34)return 0;
 const v=w.life.fieldwork,m=v?.people[id],road=dist(cargo,dest);
 if(!m||road<minRoad||!m.known.some(k=>!k.used&&k.from!==id))return 0;
 let best=0;
 for(const r of v.rigs){
  const k=m.known.find(x=>x.key===r.key&&!x.used&&x.from!==id);
  if(!k)continue;
  const margin=estimatePractice(w,a,m,r,cargo,road,mass);
  if(margin>0)best=Math.max(best,Math.min(72,24+margin*36));
 }
 return best;
}
function evidence(w,id,j){
 const v=w.life.fieldwork,m=mind(w,id);
 // Residents can reuse a learned design, or inspect a physical gift on the way.
 const a=at(w,id),cargo=lifeMatch(w,j.uid);
 const extra=o=>Math.max(0,dist(a,o)+dist(o,cargo)-dist(a,cargo));
 const candidates=[];
 for(const rig of v.rigs){
   if(!intact(w,rig))continue;
   const o=physical(w,rig)[0],knows=m.known.find(k=>k.key===rig.key);
   if(!knows&&!(rig.gift&&Math.min(dist(o,a),dist(o,cargo))<30))continue;
   const detour=extra(o);
   if(detour>132)continue;
   const f=evaluate(rig.parts);
   const road=dist(cargo,logisticsStations(w).find(z=>z.id===j.destinationId));
   if(refused(m,rig.key,j.mass,road,.045+detour*.016))continue;
   if(knows&&(f.factor(j.mass)>=.94||knows.used&&.016*detour>=road*.022*(1+j.mass*.14)*(1-f.factor(j.mass))))continue;
   candidates.push({rig,score:1-f.factor(j.mass)-detour*.002});
 }
 candidates.sort((a,b)=>b.score-a.score);
 return candidates[0]?.rig;
}
function search(w,a,id,j,road,available,h){
 const m=mind(w,id),v=w.life;
 if(m.hard<2&&!m.known.length)return;
 const taken=optionalParts(w,id),seen=validActor(id)?v.seen[id]:(v.technology.observed[id]||[]);
 const cargo=lifeMatch(w,j.uid);
 const free=w.objects.filter(o=>o.uid&&o.uid!==j.uid&&eligible(o.i)&&!taken.has(o.uid)&&
   (seen.includes(o.uid)||dist(a,o)<18)&&!o.special);
 const path=(a,b)=>dist(a,b)+dist(b,cargo);
 free.sort((x,y)=>path(a,x)-path(a,y)||x.uid-y.uid);
 const short=free.slice(0,10);
 let best=null,alternative=null;
 for(let i=0;i<short.length;i++)for(let n=i+1;n<short.length;n++){
   const pair=[short[i],short[n]].sort((u,v)=>u.i-v.i||u.uid-v.uid),parts=pair.map(p=>p.i),ids=pair.map(p=>p.uid);
   const f=evaluate(parts);
   if(!f)continue;
   const link=study().link(w,id,m,f,parts);
   if(link&&link.basis!=='analogy')available.add(f.key);
   if(!link&&m.hard<2)continue;
   const paths=pair.map((o,k)=>dist(a,o)+path(o,pair[1-k])),first=paths[0]<=paths[1]?0:1;
   const extra=Math.max(0,paths[first]-dist(a,cargo));
   if(extra>Math.min(180,road*1.28+32)||refused(m,f.key,j.mass,road,.22+extra*.016))continue;
   if(m.refused.length&&extra*.016>=road*.022*(1+j.mass*.14)*.35)continue;
   // Unknown components receive only a rough prior. The result is not known
   // until the owner actually finishes the route. A failure changes preference.
   const measured=pair.every(o=>validActor(id)?experienceCount(a,o.i)>0:seen.includes(o.uid));
   const related=link?.basis==='analogy',exact=link&&!related;
   const guess=exact ? .8 : measured?f.strength:.36;
   const old=guess+(exact ? .52 : 0)-extra/(road+65)*.36-(measured?f.mass*(m.refused.length ? .115 : .037):0);
   // Similar components suggest a hypothesis. Own observations outrank
   // second-hand analogies, but neither is counted as a completed test.
   const personal=h.style==='explore'&&!link?(root.GenesisCharacter?.detour(w,id,extra,road)||0):0;
   const rank=old+(related?(link.from===id ? .41 : .32):0)+personal;
   const score=rank-study().penalty(h,extra,f.mass,road,measured);
   if(!alternative||rank>alternative.rank)alternative={parts,key:f.key,rank};
   if(!best||score>best.score)best={parts,ids,first,score,key:f.key,link};
 }
 if(best)best.idea=study().idea(w,id,best,alternative,h);
 return best;
}
// A nearby experienced carrier can demonstrate a free rig at dispatch.
// The student still has to fetch it, finish the trip and beat the control.
function coach(w,a,id,j,cargo,road){
 const v=w.life.fieldwork;
 if(!root.GenesisCharacter||road<minRoad||!v.rigs.length||j.started!==w.tick||
    Math.max(a.hunger,a.thirst,a.fatigue)>=34||(!validActor(id)&&w.tick-a.born<360)||
    root.GenesisConflict?.held(w,id)||root.GenesisConflict?.active(w,id))return;
 if(v.people[id]?.known.some(k=>v.rigs.some(r=>r.key===k.key)))return;
 let best=null;
 for(const rig of v.rigs){
   if(!find(w,rig.key))continue;
   const margin=estimatePractice(w,a,v.people[id],rig,cargo,road,j.mass);
   if(margin<=0||best&&margin<=best.margin)continue;
   for(const [teacher,m] of Object.entries(v.people)){
     if(teacher===id||!m.known.some(k=>k.key===rig.key&&k.used)||v.tasks[teacher]||
        dist(a,at(w,teacher))>16||root.GenesisConflict?.held(w,teacher)||root.GenesisConflict?.active(w,teacher))continue;
     best={teacher,key:rig.key,margin};break;
   }
 }
 if(best)demonstrate(w,best.teacher,id,best.key);
}
// A carrier with a difficult job may ask a skilled neighbour before pickup.
// Only the cargo is reserved while walking. An unavailable rig ends the search.
const blocked=(w,id)=>root.GenesisConflict?.held(w,id)||root.GenesisConflict?.active(w,id);
function motive(m,road,mass){
 if(m?.refused.length)return 'retry';
 if(m?.hard)return 'strain';
 if(road*.022*(1+mass*.14)>=2.5)return 'load';
}
function availableTeacher(w,id,key){
 const v=w.life.fieldwork;
 return live(w,id)&&!blocked(w,id)&&!v.tasks[id]&&!v.seeking[id]&&
    v.people[id]?.known.some(k=>k.key===key&&k.used);
}
function request(w,a,id,j,cargo,road){
 const v=w.life.fieldwork,m=v.people[id],why=motive(m,road,j.mass);
 if(!root.GenesisCharacter||!why||!v.rigs.length||road<minRoad||j.started!==w.tick||
    blocked(w,id)||(!validActor(id)&&w.tick-a.born<360)||Math.max(a.hunger,a.thirst,a.fatigue)>=34||
    m?.known.some(k=>v.rigs.some(r=>r.key===k.key)))return false;
 let pick=null,score=0;
 for(const r of v.rigs){
  if(!intact(w,r)||!find(w,r.key))continue;
  const o=physical(w,r)[0],direct=dist(a,cargo);
  for(const teacher of Object.keys(v.people)){
   if(id===teacher||!availableTeacher(w,teacher,r.key))continue;
   const b=at(w,teacher),gap=dist(a,b);
   if(gap<=16||gap>112)continue;
   const travel=gap-13,contact={x:a.x+(b.x-a.x)*travel/gap,y:a.y+(b.y-a.y)*travel/gap};
   const detour=Math.max(0,travel+dist(contact,o)+dist(o,cargo)-direct);
   const fee=.045+.016*detour;
   if(detour>126||m&&refused(m,r.key,j.mass,road,fee))continue;
   const benefit=road*.022*(1+j.mass*.14)*(.94-evaluate(r.parts).factor(j.mass))-fee;
   if(benefit<=score)continue;
   score=benefit;pick={teacher,key:r.key,why,uid:j.uid,started:j.started,direct,walked:0};
  }
 }
 if(!pick)return false;
 v.seeking[id]=pick;
 v.stats.asked=Math.min(1e7,v.stats.asked+1);
 techMemory(w,id,'Ищу наставника · '+pick.teacher);
 return true;
}
function pursue(w,a,id,j,q){
 const v=w.life.fieldwork,b=at(w,q.teacher),cargo=lifeMatch(w,j.uid);
 const r=v.rigs.find(x=>x.key===q.key&&intact(w,x));
 const end=()=>{delete v.seeking[id];v.stats.missed=Math.min(1e7,v.stats.missed+1);return false};
 if(!r||!cargo||j.uid!==q.uid||j.started!==q.started||j.picked!==null||
    w.tick-q.started>60||Math.max(a.hunger,a.thirst,a.fatigue)>=38||
    blocked(w,id)||!availableTeacher(w,q.teacher,q.key)||v.people[id]?.known.some(k=>k.key===q.key))return end();
 if(j.last===w.tick)return true;
 const gap=dist(a,b);
 if(gap>16){
  if(q.walked>=112||gap>112)return end();
  const step=Math.min(3.2,gap-13,112-q.walked),fee=step*.016;
  a.x+=(b.x-a.x)*step/gap;a.y+=(b.y-a.y)*step/gap;
  q.walked+=step;j.walked+=step;j.effort+=fee;w.life.logistics.effort+=fee;
  j.last=w.tick;a.fatigue=Math.min(100,a.fatigue+fee);
  return true;
 }
 const dest=logisticsStations(w).find(s=>s.id===j.destinationId);
 if(!dest)return end();
 const o=physical(w,r)[0],road=dist(cargo,dest);
 const extra=Math.max(0,q.walked+dist(a,o)+dist(o,cargo)-q.direct);
 if(road<minRoad||road*.022*(1+j.mass*.14)*(.94-evaluate(r.parts).factor(j.mass))<=.045+extra*.016)return end();
 delete v.seeking[id];
 demonstrate(w,q.teacher,id,q.key);
 const lesson=w.life.learning.lessons[0];
 lesson.request={why:q.why,since:q.started,walked:q.walked};
 v.stats.answered=Math.min(1e7,v.stats.answered+1);
 start(w,a,id,j,dest,r);
 const t=v.tasks[id];t.met=w.tick;t.direct=q.direct;t.setup=q.walked*.016;
}
function start(w,a,id,j,dest,shown=null){
 const v=w.life.fieldwork;
 if(!v||!dest||!j||v.tasks[id]||j.picked!==null)return;
 const cargo=lifeMatch(w,j.uid),road=dist(cargo,dest);
 if(!cargo)return;
 if(!shown){
  coach(w,a,id,j,cargo,road);
  if(request(w,a,id,j,cargo,road))return;
 }
 if(!v.people[id]&&!v.rigs.some(r=>r.gift))return;
 const seen=new Set(v.rigs.map(r=>r.key)),h=study().habit(w,id);
 const rig=shown||(road>=minRoad&&evidence(w,id,j));
 const choice=rig||(road>=minRoad&&v.rigs.length+Object.keys(v.tasks).length<3&&search(w,a,id,j,road,seen,h));
 if(!choice){study().opportunity(w,id,road,null,seen);return}
 const knownRig=rig&&mind(w,id).known.some(k=>k.key===rig.key);
 const link=knownRig?study().link(w,id,mind(w,id),evaluate(rig.parts),rig.parts):null;
 const idea=rig?study().idea(w,id,{...rig,link},null,h):choice.idea;
 if(rig)v.rigs.splice(v.rigs.indexOf(rig),1);
 v.tasks[id]={ids:choice.ids.slice(),parts:choice.parts.slice(),key:choice.key,uid:j.uid,started:j.started,
   first:choice.first??0,stage:0,reuse:!!rig,gift:!!rig?.gift,uses:rig?.uses||0,
   before:0,paid:0,walk:0,setup:0,direct:dist(a,cargo),tested:0,idea};
 study().opportunity(w,id,road,v.tasks[id],seen);
}
function putBack(w,t){
 const v=w.life.fieldwork;
 if(!intact(w,t)||!find(w,t.key)||dist(...physical(w,t))>8)return;
 v.rigs.push({ids:t.ids,parts:t.parts,key:t.key,uses:t.uses,gift:t.gift,last:w.tick});
}
function stop(w,id){
 const v=w.life.fieldwork,t=v.tasks[id];if(!t)return;
 delete v.tasks[id];
 study().cancel(w,id,t);
 if(t.reuse)putBack(w,t);
 record(w,'lost',id,{parts:t.parts});
}
function follow(w,a,t){
 const p=physical(w,t);
 for(let n=0;n<2;n++)if(t.stage===2||t.stage===1&&n===t.first){
   p[n].x=cap(a.x+(n?1:-1),15,345);p[n].y=cap(a.y+1,15,265);
 }
}
// Pause a delivery to fetch real parts. Walking for needs can separate the
// carrier and the device. They must return to it before transport can resume.
function prepare(w,a,id,j){
 const v=w.life.fieldwork;
 if(v?.seeking[id]&&pursue(w,a,id,j,v.seeking[id]))return true;
 const t=v?.tasks[id];
 if(!t)return false;
 if(!intact(w,t)||t.uid!==j.uid||t.started!==j.started||w.tick-j.started>880){
   stop(w,id);return false;
 }
 const pair=physical(w,t);
 if(t.stage>0&&dist(a,pair[t.first])>6)t.stage=0;
 if(t.stage===2&&dist(a,pair[1-t.first])>6)t.stage=1;
 if(t.stage===2)return false;
 if(j.last===w.tick)return true;
 const target=pair[t.stage?1-t.first:t.first],d=dist(a,target);
 j.last=w.tick;
 if(d>4){
   const step=Math.min(3.2,d-3);
   a.x+=(target.x-a.x)*step/d;a.y+=(target.y-a.y)*step/d;
   const effort=step*(.016+(t.stage ? .0015*item(t.parts[t.first]).mass:0));
   a.fatigue=Math.min(100,a.fatigue+effort);
   j.walked+=step;j.effort+=effort;w.life.logistics.effort+=effort;t.setup+=effort;
   follow(w,a,t);return true;
 }
 const o=target;
 root.GenesisLogistics.releaseStored(w.life.logistics,o.uid);
 root.GenesisProvenance?.transfer(w,o,id,'experiment');
 t.stage++;follow(w,a,t);
 if(t.stage===2&&!t.ready){
   t.ready=true;
   const cost=t.reuse ? .045 : .22;
   t.setup+=cost;j.effort+=cost;w.life.logistics.effort+=cost;a.fatigue=Math.min(100,a.fatigue+cost);
   if(!t.reuse)record(w,'build',id,{parts:t.parts,cargo:j.type});
 }
 return true;
}
// The first steps of each new trial are a real unaided reference. After that
// only loaded travel is modified. No walking, hunger or rest can earn a saving.
function factor(w,id,j){
 const t=activity(w,id);
 if(!t||t.stage!==2||!t.reuse&&j.carried<9.5)return 1;
 return evaluate(t.parts).factor(j.mass);
}
function finish(w,id,j,t){
 const m=mind(w,id);
 if(!t){
   const effort=j.carried*.022*(1+j.mass*.14);
   if(j.carried>=minRoad&&effort>=1.4){
     m.hard=Math.min(9999,m.hard+1);m.strain+=effort;
     if(m.hard===2)record(w,'need',id,{cargo:j.type,distance:j.carried,plain:effort});
   }
   return;
 }
 const v=w.life.fieldwork;
 delete v.tasks[id];
 if(t.tested<18||!intact(w,t)||t.before<=0||Math.abs(t.walk-j.carried)>.00001){
   study().cancel(w,id,t);if(t.reuse)putBack(w,t);record(w,'lost',id,{parts:t.parts});return;
 }
 const f=evaluate(t.parts);
 const report={parts:t.parts,cargo:j.type,distance:t.walk,plain:t.before,cost:t.paid,
   extra:t.setup,station:j.destinationId,uid:j.uid,mass:j.mass,tested:t.tested};
 const success=t.paid+t.setup<=t.before*.94;
 if(!success){
   const prior=m.refused.find(r=>r.key===f.key);
   const rejection={key:f.key,mass:j.mass,margin:Math.max(0,(t.before*.94-t.paid)/t.walk)};
   if(prior)Object.assign(prior,rejection);
   else push(m.refused,rejection,16);
   study().outcome(w,id,t,report);
   root.GenesisCharacter?.outcome(w,id,'hauling',false);
   record(w,'rejected',id,report);
   techMemory(w,id,(t.paid>t.before?'Тяжело нести · ':'Не окупилась подготовка · ')+labels[f.kind]);
   if(t.reuse)putBack(w,t);
   return;
 }
 const original=find(w,f.key);
 if(!original&&!root.GenesisDiscoveries.prove(w,f.kind,id,t.parts)){
   study().cancel(w,id,t);record(w,'lost',id,{parts:t.parts});return;
 }
 study().outcome(w,id,t,report);
 m.refused=m.refused.filter(x=>x.key!==f.key||j.mass>x.mass*1.25);
 const learned=m.known.find(x=>x.key===f.key);
 const student=learned&&!learned.used&&learned.from!==id&&learned.tick<=(t.met??t.started);
 if(learned)learned.used=true;
 else {remember(w,id,f.key,id);m.known[0].used=true}
 const category=!original?'accepted':student?'student':'used';
 if(student)report.from=learned.from;
 root.GenesisCharacter?.outcome(w,id,'hauling',true);
 record(w,category,id,report);
 if(!t.reuse)root.GenesisVocations?.record(w,w.life.population,id,'crafting',2);
 techMemory(w,id,(original?'Довёз груз · ':'Изобрёл · ')+labels[f.kind]);
 t.uses++;putBack(w,t);
 // A successful carrier can demonstrate what worked at a subsequent meeting.
 m.demo={key:f.key,at:w.tick};
}
function afterMove(w,a,id,j,before,result){
 const v=w.life.fieldwork;if(!v)return;
 const t=v.tasks[id];
 if(result.status==='cancelled'){stop(w,id);return}
 if(t){
   if(t.stage!==2||!intact(w,t)){stop(w,id);return}
   follow(w,a,t);
   const delta=j.carried-before.distance;
   if(delta>0){
     const plain=root.GenesisLogistics.loadCost(delta,j.mass);
     t.before+=plain;t.paid+=j.effort-before.effort;t.walk+=delta;
     if(t.reuse||before.distance>=9.5)t.tested+=delta;
   }else if(result.status==='pickup')t.setup+=j.effort-before.effort;
   if(result.status==='picked'&&t.direct!=null){
     t.setup=Math.max(0,t.setup-.016*Math.max(0,t.direct-5));delete t.direct;
   }
 }
 if(result.status==='complete')finish(w,id,j,t);
}
function teach(w,id,m){
 const {key,at:tick}=m.demo;
 if(w.tick-tick>900||!find(w,key)){delete m.demo;return}
 const master=at(w,id),v=w.life.fieldwork;
 if(root.GenesisConflict?.held(w,id)||root.GenesisConflict?.active(w,id))return;
 const candidates=materialActors(w).filter(p=>p!==id&&v.tasks[p]?.key!==key&&dist(master,at(w,p))<=16&&
    (validActor(p)||w.tick-at(w,p).born>=120)&&!v.people[p]?.known.some(x=>x.key===key)&&
    !root.GenesisConflict?.held(w,p)&&!root.GenesisConflict?.active(w,p));
 const pupil=candidates.sort((a,b)=>(v.people[b]?.hard||0)-(v.people[a]?.hard||0)||dist(master,at(w,a))-dist(master,at(w,b)))[0];
 if(pupil)demonstrate(w,id,pupil,key);
}
function demonstrate(w,id,pupil,key){
 const m=w.life.fieldwork.people[id],d=find(w,key);
 remember(w,pupil,key,id);
 study().teach(w,id,pupil,key);
 root.GenesisCharacter?.lesson(w,id,pupil,'hauling');
 record(w,'lesson',id,{to:pupil,parts:d.parts});
 techMemory(w,pupil,id+' показал · '+labels[d.kind]);
 if(m.demo?.key===key)delete m.demo;
}
function after(w){
 const v=w.life.fieldwork;if(!v)return;
 for(const [id,q] of Object.entries(v.seeking)){
   const j=w.life.logistics.jobs[id];
   if(!live(w,id)||!j||j.started!==q.started||j.uid!==q.uid||j.picked!==null||w.tick-q.started>60){
     delete v.seeking[id];v.stats.missed=Math.min(1e7,v.stats.missed+1);
   }
 }
 for(const [id,t] of Object.entries(v.tasks)){
   const j=w.life.logistics.jobs[id];
   if(!live(w,id)||!j||j.uid!==t.uid||j.started!==t.started||!intact(w,t))stop(w,id);
 }
 for(const id of Object.keys(v.people))if(!live(w,id))delete v.people[id];
 if(w.tick%6)return;
 // A strained hauler can ask a nearby practitioner before accepting another job.
 // The teacher must have personally validated the exact intact rig.
 if(w.life.realms&&w.tick%30===0&&v.rigs.length&&study()){
  for(const [pupil,m] of Object.entries(v.people)){
   const a=at(w,pupil);
   if(!a||!m.hard||v.tasks[pupil]||v.seeking[pupil]||blocked(w,pupil)||Math.max(a.hunger,a.thirst,a.fatigue)>=34||
      (!validActor(pupil)&&w.tick-a.born<360))continue;
   const rig=v.rigs.find(r=>!m.known.some(x=>x.key===r.key)&&intact(w,r)&&find(w,r.key));
   if(!rig)continue;
   const teacher=Object.keys(v.people).find(k=>k!==pupil&&availableTeacher(w,k,rig.key)&&dist(a,at(w,k))<=16);
   if(!teacher)continue;
   demonstrate(w,teacher,pupil,rig.key);
   break;
  }
 }
 for(let i=v.rigs.length-1;i>=0;i--){
   const r=v.rigs[i];
   if(!intact(w,r)||dist(...physical(w,r))>8||(w.tick-r.last>(r.gift?10800:5400)||r.uses>=12)){
     v.rigs.splice(i,1);
     const d=find(w,r.key);if(d)record(w,'released',d.by[0],{parts:r.parts});
   }
 }
 for(const [id,m] of Object.entries(v.people)){
   if(m.demo)teach(w,id,m);
 }
}
// Reload against current objects and deliveries. Never grant skill or unlock a
// gift from a log row. Interrupted routes retain the unaided comparison.
function restore(w,raw){
 const v=w.life.fieldwork={people:{},seeking:{},tasks:{},rigs:[],log:[],stats:{}};
 for(const k of [...codes,"asked","answered","missed"])v.stats[k]=count(raw?.stats?.[k]);
 if(!raw)return;
 const validKey=k=>typeof k==='string'&&k.length<=24&&isKind(find(w,k)?.kind);
 const taken=lifeReserved(w);
 function tool(x){
   const f=evaluate(x?.parts);
   if(!f||f.key!==x.key||x.parts[0]>x.parts[1]||!Array.isArray(x.ids)||x.ids.length!==2||
     x.ids.some(uid=>!integer(uid,1e12)||!uid||taken.has(uid))||x.ids[0]===x.ids[1]||!intact(w,x))return;
   return {key:x.key,parts:x.parts.slice(),ids:x.ids.slice(),gift:x.gift===true,uses:count(x.uses)};
 }
 for(const id of materialActors(w)){
   const old=raw.people?.[id];
   if(old){
     const m=mind(w,id);m.hard=Math.min(9999,count(old.hard));m.strain=ok(old.strain)?old.strain:0;
     for(const r of list(old.refused,16)){
       if(typeof r?.key!=='string'||!/^(?:runner|sling|rollers)\/\d{1,3}\.\d{1,3}$/.test(r.key)||!ok(r.mass,1000))continue;
       if(evaluate(r.key.split('/')[1].split('.').map(Number))?.key===r.key)m.refused.push({key:r.key,mass:r.mass,margin:ok(r.margin,1)?r.margin:0});
     }
     for(const k of list(old.known,10))if(validKey(k?.key)&&person(k.from)&&integer(k.tick,w.tick)&&find(w,k.key).tick<=k.tick)
       m.known.push({key:k.key,from:k.from,tick:k.tick,used:k.used===true});
     if(integer(old.demo?.at,w.tick)&&m.known.some(k=>k.used&&k.key===old.demo.key))m.demo={key:old.demo.key,at:old.demo.at};
   }
   const j=w.life.logistics.jobs[id],t=raw.tasks?.[id];if(!j||!t||!hasSpace(w))continue;
   const data=tool(t);
   if(!data||t.uid!==j.uid||t.started!==j.started||!integer(t.first,1)||!integer(t.stage,2)||
       (t.reuse&&!validKey(t.key))||!t.reuse&&data.gift||![t.before,t.paid,t.walk,t.setup,t.tested].every(n=>ok(n,5000))||
       Math.abs(t.walk-j.carried)>.00001||t.tested>t.walk+.00001||t.walk&&!t.ready)continue;
   const base=t.walk*.022*(1+j.mass*.14),aid=t.tested*.022*(1+j.mass*.14);
   if(Math.abs(t.before-base)>.00001||Math.abs(t.paid-(base+aid*(evaluate(t.parts).factor(j.mass)-1)))>.00001)continue;
   Object.assign(data,{uid:j.uid,started:j.started,first:t.first,stage:t.stage,reuse:t.reuse===true,
      before:t.before,paid:t.paid,walk:t.walk,setup:t.setup,tested:t.tested});
   if(integer(t.met,w.tick)&&t.met>j.started&&t.met-j.started<=60&&t.reuse&&
      v.people[id]?.known.some(k=>k.key===t.key&&k.tick===t.met&&k.from!==id))data.met=t.met;
   // Resume an already paid pickup only with verified physical contact.
   if(data.met&&j.picked!==null&&j.carried>0&&data.stage===2&&t.ready===true&&
      dist(at(w,id),lifeMatch(w,j.uid))<=5&&!Object.values(w.life.logistics.stores).some(xs=>xs.some(e=>e.uid===j.uid)))j.phase='carry';
   const idea=study().validIdea(w,id,t.idea,data.parts,data.met??t.started);
   if(idea)data.idea=idea;
   if(t.ready===true)data.ready=true;
   if(ok(t.direct,500)&&!t.walk)data.direct=t.direct;
   v.tasks[id]=data;data.ids.forEach(i=>taken.add(i));
 }
 for(const r of list(raw.rigs,slots)){
   if(!hasSpace(w))break;
   const data=tool(r);
   if(!data||!validKey(r.key)||!integer(r.last,w.tick)||dist(...physical(w,r))>8)continue;
   data.last=r.last;v.rigs.push(data);data.ids.forEach(i=>taken.add(i));
 }
 for(const id of materialActors(w)){
   const j=w.life.logistics.jobs[id],q=raw.seeking?.[id];
   if(!j||!q||j.picked!==null||q.uid!==j.uid||q.started!==j.started||w.tick-q.started>60||
      !person(q.teacher)||q.teacher===id||!validKey(q.key)||v.tasks[id]||
      !['retry','strain','load'].includes(q.why)||!ok(q.direct,500)||!ok(q.walked,112)||
      Math.abs(q.walked-j.walked)>1e-5||!v.people[q.teacher]?.known.some(k=>k.used&&k.key===q.key))continue;
   v.seeking[id]={teacher:q.teacher,key:q.key,why:q.why,uid:q.uid,started:q.started,direct:q.direct,walked:q.walked};
 }
 for(const e of list(raw.log,limit)){
   if(!codes.includes(e?.kind)||!integer(e.tick,w.tick)||!person(e.id))continue;
   const row={tick:e.tick,kind:e.kind,id:e.id};
   if(e.kind!=='need'){
     const f=evaluate(e.parts);if(!f)continue;
     row.parts=e.parts.slice();
     if(['accepted','student','used','lesson','released'].includes(e.kind)&&!find(w,f.key))continue;
   }
   if(e.kind==='lesson'){if(!person(e.to)||e.to===e.id)continue;row.to=e.to}
   if(e.kind==='student'){if(!person(e.from)||e.from===e.id)continue;row.from=e.from}
   if(!['lost','lesson','released'].includes(e.kind)){
     if(!eligible(e.cargo))continue;
     row.cargo=e.cargo;
     if(e.kind!=='build'){
       if(!ok(e.distance,4000)||!ok(e.plain,2000)||e.plain<=0)continue;
       row.distance=e.distance;row.plain=e.plain;
       if(e.kind!=='need'){
         if(![e.cost,e.mass,e.extra,e.tested].every(x=>ok(x,5000))||e.tested>e.distance+.00001||
           !integer(e.uid,1e12)||typeof e.station!=='string'||!/^(camp|store|O[1-9]\d{0,7})$/.test(e.station))continue;
         Object.assign(row,{cost:e.cost,mass:e.mass,extra:e.extra,tested:e.tested,uid:e.uid,station:e.station});
       }
     }
   }
   v.log.push(row);
 }
}
root.GenesisFieldwork={practice,labels,isKind,validDesign,evaluate,reserve,addGift,hasSpace,start,prepare,factor,afterMove,after,restore,activity};
})(globalThis);
