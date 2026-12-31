'use strict';
const assert=require('node:assert/strict'),R=require('../ui/united.js');
const opts={old:null,full:{},fixed:{train:false},noRecall:{recall:false}};
const offset=Number(process.argv[2]||0),stride=Number(process.argv[3]||1);
assert(Number.isInteger(offset)&&Number.isInteger(stride)&&offset>=0&&offset<stride);
const out=['series','seed','mode','days','people','need','miss','hunger','won','variety','supply','retested','returned','designs','approved','rollback','personal','decisions','built','renewed','meals','trade','classes','disputes','maxBytes'];
let batch=0;
console.log(out.join(','));
const trials=process.argv.includes('--holdout')?[['plain',61101,8,150,['old','full']],['isolated',61201,8,180,['old','full']]]:[['plain',60101,12,150,Object.keys(opts)],['isolated',60201,6,180,['old','full']],['long',60301,4,400,['old','full']]];
for(const [series,seed0,n,days,modes] of trials){
 for(let seed=seed0;seed<seed0+n;seed++)for(const mode of modes){
  if(batch++%stride!==offset)continue;
  const isolated=series==='isolated';
  const w=mode==='old'?R.start(seed,{isolated}):R.start600(seed,{...opts[mode],isolated});
  const f=w.ego.forge,c=f.city,d=c?.counters;
  let max=0;
  for(let t=0;t<120*days;t++){
   R.step(w);
   if(t%2400===2399||t+1===days*120){R.validateImport(w);max=Math.max(max,Buffer.byteLength(JSON.stringify(w)))}
  }
  const stats=w.commons.stats;
  assert.equal(w.totals.gifts,0);assert.equal(w.ego.stats.accepts,0);
  assert.equal(w.totals.fed+stats.shortMeals,stats.lives);
  if(isolated)assert.equal(d?.deals||0,0);
  if(mode==='fixed'){assert.equal(d.lessons,0);assert.equal(c.net.steps,0)}
  if(mode==='noRecall')assert.equal(d.archives,0);
  const result=[series,seed,mode,days,w.people.length,stats.lives,stats.shortMeals,w.totals.hunger,w.ego.stats.won,c?.drawings.length,
   f.stats.accepted,d?.archives,d?.picked,d?.trials,d?.releases,d?.rolled,d?.lessons,d?.actions,d?.made,d?.rebuilt,d?.cooked,d?.deals,d?.classes,d?.disputes,max];
  assert.equal(result.length,out.length);
  console.log(result.map(x=>x??0).join(','))
 }
}
