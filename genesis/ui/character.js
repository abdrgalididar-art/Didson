// Genesis 44. Personal aspirations and learned caution. No work, experience,
// relationships or items are granted here. Only the simulation produces evidence.
(function(root){
'use strict';
const fields=['cooking','gardening','crafting','research','hauling','building'];
const values=['discovery','care','mastery','kinship'];
const motives=['interest','value','ambition','risk','age','fear'];
const counters=['decisions','changed','practiced','taught','mastered','shared','shifted','setbacks','recovered'];
const kinds=['practice','mastered','shared','shifted','taught','setback','recovered'];
const valid=id=>typeof id==='string'&&/^(A|B|C[1-9]\d{0,5})$/.test(id);
const bounded=(x,l,h)=>Math.max(l,Math.min(h,x));
const count=(n,hi=10000000)=>Number.isSafeInteger(n)&&n>=0?Math.min(n,hi):0;
const inc=(r,k)=>{r[k]=Math.min(10000000,r[k]+1)};
const time=(n,t,start=0)=>Number.isSafeInteger(n)&&n>=start&&n<=t;
const day=t=>Math.floor(t/120);
const pick=(raw,keys,d)=>keys.includes(raw)?raw:d;
const profile=(w,id)=>w.life?.characters?.people?.[id];
const push=(list,e,n)=>{list.unshift(e);if(list.length>n)list.length=n};
function residents(w){
 const o=w.life.origin;
 return [['A',w],...(w.peer&&!(o?.active&&o.joined===null)?[['B',w.peer]]:[]),
  ...(w.life.population?.members||[]).map(c=>[c.id,c])];
}
// Use the individual's existing temperament, with independent variation at
// birth. Never draw from the world random stream while reading or restoring.
function innate(id,a){
 const t=a.mind?.temperament||a.temperament||{};
 const norm=x=>Number.isFinite(x)?bounded(x-.5,0,1):.5;
 const curiosity=norm(t.curiosity??a.traits?.curiosity),safe=norm(t.caution??a.traits?.caution);
 const social=norm(t.sociability),stamina=norm(t.persistence??t.resilience);
 const salt=[id,a.born||0,a.parent||'',curiosity,safe,social].join('/');
 function variation(key){
  let x=2166136261;for(const c of salt+key)x=Math.imul(x^c.charCodeAt(0),16777619);
  x^=x>>>16;x=Math.imul(x,0x45d9f3b);x^=x>>>16;return (x>>>0)/4294967296;
 }
 const risk=Math.round(100*(.28*(1-safe)+.18*curiosity+.16*norm(t.risk)+.38*variation('risk')));
 const traits=[curiosity,safe,stamina,social];
 const value=values.map((k,i)=>[k,traits[i]*.53+variation(k)*.47]).sort((a,b)=>b[1]-a[1])[0][0];
 const affinity=[social,safe,stamina,curiosity,(social+stamina)/2,risk/100];
 const likes=Object.fromEntries(fields.map((k,i)=>[k,Math.round(55*variation(k)+28*affinity[i])]));
 const interest=fields.slice().sort((a,b)=>likes[b]-likes[a])[0];
 return {risk,likes,value,interest};
}
function aspiration(field,t){return {field,since:t,days:0,last:null,phase:'practice'}}
function clean(w,id,a,old,began){
 const trait=innate(id,a),first=Math.max(began,a.born||0,id==='B'?w.life.origin?.joined||0:0);
 const since=time(old?.since,w.tick,first)?old.since:first;
 const r={since,risk:time(old?.risk,100)?old.risk:trait.risk,value:pick(old?.value,values,trait.value),
  likes:{},practice:{},worry:{},goal:null,events:[],choices:[],taught:count(old?.taught),shared:count(old?.shared)};
 for(const k of fields){
  r.likes[k]=time(old?.likes?.[k],100)?old.likes[k]:trait.likes[k];
  const m=old?.practice?.[k],f=old?.worry?.[k];
  if(time(m?.tick,w.tick,since)&&count(m.days))r.practice[k]={tick:m.tick,days:Math.min(count(m.days),day(m.tick)-day(since)+1)};
  if(time(f?.tick,w.tick,since)&&count(f.level))r.worry[k]={tick:f.tick,level:count(f.level,3)};
 }
 const g=old?.goal;
 r.goal=aspiration(trait.interest,since);
 if(fields.includes(g?.field)&&time(g.since,w.tick,since)){
  r.goal=aspiration(g.field,g.since);
  const m=r.practice[g.field];
  if(m&&time(g.last,m.tick,g.since)&&count(g.days)){
   r.goal.days=Math.min(3,m.days,count(g.days),day(g.last)-day(g.since)+1);
   r.goal.last=g.last;if(r.goal.days===3)r.goal.phase='share';
  }
 }
 for(const e of (Array.isArray(old?.events)?old.events.slice(0,12):[])){
  if(!time(e?.tick,w.tick,since)||!kinds.includes(e.kind)||!fields.includes(e.field))continue;
  const row={kind:e.kind,field:e.field,tick:e.tick};
  if(['shared','taught'].includes(e.kind)){if(!valid(e.to)||e.to===id)continue;row.to=e.to}
  if(e.kind==='shifted'){if(!fields.includes(e.from)||e.from===e.field)continue;row.from=e.from}
  r.events.push(row);
 }
 const goal=k=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(root.GenesisLifePlans?.goals||{},k);
 for(const e of (Array.isArray(old?.choices)?old.choices.slice(0,6):[])){
  if(time(e?.tick,w.tick,since)&&goal(e.plan)&&goal(e.base)&&motives.includes(e.motive))
   r.choices.push({tick:e.tick,plan:e.plan,base:e.base,motive:e.motive});
 }
 return r;
}
function restore(w,old){
 const since=time(old?.since,w.tick)?old.since:w.tick;
 const v=w.life.characters={since,people:{},stats:Object.fromEntries(counters.map(k=>[k,count(old?.stats?.[k])]))};
 for(const [id,a] of residents(w))v.people[id]=clean(w,id,a,old?.people?.[id],since);
}
function sync(w){
 const v=w.life?.characters;if(!v)return;
 const persons=residents(w);
 for(const id of Object.keys(v.people))if(!persons.some(([key])=>key===id))delete v.people[id];
 for(const [id,a] of persons)if(!v.people[id])v.people[id]=clean(w,id,a,null,w.tick);
}
function log(w,r,kind,field,extra={}){push(r.events,{kind,field,tick:w.tick,...extra},12)}
function concern(r,k,t){
 const f=r.worry[k];
 return f?Math.max(0,f.level-(t-f.tick)/900):0;
}
function outcome(w,id,k,success){
 const r=profile(w,id);if(!r||!fields.includes(k))return;
 const v=w.life.characters.stats,level=Math.ceil(concern(r,k,w.tick));
 if(success){
  if(level){log(w,r,'recovered',k);inc(v,'recovered')}
  delete r.worry[k];return;
 }
 r.worry[k]={tick:w.tick,level:Math.min(3,level+1)};
 log(w,r,'setback',k);inc(v,'setbacks');
}
function practice(w,id,k){
 const r=profile(w,id);if(!r||!fields.includes(k))return;
 const prev=r.practice[k],t=w.tick,g=r.goal;
 if(prev&&day(prev.tick)===day(t))return;
 r.practice[k]={tick:t,days:count((prev?.days||0)+1)};
 r.likes[k]=Math.min(100,r.likes[k]+3);
 const stats=w.life.characters.stats;
 inc(stats,'practiced');
 // A repeated interest can replace an unrealised ambition after a long lull.
 if(g.field!==k&&t-(g.last??g.since)>=1800&&r.practice[k].days>=3&&r.likes[k]>=r.likes[g.field]){
  log(w,r,'shifted',k,{from:g.field});inc(stats,'shifted');r.goal=aspiration(k,t);
 }
 const target=r.goal;
 if(target.field!==k||target.phase!=='practice')return;
 target.last=t;target.days++;
 if(target.days===3){target.phase='share';log(w,r,'mastered',k);inc(stats,'mastered')}
 else log(w,r,'practice',k);
}
function lesson(w,id,to,k){
 const r=profile(w,id);if(!r||!profile(w,to)||id===to||!fields.includes(k))return;
 const stats=w.life.characters.stats,g=r.goal;
 inc(stats,'taught');inc(r,'taught');
 if(g.field!==k||g.phase!=='share'||g.last>=w.tick){log(w,r,'taught',k,{to});return}
 log(w,r,'shared',k,{to});inc(stats,'shared');inc(r,'shared');
 const score=f=>r.likes[f]-(r.value==='discovery'?Math.min(30,(r.practice[f]?.days||0)*5):0);
 const next=fields.filter(f=>f!==k).sort((x,y)=>score(y)-score(x))[0];
 r.goal=aspiration(next,w.tick);
}
function age(w,id){
 const a=w.life.population?.members?.find(c=>c.id===id);
 if(!a)return 'founder';
 const t=w.tick-a.born;
 return t<360?'child':t<2400?'young':t>=6000?'elder':'adult';
}
function interest(w,id,skill){
 const r=profile(w,id);if(!r||!fields.includes(skill))return 0;
 return (r.likes[skill]-45)*.06+(r.goal.field===skill?2:0);
}
function audience(w,teacher,id,skill,experience){
 const r=profile(w,teacher);if(!r||!profile(w,id))return 0;
 const mentoring=r.goal.field===skill&&r.goal.phase==='share';
 const novice=(r.value==='kinship'||mentoring||age(w,teacher)==='elder')?3/(1+experience):0;
 return novice+interest(w,id,skill)*.55;
}
function exploration(w,id,base){
 const r=profile(w,id);if(!r)return base;
 return bounded(base+(r.risk-50)*.008+(r.value==='discovery'?.14:0)-concern(r,'crafting',w.tick)*.22,0,1);
}
function detour(w,id,extra,road){
 const r=profile(w,id);if(!r)return 0;
 return bounded(extra/(road+50),0,1)*((r.risk-50)*.005-concern(r,'hauling',w.tick)*.12);
}

// Compare only feasible plans, at the instant one is actually started.
// The stored alternative uses exactly the same needs, opportunities and skills.
const bold=['pioneer','explorer','workshop','engineer','regional','trader','researcher'];
const social=['keeper','regional','trader','provider'];
const care=['supplies','provider','cook','orchard','gardener','baker'];
function bias(w,id,k){
 const r=profile(w,id),g=root.GenesisLifePlans.goals[k],f=g.role,newTask=!r.practice[f];
 const stage=age(w,id),risk=bold.includes(k)?1:-.4;
 const mentoring=r.goal.phase==='share';
 const value=r.value==='discovery'?(bold.includes(k)&&newTask?3:0):
   r.value==='care'?(care.includes(k)?3:0):
   r.value==='kinship'?(social.includes(k)?3:0):
   !newTask?2.5:0;
 return {
  interest:(r.likes[f]-45)*.065,
  value,
  ambition:r.goal.field===f?(mentoring?3.5:5):0,
  risk:(r.risk-50)*.082*risk,
  age:stage==='young'&&newTask?1.7:stage==='elder'?(social.includes(k)?2.7:!newTask?1.5:0):0,
  fear:-concern(r,f,w.tick)*3.4
 };
}
function choose(w,id,ranked){
 const base=ranked[0]?.k,r=profile(w,id);
 if(!r||!base)return base;
 const options=ranked.map(({k,score})=>{
  const b=bias(w,id,k);
  return {k,b,score:score+.5*Object.values(b).reduce((a,n)=>a+n,0)};
 });
 const old=options[0];
 options.sort((a,b)=>b.score-a.score||a.k.localeCompare(b.k));
 const {k:plan,b}=options[0],diff=m=>b[m]-(plan===base?0:old.b[m]);
 const motive=motives.slice().sort((x,y)=>diff(y)-diff(x))[0];
 push(r.choices,{tick:w.tick,plan,base,motive},6);
 const stats=w.life.characters.stats;
 inc(stats,'decisions');if(plan!==base)inc(stats,'changed');
 return plan;
}
function result(w,id,pl,kind,reason){
 if(!profile(w,id))return;
 const k=root.GenesisLifePlans.goals[pl.kind].role;
 if(kind==='complete')outcome(w,id,k,true);
 if((kind==='abandon'||kind==='retry')&&pl.handledTicks>0&&
   (reason==='no-progress'||reason==='timeout')&&!pl.blocked)outcome(w,id,k,false);
}
root.GenesisCharacter={restore,sync,age,concern,practice,lesson,interest,audience,
 exploration,detour,choose,bias,result,outcome,fields,values};
})(globalThis);
