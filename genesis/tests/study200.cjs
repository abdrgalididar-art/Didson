// node tests/study200.cjs all [count] [firstSeed]
// Each process emits a complete CSV. No UI, gifts, spawning or edits mid-run.
const R=require('../ui/united.js'),assert=require('node:assert/strict');
const cases={
 alone:{},old:{previous:true},noShop:{devices:false},noLesson:{apprentices:false},
 check:{},checkOld:{previous:true},
 all:{},prior:{previous:true},bank:{expansion:false},skillsOff:{careers:false},lessonsOff:{apprentices:false},
 shopsOff:{devices:false},ideasOff:{iterate:false},treatiesOff:{pacts:false},long:{}
};
const mode=process.argv[2];assert(Object.hasOwn(cases,mode));
const isolated=Object.keys(cases).indexOf(mode)<6,check=mode.startsWith('check'),long=mode==='long';
const size=Number(process.argv[3]||(long?3:check?100:isolated?300:16)),begin=Number(process.argv[4]||(check?1001:1));
assert(Number.isSafeInteger(begin)&&begin>=1&&Number.isSafeInteger(size)&&size>0&&Number.isSafeInteger(size+begin));
const ticks=long?500000:isolated?48000:100000;
const fields='awards changes tuition practice legacy speeds saved donated crossings joined settlers cargo accepted promised fulfilled failed supplies invented variants retired rejected repaired revised inherited dew dried released water food reports borrowed copies inconclusive times carts dividends'.split(' ');
console.log(['mode','seed','ticks','alive','day','gen','homes','peak','bridge','east','eastHomes','firstGone','births','deaths','hunger','gifts','laterBirths','laterPractice','laterShips','earlyMiss','earlyLives','lateMiss','lateLives','miss','lives','residentSize',...fields].join(','));
for(let seed=begin;seed<begin+size;seed++){
 let w=R.start(seed,{isolated,classic200:true,...cases[mode]}),copy=null,post=null,early,last;
 const counts=()=>[w.totals.births,w.horizon.stats.practice,w.totals.delivered];
 const part=()=>[w.commons.stats.shortMeals,w.commons.stats.lives];
 for(let t=1;t<=ticks;t++){
  R.step(w);
  if(copy){R.step(copy);if(t%10000===30){assert.deepEqual(w,copy);copy=null}}
  if(t%120===0&&!w.ended){
   if(t%600===0)R.validateImport(w);
   if(!post&&w.totals.firstGone===2)post=counts()
  }
  if(!isolated&&t%10000===0){
   const saved=JSON.parse(JSON.stringify(w));R.validateImport(saved);assert.deepEqual(saved,w);
   if(t<ticks)copy=w;w=saved
  }
  if(t===ticks/5)early=part();
  if(t===ticks*4/5)last=part()
 }
 R.validateImport(w);
 const c=w.commons.stats,t=w.totals,f=w.horizon,s=f.stats;
 assert.equal(w.tick,ticks);assert.equal(t.gifts,0);assert.equal(t.fed+c.shortMeals,c.lives);
 if(!f.flags.devices)assert.equal(s.invented+s.released+s.carts,0);
 if(!f.flags.pacts)assert.equal(s.promised,0);
 if(!f.flags.apprentices||!f.flags.careers)assert.equal(s.tuition+s.practice,0);
 if(!f.flags.iterate)assert.equal(s.copies+s.revised,0);
 if(!f.flags.expansion||isolated)assert.equal(w.homes.length,4);
 if(isolated)assert.equal(s.traffic,0);
 const diff=post?counts().map((x,i)=>x-post[i]):[0,0,0];
 console.log([mode,seed,ticks,w.people.length,w.day,w.depth,w.homes.filter(h=>h.active).length,w.peak,f.bridge.opened??-1,
 w.people.filter(a=>a.home>=4).length,w.homes.slice(4).filter(h=>h.active).length,
 t.firstGone,t.births,t.deaths,t.hunger,t.gifts,...diff,...early,...part().map((x,i)=>x-last[i]),...part(),
 Buffer.byteLength(JSON.stringify(w)),...fields.map(k=>s[k])].join(','))
}
