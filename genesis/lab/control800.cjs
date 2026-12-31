'use strict';
// Ablate gradient updates, leaving the initialization, tasks and PRNG algorithm unchanged.
const assert=require('node:assert/strict'),G=require('../ui/ego-genome.js'),Y=require('../ui/ego-shipyard.js');
const empty=()=>Array.from({length:5},()=>[]);
console.log('seed,updates,parameters,accepted_domains,profile_error,accepted_routes,route_misses,different_rules');
for(let i=0;i<24;i++){
 const run=active=>G.generate(G.seedPlan(),Y.profile(),i,null,empty(),active);
 const a=run(true),b=run(false);
 assert(b.report.changed===0&&b.report.steps===0);
 const diff=a.plan.rules.filter((t,j)=>JSON.stringify(t)!==JSON.stringify(b.plan.rules[j])).length;
 for(const {report:r} of [b,a]){
  assert(r.candidates===310);
  console.log([r.seed,r.steps,r.changed,r.accepted.length,r.loss.reduce((n,row)=>n+row[2],0),+r.route,Math.min(...r.ferry),diff].join(','))
 }
}
