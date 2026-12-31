// Run from genesis. Use one node process per series to produce a CSV on stdout.
// node tests/study100.cjs alone > alone.csv
const R=require('../ui/united.js'),assert=require('node:assert/strict');
const mode=process.argv[2];
const sets={alone:{},noBuild:{works:false},noAdapt:{adapt:false},noTeach:{teach:false},noGear:{tech:false},noForecast:{prepare:false},
            world:{},basic:{works:false},fixed:{adapt:false},noAid:{aid:false},gifts:{},long:{}};
assert(Object.hasOwn(sets,mode));
const isolated=Object.keys(sets).indexOf(mode)<6,deep=mode==='long';
const count=Number(process.argv[3])||(isolated?300:deep?3:20),ticks=isolated?48000:deep?500000:100000;
const fields='births deaths hunger shortages harvest duty made repaired rejected taught posthumous delivered rescues gifts lost'.split(' ');
const more='built mended stored drawn planted collected served reviews avoided revised adopted lives shortMeals reciprocated'.split(' ');
const part=w=>[w.commons.stats.shortMeals,w.commons.stats.lives,w.totals.shortages];
console.log(['mode','seed','ticks','alive','day','depth','homes','stock','legacy','founders','birthsAfter','teachAfter','shipAfter','earlyMiss','earlyLives','earlyShort','lateMiss','lateLives','lateShort',...fields,...more].join(','));
for(let seed=1;seed<=count;seed++){
 let w=R.start(seed,{previous:true,isolated,routes:false,...sets[mode]}),after=null,pair=null,first,last;
 for(let t=1;t<=ticks;t++){
  if(mode==='gifts'&&[1,2400,9600,36000,72000].includes(t))R.gift(w,2,90,100,5);
  R.step(w);
  if(pair){R.step(pair);if(t%5000===30){assert.deepEqual(w,pair);pair=null}}
  if(t%120===0&&(!w.ended||w.tick===w.day*120)){
   R.invariant(w);
   if(!after&&w.totals.firstGone>=2)after=[w.totals.births,w.totals.taught,w.totals.delivered];
  }
  if(!isolated&&t%5000===0){
   const next=JSON.parse(JSON.stringify(w));R.validateImport(next);
   assert.deepEqual(next,w);if(t<ticks)pair=w;w=next;
  }
  if(t===ticks/5)first=part(w);
  if(t===ticks*.8)last=part(w);
 }
 R.validateImport(w);assert.equal(w.tick,ticks);
 if(mode!=='gifts')assert.equal(w.totals.gifts,0);
 const tail=part(w).map((v,i)=>v-last[i]);
 const later=after?[w.totals.births,w.totals.taught,w.totals.delivered].map((v,i)=>v-after[i]):[0,0,0];
 console.log([mode,seed,ticks,w.people.length,w.day,w.depth,w.homes.filter(h=>h.active).length,w.issued-w.spent,w.survived.length,w.totals.firstGone,...later,...first,...tail,...fields.map(k=>w.totals[k]),...more.map(k=>w.commons.stats[k])].join(','))
}
