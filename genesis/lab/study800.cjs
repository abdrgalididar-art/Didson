'use strict';
// Paired, fixed-seed gameplay comparison. All versions start with the same world.
const {strict:assert}=require('node:assert'), R=require('../ui/united.js'),G=require('../ui/ego-genome.js'),Y=require('../ui/ego-shipyard.js');
const args=process.argv.slice(2),offset=Number(args[0]||0),workers=Number(args[1]||1);
assert(Number.isInteger(offset)&&Number.isInteger(workers)&&offset>=0&&offset<workers);
const first=G.generate(G.seedPlan(),Y.profile(),0,null,[[],[],[],[],[]]);
assert(first.report.ok);
const second=G.generate(first.plan,Y.profile(),1,first.net,[[],[],[],[],[]]);
assert(second.report.ok);
const modes=[null,first.plan,second.plan];
console.log('seed,version,days,people,need,miss,starved,tools,workshops,lessons,deliveries,units,waste,choices');
let n=0;
for(let seed=81101;seed<=81112;seed++)for(let k=0;k<3;k++){
 if(n++%workers!==offset)continue;
 const w=R.start700(seed);
 G.install(modes[k]);let previous=G.counts.slice();
 for(let i=0;i<120*120;i++){R.step(w);if(i%1200===1199)R.validateImport(w)}
 const t=w.totals,c=w.commons.stats,m=R.city.get(w);
 assert.equal(t.gifts,0);assert.equal(t.fed+c.shortMeals,c.lives);
 console.log([seed,k,120,w.people.length,c.lives,c.shortMeals,t.hunger,t.made,m.counters.made,m.counters.classes,w.ferry.arrivals,w.ferry.carried,t.waste,G.counts.reduce((s,x,i)=>s+x-previous[i],0)].join(','))
}
G.install(null);
