// Controlled extra experiment. Keep the six existing policies unchanged and
// compare the top device proposals from the same starting world, without gifts.
'use strict';
const C=require('../ui/ego-crafts.js'),G=require('../ui/ego-genome.js'),R=require('../ui/united.js');
const assert=require('node:assert/strict');
const start=Number(process.argv[2]||81),count=Number(process.argv[3]||12);
function run(seed){
 const world=R.start700(seed),empty=G.seedPlan();
 const trained=C.invent(world,[],0,null,true),frozen=C.invent(world,[],0,null,false);
 const control=structuredClone(world),test=structuredClone(world),prior=structuredClone(world);
 const p={...empty,edition:1,crafts:trained.choices[0]},q={...empty,edition:1,crafts:frozen.choices[0]};
 let states=[];
 const summary=w=>[w.people.length,w.commons.stats.shortMeals,w.totals.hunger,w.totals.made,w.totals.taught,w.ferry.carried,w.crafts900?.total||0,w.crafts900?.spent||0];
 for(let days of [30,120]){
  for(const [snapshot,policy] of [[control,null],[test,p],[prior,q]]){
   G.withPlan(policy,()=>{while(snapshot.day<days&&!snapshot.ended)R.step(snapshot,true)});
   R.validateImport(snapshot)
  }
  states.push({seed,days,base:summary(control),trained:summary(test),frozen:summary(prior),device:C.key(p.crafts[0]),unchanged:C.key(q.crafts[0])});
 }
 assert.equal(world.tick,0);
 return states
}
const labels='people,missedMeals,starved,tools,lessons,cargo,uses,materials'.split(',');
console.log(['seed','days','mode','craft',...labels].join(','));
for(let i=0;i<count;i++){
 for(const b of run(start+i*701)){
  for(const k of ['base','trained','frozen'])console.log([b.seed,b.days,k,k==='trained'?b.device:k==='frozen'?b.unchanged:'-',...b[k]].join(','))
 }
}
