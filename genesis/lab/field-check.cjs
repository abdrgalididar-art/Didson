'use strict';
const {start,R,copy,run,step}=require('./field-game.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs');
const file=require('node:path').join(__dirname,'../ui/ego-foraging.js');
const source=fs.readFileSync(file,'utf8');
// Test-only access to the controls. The shipped application has no test toggles.
const withControls=source.replace('g.EgoForaging={valid,','g.EgoForaging={options,valid,');
assert.notEqual(source,withControls);
new Function(withControls)();
const M=globalThis.EgoForaging,config=M.options;
function mode(learn,tries=learn){Object.assign(config,{live:learn,shared:learn,practice:tries})}
function next(w){
 const old=w.agency.closed;
 for(let t=0;t<300;t++){
  step(w);if(w.agency.closed>old){
   const a=w.agency.reasons[0];
   R.validateImport(w);
   return {id:a.id,goal:a.goal,by:a.by,when:a.when,at:a.at,kept:a.kept,score:a.site===a.goal?a.kept:0,lost:a.lost}
  }
 }
 throw Error('No delivery')
}
function first(seed){
 mode(true);const w=start(seed);let before;
 while(!w.agency.closed&&w.tick<180){
  const a=w.people[0],j=a.work;
  if(j?.returning&&j.fieldtrip&&w.tick+1===j.end)before=a.practice.own.v.slice();
  step(w)
 }
 assert(before&&w.agency.closed===1);
 const control=copy(w),trained=copy(w);
 const after=w.people[0].practice.own.v;
 assert.notDeepEqual(before,after);
 control.people[0].practice.own.v=before.slice();
 const same=copy(control);same.people[0].practice.own.v=after.slice();assert.deepEqual(same,trained);
 mode(false,false);
 const a=next(trained),b=next(control);
 assert.equal(a.goal,b.goal);assert.equal(a.by,b.by);assert.equal(a.when,b.when);
 assert.deepEqual(trained.people[0].practice.own.v,after);assert.deepEqual(control.people[0].practice.own.v,before);
 assert.deepEqual(trained.agency.net.v,control.agency.net.v);
 return {seed,lesson:w.agency.reasons[0],a,b,changed:a.id!==b.id,delta:a.score-b.score,weights:{before,after}}
}
function forecast(seed){
 mode(true);
 const w=start(seed);
 for(let t=0;t<1200;t++)step(w);
 const checkpoint=copy(w);
 const personal=new Map(w.people.filter(a=>a.practice).map(a=>[a.id,a.practice.own.v.slice()]));
 const previous=w.agency.net.v.slice(),count=w.agency.closed,seen=new Map();
 const score={seed,n:0,frozen:0,updated:0,pastResidents:0,pastFrozen:0,pastUpdated:0,success:0,earlyLoss:0,lateLoss:0,miss:0,oldMiss:0,oldSuccess:0,oldTrips:0};
 const regular=M.decide;
 M.decide=(u,a,...params)=>{
  const p=regular(u,a,...params);
  if(p&&u===w){
   const x=M.predict(previous,personal.get(a.id)||M.network(0).v,p.x,.58);
   seen.set(p.when+'/'+a.id,{actual:p.y[p.i]*4,baseline:x[p.i]*4});
  }
  return p
 };
 function advance(v,active){
  for(let t=1200;t<3000;t++){
   const last=v.agency.closed;step(v);
   for(const r of v.agency.reasons.slice(0,v.agency.closed-last)){
    if(r.when<=1200)continue;
    if(!active){
     score.oldSuccess+=+(r.kept>0&&r.site===r.goal);
     score.earlyLoss+=r.lost;score.oldTrips++;continue
    }
    const rec=seen.get(r.when+'/'+r.by);assert(rec);
    const actual=Math.abs(rec.actual-r.kept),frozen=Math.abs(rec.baseline-r.kept);
    score.n++;score.updated+=actual;score.frozen+=frozen;score.success+=+(r.kept>0&&r.site===r.goal);score.lateLoss+=r.lost;
    if(personal.has(r.by)){score.pastResidents++;score.pastUpdated+=actual;score.pastFrozen+=frozen}
   }
  }
  R.validateImport(v)
 }
 const miss=checkpoint.commons.stats.shortMeals;
 advance(w,true);M.decide=regular;mode(false,true);advance(checkpoint,false);
 score.miss=w.commons.stats.shortMeals-miss;score.oldMiss=checkpoint.commons.stats.shortMeals-miss;
 assert.deepEqual(checkpoint.agency.net.v,previous);
 score.trips=w.agency.closed;score.built=w.ego.discovery.built;score.projects=w.ego.purpose.starts;score.compared=w.agency.paired;score.changed=w.agency.lessonsChanged;
 return score
}
const [operation,n,offset='0']=process.argv.slice(2);
for(let i=0;i<Number(n);i++){
 const j=i+Number(offset),seed=930937+j*2713;
 if(operation==='single')console.log(JSON.stringify(first(854237+1297*j)));
 else if(operation==='forecast')console.log(JSON.stringify(forecast(seed)));
 else{mode(operation==='live',true);console.log(JSON.stringify(run(seed,25,operation)))}
}
