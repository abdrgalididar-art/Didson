// Genesis 43. Personal observations inform choices. They never supply items,
// unlock gifts, schedule jobs, or change the physics used to grade the trial.
(function(root){
'use strict';
const Field=()=>root.GenesisFieldwork;
const catalog=(w,key)=>root.GenesisDiscoveries.find(w,key);
const resident=id=>typeof id==='string'&&/^(A|B|C[1-9]\d{0,5})$/.test(id);
const valid=(n,max=1e7)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
const quantity=(n,max=5000)=>Number.isFinite(n)&&n>=0&&n<=max;
const take=(v,n)=>Array.isArray(v)?v.slice(0,n):[];
const push=(list,x,cap)=>{list.unshift(x);if(list.length>cap)list.length=cap};
const stats=['tested','analog','proved','viaTeacher','adjusted','returned','returnedOK','shopChanged','shopOK'];
const inc=(v,k)=>{v.stats[k]=Math.min(1e7,v.stats[k]+1)};
const states=['waiting','short','missing','other','trying','cancelled','failed','adapted','used'];
const book=(w,id)=>w.life.learning.people[id]??={road:[],shop:[]};
const read=(w,id)=>w.life.learning?.people[id];
const passed=r=>r.cost+r.extra<=.94*r.plain;
const same=(a,b)=>a.length===b.length&&a.every((x,i)=>b[i]===x);
const type=i=>root.GenesisAtlas.at(i);
// Normalise by property, not by the item's ordinal in the catalogue.
// A replacement must have both a compatible shape and similar physical traits.
function similarity(i,j){
 if(i===j)return 1;
 const a=type(i),b=type(j);
 if(!a||!b)return 0;
 const gap=(k,scale)=>Math.min(1,Math.abs(a[k]-b[k])/scale);
 const form=a.profile===b.profile&&a.profile!=='legacy'?0:
   a.material===b.material ? .24 : .72;
 const delta=.21*gap('mass',2)+.18*gap('hardness',6)+.14*gap('length',3)+
  .18*gap('flexibility',2)+.12*gap('tensile',15)+.07*gap('mobility',1)+.1*form;
 return Number.isFinite(delta)?Math.max(0,1-delta):0;
}
function affinity(parts,other){
 if(parts.length!==2||other.length!==2)return 0;
 const score=(a,b)=>Math.min(similarity(parts[0],a),similarity(parts[1],b));
 return Math.max(score(other[0],other[1]),score(other[1],other[0]));
}
// A precise match, a hypothesis by analogy, and a lesson never share credit.
function link(w,id,m,f,parts){
 const direct=m.known.find(k=>k.key===f.key);
 if(direct)return {basis:direct.used?'own':'lesson',source:direct.key,from:direct.used?id:direct.from,at:direct.tick};
 let best=null,rank=0;
 for(const k of m.known){
   const d=catalog(w,k.key);
   if(!d||d.kind!==f.kind)continue;
   const close=affinity(parts,d.parts);
   if(close<.72)continue;
   const score=close+(k.used ? .07 : 0);
   if(score>rank){best={basis:'analogy',source:k.key,from:k.used?id:k.from,at:k.tick};rank=score}
 }
 return best;
}
function habit(w,id){
 const rows=read(w,id)?.road||[];
 let losses=0,bypass=0,weight=0;
 for(const e of rows){
   if(passed(e))break;
   losses++;
   if(e.cost>=e.plain)weight++;else bypass++;
 }
 return {losses,style:losses<2?'explore':weight>bypass?'light':'near',last:rows[0]};
}
function rememberRoute(w,id,parts){
 return read(w,id)?.road.find(e=>same(parts,e.parts));
}
// A single bad detour does not condemn a material. After repeated losses,
// trade strength against the cause that dominated the resident's own trials.
function penalty(h,extra,mass,road,measured){
 if(h.style==='explore')return 0;
 const confidence=Math.min(1,h.losses/4+.25);
 const burden=measured?Math.min(1,mass/5):.35;
 const detour=Math.min(1,extra/road);
 return confidence*(h.style==='near'?detour*1.15+burden*.12:burden*.97+detour*.23);
}
function idea(w,id,choice,alternative,h){
 const plan=choice.link?{...choice.link}:{basis:choice.gift?'gift':'test'};
 const prev=rememberRoute(w,id,choice.parts);
 if(prev&&!passed(prev))plan.retry=prev.tick;
 if(alternative&&alternative.key!==choice.key&&h.style!=='explore'){
  plan.style=h.style;plan.losses=h.losses;plan.instead=alternative.parts.slice();
 }
 return plan;
}
function teach(w,id,to,key){
 const v=w.life.learning;
 push(v.lessons,{tick:w.tick,id:to,from:id,key,state:'waiting',last:w.tick},64);
}
function status(r,state,tick){
 // Waiting for a new job must not erase a completed test of that lesson.
 if(r.state==='used'||r.state==='adapted'&&state!=='used')return;
 if(['failed','cancelled'].includes(r.state)&&['short','missing','other'].includes(state))return;
 if(state==='short'&&['missing','other'].includes(r.state))return;
 r.state=state;r.last=tick;
}
function pending(w,id,key){
 const k=w.life.fieldwork.people[id]?.known.find(e=>e.key===key&&!e.used);
 if(k)return w.life.learning.lessons.find(r=>r.id===id&&r.tick===k.tick&&r.key===key);
}
function opportunity(w,id,road,task,available){
 const m=w.life.fieldwork.people[id];
 if(!m)return;
 for(const k of m.known){
  if(k.used||k.from===id)continue;
  const r=pending(w,id,k.key);if(!r)continue;
  const trying=task&&(task.key===k.key||task.idea?.source===k.key);
  status(r,trying?'trying':road<36?'short':available.has(k.key)?'other':'missing',w.tick);
 }
}
function cancel(w,id,t){
 const r=pending(w,id,t.idea?.source||t.key);
 if(r&&r.tick<=(t.met??t.started))status(r,'cancelled',w.tick);
}
function outcome(w,id,t,e){
 const v=w.life.learning,mem=book(w,id);
 const ok=passed(e),reason=t.idea||{basis:'test'},key=reason.source||t.key;
 const r=pending(w,id,key);
 if(r&&r.tick<=(t.met??t.started))status(r,ok?(key===t.key?'used':'adapted'):'failed',w.tick);
 const trial={tick:w.tick,parts:e.parts.slice(),plain:e.plain,extra:e.extra,cost:e.cost,
  mass:e.mass,distance:e.distance,tested:e.tested};
 const old=reason.retry!==undefined?mem.road.find(x=>x.tick===reason.retry):null;
 push(mem.road,trial,12);
 const record={...trial,id,domain:'road',cargo:e.cargo,idea:reason};
 if(old)record.earlier={...old};
 push(v.history,record,48);
 inc(v,'tested');
 if(reason.basis==='analogy'){
  inc(v,'analog');
  if(ok){inc(v,'proved');if(reason.from!==id)inc(v,'viaTeacher')}
 }
 if(reason.style)inc(v,'adjusted');
 if(old){inc(v,'returned');if(ok)inc(v,'returnedOK')}
}
// Workshop feedback is about parts a resident has actually measured.
// Only rank observed proposals. The physical trial still has the last word.
function shopScore(w,id,kind,parts){
 const rows=read(w,id)?.shop;
 if(!rows||parts.length!==2)return;
 let prior,good=0,bad=0;
 for(const r of rows){
  if(r.kind!==kind||r.parts.length!==2||affinity(parts,r.parts)<.78)continue;
  prior??=r;
  if(r.ok)good++;else bad++;
  if(good+bad===4)break;
 }
 if(!prior||good+bad<2||good===bad)return;
 return {bonus:Math.max(-.21,Math.min(.105,.05*good-.07*bad)),prior};
}
function craft(w,id,kind,items,trial,alternate){
 const v=w.life.learning,own=book(w,id),parts=items.map(o=>o.i).sort((a,b)=>a-b);
 const row={tick:w.tick,parts,kind,ok:trial.qualified};
 push(own.shop,row,12);
 if(!alternate)return;
 push(v.history,{...row,domain:'shop',id,instead:alternate.parts,previous:alternate.kind},48);
 inc(v,'shopChanged');if(row.ok)inc(v,'shopOK');
}
function retire(w){
 const v=w.life.learning;
 for(const id of Object.keys(v.people))if(!root.techActor(w,id))delete v.people[id];
}
// The urge to try a lesson can influence free time, never ongoing work,
// personal plans, urgent food, or the existence and destination of a cargo.
function interest(w,c){
 if(w.tick%24||w.tick-c.born<360||Math.max(c.hunger,c.thirst,c.fatigue)>=34)return 0;
 const m=w.life.fieldwork?.people[c.id];
 if(!m)return 0;
 return m.known.some(k=>{
   if(k.used||k.from===c.id||w.tick-k.tick>3600)return false;
   const r=pending(w,c.id,k.key);
   return r&&['waiting','short','missing'].includes(r.state);
 })?2.1:0;
}
function validRoad(x,now){
 if(!x||!valid(x.tick,now)||![x.plain,x.cost,x.mass,x.distance,x.extra,x.tested].every(n=>quantity(n))||
     x.mass<=0||x.plain<=0||x.tested<18||x.tested>x.distance+.00001)return null;
 const f=Field().evaluate(x.parts);
 if(!f||x.parts[0]>x.parts[1])return null;
 const rate=.022*(1+x.mass*.14);
 if(Math.abs(x.distance*rate-x.plain)>1e-5||Math.abs(x.plain+x.tested*rate*(f.factor(x.mass)-1)-x.cost)>1e-5)return null;
 return {tick:x.tick,parts:x.parts.slice(),plain:x.plain,extra:x.extra,cost:x.cost,mass:x.mass,distance:x.distance,tested:x.tested};
}
function validSet(xs){
 return Array.isArray(xs)&&[2,3].includes(xs.length)&&xs.every(i=>valid(i,999)&&type(i)?.group==='explore');
}
function validShop(x,now){
 if(!x||!root.GenesisTechnology.classes.includes(x.kind)||!validSet(x.parts)||!valid(x.tick,now))return null;
 const items=x.parts.map((i,id)=>({id:id+1,physical:root.techMaterial({i})}));
 const trial=root.GenesisTechnology.trial({kind:x.kind,ids:items.map(o=>o.id)},items,x.tick);
 if(trial.qualified!==x.ok)return null;
 return {tick:x.tick,parts:x.parts.slice(),kind:x.kind,ok:x.ok};
}
function validIdea(w,id,x,parts,now){
 if(!x||!['test','own','gift','lesson','analogy'].includes(x.basis))return;
 const plan={basis:x.basis};
 if(!['test','gift'].includes(x.basis)){
  if(typeof x.source!=='string'||x.source.length>24||!resident(x.from)||!valid(x.at,now))return;
  const d=catalog(w,x.source),f=Field().evaluate(parts);
  if(!d||!f||d.tick>x.at||d.kind!==f.kind)return;
  if(x.basis==='analogy'?(f.key===x.source||affinity(parts,d.parts)<.72):f.key!==x.source)return;
  if(x.basis==='own'&&x.from!==id||x.basis==='lesson'&&x.from===id)return;
  Object.assign(plan,{source:x.source,from:x.from,at:x.at});
 }
 if(valid(x.retry,now))plan.retry=x.retry;
 if(['light','near'].includes(x.style)&&valid(x.losses,12)&&x.losses>=2&&Field().evaluate(x.instead)&&!same(parts,x.instead)){
  Object.assign(plan,{style:x.style,losses:x.losses,instead:x.instead.slice()});
 }
 return plan;
}
function alternate(a){
 if(a&&root.GenesisTechnology.classes.includes(a.kind)&&validSet(a.parts))return {kind:a.kind,parts:a.parts.slice()};
}
// The diary is for display only. Never rebuild personal evidence, a gift,
// a teacher, a vocation or the physical reservations from a diary row.
function restore(w,raw){
 const v=w.life.learning={people:{},lessons:[],history:[],stats:{}};
 for(const k of stats)v.stats[k]=valid(raw?.stats?.[k])?raw.stats[k]:0;
 if(!raw)return;
 for(const id of root.materialActors(w)){
   const old=raw.people?.[id];if(!old)continue;
   const birth=root.techActor(w,id)?.born||0;
   const own=book(w,id);
   for(const [tag,clean] of [['road',validRoad],['shop',validShop]]){
    let last=w.tick+1;
    for(const x of take(old[tag],12)){
     const e=clean(x,w.tick);
     if(e&&e.tick>=birth&&e.tick<last){own[tag].push(e);last=e.tick}
    }
   }
 }
 for(const r of take(raw.lessons,64)){
  if(!resident(r?.id)||!resident(r.from)||r.id===r.from||!valid(r.tick,w.tick)||!valid(r.last,w.tick)||
    r.last<r.tick||typeof r.key!=='string'||r.key.length>24||!states.includes(r.state))continue;
  const d=catalog(w,r.key);
  if(!d||!Field().isKind(d.kind)||d.tick>r.tick)continue;
  let state=r.state;
  if(state==='trying'){
    const job=w.life.fieldwork.tasks[r.id];
    if(!job||job.key!==r.key&&job.idea?.source!==r.key)state='cancelled';
  }
  const lesson={tick:r.tick,id:r.id,from:r.from,key:r.key,state,last:r.last};
  const q=r.request;
  if(q&&['retry','strain','load'].includes(q.why)&&valid(q.since,r.tick)&&r.tick>q.since&&r.tick-q.since<=60&&quantity(q.walked,112))
    lesson.request={why:q.why,since:q.since,walked:q.walked};
  v.lessons.push(lesson);
 }
 for(const x of take(raw.history,48)){
  if(!resident(x?.id))continue;
  if(x.domain==='road'){
    const trial=validRoad(x,w.tick);if(!trial||!valid(x.cargo,999))continue;
    const idea=validIdea(w,x.id,x.idea,x.parts,x.tick);
    if(!idea)continue;
    const row={...trial,id:x.id,domain:'road',cargo:x.cargo,idea};
    const prev=validRoad(x.earlier,x.tick);
    if(prev&&prev.tick===idea.retry&&same(prev.parts,row.parts)&&!passed(prev))row.earlier=prev;
    v.history.push(row);
  }else if(x.domain==='shop'){
    const trial=validShop(x,w.tick);
    if(trial&&alternate({kind:x.previous,parts:x.instead}))v.history.push({...trial,domain:'shop',id:x.id,instead:x.instead.slice(),previous:x.previous});
  }
 }
}
root.GenesisLearning={affinity,link,habit,penalty,idea,teach,opportunity,cancel,outcome,
 shopScore,craft,retire,interest,validIdea,alternate,passed,restore};
})(globalThis);
