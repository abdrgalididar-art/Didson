// A forward model trained from completed trips and separate rollouts. No labels for the best choice,
// no hard-coded association from a destination to a reward or desired output.
(function(g){
'use strict';
const N=10,H=18,K=5,A=H*(N+1),L=A+(H+1)*K;
const list=(n,f=()=>0)=>Array.from({length:n},(_,i)=>f(i)),clamp=(x,l=0,r=1)=>Math.max(l,Math.min(r,x));
const round=x=>Math.round(x*1e6)/1e6, good=Number.isFinite, nat=x=>Number.isSafeInteger(x)&&x>=0;
function rng(b){b.r=(Math.imul(b.r,1664525)+1013904223)>>>0;return b.r/4294967296}
function prior(){
 const b={r:73689};
 return list(L,i=>i<A?round((rng(b)-.5)*1.1):0)
}
const start=prior();
const sims=new WeakMap(),options={live:true,shared:true,practice:true};
function simulate(w){const r={};sims.set(w,r);return r}
function network(seed){return {r:seed>>>0,v:start.slice(),replay:[],samples:0,updates:0,err:0}}
function forward(v,x,h=[]){
 for(let i=0;i<H;i++){
  const j=(N+1)*i;let z=v[j+N];
  for(let k=0;k<N;k++)z+=v[j+k]*x[k];
  h[i]=Math.tanh(z)
 }
 return list(K,k=>{
  const j=A+(H+1)*k;let f=v[j+H];
  for(let i=0;i<H;i++)f+=v[j+i]*h[i];
  return f
 })
}
function descent(b,s){
 const v=b.v,h=[],y=forward(v,s.x,h),adj=list(H),eta=.031;
 for(let k=0;k<K;k++){
  const bias=A+k*(H+1),d=eta*clamp(s.y[k]-y[k],-.96,.96);
  for(let i=0;i<H;i++){
   adj[i]+=d*v[bias+i];v[bias+i]=clamp(v[bias+i]+d*h[i],-3,3)
  }
  v[bias+H]=clamp(v[bias+H]+d,-3,3)
 }
 for(let i=0;i<H;i++){
  const off=i*(N+1),a=adj[i]*(1-h[i]*h[i]);
  for(let j=0;j<=N;j++)v[off+j]=clamp(v[off+j]+a*(j===N?1:s.x[j]),-3,3)
 }
 b.updates++;
 return y.reduce((a,q,k)=>a+Math.abs(q-s.y[k]),0)/K
}
function train(b,x,y,cap,passes,hold){
 const before=forward(b.v,x);
 const error=before.reduce((v,u,i)=>v+Math.abs(u-y[i]),0)/K;
 b.err+=error;b.samples++;
 const experience={x,y,loss:round(error)};
 b.replay.push(experience);
 if(b.replay.length>cap)b.replay.shift();
 for(let i=0;i<passes;i++){
  const pick=()=>b.replay[Math.floor(rng(b)*b.replay.length)];
  // Revisit surprising mistakes as well as older skills.
  let r=i%4===0?experience:pick();
  if(i%4===2){const a=pick();if(a.loss>r.loss)r=a}
  if(!hold)r.loss=round(descent(b,r));
 }
 if(!hold)for(let i=0;i<b.v.length;i++)b.v[i]=round(b.v[i])
}
const resources=['еда','вода','сырьё'],spots=['за едой','за водой','за сырьём'];
function enable(w,seed=w.seed){
 if(w.v!==600||!w.ego?.on||!w.ego.learn||w.ended)return;
 if(!w.agency)w.agency={format:1,climate:seed>>>0,net:network(seed^16403),probes:0,paired:0,auditAt:0,comparison:null,turned:0,lessonsChanged:0,lastLesson:null,counts:list(24),mistakes:list(24),lastTry:null,nextProbe:0,closed:0,contrast:0,personal:0,
   reasons:[],delivered:[0,0,0],lost:[0,0,0],goals:[0,0,0],waste:0,totalCost:0,attempts:0};
 return w.agency
}
function resident(w,a){
 const b=w.agency;
 if(!a.practice){
  let v=b.climate;
  for(const q of a.id)v=(Math.imul(v,31)+q.charCodeAt(0))>>>0;
  a.practice={own:network(v^7459),r:v>>>0,times:list(24),uncertainty:list(24),last:[],step:0,changed:0,task:null}
 }
 return a.practice
}
// Weather is exogenous. Identical days in twin worlds have the same weather.
// The model sees the weather, but never the loss calculation or the world seed.
function weather(w,h){
 let v=w.agency.climate+Math.imul(h.i+1,2099)+Math.imul(Math.floor(w.day/3),0x90f94115);
 v=Math.imul(v^(v>>>16),0x7feb352d);v=Math.imul(v^(v>>>15),0x846ca68b);
 return (v^(v>>>16))>>>31
}
function state(w,h,n,stocks){
 // Utility measures shortages at home, independent of which action will fix them.
 const desired=[2*n+3,2*n+3,Math.min(n+4,9)];
 const values=desired.map((goal,k)=>{
  const lack=Math.max(0,goal-stocks[k])/goal;
  return round((k===2?.55:1)*(lack+1.3*lack* lack)+(k<2&&stocks[k]<n?1:0))
 });
 return {desired,values}
}
function feat(site,units,slow,rain,capacity,natural){
 return [site===0?1:0,site===1?1:0,site===2?1:0,slow?1:-1,units?1:-1,rain?1:-1,
   (slow?1:-1)*(rain?1:-1),(units?1:-1)*(rain?1:-1),round(clamp((capacity-3)/5)),round(clamp(natural/4)-1)]
}
function actions(w,h,a,local,gear){
 const rain=weather(w,h),items=[];
 for(let i=0;i<3;i++){
  if(h.bin[i].length>=h.limit||h.wild[i]===0)continue;
  const {t,power}=gear[i];
  for(const large of [0,1])for(const slow of [0,1]){
   const id=i*4+large*2+slow,rid=id+rain*12;
   const x=feat(i,large,slow,rain,power,h.wild[i]);
   const visits=local.times[rid],surprise=local.uncertainty[rid];
   const noise=(rng(local)-.5)*.013;
   const bonus=(.29+surprise*.83)/Math.sqrt(1+visits)+noise;
   items.push({i,large,slow,rain,x,id,rid,bonus,tool:t?.n||0})
  }
 }
 return items
}
function predict(global,personal,x,mix){
 const q=forward(global,x),p=forward(personal,x);
 return p.map((a,k)=>round(clamp(mix*a+(1-mix)*q[k],0,1.6)))
}
function rank(choice,b,net,v,initial=0,mix=.58){
 let best=null;

 for(const a of choice){
  const y=predict(initial===1?start:b.net.v,initial?start:net.v,a.x,mix);
  const gain=v.map((weight,k)=>weight*y[k]);
  const score=round(gain.reduce((n,z)=>n+z,0)*3.2-y[3]*.52-y[4]*.31+a.bonus);
  if(!best||score>best.score)best={...a,y,score}
 }
 return best
}
// An experiment is chosen by gaps in prior experience and disagreement, not its true outcome.
function trial(l,b,pool,exclude,v){
 let best=null;
 for(const action of pool){
  if(exclude.has(action.id))continue;
  const q=forward(b.net.v,action.x),p=forward(l.own.v,action.x);
  const count=b.counts[action.rid],area=pool.filter(x=>x.i===action.i).reduce((s,x)=>s+b.counts[x.rid],0);
  const doubt=q.reduce((s,t,i)=>s+Math.abs(t-p[i])*(i<3?.4+v[i]:.15),0);
  const loss=b.mistakes[action.rid];
  const score=1.4/(1+area)+1/Math.sqrt(1+count)+.7*loss+.4*doubt+action.bonus*.36+
    .35*q.slice(0,3).reduce((s,x,k)=>s+v[k]*clamp(x),0);
  if(!best||score>best.score)best={action,score,cause:area===0?'place':!count?'method':loss>.20?'error':'doubt'}
 }
 return best
}
function learn(l,b,x,y,sim){
 train(l.own,x,y,32,sim?7:12,!options.live);
 train(b.net,x,y,80,sim?6:8,!options.shared)
}
function decide(w,a,h,stocks,n,gear,test){
 const b=w.agency,l=resident(w,a),conditions=state(w,h,n,stocks);
 const peak=Math.max(...conditions.values);
 if(peak<=0)return null;
 const pool=actions(w,h,a,l,gear);if(!pool.length)return null;
 const v=conditions.values,main=v.indexOf(peak);
 const before=rank(pool,b,l.own,v),neutral=rank(pool,b,l.own,v,1);
 const experiments=[];
 if(options.practice&&w.tick>=b.nextProbe){
  const max=b.probes<7?3:b.probes<20?2:1,skip=new Set();
  for(let i=0;i<max;i++){
   const t=trial(l,b,pool,skip,v);if(!t||t.score<.64)break;
   const x=t.action;skip.add(x.id);
   const sim=test({...x,when:w.tick,goal:main,stock:stocks[main],cost:0,packed:0,depart:0,spill:0});
   // Only the weights change the score within this choice. Bonuses and all options stay fixed.
   if(!sim)continue;
   learn(l,b,x.x,sim.y,true);
   b.probes++;b.counts[x.rid]++;
   experiments.push({id:x.id,packed:sim.packed,kept:sim.kept,cause:t.cause});
  }
  b.nextProbe=w.tick+(b.probes<30?60:120)
 }
 const z=rank(pool,b,l.own,v),group=rank(pool,b,l.own,v,2);
 if(experiments.length){
  const snap={by:a.id,when:w.tick,rain:z.rain,need:main,before:before.id,after:z.id,tests:experiments};
  if(before.id!==z.id){b.turned++;b.lastTry=snap}
  l.hypothesis=snap
 }
 const diff=z.id!==neutral.id;
 b.attempts++;b.goals[main]++;
 if(diff){b.contrast++;l.changed++}
 if(z.id!==group.id)b.personal++;
 const last=l.last.find(t=>t.site===z.i&&t.rain===z.rain);
 const plan={...z,goal:main,prior:neutral.id,group:group.id,pre:before.id,sims:experiments.length,priorVisit:last?last.id:-1,old:last?.kept??0,
  when:w.tick,stock:stocks[main],cost:0,packed:0,spill:0,depart:0,
  replayDecision:{v,choices:pool.map(({id,x,bonus})=>({id,x,bonus}))}};
 // Replay two alternatives *without* updating either model or the live world.
 // This measures the specific effect of these rehearsals, not a hypothetical new game.
 if(experiments.length&&z.id!==before.id&&w.tick>=b.auditAt){
  const evaluate=q=>test({...q,when:w.tick,goal:main,stock:stocks[main],cost:0,packed:0,depart:0,spill:0});
  const baseline=evaluate(before),next=evaluate(z);
  if(baseline&&next){
   plan.control={before:before.id,after:z.id,need:main,was:baseline.kept,now:next.kept};
   b.auditAt=w.tick+120
  }
 }
 l.step++;l.task={goal:main,id:z.id,rain:z.rain,changed:diff,when:w.tick};
 return plan
}
function depart(w,a,j){
 const p=j.fieldtrip;p.packed=j.load.length;p.depart=w.tick;
 if(p.slow)j.end+=Math.ceil((j.end-j.begin)*.52);
 if(p.large)j.end+=2;
}
function load(power,p){return p.large?power:Math.max(1,Math.ceil(power*.59))}
function leg(w,a,j,cost){
 const p=j.fieldtrip;
 if(!p)return cost;
 if(j.returning){
  // Losses tax the real cargo in transit. A wet slope makes rushing with a full load risky.
  const ground=[.62,.86,.74][p.i]+(((w.agency.climate>>>(p.i*4))&15)-7)/75;
  const strain=ground*(p.rain?1.73:.69)*(p.slow?.43:1.08)*(p.large?1.32:.75);
  const waste=Math.min(j.load.length,Math.floor(Math.max(0,strain-.82)*p.packed*.72));
  p.spill=waste;
  if(waste){j.load.splice(j.load.length-waste,waste);w.spent+=waste;j.actual=j.load.length}
  cost=Math.round(cost*(p.large?1.19:.9)*(p.slow?.86:1.26))
 }
 p.cost+=cost;return cost
}
function settle(w,a,j){
 const p=j.fieldtrip,b=w.agency;
 const kept=j.load.length,elapsed=w.tick-p.when,y=[0,0,0,round(clamp(p.cost/230,0,1.5)),round(clamp(elapsed/60,0,1.5))];
 for(const unit of j.load)y[unit.k]=round(clamp(y[unit.k]+.25,0,1.5));
 if(sims.has(w)){Object.assign(sims.get(w),{y,packed:p.packed,kept});return}
 const l=resident(w,a);
 if(!w.ego?.on||!w.ego.learn){l.task=null;return}
 const surprise=round(y.reduce((q,e,i)=>q+Math.abs(p.y[i]-e),0)/K);
 l.uncertainty[p.rid]=round(l.uncertainty[p.rid]*.4+surprise*.6);l.times[p.rid]++;
 b.counts[p.rid]++;b.mistakes[p.rid]=round(.3*b.mistakes[p.rid]+.7*surprise);
 // The counterfactual is read-only. Hold time, bonuses, hunger, supply, weather
 // and every alternative from departure fixed. Only updated weights enter rank().
 const {choices,v}=p.replayDecision;
 const pre=rank(choices,b,l.own,v);
 const predicted=forward(l.own.v,p.x);
 learn(l,b,p.x,y,false);
 const post=rank(choices,b,l.own,v);
 const computed=forward(l.own.v,p.x);
 if(pre.id!==post.id){
  b.lessonsChanged++;
  b.lastLesson=l.lesson={by:a.id,when:p.when,at:w.tick,day:w.day,site:p.i,packed:p.packed,kept,observed:p.id,
   rain:p.rain,before:pre.id,after:post.id};
 }

 b.closed++;b.lost[p.i]+=p.spill;b.delivered[p.i]+=kept;b.totalCost+=p.cost;
 if(!kept)b.waste++;
 const r={id:p.id,site:p.i,goal:p.goal,rain:p.rain,when:p.when,at:w.tick,day:w.day,by:a.id,home:a.home,prior:p.prior,
  group:p.group,pre:p.pre,sims:p.sims,previous:p.priorVisit,old:p.old,redoBefore:pre.id,redoAfter:post.id,ownBefore:round(clamp(predicted[p.i],0,1.6)*4),ownAfter:round(clamp(computed[p.i],0,1.6)*4),
  packed:p.packed,lost:p.spill,kept,elapsed,expected:round(p.y[p.i]*4),error:surprise};
 if(p.control){
  const result={...p.control,by:a.id,when:p.when,at:w.tick,day:w.day,kept};
  l.comparison=result;b.comparison=result;b.paired++
 }
 l.task=null;l.last.unshift(r);if(l.last.length>12)l.last.pop();
 b.reasons.unshift(r);if(b.reasons.length>32)b.reasons.pop();
 j.msg=kept?'Принёс домой · '+resources[j.k]+' +'+kept:'Вернулся без груза';
 if(p.spill)j.msg+=' · потеряно '+p.spill
}
// Validate the new save fields even when a transfer catches a trip halfway.
function valid(w,check){
 const b=w.agency;
 const verify=ok=>check(ok,'Повреждена память EGO');
 const int=(x,k)=>nat(x)&&x<k, bit=x=>int(x,2), site=x=>int(x,3), action=x=>int(x,12);
 const arr=(v,n,p)=>Array.isArray(v)&&v.length===n&&v.every(q=>p(q));
 const bounded=(v,n,p)=>Array.isArray(v)&&v.length<=n&&v.every(q=>p(q));
 const between=(q,a=-3,z=3)=>good(q)&&q>=a&&q<=z;
 const score=v=>between(v,0,16);
 const feat=x=>arr(x,N,u=>between(u,-1,1)),out=y=>arr(y,K,u=>between(u,0,1.6));
 const net=(t,n)=>t&&nat(t.samples)&&nat(t.updates)&&good(t.err)&&t.err>=0&&int(t.r,4294967296)
   &&arr(t.v,L,x=>between(x))&&bounded(t.replay,n,r=>r&&feat(r.x)&&out(r.y)&&score(r.loss))
   &&t.replay.length===Math.min(n,t.samples);
 const result=r=>r&&typeof r.by==='string'&&nat(r.when)&&nat(r.at)&&nat(r.day)&&r.at<=w.tick&&r.when<=r.at&&bit(r.rain)
   &&site(r.site)&&nat(r.packed)&&nat(r.kept)&&r.packed>=r.kept;
 const record=r=>result(r)&&action(r.id)&&action(r.pre)&&action(r.prior)&&action(r.group)&&site(r.goal)
  &&r.site===Math.floor(r.id/4)&&r.packed===r.lost+r.kept&&action(r.redoBefore)&&action(r.redoAfter)&&score(r.ownBefore)
  &&score(r.ownAfter)&&score(r.expected)&&score(r.error);
 const observation=r=>!r||result(r)&&action(r.before)&&action(r.after)&&action(r.observed)&&r.before!==r.after;
 const pair=q=>q&&action(q.before)&&action(q.after)&&q.before!==q.after&&site(q.need)&&nat(q.was)&&nat(q.now);
 const compared=q=>q==null||pair(q)&&typeof q.by==='string'&&nat(q.day)&&q.day<=w.day&&nat(q.when)&&nat(q.at)&&q.when<=q.at&&q.at<=w.tick&&nat(q.kept);
 const experiment=r=>!r||typeof r.by==='string'&&nat(r.when)&&r.when<=w.tick&&bit(r.rain)&&action(r.before)&&action(r.after)
  &&site(r.need)&&bounded(r.tests,3,q=>action(q.id)&&nat(q.packed)&&nat(q.kept)&&q.kept<=q.packed&&['place','method','doubt','error'].includes(q.cause));
 verify(b&&b.format===1&&int(b.climate,4294967296)&&net(b.net,80)&&b.net.samples===b.probes+b.closed);
 verify(['probes','nextProbe','turned','attempts','lessonsChanged','closed','personal','contrast','waste','totalCost'].every(k=>nat(b[k]))
  &&nat(b.auditAt)&&nat(b.paired)&&b.paired<=b.closed&&compared(b.comparison)&&b.lessonsChanged<=b.closed&&b.closed<=b.attempts&&b.turned<=b.probes&&b.personal<=b.attempts&&b.contrast<=b.attempts);
 verify(arr(b.counts,24,nat)&&b.counts.reduce((a,v)=>a+v,0)===b.net.samples&&arr(b.mistakes,24,score)
  &&[b.lost,b.delivered,b.goals].every(t=>arr(t,3,nat))&&bounded(b.reasons,32,record)&&observation(b.lastLesson)&&experiment(b.lastTry));
 for(const a of w.people){
  const l=a.practice,j=a.work,p=j?.fieldtrip;
  if(l===undefined){verify(p===undefined);continue}
  verify(l&&typeof l==='object'&&a.id.length<=64);
  verify(net(l.own,32)&&int(l.r,4294967296)&&nat(l.step)&&nat(l.changed)&&arr(l.times,24,nat)&&arr(l.uncertainty,24,score)
    &&compared(l.comparison)&&bounded(l.last,12,record)&&observation(l.lesson)&&experiment(l.hypothesis));
  if(p===undefined)continue;
  verify(p&&typeof p==='object');
  verify(j.kind==='gather'&&site(j.k)&&j.k===p.i&&bit(p.slow)&&bit(p.large)&&bit(p.rain)&&site(p.goal)
   &&p.id===4*p.i+2*p.large+p.slow&&p.rid===p.id+12*p.rain&&nat(p.when)&&p.when<=w.tick&&nat(p.cost)&&nat(p.packed)
   &&(!p.control||pair(p.control)&&p.control.after===p.id&&p.control.before===p.pre)&&p.spill===0&&feat(p.x)&&out(p.y)&&action(p.prior)&&action(p.pre)&&action(p.group)&&int(p.sims,4)
   &&(j.returning?j.load.length===p.packed:p.packed===0));
  const d=p.replayDecision;
  verify(d&&arr(d.v,3,score)&&bounded(d.choices,12,a=>a&&action(a.id)&&feat(a.x)&&between(a.bonus,-.01,6))
   &&d.choices.some(q=>q.id===p.id&&q.x.every((t,i)=>t===p.x[i])))
 }
 return true
}
g.EgoForaging={valid,simulate,enable,resident,decide,depart,load,leg,settle,weather,rank,state,predict,network,forward,resources,spots,L};
if(typeof module!=='undefined')module.exports=g.EgoForaging;
})(globalThis);
