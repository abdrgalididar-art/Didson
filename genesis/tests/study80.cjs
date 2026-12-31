// node tests/study80.cjs isolated|noTech|noTeach|world|noAid|gifts [number]
'use strict';
const R=require('../ui/united.js'),assert=require('node:assert/strict');
const mode=process.argv[2],isolated=['isolated','noTech','noTeach'].includes(mode);
assert.ok(isolated||['world','noAid','gifts'].includes(mode));
const n=Number(process.argv[3]||(isolated?300:20)),limit=isolated?48000:100000;
const report=[],clone=x=>JSON.parse(JSON.stringify(x));
function windowStats(w){return [w.totals.births,w.totals.deaths,w.totals.shortages,w.totals.harvest,w.totals.duty,w.totals.delivered,w.totals.taught,w.totals.made,w.totals.posthumous,w.people.length,w.depth]}
for(let seed=1;seed<=n;seed++){
 let w=R.start(seed,{isolated,tech:mode!=='noTech',teach:mode!=='noTeach',aid:mode!=='noAid'}),early,mark,founders,empty=0;
 for(let i=1;i<=limit;i++){
  if(mode==='gifts'&&[1,2400,9600,36000,72000].includes(i))R.gift(w,2,90,100,5);
  R.step(w);
  if(i%120===0){
   R.invariant(w);
   if(!founders&&w.totals.firstGone>=2)founders=windowStats(w);
   if(w.ended&&!empty)empty=w.day;
  }
  if(i===limit/5)early=windowStats(w);
  if(i===limit*.8)mark=windowStats(w);
  if(i%5000===0&&!isolated){
   const copy=clone(w);R.invariant(copy);
   if(i<limit){for(let t=0;t<20;t++){R.step(w);R.step(copy)}assert.equal(JSON.stringify(w),JSON.stringify(copy),'restart '+seed+' at '+i);i+=20}
   w=copy;
  }
 }
 assert.equal(w.tick,limit);R.invariant(w);
 const end=windowStats(w),delta=start=>start?end.map((v,i)=>i<9?v-start[i]:v):null;
 report.push({seed,alive:w.people.length,depth:w.depth,homes:w.homes.filter(x=>x.active).length,units:w.issued-w.spent,empty,recipes:w.recipes.length,passed:w.survived.length,early,late:delta(mark),after:delta(founders),...w.totals});
}
console.log(JSON.stringify(report));
