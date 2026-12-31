// A program is five independent trees plus the transport policy of the previous release.
// Data in a world may influence measurements, never source text.
(function(g){
'use strict';
const Y=g.GenesisYard||(typeof require!=='undefined'&&require('./ego-shipyard.js'));
const S=g.School1000||(typeof require!=='undefined'&&require('./ego-school.js'));
const C=g.Crafts900||(typeof require!=='undefined'&&require('./ego-crafts.js'));
const original=g.GenesisDispatch||(typeof require!=='undefined'&&require('./ego-dispatch.js'));
const labels=['Материалы','Наставники','Застройка','Артели','Мастерские','Переправа'];
const files=['united.js','horizons.js','commons.js','artels.js','ego-city.js','ego-dispatch.js'];
const rows=(n,f)=>Array.from({length:n},(_,i)=>f(i)),blank=()=>rows(5,()=>[0]);
const seedPlan=()=>({edition:0,rules:blank(),route:original.tape.slice(),look:[114,1,0]});
const clone=v=>JSON.parse(JSON.stringify(v)),clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
function valid(p){
 try{return !!p&&(p.school===undefined||S.valid(p.school))&&(p.crafts===undefined||C.validSet(p.crafts))&&Number.isInteger(p.edition)&&p.edition>=0&&p.edition<=900000&&p.rules.length===5&&p.rules.every(t=>Y.check(t))&&!!Y.check(p.route)&&Array.isArray(p.look)&&p.look.length===3&&p.look.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=[255,2,5][i])}catch{return false}
}
function features(v){
 const [a,b,c,d,e,f]=v.map(t=>clamp(Number(t)||0,-50,50));
 return [a,b,c,d,e,f,Math.min(b,c),Math.min(c,e),Math.max(d,e),Math.min(b,d),c+f,b-e,d+f,e+f,b+c,Math.min(e,f)]
}
let plan=null,shadow=false;
const observed=rows(5,()=>[]),counts=rows(5,()=>0);
function rank(i,v){
 if(!shadow){
  const n=++counts[i];
  if(n<=24||n%31===0)observed[i][(n-1)%24]=v.slice();
 }
 return plan&&plan.rules[i]?Y.run(plan.rules[i],features(v)):v[0]
}
function install(p){
 if(p&&!valid(p))throw Error('Повреждён проект');
 plan=p?clone(p):null
}
function ferry(x){return plan?Y.run(plan.route,x):original.score(x)}
function withPlan(p,fn){
 const before=plan,mask=shadow;plan=p;shadow=true;
 try{return fn()}finally{plan=before;shadow=mask}
}
// Six measured qualities. Each domain has a different utility in the small reference tasks.
function utility(i,x,p){
 const [baseline,b,c,d,e,f]=x,need=(p[i%4*3+1]+p[i%4*3+2])/16;
 const values=[Math.min(b,c)*1.5+d*.65+e*.4+f*.35,
   b*1.25+Math.min(c,d)+e*.42+f*.25,
   e*(1.7-.38*need)+d*.35+Math.min(b,c)+f*.24,
   Math.min(c,e)*1.35+d*.8+b*.35+f*.3,
   Math.min(b,d)*1.7+Math.min(c,e)*(1.7-.3*need)+f*.4];
 return Math.round(10*(values[i]+baseline*.37))
}
function cases(index,seed,n,p,memory){
 let state=seed>>>0;
 const next=u=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return Math.floor(u*state/4294967296)};
 return rows(n,()=>rows(4,()=>{
  const a=memory.length&&next(3)===0?memory[next(memory.length)]:null;
  let v;
  if(a)v=a.map(x=>Math.round(x*8)/8);
  else{
   const [b,c,d,e,f]=rows(5,k=>1+next(k===4?6:9));
   v=[[b+c*.6+d*.35,b,c,d,e,f],[b+e*.35,b,c,d,e,f],[b*1.8,b,c,d,e,f],[b,b,c,d,e,f],[b+e+d*.5,b,c,d,e,f]][index]
  }
  const x=features(v);return {x,reward:utility(index,x,p)}
 }))
}
function loss(t,list){
 let sum=0;
 for(const a of list){
  let best=-Infinity,target=-Infinity,selected=0;
  for(const c of a){
   const score=Y.run(t,c.x);if(score>best){selected=c.reward;best=score}
   if(c.reward>target)target=c.reward
  }
  sum+=target-selected
 }
 return sum
}
function trial(parent=seedPlan(),profile=Y.profile(),counter=0,prior=null,mem=observed,learning=true){
 if(!valid(parent)||profile.length!==12||!profile.every(Number.isSafeInteger)||!Number.isSafeInteger(counter)||counter<0)throw Error('Параметры сети');
 const seed=8101+counter;mem=mem.map(a=>a.map(v=>v.slice()));
 const net=prior&&Y.validNet(prior)?clone(prior):Y.network(0x4201f3^seed),start=clone(net);
 const next=clone(parent);next.edition++;
 const report={seed,candidates:0,loss:[],accepted:[],route:false,profile:profile.slice(),examples:mem.map(a=>a.length)};
 const transport=Y.trial({revision:2+parent.edition,tape:parent.route},profile,7001+counter,net,{train:learning});
 function phase(i){
  if(i<6){
   transport.batch();
   if(i===5){
    const t=transport.finish(),r=t.report;
    report.candidates+=r.count;report.ferry=r.validation.map(v=>v.miss);
    if(r.accepted){next.route=r.next.tape;report.route=true}
    Object.assign(net,t.net)
   }
   return
  }
  const d=i-6,current=parent.rules[d];
  const fit=cases(d,seed*103+d,44,profile,mem[d]),hold=cases(d,seed*103+d+22,64,profile,[]);
  const p=profile.slice();p[1]=2+d*3;
  let best=loss(current,fit),tape=current;
  for(let epoch=0;epoch<5;epoch++){
   let pool=[];
   for(let j=0;j<10;j++){
    const trace=[],expression=Y.sample(net,p,current,trace);
    const t=j<4&&expression.length+current.length<=66?[...current,...expression,24]:expression;
    const cost=loss(t,fit);
    if(cost<best){best=cost;tape=t}
    pool.push({trace,cost});report.candidates++
   }
   const mean=pool.reduce((s,x)=>s+x.cost,0)/pool.length;
   if(learning)for(const v of pool)for(const r of v.trace)Y.train(net,r,Math.tanh((mean-v.cost)/640)/Math.sqrt(v.trace.length))
  }
  const old=loss(current,hold),fresh=loss(tape,hold),ok=fresh<old;
  if(ok){next.rules[d]=tape;report.accepted.push(d)}
  report.loss.push([old,fresh,ok?fresh:old])
 }
 let phaseIndex=0;
 return {batch(){if(phaseIndex>=11)throw Error('Цикл завершён');phase(phaseIndex++);return phaseIndex},
  finish(){
   if(phaseIndex!==11)throw Error('Цикл не закончен');
   const signals=next.rules.map((r,i)=>Y.run(r,features([profile[0],i+1,profile[2],profile[4],profile[6],profile[9]])));
   const color=Math.abs(Math.round(signals.reduce((s,n,i)=>s+n*(i+4),0)*11))%256;
   next.look=[color,Math.abs(Math.round(signals[1]))%3,Math.abs(Math.round(signals[3]+signals[4]))%6];
   report.steps=net.steps-start.steps;
   report.changed=['a','b'].reduce((n,k)=>n+net[k].flat().filter((w,j)=>start[k].flat()[j]!==w).length,0);
   report.ok=!!(report.accepted.length||report.route);
   if(!valid(next))throw Error('Выход вне языка');
   return {plan:next,report,net}
  }}
}
function generate(...args){const a=trial(...args);for(let i=0;i<11;i++)a.batch();return a.finish()}
function summary(w){
 return {lessons:w.school1000?.lessons||0,proofs:w.school1000?.proofs||0,relays:w.school1000?.relays||0,extra:w.school1000?.extra.reduce((a,b)=>a+b,0)||0,used:w.crafts900?.total||0,parts:w.crafts900?.spent||0,people:w.people.length,miss:w.commons.stats.shortMeals,dead:w.totals.hunger,made:w.totals.made,taught:w.totals.taught,goods:w.ferry?.carried||0,tick:w.tick}
}
// Count the shortfall of one supper in each settlement just after sunset.
// Stored water and prepared meals count. Surplus elsewhere cannot cover a
// resident here. This is a buffer reading, separate from missed meals.
function reserve(w,ledger){
 const heads=w.homes.map(()=>0);
 for(const p of w.people)heads[p.home]++;
 let food=0,water=0;
 for(const h of w.homes){
  const n=heads[h.i];if(!n)continue;
  const z=w.commons.towns[h.i],f=h.bin[0].length+z.meals.length,q=h.bin[1].length+z.water.length+z.meals.length;
  food+=f;water+=q;
  ledger.foodGap+=Math.max(0,n-f);ledger.waterGap+=Math.max(0,n-q);ledger.lives+=n
 }
 ledger.food=food;ledger.water=water
}
const ledger=()=>({foodGap:0,waterGap:0,lives:0,food:0,water:0});
function buffered(sim,v){
 const bp=k=>Math.round(10000*v[k]/Math.max(1,v.lives));
 return {...summary(sim),food:v.food,water:v.water,dry:bp('waterGap'),lean:bp('foodGap')}
}
// Reuse the parent trajectory only for retries from the same frozen origin.
// A live comparison includes the inhabitants' own local experiments. The
// outer foundry is not part of R.step and cannot recursively start a build.
function rehearsal(R,w,from,to,days=6,reference=null){
 const live=!!reference;
 if(live){
  if(reference.origin&&(reference.origin!==w||reference.parent!==from))throw Error('Другой старт');
  reference.origin=w;reference.parent=from;reference.states??=new Map()
 }
 const a=live?(reference.world??=clone(w)):clone(w),b=clone(w);
 const guard=live&&!!reference.guard;
 const prior=guard?(reference.ledger??=ledger()):null,candidate=ledger();
 let n=0;
 function step(){
  const advance=(sim,p,v)=>withPlan(p.edition?p:null,()=>{
   for(let j=0;j<60;j++){
    R.step(sim,!live);
    if(guard&&sim.tick%120===0)reserve(sim,v)
   }
  });
  if(!live||!reference.states.has(n+1)){
   advance(a,from,prior);
   if(live){
    if((n+1)%60===0)R.validateImport(a);
    reference.states.set(n+1,guard?buffered(a,prior):summary(a))
   }
  }
  advance(b,to,candidate);
  return ++n
 }
 function review(at){
  if(n!==at*2||at>days||at<1)throw Error('Прерывание проверки');
  R.validateImport(a);R.validateImport(b);
  const before=live?reference.states.get(n):summary(a),after=guard?buffered(b,candidate):summary(b);
  const proposed=to.crafts?.at(-1);
  const id=proposed&&C.key(proposed);
  const module=b.crafts900?.modules.find(m=>m.id===id);
  const old=w.crafts900?.modules.find(m=>m.id===id);
  const fired=(module?.uses||0)-(old?.uses||0);
  const fresh=!!id&&!from.crafts?.some(t=>C.key(t)===id);
  const practical=after.proofs-(w.school1000?.proofs||0);
  const lessons=after.lessons-(w.school1000?.lessons||0);
  const changed=to.school&&JSON.stringify(to.school)!==JSON.stringify(from.school);
  const demonstrated=!changed||!w.teach||(lessons>0&&practical>0);
  const cause=!after.people?1:after.dead>before.dead?2:after.miss>before.miss?3:after.people<before.people?4:
   fresh&&!fired?5:!demonstrated?6:guard&&after.dry-before.dry>100?7:guard&&after.lean-before.lean>100?8:0;
  const result={before,after,fired,practical,lessons,demonstrated,output:module?.output,ok:!cause};
  if(guard)result.cause=cause;
  return result
 }
 return {step,review,finish(){return review(days)}}
}
const api={reserve,ledger,school:S,get testing(){return shadow},get active(){return !!plan},get current(){return plan},rank,features,install,withPlan,ferry,labels,files,observed,counts,seedPlan,valid,trial,generate,rehearsal,summary};
g.GenesisGenome=api;
if(typeof module!=='undefined')module.exports=api
})(globalThis);
