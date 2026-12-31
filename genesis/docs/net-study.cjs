// Run from genesis/ with "node docs/net-study.cjs trained" and in a new process with "frozen".
// Both use the full world. The intervention freezes only network weights.
// Score the prediction recorded at design time, before the outcome becomes known.
// For new, non-repeated tools with an unimpeded reference load, also compute
// squared loss against the initial net and the previous observations' running mean.
const R=require(process.cwd()+'/ui/united.js'),K=R.ego.kernel,assert=require('node:assert/strict');
const mode=process.argv[2],initial=K.weights();
assert(['trained','frozen'].includes(mode));
if(mode==='frozen')K.learn=(w,f)=>{const p=K.round(K.forward(w,f).p);return {before:p,after:p}};
console.log('mode,seed,attempts,won,miss,meals,live,hunger,gross,formulas,n,sseNetwork,sseInitial,sseRunningMean');
for(let seed=7001;seed<=7048;seed++){
 const w=R.start(seed),e=w.ego,S=e.stats,c=w.commons.stats;
 let n=0,sum=0,network=0,fixed=0,mean=0,seen=0;
 for(let j=0;j<30000;j++){
  R.step(w);
  if(S.tried===seen)continue;
  assert(S.tried-seen<=e.diary.length);
  for(const d of e.diary.slice(0,S.tried-seen).reverse()){
   if(d.repeat||d.plain!==3)continue;
   const y=Math.tanh(d.reward/2);
   network+=(d.predicted-y)**2;
   fixed+=(K.round(K.forward(initial,d.f).p)-y)**2;
   mean+=((n===0?0:sum/n)-y)**2;
   sum+=y;n++
  }
  seen=S.tried;
 }
 R.validateImport(w);assert(!w.totals.gifts&&!S.accepts);
 if(mode==='frozen'){assert.deepEqual(e.weights,initial);assert.equal(network,fixed)}
 else assert.notDeepEqual(e.weights,initial);
 console.log([mode,seed,S.tried,S.won,c.shortMeals,c.lives,w.people.length,w.totals.hunger,S.bonus,S.adopted,n,network,fixed,mean].join(','));
}
