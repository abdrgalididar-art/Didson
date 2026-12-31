// Run in genesis with node tests/study300.cjs all [count] [seed].
// One row per world. Seeds from 1001 up are reserved for a separate comparison.
const R=require('../ui/united.js'),assert=require('node:assert/strict');
const modes={
 all:{},classic:{classic200:true},noTanks:{tanks:false},noTeams:{friends:false},noSkills:{specialty:false},
 noRefit:{refit:false},noIrrigation:{irrigation:false},noOrders:{requests:false},noEvidence:{evidence:false},noPacts:{pacts:false},
 hold:{},holdClassic:{classic200:true},long:{},extra:{},extraClassic:{classic200:true},extraOldAid:{requests:false},
 island:{},islandOld:{classic200:true},islandDry:{tanks:false},islandNoFarm:{irrigation:false},islandCheck:{},islandCheckOld:{classic200:true}
};
const mode=process.argv[2];assert(Object.hasOwn(modes,mode));
const isolated=mode.startsWith('island'),check=mode.startsWith('hold')||mode.includes('Check'),long=mode==='long';
const ticks=long?500000:isolated?48000:100000;
const count=Number(process.argv[3]||(long?3:isolated?(check?100:300):16)),first=Number(process.argv[4]||(mode.startsWith('extra')?2001:check?1001:1));
assert(Number.isSafeInteger(count)&&count>0&&Number.isSafeInteger(first)&&first>0&&Number.isSafeInteger(first+count));
const fields=Object.keys(R.start().artels.stats);
const labels=['gatherer','carrier','farmer','cook','inventor','builder','guide','courier','teacher'];
console.log(['mode','seed','ticks','alive','day','gen','homes','bridge','firstGone','births','deaths','hunger','gifts','laterBirths','laterPractice','laterCargo','laterWork','miss','lives','delivered','help','promised','fulfilled','learned','legacy','size','peakBytes','roles',...labels,...fields].join(','));
for(let seed=first;seed<first+count;seed++){
 const w=R.start(seed,{classic300:true,isolated,...modes[mode]});
 const sets=labels.map(()=>new Set()),t=w.totals,S=w.artels.stats,h=w.horizon.stats,c=w.commons.stats;
 let after=null,clone=null,peak=0;
 const trace=()=>[t.births,h.practice,t.delivered,S.used+S.collected+S.eaten];
 for(let n=1;n<=ticks;n++){
  R.step(w);
  if(clone){R.step(clone);if(n%20000===60){assert.deepEqual(w,clone);clone=null}}
  if(n%120===0){
   if(!after&&t.firstGone===2)after=trace();
   if(!isolated)for(const a of w.people)if(a.trade.role>=0)sets[a.trade.role].add(a.id);
   if(n%600===0)R.validateImport(w)
  }
  if(n%20000===0&&!isolated){
   const raw=JSON.stringify(w);
   peak=Math.max(peak,Buffer.byteLength(raw));
   if(n<ticks){clone=JSON.parse(raw);R.validateImport(clone);assert.deepEqual(w,clone)}
  }
 }
 R.validateImport(w);assert.equal(w.tick,ticks);assert.equal(t.gifts,0);assert.equal(t.fed+c.shortMeals,c.lives);
 const size=Buffer.byteLength(JSON.stringify(w));assert(size<2000000);
 if(!w.artels.flags.tanks)assert.equal(S.assemblies+S.used+S.stored,0);
 if(!w.artels.flags.friends)assert.equal(S.friendships+S.assists,0);
 if(!w.artels.flags.refit)assert.equal(S.swaps,0);
 if(!w.artels.flags.irrigation)assert.equal(S.collected+S.irrigated,0);
 if(!w.artels.flags.evidence)assert.equal(S.fieldTrials,0);
 if(!w.horizon.flags.pacts)assert.equal(h.promised,0);
 if(isolated)assert.equal(t.delivered+h.crossings+S.sent,0);
 const delta=after?trace().map((v,i)=>v-after[i]):[0,0,0,0];
 console.log([mode,seed,ticks,w.people.length,w.day,w.depth,w.homes.filter(h=>h.active).length,w.horizon.bridge.opened??-1,t.firstGone,t.births,t.deaths,t.hunger,t.gifts,...delta,
 c.shortMeals,c.lives,t.delivered,t.relief,h.promised,h.fulfilled,h.practice,h.legacy,size,Math.max(peak,size),isolated?'':sets.filter(s=>s.size).length,...sets.map(s=>isolated?'':s.size),...fields.map(k=>S[k])].join(','))
}
