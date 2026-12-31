const {test,assert,load}=require('./harness.cjs');
const R=require('../ui/united.js'),legacy=require('./fixtures/united120.json');
const copy=w=>JSON.parse(JSON.stringify(w));
const play=(storage=new Map())=>load(storage,...Array(26).fill(true),{start:'origin',seed:6}).run;
const seek=(w,fn,limit=30000)=>{while(!fn(w)&&w.tick<limit)R.step(w);assert.ok(fn(w),'expected event at '+w.tick);R.validateImport(w);return w};
const advance=(w,tick)=>seek(w,w=>w.tick>=tick,tick);
const where=(w,kind)=>w.people.find(a=>a.work?.kind===kind&&!a.work.returning);
const fresh=()=>R.start(6,{classic200:true});
let example;
function demo(){if(!example)example=advance(fresh(),26057);return copy(example)}
test('121–125 · 120.0 at a real return from a trail, exact backup and 24 day undo',()=>{
 const old=legacy.world,raw=JSON.stringify(old),m=new Map([['genesis01',raw]]);
 assert.ok(old.united.people.some(a=>a.work?.kind==='field'&&a.work.load?.length));
 const f=play(m),w=JSON.parse(f('exportWorld()')).world;
 assert.equal(w.united.v,400);assert.equal(w.united.horizon.since,old.tick);
 assert.deepEqual(w.united.people.map(x=>x.work),old.united.people.map(x=>x.work));
 for(const k of ['homes','trails','commons','issued','spent','totals'])assert.deepEqual(w.united[k],old.united[k]);
 assert.equal(m.get('genesis.before200'),raw);assert.equal(f('runUnitedSpan(24)'),24);
 assert(f('s.united.horizon.stats.awards>0'));assert(f('spanUndo()'));
 assert.deepEqual(JSON.parse(f('exportWorld()')).world,w);
 assert.equal(f('runUnitedSpan(10)'),10);const g=play(m);assert(g('restore120()'));
 assert.equal(g('s.tick'),old.tick);assert(g('openPrevious()'));assert.equal(g('s.tick'),old.tick+1200);
 assert.equal(m.get('genesis.before200'),raw);
 const migrated=copy(w.united);R.upgrade(migrated);assert.deepEqual(migrated,w.united)
});
test('126–133 · roles require work. A lesson alone does not grant skill, a real task does',()=>{
 const w=fresh(),a=w.people[0];assert.equal(a.trade.role,-1);
 seek(w,w=>w.horizon.stats.awards>0);assert(w.people.some(a=>a.trade.level>=1&&a.trade.xp[a.trade.role]>=3));
 seek(w,w=>!!where(w,'learnJob'));
 const pupil=where(w,'learnJob'),job=pupil.work,before=pupil.trade.xp[job.k];
 assert.equal(w.people.find(a=>a.id===job.teacher).work.kind,'showJob');
 advance(w,job.end);assert.equal(pupil.trade.training.by,job.teacher);assert.equal(pupil.trade.xp[job.k],before);
 seek(w,w=>w.horizon.stats.practice>0);
 const e=w.horizon.families[0],worker=w.people.find(a=>a.id===e.who);
 assert(worker.trade.xp[e.k]>=3);assert(worker.trade.learned.includes(e.k));
 assert(w.horizon.stats.saved>0);assert(w.horizon.stats.speeds>0)
});
test('134–140 · work, specialisation and confirmed lessons outlive founders',()=>{
 const w=demo(),f=w.horizon;
 assert.equal(w.totals.firstGone,2);assert(f.stats.legacy>0&&f.stats.changes>0);
 assert(f.families.some(x=>x.gone&&x.by==='U76'&&x.who==='U134'&&x.day>x.met));
 assert.equal(w.totals.gifts,0);assert(w.depth>=10);
 assert(w.people.some(a=>a.trade.level===3));assert(w.people.some(a=>a.trade.changes>0));
 // Check the fourth boundary separately. Residents have finite lifespans.
 const probe=fresh(),b=probe.people[0];
 for(let xp=1;xp<=42;xp++){
  R.horizon.earn(probe,b,4);
  assert.equal(b.trade.level,[3,9,20,42].filter(x=>xp>=x).length)
 }
 assert.equal(b.trade.role,4);R.validateImport(probe);
 assert.equal(advance(R.start(6,{apprentices:false}),6000).horizon.stats.tuition,0)
});
test('141–146 · the tenth physical delivery opens an empty bank. No settlement is spawned',()=>{
 const w=seek(fresh(),w=>!!where(w,'ford')),b=w.horizon.bridge;
 assert(b.yes>b.total/2&&b.total>=3);assert.equal(w.homes.length,4);
 const builder=where(w,'ford'),j=builder.work,item=j.load[0].n;
 assert(!w.homes[builder.home].bin[2].some(u=>u.n===item));assert(!b.parts.some(x=>x.n===item));
 advance(w,j.end);assert(b.parts.some(x=>x.n===item));
 seek(w,w=>b.parts.length===9);assert.equal(w.homes.length,4);assert.equal(w.trails.spots.length,8);
 const old=copy(w);seek(w,w=>b.opened!==null);
 assert.equal(b.parts.length,10);assert.equal(new Set(b.parts.map(x=>x.n)).size,10);
 assert(new Set(b.from).size>=2);assert(w.homes.slice(4).every(h=>!h.active&&h.bin.every(xs=>!xs.length)));
 assert.equal(w.homes.length,8);assert.equal(w.trails.spots.length,16);assert(w.people.every(a=>a.home<4));
 advance(old,w.tick);assert.deepEqual(old,w)
});
test('147–151 · real outgoing family carries food, water and raw parts to the highland',()=>{
 const family=w=>w.people.find(a=>a.work?.kind==='settle'&&a.work.dest>=4&&!a.work.returning);
 const w=seek(fresh(),family),a=family(w),j=a.work,d=w.homes[j.dest],items=j.load.map(t=>t.n);
 assert.equal(d.active,false);assert.equal(d.building,a.id);
 assert.deepEqual([0,1,2].map(k=>j.load.filter(u=>u.k===k).length),[3,3,2]);assert.equal(w.horizon.stats.joined,0);
 advance(w,j.end);assert.equal(d.migrant,a.id);assert.equal(a.home,d.i);
 assert(items.every(i=>d.bin.flat().some(u=>u.n===i)));assert.equal(w.horizon.stats.joined,1);
 seek(w,w=>w.homes.every(h=>h.active));assert(w.horizon.stats.crossings>=1);
 assert.equal(advance(R.start(6,{expansion:false}),12000).homes.length,4)
});
test('152–159 · workshop reserves are conserved and have a consumption history',()=>{
 const w=demo(),f=w.horizon,S=f.stats;
 assert(S.dew&&S.dried&&S.released&&S.carts&&S.times&&S.repaired&&S.retired);
 const stores=k=>f.camps.flatMap(c=>c.stores[k]);
 assert.equal(S.food+stores(0).length,S.dried);assert.equal(S.water+stores(1).length,S.dew);
 assert(stores(0).every(u=>Number.isInteger(u.rack)));assert(stores(1).every(u=>u.ref.startsWith('dew-')));
 assert.equal(S.invented,S.retired+f.camps.flatMap(c=>c.works.filter(Boolean)).length);
 assert.equal(new Set(f.designs).size,S.variants);assert(S.variants>3&&S.variants<=189)
});
test('160–169 · machines are judged on use. Idle designs, failures and local copies differ',()=>{
 const w=demo(),f=w.horizon;
 assert(f.proof.some(e=>!e.ok&&e.untested));assert(f.proof.some(e=>!e.ok&&!e.untested));
 assert(f.proof.every(e=>e.ok===(e.value>=3)));assert(f.stats.revised&&f.stats.borrowed&&f.stats.copies);
 const p=f.proof[0];assert.equal(p.k,2);assert.equal(p.serial,49);assert.equal(p.value,9);
 assert.equal(p.by,'U91');assert.equal(p.prior,'U9');assert.equal(p.at,3);assert.equal(p.source,1);
 assert.deepEqual(p.plan,[3,3]);assert(p.ok);assert(p.day>p.start)
});
test('170–179 · a broken agreement does not count as a successful delivery or lose the load',()=>{
 const current=w=>w.people.find(a=>a.work?.pledge&&!a.work.returning);
 const w=seek(fresh(),current),a=current(w),j=a.work,d=w.homes[j.dest],items=j.load.map(t=>t.n),f=w.horizon;
 const rel=f.camps[a.home].links[d.i];assert(rel.sent&&rel.received&&rel.until>w.day);
 assert(!d.bin[j.k].some(x=>items.includes(x.n)));
 const broken=copy(w),S=broken.horizon.stats;
 broken.homes[j.dest].closed=w.day+4;
 const before=S.failed;advance(broken,j.end);
 const back=broken.people.find(x=>x.id===a.id).work;
 assert(back.broken&&back.cancelled&&back.returning);assert.equal(S.failed,before+1);
 assert.deepEqual(back.load.map(x=>x.n),items);
 assert(!broken.homes[d.i].bin[j.k].some(x=>items.includes(x.n)));
 advance(w,j.end);assert(f.promises.some(x=>x.ok&&x.unit===items[0]));
 const final=demo(),t=final.horizon.stats;
 assert.equal(t.promised,t.fulfilled+t.failed+final.people.filter(a=>a.work?.pledge&&!a.work.returning).length)
});
test('180–185 · gifts require pickup. The actual rope is part of the bridge and the equipment wears out',()=>{
 const w=fresh(),h=w.homes[0],z=w.horizon.camps[0];
 for(const tag of R.horizon.gifts)assert(R.gift(w,2,h.x,h.y,0,tag));
 assert.equal(w.horizon.stats.gifts,0);const tokens=w.loose.map(x=>x.item.n);
 advance(w,1800);assert.deepEqual(z.stock.map(x=>x.unit.n),tokens);
 advance(w,13000);assert(w.horizon.bridge.parts.some(x=>x.n===tokens[3]));
 assert.equal(z.stock[3],null);assert.equal(z.stock[0],null);assert.equal(z.stock[1],null);assert(z.stock[2].left<30);
 assert(R.gift(w,2,500,100,0,'book'));assert.equal(w.loose.at(-1).x,500);R.validateImport(w)
});
test('186–191 · compare the exact same state, without changing its clock or its random stream',()=>{
 const w=demo(),s=JSON.stringify(w);
 const result=R.compare(w,'devices',40);
 assert.deepEqual(result.branches.map(x=>x.loss),[6,83]);assert.deepEqual(result.branches.map(x=>x.reserve),[65,0]);
 for(const option of R.horizon.options){
  const p=R.compare(w,option,5);assert.equal(p.start,w.tick);assert.equal(p.days,5);
  assert(p.branches.every(m=>[m.formed,m.used,m.devices,m.reserve,m.pact,m.cart,m.settled].every(Number.isFinite)))
 }
 assert.equal(JSON.stringify(w),s)
});
test('192–196 · ledger, devices, roles, bridge and pacts reject corrupt data. Both user slots remain intact',()=>{
 const w=demo(),store=new Map(),f=play(store),dump=x=>JSON.stringify({format:'genesis-world-1',world:{tick:x.tick,united:x}});
 assert(f('importWorld('+JSON.stringify(dump(w))+')'));const before=f('exportWorld()'),backup=store.get('genesis.previous.v1');
 for(const change of [
  b=>b.horizon.bridge.parts[1]=b.horizon.bridge.parts[0],b=>b.horizon.bridge.hands.pop(),
  b=>b.horizon.camps.flatMap(x=>x.works).find(Boolean).hp=100000,b=>b.people[0].trade.xp[0]=-1,
  b=>b.horizon.stats.released++,b=>b.horizon.camps[0].links[1].sent++,b=>b.horizon.stats.promised++
 ]){
  const b=copy(w);change(b);assert.throws(()=>R.validateImport(b));
  assert.equal(f('importWorld('+JSON.stringify(dump(b))+')'),false);
  assert.equal(f('exportWorld()'),before);assert.equal(store.get('genesis.previous.v1'),backup)
 }
 assert(f('runUnitedSpan(10)'));assert(f('spanUndo()'));assert.equal(f('exportWorld()'),before)
});
test('197–200 · survival is conditional, no rescues from nowhere during 11 days of drought',()=>{
 const w=advance(R.start(32,{isolated:true,classic200:true}),55*120);assert(w.ended);
 assert.equal(w.homes.length,4);assert.equal(w.people.length,0);assert.equal(w.totals.gifts,0);
 assert.equal(w.homes[0].bin[1].length,0);assert(w.homes[0].bin[0].length>0);
 assert.equal(w.totals.hunger,7);assert.equal(w.horizon.stats.crossings,0);
 assert.equal(w.crisisLog[0].day,45);assert.equal(w.storm,56)
});
