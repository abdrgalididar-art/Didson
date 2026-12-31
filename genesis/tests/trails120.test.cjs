const {test,assert,load}=require('./harness.cjs');
const R=require('../ui/united.js'),legacy=require('./fixtures/united100.json');
const copy=x=>JSON.parse(JSON.stringify(x));
const game=(m=new Map())=>load(m,...Array(26).fill(true),{start:'origin',seed:6}).run;
const sim=(w,n)=>{while(n-->0)R.step(w);R.validateImport(w);return w};
const until=(w,fn,max=50000)=>{while(!fn(w)&&max-->0)R.step(w);assert.ok(fn(w));R.validateImport(w);return w};
const find=(w,k)=>w.people.find(a=>a.work?.kind===k);
const world=(opts={})=>R.start(6,opts);
test('101 · migrate in-progress 100.0 harvest and workshop deliveries exactly once, protect original across restart',()=>{
 const old=copy(legacy.world),raw=JSON.stringify(old),m=new Map([['genesis01',raw]]);
 assert(old.united.people.some(a=>a.work?.kind==='community'&&a.work.load.length));
 assert(old.united.people.some(a=>a.work?.evaluation));
 const f=game(m),now=JSON.parse(f('exportWorld()')).world;
 assert.equal(now.united.v,600);assert.equal(now.tick,old.tick);
 assert.deepEqual(now.united.people.map(x=>x.work),old.united.people.map(x=>x.work));
 assert.equal(now.united.issued,old.united.issued);assert.equal(now.united.spent,old.united.spent);
 assert.equal(now.united.trails.since,old.tick);
 assert.equal(m.get('genesis.before120'),raw);assert.equal(f('runUnitedSpan(10)'),10);
 const g=game(m);assert(g('restore100()'));assert.equal(g('s.tick'),old.tick);
 assert.equal(m.get('genesis.before120'),raw);assert(g('openPrevious()'));assert.equal(g('s.tick'),old.tick+1200);
 const snap=copy(now);R.upgrade(now.united);assert.deepEqual(now,snap)
});
test('102–103 · a new source is found only after a successful return and all numbered goods are physical',()=>{
 const w=until(world(),w=>find(w,'field')),a=find(w,'field'),j=a.work,p=w.trails.spots[j.i];
 assert(j.explore);assert.equal(w.trails.stats.found,0);assert.equal(a.paths.length,0);
 sim(w,j.end-w.tick);assert(j.returning);assert.equal(j.load.length,1);assert.equal(p.founder,'');
 const x=j.load[0].n;assert(!w.homes[a.home].bin[j.k].some(t=>t.n===x));
 sim(w,j.end-w.tick);assert.equal(p.founder,a.id);assert.equal(a.paths[0].runs,1);
 assert.equal(w.homes[a.home].bin[j.k].filter(t=>t.n===x).length,1);
 assert.equal(p.report.by,a.id);assert.equal(p.report.day,Math.floor(j.begin/120));
 assert(w.people.filter(b=>b!==a).every(b=>b.paths.length===0))
});
test('104 · a courier lost on an expedition drops the exact unit without any delivery or report',()=>{
 const w=until(world(),w=>w.people.some(a=>a.work?.kind==='field'&&a.work.load?.length)),a=w.people.find(a=>a.work?.kind==='field'&&a.work.load?.length);
 const p=w.trails.spots[a.work.i],token=a.work.load[0].n;
 a.work.end=w.tick+125;a.life=a.age+1;sim(w,120-w.tick%120);
 assert(!w.people.some(b=>b.id===a.id));assert.equal(p.lost,1);
 assert.equal(w.loose.filter(g=>g.item.n===token).length,1);assert.equal(p.arrived,0);assert.equal(p.report,null)
});
test('105–107 · a lesson requires both residents and no credit is given until independent practice',()=>{
 const w=until(world(),w=>find(w,'routeLesson')),a=find(w,'routeLesson'),i=a.work.i,b=w.people.find(x=>x.id===a.work.teacher);
 assert.equal(b.work.pupil,a.id);assert(b.paths.find(p=>p.i===i).runs>=2);
 const failed=copy(w);const other=failed.people.find(x=>x.id===b.id);other.work=null;
 sim(failed,a.work.end-w.tick);assert(!failed.people.find(x=>x.id===a.id).paths.some(p=>p.i===i));
 assert(failed.trails.stats.interrupted);
 sim(w,a.work.end-w.tick);const know=a.paths.find(p=>p.i===i);assert.equal(know.runs,0);assert.equal(know.source,b.id);assert.equal(know.total,0);
 assert(!w.trails.stories.some(t=>t.who===a.id&&t.i===i));assert.match(R.answer(w,a.id,'Что за тропа?'),/ещё не проверял/)
});
test('108–110 · a sign costs one real unit. It can be read, expires, and does not erase memories',()=>{
 const w=until(world(),w=>find(w,'routeMark')),a=find(w,'routeMark'),j=a.work,p=w.trails.spots[j.i],x=j.load[0].n;
 assert(!p.sign);assert(!w.homes[a.home].bin[2].some(t=>t.n===x));
 sim(w,j.end-w.tick);assert.equal(p.sign.n,x);
 const end=p.sign.end;assert.equal(end-w.day,38);
 sim(w,end*120-w.tick);assert.notEqual(p.sign?.n,x);assert(w.trails.stats.vanished);
 assert(w.trails.stats.read);assert(w.people.some(a=>a.paths.some(r=>r.how==='sign')))
});
test('111 · a dated report changes actual departures, disabled reporting leaves stocks finite',()=>{
 const w=sim(world(),12000),off=sim(world({reports:false}),12000);
 assert(w.trails.stats.reports&&w.trails.stats.deferred);assert.equal(off.trails.stats.reports+off.trails.stats.deferred,0);
 assert(off.trails.spots.every(x=>x.report===null));assert.notEqual(w.trails.stats.dry,off.trails.stats.dry);
 for(const x of [w,off])for(const p of x.trails.spots)assert.equal(p.stock+p.taken,3+p.added)
});
test('112 · routes, telling, signs, and legacy teaching can be independently disabled',()=>{
 const a=sim(world({mentors:false}),15000),b=sim(world({marks:false}),15000),c=sim(world({teach:false}),15000),d=sim(world({routes:false}),15000);
 assert(a.trails.stats.read>0&&a.trails.stats.meetings===0);
 assert(b.trails.stats.read===0&&b.trails.stats.meetings>0);
 assert(c.trails.stats.loads>0&&c.trails.stats.passed===0);assert.equal(c.trails.stats.marked+c.totals.read+c.totals.taught,0);
 assert.equal(d.trails.stats.loads+d.trails.stats.found,0)
});
test('113–115 · a resident can use a two-link route after the mentor is gone. Verify cargo and date',()=>{
 const w=sim(world({previous:true}),20149),f=w.trails,e=f.stories[0];
 assert.equal(e.who,'U42');assert.equal(e.by,'U19');assert.deepEqual(e.chain,['U19','U3']);
 assert(e.after&&e.first&&e.how==='guide');assert.equal(w.totals.gifts,0);assert.equal(w.totals.firstGone,2);
 assert.equal(e.learned,127);assert.equal(w.commons.kin.find(x=>x.id===e.by).died,129);assert.equal(e.day,167);
 assert.deepEqual(w.homes[0].bin[1].filter(x=>x.by===e.who&&x.ref==='path-1').map(x=>x.n),[7580,7581]);
 assert.equal(e.duration,48);assert.equal(e.n,2);assert.equal(e.firstUnit,7580);assert.equal(f.stats.found,8)
});
test('116 · same-state experiments repeat across all conditions, no PRNG or live world edits',()=>{
 const w=sim(world({previous:true}),20149),raw=JSON.stringify(w);
 for(const k of ['routes','reports','mentors','marks','teach','works','aid','adapt','prepare']){
  const r=R.compare(w,k,40);assert.deepEqual(r,R.compare(w,k,40));assert.equal(raw,JSON.stringify(w));
  if(k==='routes'){
   assert.deepEqual(r.branches.map(b=>b.loss),[0,28]);assert.deepEqual(r.branches.map(b=>b.carried),[109,0])
  }
  if(k==='reports')assert.equal(r.branches[1].warned,0)
 }
});
test('117 · exact checkpoint through every field action, including empty returns',()=>{
 const w=world(),jobs=new Set();
 for(let i=0;i<40000&&jobs.size<7;i++){
  R.step(w);for(const a of w.people){
   const j=a.work;if(!j)continue;
   const k=j.kind==='field'?j.returning?(j.empty?'empty':'return'):'field':j.kind;
   if(!['field','return','empty','routeMark','routeRead','routeShow','routeLesson'].includes(k)||jobs.has(k))continue;
   const next=copy(w);R.validateImport(next);assert.deepEqual(sim(next,140),sim(structuredClone(w),140));jobs.add(k)
  }
 }
 assert.equal(jobs.size,7)
});
test('118 · span results, reload and exact undo restore signs, markers, carriers and witnesses',()=>{
 const m=new Map();let f=game(m);const w=until(world(),w=>find(w,'routeMark'));
 R.upgrade(w);const original=JSON.stringify({format:'genesis-world-1',world:{tick:w.tick,united:w}});
 assert(f('importWorld('+JSON.stringify(original)+')'));assert.equal(f('runUnitedSpan(24)'),24);assert(f('s.united.away.routes>0'));
 f=game(m);assert(f('spanUndo()'));assert.equal(f('exportWorld()'),original);
});
test('119 · malformed path, references or fabricated goods leave both save slots intact',()=>{
 const w=sim(world({previous:true}),20149),m=new Map(),f=game(m);
 R.upgrade(w);const raw=JSON.stringify({format:'genesis-world-1',world:{tick:w.tick,united:w}});
 assert(f('importWorld('+JSON.stringify(raw)+')'));
 const prev=m.get('genesis.previous.v1');
 for(const edit of ['f.spots.pop()','f.stats.gathered++','f.spots[1].stock++','f.stories[0].chain=[]','f.spots[0].x++','u.people[0].paths=[{}]','f.spots[0].report={}','f.events.push({})','u.v=100']){
  assert(!f('(()=>{const x=JSON.parse(exportWorld()),u=x.world.united,f=u.trails;'+edit+';return importWorld(JSON.stringify(x))})()'));
  assert.equal(f('exportWorld()'),raw);assert.equal(m.get('genesis.previous.v1'),prev)
 }
});
test('120 · autonomous world across many generations, stable archives, no gifts, no revived founders',()=>{
 const w=sim(world(),100000),f=w.trails;
 assert(w.depth>20&&w.people.length>1);assert.equal(w.totals.gifts,0);assert(w.totals.firstGone===2);
 assert.equal(f.stories.length,48);assert.equal(f.events.length,54);assert(w.people.every(a=>a.paths.length<=8));
 assert(f.stats.after>0&&f.stats.solo>100&&f.stats.meetings>100&&f.stats.read>100);
 assert.equal(w.totals.fed+w.commons.stats.shortMeals,w.commons.stats.lives);assert(Buffer.byteLength(JSON.stringify(w))<500000)
});
