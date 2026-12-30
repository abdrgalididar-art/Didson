// Encounters use the live scarcity, personal history and neighbours on the meadow.
// No orders or random outcome table. The UI only reads these bounded records.
(function(root){
'use strict';
const lives=w=>w.life?.origin||w.life?.community;
const state=w=>w.life?.conflict;
const actor=(w,id)=>id==='A'?w:id==='B'?w.peer:w.life.population.members.find(c=>c.id===id&&c.health>0);
const ids=w=>['A','B',...w.life.population.members.filter(c=>c.health>0&&w.tick-c.born>=360).map(c=>c.id)];
const key=(a,b)=>[a,b].sort().join('.');
const group=(w,a)=>lives(w)?.groups.find(g=>g.members.includes(a));
const together=(w,a,b)=>!!group(w,a)?.members.includes(b);
const dist=(a,b)=>a&&b?Math.hypot(a.x-b.x,a.y-b.y):Infinity;
const need=a=>Math.max(a.thirst,a.hunger,a.fatigue);
const clamp=(n,l,h)=>Math.max(l,Math.min(n,h));
const identifier=x=>typeof x==='string'&&/^(?:A|B|C[1-9][0-9]{0,5})$/.test(x);
const uid=x=>Number.isSafeInteger(x)&&x>0&&x<=1000000000;
const valid=(n,t)=>Number.isSafeInteger(n)&&n>=0&&n<=t;
const resource=(o,k)=>k==='food'?[0,20,21,22].includes(o.i):[1,23].includes(o.i);
const wood=o=>[8,25,42,44].includes(o.i)&&uid(o.uid);
const place=(w,k)=>k==='food'?w.life.grove:w.life.spring;
const meter=k=>k==='food'?'hunger':'thirst';
const pair=(w,a,b)=>lives(w).pairs[key(a,b)];
const recordNow=new WeakMap();
const phases=['notice','offer','arm','face','duel','back'];
const outcomes=['equip','share','yield','truce','alliance','withdraw','quarrel','victory','capture','release','escape','join','calm','interrupted'];
const reasons=['last','empty','memory','aid','respect','care','fear','anger','support','practice','tired','resolve','separate','help','mercy','timeout','choice','supply','busy'];
function mutual(w,a,b){
 if(key(a,b)==='A.B')return Math.min(w.trust,w.peer.trust);
 const links=w.life.population.social?.relations;
 return Math.min(links?.[a+'.'+b]?.trust||0,links?.[b+'.'+a]?.trust||0);
}
function change(w,a,b,amount,field){
 const ab=key(a,b)==='A.B',relations=w.life.population.social?.relations;
 for(const [x,y] of [[a,b],[b,a]]){
  const c=actor(w,x);
  if(ab)c.trust=clamp(c.trust+amount,-100,100);
  if(relations&&!ab){
   const r=relations[x+'.'+y]??={trust:0,conflicts:0,help:0,lessons:0};
   r.trust=clamp(r.trust+amount,-100,100);
   if(field)r[field]=Math.min(1000000,r[field]+1);
  }
  if(x==='A'||x==='B'){
   root.affect(c,amount<0?'frustration':'pleasure',Math.min(12,Math.abs(amount)));
   if(ab&&field==='conflicts')c.relationship.conflicts++;
   root.rememberEpisode(c,w.tick,'social',amount<0?'Ссора с '+y:'Удалось договориться с '+y);
  }
 }
}
function held(w,id){return state(w)?.hold?.guest===id}
function apart(w,id){
 const v=state(w);
 return !!v&&(held(w,id)||!!v.rest[id]&&v.rest[id]>w.tick);
}
function avoids(w,a,b){
 const v=state(w);if(!v)return false;
 if(held(w,a)||held(w,b))return true;
 const m=v.memory[key(a,b)];
 return !!m&&(m.until>w.tick||!!m.freed);
}
function busy(w,id){
 const v=w.life;
 if(root.GenesisPacts?.active(w,id)||root.GenesisKitchen?.isMember(w,id))return true;
 if(id==='A'||id==='B')return !!(w.aid.active||w.norms.active||w.town.active||w.speech.journey||v.haul[id]);
 const p=v.population;
 return !!(p.regional?.routes[id]||p.territories?.jobs[id]||p.exchange?.jobs[id]||
    [p.exchange?.offer?.a,p.exchange?.offer?.b].includes(id));
}
function active(w,id){
 const j=state(w)?.job;
 return !!j&&(id===j.a||id===j.b);
}
function reserved(w,o){
 const j=state(w)?.job;
 return !!(o&&j&&((j.food&&o.foodUid===j.food)||(j.wood&&o.uid===j.wood)));
}
function item(w,j){return j.food?w.objects.find(o=>o.foodUid===j.food&&resource(o,j.k)):null}
function material(w,j){return j.wood?w.objects.find(o=>o.uid===j.wood&&wood(o)):null}
function canKeep(w,j){
 const o=item(w,j),v=w.life;
 if(j.food&&(!o||root.GenesisKitchen?.reserved(w,o)||root.aidResource(w)===o||Object.values(v.foodSystem.jobs).some(t=>t.ids?.includes(j.food)||t.water===j.food)))return false;
 if(j.wood&&(!material(w,j)||root.lifeReserved(w,false,true).has(j.wood)))return false;
 return true;
}
function makeLog(w,j,kind,why,extras={}){
 const v=state(w),e={tick:w.tick,kind,a:j.a,b:j.b,k:j.k,cause:j.cause,why,...extras};
 v.history.unshift(e);v.history.length=Math.min(30,v.history.length);
 v.stats[kind]=Math.min(1000000,(v.stats[kind]||0)+1);
 return e;
}
function phase(w,j,name){j.phase=name;j.since=w.tick}
function restore(w,old){
 const v={job:null,hold:null,next:0,history:[],stats:{},memory:{},rest:{},experience:{}};
 const s=lives(w);
 if(!old||s?.joined==null)return v;
 const live=ids(w),at=t=>valid(t,w.tick)&&t>=s.joined;
 const duo=e=>e&&identifier(e.a)&&identifier(e.b)&&e.a!==e.b&&['food','water'].includes(e.k)&&['last','empty','memory'].includes(e.cause);
 const present=e=>duo(e)&&live.includes(e.a)&&live.includes(e.b);
 const future=(n,max)=>valid(n,w.tick+max)&&n>w.tick;
 if(future(old.next,300))v.next=old.next;
 for(const id of live){
  if(future(old.rest?.[id],240))v.rest[id]=old.rest[id];
  if(valid(old.experience?.[id],16)&&old.experience[id])v.experience[id]=old.experience[id];
 }
 for(const kind of [...outcomes,'spear'])if(valid(old.stats?.[kind],1000000)&&old.stats[kind])v.stats[kind]=old.stats[kind];
 for(const e of (Array.isArray(old.history)?old.history:[]).slice(0,30)){
  if(!duo(e)||!at(e.tick)||![...outcomes,'spear'].includes(e.kind)||!reasons.includes(e.why)||v.history.some(h=>h.tick===e.tick&&h.kind===e.kind))continue;
  const x={tick:e.tick,kind:e.kind,a:e.a,b:e.b,k:e.k,cause:e.cause,why:e.why};
  if([e.a,e.b].includes(e.winner))x.winner=e.winner;
  if([e.a,e.b].includes(e.guest))x.guest=e.guest;
  if(valid(e.backers,6))x.backers=e.backers;
  if(e.armed===true)x.armed=true;
  v.history.push(x);
 }
 v.history.sort((a,b)=>b.tick-a.tick);
 for(const [ab,m] of Object.entries(old.memory||{}).slice(0,28)){
  const [a,b]=ab.split('.');
  if(a===b||!live.includes(a)||!live.includes(b)||ab!==key(a,b)||!at(m?.seen)||
    !valid(m.until,m.seen+480)||!valid(m.next,m.seen+900)||!valid(m.tension,4))continue;
  const row={seen:m.seen,until:m.until,next:m.next,tension:m.tension};
  if([a,b].includes(m.freed)&&valid(m.deeds,3000000)){
   row.freed=m.freed;row.deeds=m.deeds;row.k=m.k==='water'?'water':'food';
  }
  if(['water','food'].includes(m.k))row.k=m.k;
  if(at(m.allied)&&m.allied<=m.seen)row.allied=m.allied;
  v.memory[ab]=row;
 }
 const h=old.hold;
 if(present(h)&&at(h.start)&&w.tick-h.start<90&&[h.a,h.b].includes(h.guest)&&
  v.history.some(x=>x.kind==='capture'&&x.tick===h.start&&x.guest===h.guest&&x.a===h.a&&x.b===h.b&&x.winner===(h.guest===h.a?h.b:h.a)&&x.armed)&&
  !v.history.some(x=>['release','escape'].includes(x.kind)&&x.tick>=h.start)){
  v.hold={a:h.a,b:h.b,k:h.k,cause:h.cause,guest:h.guest,start:h.start};
 }
 const j=old.job;
 if(!v.hold&&present(j)&&phases.includes(j.phase)&&!busy(w,j.a)&&!busy(w,j.b)&&
   (j.cause==='last'||j.food===null)&&(j.phase!=='offer'||j.cause!=='memory')&&
   (!j.armed||['face','duel','back'].includes(j.phase))&&at(j.start)&&at(j.since)&&j.since>=j.start&&w.tick-j.start<100&&
   (j.food===null||uid(j.food))&&(j.wood===null||uid(j.wood))&&
   (j.phase==='arm')===!!j.wood&&(!['face','duel'].includes(j.phase)||j.armed===true)&&
   (!j.armed||v.history.some(e=>['spear','equip'].includes(e.kind)&&e.tick>=j.start&&e.a===j.a&&e.b===j.b))&&canKeep(w,j)){
  v.job={a:j.a,b:j.b,k:j.k,cause:j.cause,phase:j.phase,start:j.start,since:j.since,food:j.food,wood:j.wood,armed:j.armed===true};
 }
 return v;
}
function reserveCount(w,k,x,y,except){
 const middle={x:(x.x+y.x)/2,y:(x.y+y.y)/2};
 const free=w.objects.filter(o=>o!==except&&resource(o,k)&&!root.GenesisFood.reserved(w,o)&&root.aidResource(w)!==o&&(!w.norms.active||root.normObject(w,w.norms.active)!==o)&&dist(middle,o)<=48);
 const src=place(w,k),near=dist(src,middle)<=52,home=dist(w.life.camp,middle)<=38;
 const stock=home?w.life.stock[k].length+(w.life.population.community?.stock[k]?.length||0):0;
 return {free,near,total:free.length+stock+(near?src.supply:0)};
}
function encounter(w,x,y,a,b){
 const r=pair(w,a,b),m=state(w).memory[key(a,b)];
 if(m?.next>w.tick||dist(x,y)>32||Math.max(need(x),need(y))>=71)return null;
 for(const k of ['food','water'].sort((one,two)=>Math.min(x[meter(two)],y[meter(two)])-Math.min(x[meter(one)],y[meter(one)]))){
  const min=Math.min(x[meter(k)],y[meter(k)]);
  if(min<32||Math.max(x[meter(k)],y[meter(k)])<38)continue;
  const {total,free,near}=reserveCount(w,k,x,y);
  if(total<=1&&(free.length||near))return {k,cause:total?'last':'empty',food:free[0]?.foodUid||null};
 }
 // Only one reconsideration of the original quarrel. A second quarrel
 // cannot keep the pair in an endless cycle without a new shortage.
 if(r?.lastConflict!=null&&mutual(w,a,b)<=0&&!m?.freed){
  const age=w.tick-r.lastConflict;
  if(m?.seen===r.lastConflict&&m.tension===1&&age>=180&&age<=720&&
     r.lastNear!==null&&r.lastNear>r.lastConflict&&r.dwell>=2&&r.dwell<=9)
   return {k:m.k||'food',cause:'memory',food:null};
  if((!m||r.lastConflict>m.seen)&&age<=420&&Math.max(x.hunger,y.hunger)>=38)
   return {k:'food',cause:'memory',food:null};
 }
 return null;
}
function anger(w,a,b){
 const x=actor(w,a),t=x.temperament||x.mind?.temperament||{},r=pair(w,a,b);
 const social=t.sociability??1,temper=t.risk??t.persistence??1;
 const old=state(w).memory[key(a,b)],recent=old&&w.tick-old.seen<1800?old.tension:0;
 const history=r?.lastConflict!=null&&w.tick-r.lastConflict<600 ? .24 : 0;
 return (temper-1)*1.05+(1-social)*.9+(1-x.traits.caution)*.76+
   (x.emotions?.frustration||0)*.011+Math.max(x.hunger,x.thirst)*.005+history+.18*recent-
   clamp(mutual(w,a,b),-30,40)*.012-Math.min(.28,(r?.help||0)*.09);
}
function support(w,id,opponent){
 const x=actor(w,id);
 return (group(w,id)?.members||[]).filter(c=>c!==id&&c!==opponent&&
   !group(w,opponent)?.members.includes(c)&&actor(w,c)&&!held(w,c)&&
   dist(x,actor(w,c))<=58&&need(actor(w,c))<65&&mutual(w,id,c)>=0).length;
}
function power(w,id,other,armed){
 const x=actor(w,id),v=state(w);
 const skill=(v.experience[id]||0)+Math.min(3,Number(root.GenesisVocations?.score(w,w.life.population,id,'crafting'))||0);
 const backing=support(w,id,other);
 const solidarity=(group(w,id)?.members||[]).filter(y=>y!==id&&y!==other&&!held(w,y)&&actor(w,y)&&dist(actor(w,y),x)<=58)
  .reduce((n,y)=>n+clamp(mutual(w,id,y),0,30)/30,0);
 const strength=skill*1.7+(armed?3-clamp(mutual(w,id,other),0,12)*.14:0)+backing*4+solidarity*1.5-x.fatigue*.105-Math.max(x.hunger,x.thirst)*.023;
 return {strength,skill,backing};
}
function walk(a,b,away=false){
 if(!a||!b)return;
 const d=dist(a,b);
 if(!b||!away&&d<=6)return;
 let dx=d?(b.x-a.x)/d:1,dy=d?(b.y-a.y)/d:0;
 const n=(away?-1:1)*Math.min(a.id?.startsWith('C')?3.2:5,away?5:d);
 const nx=clamp(a.x+n*dx,15,345),ny=clamp(a.y+n*dy,15,265);
 if(away&&Math.hypot(a.x-nx,a.y-ny)<1){a.y=clamp(a.y+(a.y>140?-4:4),15,265);return}
 a.x=nx;a.y=ny;
}
const deeds=r=>r?r.help+r.lessons+r.exchange:0;
// Returning to a former captor takes a new act of cooperation after release.
function reunion(w,a,b){
 const m=state(w).memory[key(a,b)];
 if(!m?.freed||m.until>w.tick||mutual(w,a,b)<14||dist(actor(w,a),actor(w,b))>24)return false;
 const r=pair(w,a,b);
 if(deeds(r)<=m.deeds||r.encounters<2||r.contacts<12)return false;
 finish(w,{a,b,k:m.k,cause:'memory'},'join','choice');return true;
}
function before(w){
 const v=state(w),s=lives(w);
 if(!v||s?.joined==null||!w.life.foodSystem||!w.peer)return;
 if(w.tick>=v.next)v.next=0;
 const list=ids(w);
 for(const id of Object.keys(v.rest))if(!list.includes(id)||w.tick>=v.rest[id])delete v.rest[id];
 for(const id of Object.keys(v.experience))if(!list.includes(id))delete v.experience[id];
 for(const k of Object.keys(v.memory))if(k.split('.').some(id=>!list.includes(id)))delete v.memory[k];
 if(v.hold)return;
 if(v.job){
  const j=v.job,x=actor(w,j.a),y=actor(w,j.b);
  if(!x||!y||Math.max(need(x),need(y))>=74||w.tick-j.start>=100||!canKeep(w,j)||busy(w,j.a)||busy(w,j.b))finish(w,j,'interrupted','busy');
  return;
 }
 if(w.tick%3||v.next||w.tick-s.joined<105||w.life.meeting?.phase!=='done')return;
 const free=list.filter(id=>!busy(w,id)&&!apart(w,id));
 for(let i=0;i<free.length;i++)for(let l=i+1;l<free.length;l++){
  let a=free[i],b=free[l];
  if(reunion(w,a,b))return;
  const cause=encounter(w,actor(w,a),actor(w,b),a,b);
  if(!cause)continue;
  if(anger(w,b,a)>anger(w,a,b))[a,b]=[b,a];
  v.job={a,b,k:cause.k,cause:cause.cause,phase:'notice',start:w.tick,since:w.tick,food:cause.food,wood:null,armed:false};
  return;
 }
}
function action(w,x,id){
 const v=state(w);
 if(!v)return false;
 const j=v.job;
 if(j&&active(w,id)){
  const other=actor(w,id===j.a?j.b:j.a);
  if(!other||need(x)>=74)return false;
  if(j.phase==='arm'){
   if(id===j.a)walk(x,material(w,j));
   else if(j.cause!=='memory')walk(x,item(w,j)||place(w,j.k));
  }
  if(j.phase==='offer')walk(x,item(w,j)||place(w,j.k));
  if((j.phase==='face'||j.phase==='duel')&&dist(x,other)>12)walk(x,other);
  if(j.phase==='back'&&id===j.a)walk(x,other,true);
  return true;
 }
 const e=v.history[0];
 if(!j&&e&&w.tick-e.tick<=5&&(e.kind==='yield'||e.kind==='truce')&&id===e.a&&need(x)<65&&!busy(w,id)){
  const other=actor(w,e.b);
  if(other){walk(x,other,true);return true}
 }
 if(held(w,id)&&need(x)<57&&!busy(w,id)){
  const guard=actor(w,v.hold.a===id?v.hold.b:v.hold.a);
  if(guard&&dist(x,guard)>21)walk(x,guard);
  return true;
 }
 return false;
}
function finish(w,j,kind,why,extras={}){
 const v=state(w),a=j.a,b=j.b;
 const old=v.memory[key(a,b)],hostile=['quarrel','victory','capture'].includes(kind);
 const friendly=['share','yield','alliance','truce','join'].includes(kind);
 const e=makeLog(w,j,kind,why,{...extras,...(j.armed?{armed:true}:{})});
 const m=v.memory[key(a,b)]={seen:w.tick,until:hostile?w.tick+(kind==='quarrel'?165:420):0,next:w.tick+(kind==='quarrel'?180:hostile?480:660),
   tension:clamp((old?.tension||0)+(hostile?1:friendly?-1:0),0,4)};
 if(hostile)m.k=j.k;
 if(kind==='alliance'||kind==='join')m.allied=w.tick;
 if(old?.freed&&kind!=='join'){m.freed=old.freed;m.deeds=old.deeds;m.k=old.k}
 if(kind==='yield'||kind==='truce'||kind==='withdraw')walk(actor(w,a),actor(w,b),true);
 if(hostile||friendly){
  change(w,a,b,hostile?(kind==='quarrel'?-7:-22):kind==='share'?9:5,hostile?'conflicts':kind==='share'?'help':null);
  recordNow.set(w,e);
  if(key(a,b)==='A.B')w.socialAt=w.tick;
 }
 v.job=null;v.next=w.tick+(kind==='interrupted'?54:174);
}
function release(w,h,escape,why){
 const v=state(w),m=v.memory[key(h.a,h.b)];
 if(m){m.freed=h.guest;m.k=h.k;m.deeds=deeds(pair(w,h.a,h.b));m.until=w.tick+210;m.next=w.tick+230;m.seen=w.tick}
 v.rest[h.guest]=w.tick+(escape?105:60);
 makeLog(w,h,escape?'escape':'release',why,{guest:h.guest});v.hold=null;
}
function custody(w,h){
 const guest=actor(w,h.guest),captor=actor(w,h.a===h.guest?h.b:h.a),age=w.tick-h.start;
 if(!guest||!captor){release(w,h,false,'separate');return}
 if(age>=90||need(guest)>=76||need(captor)>=76){release(w,h,false,age>=90?'timeout':'mercy');return}
 const allies=ids(w).some(id=>id!==h.a&&id!==h.b&&dist(guest,actor(w,id))<=26&&mutual(w,id,h.guest)>=12);
 if(age>=9&&(dist(guest,captor)>44||allies||guest.fatigue+25<captor.fatigue)){
  walk(guest,captor,true);release(w,h,true,allies?'help':'separate');
 }else if(age>=27&&(mutual(w,h.a,h.b)>=0||captor.thirst>=58||captor.hunger>=58))release(w,h,false,'mercy');
}
function duel(w,j){
 const v=state(w),left=power(w,j.a,j.b,true),right=power(w,j.b,j.a,false);
 const attack=left.strength>right.strength,winner=attack?j.a:j.b,loser=attack?j.b:j.a;
 const x=actor(w,winner),y=actor(w,loser),strong=attack?left:right,weak=attack?right:left;
 const why=strong.backing>weak.backing?'support':strong.skill>weak.skill?'practice':x.fatigue<y.fatigue?'tired':'resolve';
 const capture=strong.strength-weak.strength>2&&need(x)<66&&need(y)<66&&
  (anger(w,winner,loser)>.72||strong.backing>weak.backing);
 for(const id of [winner,loser])v.experience[id]=Math.min(16,(v.experience[id]||0)+1);
 x.fatigue=Math.min(100,x.fatigue+5);y.fatigue=Math.min(100,y.fatigue+11);
 if(capture)v.hold={a:j.a,b:j.b,k:j.k,cause:j.cause,guest:loser,start:w.tick};
 else{v.rest[loser]=w.tick+85;walk(y,x,true)}
 finish(w,j,capture?'capture':'victory',why,{winner,guest:loser,backers:strong.backing});
}
function split(w,j){
 const x=actor(w,j.a),y=actor(w,j.b),o=item(w,j),p=o||place(w,j.k);
 if(dist(x,p)>7||dist(y,p)>7)return false;
 const k=meter(j.k);
 if(o){
  if(!canKeep(w,j))return false;
  root.GenesisProvenance?.transfer(w,o,j.a,'resident');
  root.GenesisProvenance?.consume(w,o,j.b,j.k);w.objects.splice(w.objects.indexOf(o),1);
 }else{
  if(!p.supply)return false;
  const before=p.supply;p.supply--;
  root.GenesisGovernance?.recordAllocation(w,w.life.population,x,j.a,j.k,'direct',before,p.supply);
 }
 const half=o?.foodPrepared==='pie'?47.5:32.5;
 x[k]=Math.max(0,x[k]-half);y[k]=Math.max(0,y[k]-half);
 finish(w,j,'share',pair(w,j.a,j.b)?.help?'aid':'care');return true;
}
// Even on the trip to fetch wood, recheck supplies at the point of contention.
function replenished(w,j,x,y){
 const portion=item(w,j),spot=portion||(j.cause!=='memory'?place(w,j.k):null);
 const n=reserveCount(w,j.k,spot||x,spot||y,portion);
 return n.total+(portion?1:0)>=2;
}
function settle(w,j,x,y){
 const v=state(w),m=v.memory[key(j.a,j.b)],trust=mutual(w,j.a,j.b),r=pair(w,j.a,j.b);
 const hostile=anger(w,j.a,j.b);
 const p=item(w,j)||place(w,j.k),canShare=!!item(w,j)||dist(x,p)<64&&dist(y,p)<64&&p.supply===1;
 if((!m?.freed||m.until<=w.tick&&deeds(r)>m.deeds)&&!together(w,j.a,j.b)&&trust>=14&&(r?.help||r?.lessons)&&r.contacts>=12&&r.encounters>=2&&dist(x,y)<=24){
   finish(w,j,m?.freed?'join':'alliance',m?.freed?'choice':'aid');return;
 }
 if(j.cause!=='memory'&&reserveCount(w,j.k,x,y,item(w,j)).total+(j.food?1:0)>=2){finish(w,j,'calm','supply');return}
 if(j.cause!=='memory'&&canShare&&(trust>=8||hostile<.33||!!r?.help&&hostile<.65)){phase(w,j,'offer');return}
 if(hostile>.54&&trust<13&&x.fatigue<61){
  const taken=root.meadowOwners(w);
  const stick=w.objects.filter(o=>wood(o)&&!taken.has(o)&&dist(x,o)<=178).sort((o,q)=>Number(q.special==='spear')-Number(o.special==='spear')||dist(x,o)-dist(x,q))[0];
  if(stick){j.wood=stick.uid;phase(w,j,'arm');return}
  finish(w,j,'quarrel','anger');return;
 }
 if(hostile>.5&&trust<7){finish(w,j,'quarrel','anger');return}
 if(x.traits.caution>1.16||x.fatigue>=56||trust<0){phase(w,j,'back');return}
 if(trust>3||together(w,j.a,j.b)&&x[meter(j.k)]>=y[meter(j.k)])finish(w,j,'truce',r?.help?'aid':'respect');
 else finish(w,j,'yield','care');
}
function after(w){
 resolve(w);
 const v=state(w),p=w.life?.population;
 if(!v||p?.history?.[0]?.tick!==w.tick)return;
 for(const e of p.history){
  if(e.tick!==w.tick)break;
  if(e.kind!=='death')continue;
  delete v.rest[e.id];delete v.experience[e.id];
  for(const k of Object.keys(v.memory))if(k.split('.').includes(e.id))delete v.memory[k];
 }
}
function resolve(w){
 const v=state(w);if(!v)return;
 if(v.hold){custody(w,v.hold);return}
 const j=v.job;
 if(!j)return;
 const x=actor(w,j.a),y=actor(w,j.b),elapsed=w.tick-j.since;
 if(!x||!y||need(x)>=74||need(y)>=74||!canKeep(w,j)){finish(w,j,'interrupted','busy');return}
 if(j.phase==='notice'&&elapsed>=4)settle(w,j,x,y);
 else if(j.phase==='offer'){
  if(!split(w,j)&&(!item(w,j)&&place(w,j.k).supply===0||elapsed>=30))finish(w,j,'truce','respect');
 }else if(j.phase==='arm'){
  const o=material(w,j);
  if(!o||!canKeep(w,j)){finish(w,j,'interrupted','busy');return}
  if(j.cause!=='memory'&&replenished(w,j,x,y)){finish(w,j,'calm','supply');return}
  if(dist(x,o)<=6&&elapsed>=4){
   root.GenesisProvenance?.consume(w,o,j.a,'material');w.objects.splice(w.objects.indexOf(o),1);
   j.wood=null;j.armed=true;phase(w,j,'face');makeLog(w,j,o.special==='spear'?'equip':'spear','anger',{armed:true});
  }
 }else if(j.phase==='face'&&dist(x,y)<=14&&elapsed>=3){
  const restocked=j.cause!=='memory'&&replenished(w,j,x,y);
  if(restocked||mutual(w,j.a,j.b)>=12)finish(w,j,'calm',restocked?'supply':'respect');
  else if(anger(w,j.a,j.b)<.5||x.fatigue>=64){phase(w,j,'back')}
  else phase(w,j,'duel');
 }else if(j.phase==='duel'&&elapsed>=5&&dist(x,y)<=14&&j.armed)duel(w,j);
 else if(j.phase==='back'&&elapsed>=4)finish(w,j,'withdraw',x.fatigue>=56?'tired':'fear');
}
root.GenesisConflict={before,after,action,restore,held,apart,avoids,active,reserved,
 receipt:w=>recordNow.get(w)?.tick===w.tick?recordNow.get(w):null};
})(globalThis);
