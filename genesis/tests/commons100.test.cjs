'use strict';
const {test,assert,load}=require('./harness.cjs');
const R=require('../ui/united.js');
const copy=x=>JSON.parse(JSON.stringify(x)),legacy=require('./fixtures/united80.json');
const world=(seed=6,opts={})=>R.start(seed,opts);
function advance(w,t){for(let n=0;n<t;n++)R.step(w);R.validateImport(w);return w}
function wait(w,fn,n=42000){while(n--&&!fn(w))R.step(w);assert.ok(fn(w));R.validateImport(w);return w}
const game=storage=>load(storage,...Array(26).fill(true),{start:'origin',seed:6}).run;
const workers=(w,k)=>w.people.filter(a=>a.work?.task===k);
test('81 · update a real 80.0 snapshot with a courier, backup and no second issuance',()=>{
 const w=copy(legacy.world.united);
 const bag=copy(w.people.find(a=>a.work?.load?.length).work.load);
 R.upgrade(w);assert.equal(w.v,401);assert.equal(w.tick,13200);assert.equal(w.issued,legacy.world.united.issued);
 assert.deepEqual(w.people.find(a=>a.work?.load?.length).work.load,bag);
 const next=copy(w);R.upgrade(w);assert.deepEqual(w,next);
 const m=new Map([['genesis01',JSON.stringify(legacy.world)]]);
 let f=game(m);assert.equal(f('s.united.v'),401);assert.equal(m.get('genesis.before100'),JSON.stringify(legacy.world));
 assert.equal(f('runUnitedSpan(10)'),10);assert(f('restore80()'));assert.equal(f('s.tick'),13200);
 f=game(m);assert.equal(f('s.tick'),13200);assert(f('openPrevious()'));assert.equal(f('s.tick'),14400)
});
test('82–83 · past seasons affect stock targets only when observed',()=>{
 const w=world();advance(w,120*15);const z=w.commons.towns[0];assert.deepEqual(z.prior,[0,0]);
 z.weather[1]=[0,17,20];advance(w,120);assert.equal(z.prior[1],85);assert(z.outlook[1]>0);
 const b=copy(w);b.commons.prepare=false;advance(b,120);assert.deepEqual(b.commons.towns[0].outlook,[0,0])
});
test('84–85 · a vote alone creates no building, deliveries have original IDs and constructors',()=>{
 const w=wait(world(),s=>workers(s,'raise').length);
 const a=workers(w,'raise')[0],i=a.work.i,z=w.commons.towns[a.home],unit=a.work.load[0].n;
 assert(z.vote.ok);assert(!z.sites[i]);assert(!w.homes[a.home].bin[2].some(u=>u.n===unit));
 wait(w,()=>z.sites[i]);const b=z.sites[i];assert.equal(b.bits.length,R.costs[i]);assert.equal(b.authors.length,b.bits.length);
 assert(b.bits.some(x=>x.n===unit));assert(b.authors.includes(a.id))
});
test('86 · water stored is never copied, servings use exactly one food unit each',()=>{
 const w=advance(world(),31200),c=w.commons;
 assert(c.stats.drawn&&c.stats.served);assert.equal(c.stats.stored,c.stats.drawn+c.towns.reduce((s,z)=>s+z.water.length,0));
 assert.equal(c.stats.meals,c.stats.served+c.towns.reduce((s,z)=>s+z.meals.length,0));
 const f=c.towns.findIndex(z=>z.water.length);assert(f>=0);w.homes[f].bin[1].push(c.towns[f].water[0]);
 assert.throws(()=>R.validateImport(w),/unit/)
});
test('87–89 · all six jobs resume at the exact work stage, including sowing, cooking and repairs',()=>{
 const w=world(),jobs=new Set();
 for(let t=0;t<12000&&jobs.size<6;t++){
  R.step(w);
  for(const a of w.people){
   const k=a.work?.task;if(!k||jobs.has(k))continue;
   const a1=copy(w),a2=copy(w);R.validateImport(a2);
   advance(a1,80);advance(a2,80);assert.deepEqual(a1,a2);jobs.add(k)
  }
 }
 assert.equal(jobs.size,6);assert(w.commons.stats.collected&&w.commons.stats.meals);
});
test('90 · death on the walk leaves the material at the scene',()=>{
 const w=wait(world(),s=>workers(s,'raise').length);
 const a=workers(w,'raise')[0],n=a.work.load[0].n;
 a.work.end=w.tick+130;a.life=a.age+1;advance(w,120-w.tick%120);
 assert(!w.people.some(x=>x.id===a.id));assert.equal(w.loose.filter(g=>g.item.n===n).length,1)
});
test('91–94 · two water carriers deliver seven units. The heavy attempt fails and the revision passes',()=>{
 // Replay the published 100.0 trial without the new food and water sources.
 const w=advance(world(6,{routes:false,previous:true}),20891),c=w.commons;
 const old=c.tests.find(t=>t.n===19),better=c.tests.find(t=>t.n===20);
 assert.equal(old.actual,7);assert.equal(better.actual,7);assert(!old.ok);assert(better.ok);
 assert(old.full>better.full);assert.equal(old.bare,better.bare);
 assert(c.events.some(e=>e.kind==='change'&&e.text.includes('№19')));assert(c.stats.adopted>=1);
 assert.equal(w.totals.gifts,0)
});
test('95 · all 4 special gifts occupy one place, construction still needs votes and materials',()=>{
 const w=world();const before=w.issued;
 for(const key of ['seeds','pan','jar','hoe'])assert(R.gift(w,2,87,100,0,key));
 assert.equal(w.issued,before+4);assert.equal(w.commons.stats.built,0);assert.equal(w.loose.length,4);
 advance(w,11000);assert.equal(w.totals.gifts,4);assert(w.commons.stats.ballots>0)
});
test('96–97 · descendants, reciprocity, bounded time series and no loss of authority after founders',()=>{
 const w=advance(world(),50000),c=w.commons;assert.equal(w.totals.firstGone,2);
 assert(c.stats.reciprocated>0&&c.timeline.length>60&&c.kin.length<=240);
 const a=w.people.find(a=>a.parent);const line=R.ancestors(w,a.id);assert(line.length>1);assert.equal(line[1].id,a.parent);
 assert(R.answer(w,a.id,'Мои предки').includes(a.parent));assert(R.answer(w,a.id,'Водосбор').includes('резерве'));
});
test('98 · five paired controls start from identical copies, repeat and never modify the live world',()=>{
 // Replay the published 100.0 trial without the new food and water sources.
 const w=advance(world(6,{routes:false,previous:true}),20891),before=JSON.stringify(w);
 for(const k of ['works','teach','adapt','prepare','aid']){
  const trial=R.compare(w,k,40);assert.deepEqual(trial,R.compare(w,k,40));assert.equal(JSON.stringify(w),before);
  if(k==='works')assert(trial.branches[0].water>trial.branches[1].water)
 }
 assert.throws(()=>R.compare(w,'dummy'));assert.throws(()=>R.compare(w,'works',9000))
});
test('99 · resume in the middle of building work and undo after a process restart',()=>{
 const w=wait(world(),s=>workers(s,'raise').length);
 const m=new Map([['genesis01',JSON.stringify({tick:w.tick,united:w})]]);
 let f=game(m);const saved=f('exportWorld()');
 f('paused=false;spanLeave("android",1000)');f=game(m);assert.equal(f('spanReturn("page",999999999)'),24);
 assert(f('s.united.away.capped'));assert.equal(f('spanReturn("android",999999999)'),0);
 f=game(m);assert(f('spanUndo()'));assert.equal(f('exportWorld()'),saved)
});
test('100 · incomplete estates and forged reserve counters do not replace a save',()=>{
 const f=game(new Map());assert(f('enterUnited(false,6)'));const before=f('exportWorld()');
 for(const mutation of ['c.towns.pop()','c.stats.stored++','c.towns[0].crop={size:500}','c.tests=[{}]','c.kin=[]']){
  assert(!f('(()=>{const x=JSON.parse(exportWorld()),c=x.world.united.commons;'+mutation+';return importWorld(JSON.stringify(x))})()'));assert.equal(f('exportWorld()'),before)
 }
});
