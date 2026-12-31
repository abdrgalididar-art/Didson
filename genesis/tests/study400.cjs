// Run from genesis: node tests/study400.cjs full
const R=require('../ui/united.js'),assert=require('node:assert/strict');
const modes={full:{},old:{classic300:true},noLearning:{learn:false},noEngineer:{auto:false},noSharing:{share:false},long:{},isolated:{isolated:true},isolatedOld:{isolated:true,classic300:true}};
const mode=process.argv[2];assert(Object.hasOwn(modes,mode));
const island=mode.startsWith('isolated'),long=mode==='long',ticks=long?120000:island?48000:30000;
const seeds=long?[1,2,3]:island?[32,162,1098,...Array.from({length:37},(_,i)=>i+3101)]:Array.from({length:12},(_,i)=>i+401);
const fields=Object.keys(R.start().ego.stats);
console.log('mode,seed,ticks,days,people,homes,depth,gifts,founders,deathsFromShortage,miss,meals,afterTrials,afterWins,size,formulas,methods,'+fields.join(','));
for(const seed of seeds){
 const w=R.start(seed,{...modes[mode],classic400:true}),e=w.ego,S=e.stats,z=w.commons.stats,t=w.totals;
 let base=null,other=null,max=0;
 const methods=new Set(),rules=new Set();
 for(let i=1;i<=ticks;i++){
  R.step(w);
  if(other){R.step(other);if(i%6000===75){assert.deepEqual(w,other);other=null}}
  if(i%60===0){
   if(!base&&t.firstGone===2)base=[S.tried,S.won];
   for(const item of e.diary)if(item.ok)methods.add(item.key);
   rules.add(e.program)
  }
  if(i%1200===0)R.validateImport(w);
  if(i%6000===0){
   const data=JSON.stringify(w);max=Math.max(max,Buffer.byteLength(data));assert(max<2097152);
   if(i<ticks){other=JSON.parse(data);R.validateImport(other)}
  }
 }
 assert.equal(w.tick,ticks);assert.equal(t.gifts,0);assert.equal(S.accepts,0);
 assert.equal(z.lives,t.fed+z.shortMeals);assert.equal(S.ideas,e.serial);
 if(mode==='old'||mode==='isolatedOld')assert.equal(S.tried+S.updates+S.drafts,0);
 if(mode==='noLearning')assert.equal(S.updates,0);
 if(mode==='noEngineer')assert.equal(S.drafts,0);
 if(mode==='noSharing')assert.equal(S.remembered,0);
 if(island)assert.equal(t.delivered,0);
 console.log([mode,seed,ticks,w.day,w.people.length,w.homes.filter(h=>h.active).length,w.depth,t.gifts,t.firstGone,t.hunger,z.shortMeals,z.lives,
 base?S.tried-base[0]:0,base?S.won-base[1]:0,max,rules.size,methods.size,...fields.map(k=>S[k])].join(','))
}
