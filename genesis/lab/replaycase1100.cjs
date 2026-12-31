// Check a demo against three ordinary worlds. No forecasting code, cached states,
// retry mechanism or learning coordinator is used in this independent replay.
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const R=require('../ui/united.js'),G=require('../ui/ego-genome.js'),C=require('../ui/ego-crafts.js');
const data=JSON.parse(fs.readFileSync(process.argv[2],'utf8')),record=data.developer.history[0];
const [one,two]=record.report.design.trials;
const proposal=structuredClone(record.plan);proposal.crafts[proposal.crafts.length-1]=one.device;
const results=[];
for(const [i,p] of [null,proposal,record.plan].entries()){
 G.install(p);const w=R.start700(4988);let lives=0,thirst=0,foodGap=0;
 for(let d=1;d<=120;d++){
  for(let j=0;j<120;j++)R.step(w,false);
  if(i===2&&w.tick===data.world.tick)assert(JSON.stringify(w)===JSON.stringify(data.world.united));
  let food=0,water=0;
  for(const h of w.homes){
   const n=w.people.filter(a=>a.home===h.i).length;if(!n)continue;
   const t=w.commons.towns[h.i];
   const f=h.bin[0].length+t.meals.length,q=h.bin[1].length+t.meals.length+t.water.length;
   food+=f;water+=q;foodGap+=Math.max(0,n-f);thirst+=Math.max(0,n-q);lives+=n
  }
  if(d%30)continue;
  R.validateImport(w);
  const probe=[w.people.length,water,food,w.commons.stats.shortMeals,w.totals.hunger,
   Math.round(thirst*10000/lives),Math.round(foodGap*10000/lives),w.school1000?.proofs||0,w.totals.made];
  const target=i===1?one:two;
  assert.deepEqual(probe,target.points[d/30-1][+!!i]);
  if(i)assert.equal(w.crafts900.modules.find(x=>x.id===C.key(target.device)).uses,target.points[d/30-1][2]);
  else assert.deepEqual(probe,one.points[d/30-1][0]);
  results.push({branch:i,day:d,people:probe[0],water,food,waterGapBP:probe[5],foodGapBP:probe[6]})
 }
}
G.install(null);
console.log(JSON.stringify(results,null,2));
