// Compare the gameplay consequences of adding the ferry and then changing its source.
'use strict';
const assert=require('node:assert/strict'),Y=require('../ui/ego-shipyard.js'),R=require('../ui/united.js');
const active=R.ferry.policy,published={...active};
const offset=Number(process.argv[2]||0),stride=Number(process.argv[3]||1);
assert(Number.isInteger(offset)&&Number.isInteger(stride)&&offset>=0&&offset<stride);
console.log('seed,days,source,population,need,miss,hunger,trips,arrivals,goods,returned,classes,shortages,builds');
let index=0;
for(let seed=72101;seed<=72112;seed++)for(const mode of ['600','base','generated']){
 if(index++%stride!==offset)continue;
 const days=180;
 if(mode==='base'){active.revision=0;active.score=x=>x[1];active.tape=[1]}else Object.assign(active,published);
 const w=mode==='600'?R.start600(seed):R.start700(seed);
 for(let i=0;i<120*days;i++){
  R.step(w);
  if(i%1200===1199)R.validateImport(w)
 }
 const z=w.ferry,s=w.commons.stats,c=R.city.get(w);
 assert.equal(w.totals.gifts,0);assert.equal(w.ego.stats.accepts,0);assert.equal(w.totals.fed+s.shortMeals,s.lives);
 if(z)assert.equal(z.trips,z.arrivals+z.returns);
 console.log([seed,days,mode,w.people.length,s.lives,s.shortMeals,w.totals.hunger,z?.trips||0,z?.arrivals||0,z?.carried||0,z?.returns||0,c.counters.classes,w.totals.shortages,c.counters.made].join(','))
}
Object.assign(active,published);
