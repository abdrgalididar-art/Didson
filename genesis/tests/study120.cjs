// Run from genesis. One treatment per invocation, rows sorted by seed.
const R=require('../ui/united.js'),assert=require('node:assert/strict');
const mode=process.argv[2],full=mode?.startsWith('world'),long=mode==='long';
const sets={silent:{reports:false},worldSilent:{reports:false},all:{},old:{routes:false},individual:{marks:false,mentors:false},noSigns:{marks:false},
 noGuide:{mentors:false},noTeaching:{teach:false},world:{},worldOld:{routes:false},worldIndividual:{marks:false,mentors:false},
 worldNoSigns:{marks:false},worldNoGuide:{mentors:false},worldNoTeaching:{teach:false},long:{}};
assert(Object.hasOwn(sets,mode));
const isolated=!full&&!long,limit=+(process.argv[3]||(long?3:full?24:300)),ticks=long?500000:full?100000:48000;
const stats='searches dry found loads food water meetings marked read solo after lost interrupted gathered passed vanished forgotten reports deferred'.split(' ');
const life='births deaths hunger old taught read posthumous delivered rescues gifts'.split(' ');
console.log(['mode','seed','ticks','alive','day','gen','homes','firstGone','laterBirths','laterTrials','laterCargo','earlyMiss','earlyLives','lateMiss','lateLives','shortMeals','lives','shortages','usedSigns','usedGuides','bytes',...stats,...life.map(k=>'base_'+k)].join(','));
const begin=Number(process.argv[4]||1);
assert(Number.isSafeInteger(begin)&&begin>0&&Number.isSafeInteger(limit)&&limit>0&&Number.isSafeInteger(begin+limit));
for(let seed=begin;seed<begin+limit;seed++){
 let w=R.start(seed,{previous:true,isolated,...sets[mode]}),post=null,first,last,copy=null,proof=0,signs=0,tutor=0;
 const part=()=>[w.commons.stats.shortMeals,w.commons.stats.lives],since=()=>[w.totals.births,w.trails.stats.solo,w.trails.stats.passed];
 for(let t=1;t<=ticks;t++){
  R.step(w);
  if(copy){R.step(copy);if(t%5000===30){assert.deepEqual(w,copy);copy=null}}
  if(w.trails.stats.solo>proof){
   const rows=w.trails.stories.filter(x=>x.tick===t&&x.first);
   assert.equal(rows.length,w.trails.stats.solo-proof);
   for(const row of rows)row.how==='sign'?signs++:tutor++;
   proof=w.trails.stats.solo
  }
  if(t%120===0&&!w.ended){
   R.invariant(w);
   if(!post&&w.totals.firstGone>=2)post=since()
  }
  if(!isolated&&t%5000===0){
   const next=JSON.parse(JSON.stringify(w));R.validateImport(next);
   assert.deepEqual(next,w);if(t<ticks)copy=w;w=next
  }
  if(t===ticks/5)first=part();
  if(t===ticks*4/5)last=part()
 }
 R.validateImport(w);assert.equal(w.tick,ticks);assert.equal(w.totals.gifts,0);
 const s=w.trails.stats,t=w.totals,c=w.commons.stats;
 assert.equal(t.fed+c.shortMeals,c.lives);assert.equal(signs+tutor,s.solo);
 if(!w.trails.enabled)assert.equal(s.searches+s.loads,0);
 if(!w.teach||!w.trails.mentors)assert.equal(s.meetings+tutor,0);
 if(!w.teach||!w.trails.marks)assert.equal(s.read+signs+s.marked,0);
 const later=post?since().map((x,i)=>x-post[i]):[0,0,0];
 console.log([mode,seed,ticks,w.people.length,w.day,w.depth,w.homes.filter(h=>h.active).length,t.firstGone,...later,...first,
  ...part().map((x,i)=>x-last[i]),c.shortMeals,c.lives,t.shortages,signs,tutor,Buffer.byteLength(JSON.stringify(w)),
  ...stats.map(k=>s[k]),...life.map(k=>t[k])].join(','))
}
