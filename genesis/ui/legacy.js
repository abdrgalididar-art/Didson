// A lesson, a completed job and teaching the next generation are separate facts.
// Only the simulation writes to these records. Opening the journal never changes them.
(function(root){
'use strict';
const skills=['hauling','cooking','research','crafting','gardening','building','apple'];
const membership=['formed','split','merge','join','leave','dissolved'];
const choices=['truce','alliance','share','yield','quarrel','victory','capture','release','escape','return','withdraw'];
const kinds=[...membership,...choices,'birth','death','move','trade','pact','end','plan','complete','discovery','observed','post'];
const valid=(x,t)=>Number.isSafeInteger(x)&&x>=0&&x<=t;
const child=x=>typeof x==='string'&&/^C[1-9]\d{0,5}$/.test(x);
const person=x=>x==='A'||x==='B'||child(x);
const group=x=>typeof x==='string'&&/^G[1-9]\d{0,6}$/.test(x);
const site=x=>x==='camp'||typeof x==='string'&&/^O[1-9]\d{0,5}$/.test(x);
const pop=w=>w.life.population;
const society=w=>w.life.origin||w.life.community;
const archive=w=>w.life.legacy;
const generation=(w,id)=>child(id)?pop(w).members.find(c=>c.id===id)?.generation??pop(w).history22?.lineage?.[id]?.generation??pop(w).history.find(e=>e.id===id)?.generation:null;
const gen=(w,id)=>id==='A'||id==='B'?0:generation(w,id);
const where=(w,id)=>society(w)?.groups.find(g=>g.members.includes(id))?.id||null;
const live=(w,id)=>id==='A'||id==='B'||pop(w).members.some(c=>c.id===id&&c.health>0);
const list=(arr,max)=>Array.isArray(arr)?arr.slice(0,max):[];
const unique=(xs,test,limit)=>Array.isArray(xs)&&xs.length<=limit&&xs.every(test)&&new Set(xs).size===xs.length;
const born=(w,id)=>pop(w).members.find(c=>c.id===id)?.born??pop(w).history22?.lineage?.[id]?.born??0;
const lookup=(v,id,skill)=>v.links.find(x=>x.to===id&&x.skill===skill);
const idToken=x=>typeof x==='string'&&/^E[1-9]\d{0,11}$/.test(x);
const names=['missing','away','conflict','links','cooperation','trust','membership','quiet','apart'];
function entry(w,e){
 if(!e||!valid(e.tick,w.tick)||!kinds.includes(e.kind)||!unique(e.people,person,12)||!e.people.length||
    !unique(e.groups,group,6))return null;
 const row={kind:e.kind,tick:e.tick,people:e.people.slice(),groups:e.groups.slice()};
 if(names.includes(e.reason))row.reason=e.reason;
 if(membership.includes(e.kind)||e.kind==='observed'){
  if(!row.groups.length)return null;
  if(e.kind==='join'||e.kind==='leave'){
   if(!e.people.includes(e.member))return null;
   row.member=e.member;
  }
 }else if(e.kind==='discovery'){
  if(typeof e.key!=='string'||e.key.length>80)return null;
  const d=root.GenesisDiscoveries.find(w,e.key);
  if(!d||d.tick!==e.tick||d.by.join()!==e.people.join())return null;
  row.key=e.key;
 }else if(e.kind==='plan'||e.kind==='complete'){
  if(typeof e.goal!=='string'||!Object.hasOwn(root.GenesisLifePlans.goals,e.goal))return null;
  row.goal=e.goal;
 }else if(e.kind==='post'||e.kind==='move'){
  if(!site(e.dest)||!child(e.people[0]))return null;
  row.dest=e.dest;
  if(e.kind==='move'){
   if(!site(e.from)||e.dest===e.from)return null;
   row.from=e.from;
  }
 }else if(e.kind==='birth'||e.kind==='death'){
  if(!child(e.people[0])||!valid(e.g,999999)||e.g<1)return null;
  row.g=e.g;
 }else{
  if(e.people.length!==2)return null;
  if(e.kind==='trade'){
   if(!idToken(e.food)||!idToken(e.water)||e.food===e.water)return null;
   row.food=e.food;row.water=e.water;
  }
  if(e.people.includes(e.winner))row.winner=e.winner;
  if(e.people.includes(e.guest))row.guest=e.guest;
 }
 return row;
}
function write(w,kind,people,more={},groups=null,tick=w.tick){
 const v=archive(w);
 const r=entry(w,{kind,people,tick,groups:groups||[...new Set(people.map(i=>where(w,i)).filter(Boolean))],...more});
 if(!r)return;
 if(v.events.some(e=>e.tick===r.tick&&e.kind===kind&&e.people.join()===r.people.join()&&e.groups.join()===r.groups.join()&&e.key===r.key&&e.member===r.member))return;
 v.events.unshift(r);v.events.length=Math.min(160,v.events.length);
}
function edge(w,e){
 if(!e||!person(e.from)||!child(e.to)||!skills.includes(e.skill)||!valid(e.at,w.tick)||e.at<born(w,e.from)||e.at<born(w,e.to)||
    !valid(e.older,999999)||!valid(e.younger,999999)||e.older>=e.younger||e.from===e.to||
    (gen(w,e.from)??e.older)!==e.older||(gen(w,e.to)??e.younger)!==e.younger)return null;
 if(child(e.from)&&(e.older===0||+e.from.slice(1)>pop(w).serial)||+e.to.slice(1)>pop(w).serial)return null;
 if(e.source==='book'&&!root.GenesisDiscoveries.find(w,'family')?.by.includes(e.from))return null;
 if(e.skill==='apple'&&live(w,e.to)&&!(w.life.kitchen?.known[e.to]<=e.at))return null;
 const r={from:e.from,to:e.to,skill:e.skill,older:e.older,younger:e.younger,at:e.at,
   group:group(e.group)?e.group:null,source:e.skill==='apple'?(e.source==='book'?'book':'kitchen'):'work',
   used:null,left:null,again:null};
 const s=pop(w).vocations?.profiles[e.to]?.skills[e.skill];
 const evidence=t=>e.skill==='apple'?!!w.life.kitchen?.known?.[e.to]||!live(w,e.to):
    !live(w,e.to)||s?.experience>0&&s.last>=t;
 if(valid(e.used,w.tick)&&e.used>e.at&&evidence(e.used))r.used=e.used;
 if(child(e.from)&&!live(w,e.from)&&valid(e.left,w.tick)&&e.left>=e.at)r.left=e.left;
 if(r.used!==null&&r.left!==null&&valid(e.again,w.tick)&&e.again>r.left&&e.again>=r.used&&evidence(e.again))r.again=e.again;
 return r;
}
function teach(w,from,to,skill,tick,source='work',past=false){
 const v=archive(w);
 if(!child(to)||lookup(v,to,skill))return;
 const older=gen(w,from),younger=gen(w,to);
 if(older==null||younger==null||younger<=older)return;
 const r=edge(w,{from,to,older,younger,skill,at:tick,source,group:past?null:where(w,to)});
 if(!r)return;
 if(past){
  const s=pop(w).vocations?.profiles[to]?.skills[skill];
  if(s?.experience>0&&s.last>tick&&s.last<=w.tick)r.used=s.last;
  const death=pop(w).history.find(x=>x.kind==='death'&&x.id===from&&x.tick>=tick);
  if(death){r.left=death.tick;if(r.used>r.left)r.again=r.used}
 }
 if(!past)root.GenesisContinuity?.lesson(w,false);
 v.links.unshift(r);
 if(v.links.length>120){
  const idx=v.links.findLastIndex(x=>!live(w,x.to)&&!v.links.some(y=>y.from===x.to&&y.skill===x.skill));
  v.links.splice(idx<0?v.links.length-1:idx,1);
 }
}
function practiced(w,id,skill){
 const v=archive(w);if(!v||!child(id))return;
 const r=lookup(v,id,skill);
 if(!r||r.at>=w.tick||!live(w,id))return;
 if(skill!=='apple'){
  const s=pop(w).vocations?.profiles[id]?.skills[skill];
  if(!s?.experience||s.last!==w.tick)return;
 }
 if(r.used===null){r.used=w.tick;root.GenesisContinuity?.lesson(w,true)}
 if(r.left!==null&&r.left<w.tick&&r.again===null)r.again=w.tick;
}
// A remembered demonstration biases the next feasible project only. It never
// starts a job, increments experience or bypasses a resident's safety checks.
function preference(w,id,skill){
 const v=archive(w);if(!v)return 0;
 const r=lookup(v,id,skill);
 if(!r||r.at>=w.tick)return 0;
 if(r.left!==null&&r.again===null&&w.tick-r.left<=1200)return 1.6;
 if(r.used===null)return w.tick-r.at<=720?1:0;
 return .4;
}
function path(w,e){
 const v=archive(w),result=[e];
 while(result.length<120){
  const item=result[0],prior=lookup(v,item.from,item.skill);
  if(!prior||prior.used===null||prior.used>=item.at||prior.younger!==item.older)break;
  result.unshift(prior);
 }
 return result;
}
function stories(w){
 const v=archive(w),parents=new Set(),stories=[];
 for(const e of v.links){
  const steps=path(w,e);
  if(steps.length>1)parents.add(steps.at(-2));
  const last=steps.at(-1);
  stories.push({steps,skill:e.skill,latest:Math.max(last.at,last.used||0,last.again||0),confirmed:last.used!==null,
    continues:steps.some(x=>x.again!==null)});
 }
 return stories.filter(x=>!parents.has(x.steps.at(-1))).sort((a,b)=>
   Number(b.continues)-Number(a.continues)||Number(b.confirmed)-Number(a.confirmed)||b.steps.length-a.steps.length||b.latest-a.latest);
}
function groupEvent(w,g,past=false){
 const v=archive(w);
 let row=v.groups.find(x=>x.id===g.id);
 if(!row){
  row={id:g.id,formed:g.formed,first:w.tick,original:g.members.slice(),members:g.members.slice(),ended:null};
  v.groups.unshift(row);
  if(v.groups.length>24)v.groups.splice(v.groups.findLastIndex(x=>x.ended!==null),1);
  if(past)write(w,'observed',g.members,{},[g.id]);
 }else row.members=g.members.slice();
}
function sync(w,past=false){
 const org=society(w),v=archive(w);
 for(const row of v.groups)if(row.ended===null&&!org.groups.some(g=>g.id===row.id))row.ended=w.tick;
 for(const g of org.groups)groupEvent(w,g,past);
}
function restore(w,old){
 const t=w.tick,p=pop(w),v=w.life.legacy={since:t,cursor:t,links:[],events:[],homes:{},groups:[]};
 if(old&&valid(old.since,t)&&old.cursor===t){
  v.since=old.since;
  for(const e of list(old.links,120)){
   const r=edge(w,e);if(r&&!lookup(v,r.to,r.skill))v.links.push(r);
  }
  for(const e of list(old.events,160).reverse()){
   const x=entry(w,e);if(x)write(w,x.kind,x.people,x,x.groups,x.tick);
  }
  for(const g of list(old.groups,24)){
   if(!g||!group(g.id)||!valid(g.formed,t)||!valid(g.first,t)||g.first<g.formed||
      !unique(g.original,person,12)||g.original.length<2||!unique(g.members,person,12)||g.members.length<2||
      v.groups.some(x=>x.id===g.id))continue;
   const active=society(w).groups.find(x=>x.id===g.id);
   if(!active&&(!valid(g.ended,t)||g.ended<g.first))continue;
   if(active&&g.formed!==active.formed)continue;
   v.groups.push({id:g.id,formed:g.formed,first:g.first,original:g.original.slice(),members:g.members.slice(),ended:active?null:g.ended});
  }
  for(const c of p.members){
   const h=old.homes?.[c.id];
   const validSite=id=>site(id)&&(id==='camp'||p.territories.outposts.some(x=>x.id===id));
   if(!h||!validSite(h.id)||!valid(h.since,t)||h.since<c.born||!valid(h.last,t)||h.last<h.since)continue;
   const candidate=validSite(h.next)&&h.next!==h.id&&valid(h.seen,t)&&h.seen>=h.since;
   v.homes[c.id]={id:h.id,since:h.since,last:h.last,next:candidate?h.next:null,seen:candidate?h.seen:null};
  }
  sync(w);return v;
 }
 // Old saves retain only a bounded set of evidence. Never infer group
 // membership at the time of an earlier event from today's roster.
 for(const e of [...p.apprentice?.log||[]].reverse())if(e.across)teach(w,e.teacher,e.learner,e.skill,e.tick,'work',true);
 for(const e of [...w.life.kitchen?.history||[]].reverse()){
  if(e.kind==='teach'||e.kind==='study')teach(w,e.reader,e.cook,'apple',e.tick,e.kind==='teach'?'kitchen':'book',true);
 }
 for(const d of [...w.life.discoveries?.entries||[]].reverse())write(w,'discovery',d.by,{key:root.GenesisDiscoveries.key(d)},[],d.tick);
 for(const e of [...w.life.pacts?.log||[]].reverse())pact(w,e);
 for(const e of [...w.life.conflict?.history||[]].reverse())decision(w,e,true);
 for(const e of [...society(w)?.events||[]].reverse())if(membership.includes(e.kind))change(w,e);
 if(society(w))sync(w,true);
 v.events.sort((a,b)=>b.tick-a.tick);return v;
}
function change(w,e){
 write(w,e.kind,e.actors,{reason:e.reason,member:e.member},[e.group,e.other].filter(Boolean),e.tick);
}
function pact(w,e){
 write(w,e.kind,[e.a,e.b],{reason:e.why,food:e.food?.id,water:e.water?.id},[e.left,e.right],e.tick);
}
function decision(w,e,past=false){
 const kind=e.kind==='join'?'return':e.kind;
 if(choices.includes(kind))write(w,kind,[e.a,e.b],{winner:e.winner,guest:e.guest},past?[]:null,e.tick);
}
function home(w,id){return archive(w)?.homes[id]?.id||'camp'}
function moved(w,c,dest,h){
 const from=h.id;
 h.id=dest;h.since=h.last=w.tick;h.next=h.seen=null;
 write(w,'move',[c.id],{from,dest});
}
// A trip is not a move. Residents settle only after repeated, separate rests
// in the same habitable outpost. The camp remains a fallback after a long absence.
function settle(w,e){
 const c=pop(w).members.find(m=>m.id===e.actor),v=archive(w);
 if(!c||c.health<=0||w.tick-c.born<360)return;
 const b=pop(w).territories.outposts.find(x=>x.id===e.outpost);
 if(!b||b.condition<.4||Math.hypot(c.x-b.x,c.y-b.y)>8)return;
 const h=v.homes[c.id]??={id:'camp',since:c.born,last:c.born,next:null,seen:null};
 if(h.id===b.id){h.last=w.tick;h.next=h.seen=null;return}
 if(h.next===b.id&&w.tick-h.seen>=90&&w.tick-h.seen<=1800)moved(w,c,b.id,h);
 else{h.next=b.id;h.seen=w.tick}
}
function recent(w,rows,fn){
 for(const e of rows||[]){if(e.tick!==w.tick)break;fn(e)}
}
function after(w){
 const p=pop(w),v=archive(w),org=society(w);
 if(!v||!org||org.joined==null||v.cursor>=w.tick)return;
 v.cursor=w.tick;
 recent(w,p.history,e=>{
  if(e.kind==='death'){
   delete v.homes[e.id];
   for(const r of v.links)if(r.from===e.id&&r.left===null)r.left=w.tick;
  }
  const oldGroup=e.kind==='death'&&v.groups.find(x=>x.ended===null&&x.members.includes(e.id));
  write(w,e.kind,[e.id,e.parent],{g:e.generation},oldGroup?[oldGroup.id]:null);
 });
 recent(w,p.apprentice?.log,e=>{if(e.across)teach(w,e.teacher,e.learner,e.skill,e.tick)});
 recent(w,w.life.kitchen?.history,e=>{
  if(e.kind==='share'&&lookup(v,e.cook,'apple')?.from!==e.reader)practiced(w,e.cook,'apple');
  if(e.kind==='teach'||e.kind==='study')teach(w,e.reader,e.cook,'apple',w.tick,e.kind==='teach'?'kitchen':'book');
 });
 recent(w,w.life.foodSystem?.log,e=>{
  if(e.kind==='cook'&&e.recipe==='stew'&&e.output&&!w.life.kitchen?.history.some(j=>j.kind==='share'&&j.tick===w.tick&&j.cook===e.actor))practiced(w,e.actor,'apple');
 });
 recent(w,org.events,e=>{if(membership.includes(e.kind))change(w,e)});
 if(org.groups.length!==v.groups.filter(g=>g.ended===null).length||org.events[0]?.tick===w.tick&&org.events.some(e=>e.tick===w.tick&&membership.includes(e.kind)))sync(w);
 recent(w,w.life.pacts?.log,e=>pact(w,e));
 recent(w,w.life.conflict?.history,e=>decision(w,e));
 recent(w,w.life.discoveries?.entries,d=>write(w,'discovery',d.by,{key:root.GenesisDiscoveries.key(d)}));
 recent(w,p.lifeplans?.log,e=>{
  if(e.kind==='start'||e.kind==='complete')write(w,e.kind==='start'?'plan':'complete',[e.actor],{goal:e.goal});
 });
 recent(w,p.territories?.log,e=>{
  if(e.kind==='rest')settle(w,e);
  if(e.kind==='build')write(w,'post',[e.actor],{dest:e.outpost});
 });
 for(const [id,h] of Object.entries(v.homes)){
  if(h.id==='camp'||w.tick-h.last<1080)continue;
  const c=p.members.find(x=>x.id===id);
  if(c&&c.goal==='rest'&&Math.hypot(c.x-w.life.camp.x,c.y-w.life.camp.y)<=8)moved(w,c,'camp',h);
 }
}
root.GenesisLegacy={restore,after,practiced,preference,stories,path,home,where,gen};
})(globalThis);
