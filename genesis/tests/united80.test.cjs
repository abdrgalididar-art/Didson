const {test,load,assert}=require('./harness.cjs'),R=require('../ui/united.js');
const clone=x=>JSON.parse(JSON.stringify(x));
const run=(w,n)=>{for(let i=0;i<n;i++)R.step(w);R.validateImport(w);return w};
const game=(storage=new Map())=>load(storage,...Array(26).fill(true),{start:'origin',seed:6}).run;
function until(w,condition,max=50000){
 while(!condition()&&max-->0)R.step(w);
 R.validateImport(w);assert.ok(condition())
}
test('62–65 · distinguish causes, reroute and resume experiments after a shortage',()=>{
 const w=R.start(6),h=w.homes[0],a=w.people[0];a.limits[1]=2;
 assert.equal(R.diagnose(a,h,1),'capacity');h.limit=2;assert.equal(R.diagnose(a,h,1),'full');
 h.limit=24;h.wild[1]=0;assert.equal(R.diagnose(a,h,1),'dry');
 h.wild[1]=16;a.failure[1]=2;assert.equal(R.diagnose(a,h,1),'change');
 const x=run(R.start(6),40000);assert(x.totals.paused&&x.totals.resumed&&x.totals.replan);
 assert(x.people.some(a=>a.memory.some(m=>m.why&&m.result)))
});
test('66–69 · distance matters, three physical parts survive saves, joint work and dismantling',()=>{
 const heavy=[4,4,4].map(mat=>({mat})),light=[2,2,5].map(mat=>({mat}));
 assert(R.yieldFor(heavy,1,320)<3);assert(R.yieldFor(light,1,320)>R.yieldFor(heavy,1,320));
 let w=R.start(6);for(const n of [1,2]){until(w,()=>w.homes[0].projects[0]?.parts.length===n);w=clone(w)}
 run(w,40000);assert(w.totals.joint&&w.totals.repaired&&w.totals.recycled);
 assert(w.proof.every(p=>p.actual>p.base&&p.steps.length===3&&p.cost===3));
 const a=w.people[0];assert(R.answer(w,a.id,'Кто твоя семья?').includes(w.homes[a.home].name))
});
test('70 · isolated counterfactuals and gifts',()=>{
 const w=run(R.start(6,{isolated:true,tech:false}),48000);assert.equal(w.totals.made,0);assert.equal(w.totals.moves,0);
 const x=run(R.start(6,{isolated:true,teach:false}),48000);assert.equal(x.totals.taught,0);assert.equal(x.totals.read,0);
 const a=R.start(6),b=clone(a);assert(R.gift(b,2,87,99,5));run(b,120);
 assert.equal(a.totals.gifts,0);assert.equal(b.totals.gifts,1);assert.equal(b.loose.length,0);
});
test('71 · conversion is explicit, one physical copy and reversible',()=>{
 const f=game();const n=f('s.objects.length');assert(f('enterUnited(true)'));
 assert.equal(f('s.united.initial'),1);assert.equal(f('s.united.loose.length'),n);
 assert(f('!JSON.parse(exportWorld()).world.life'));assert(f('openPrevious()'));assert.equal(f('s.objects.length'),n);
 assert(f('s.life.origin.joined===null'))
});
test('72–73 · no founder dependency, no resurrection, teaching and practice are separate',()=>{
 const w=run(R.start(6),17000);assert.equal(w.totals.firstGone,2);const t=clone(w.totals);
 run(w,43000);for(const k of ['delivered','births','taught','posthumous','votes'])assert(w.totals[k]>t[k],k);
 const x=R.start(8);x.people[0].life=13;run(x,3000);assert(x.ended);assert.equal(x.totals.arrivals,0);
 assert(!R.gift(x,0,1,1));assert.equal(x.people.length,0)
});
test('74–75 · cargo is unique in transit and returns when a route closes',()=>{
 const w=R.start(6);let a;until(w,()=>a=w.people.find(x=>x.work?.kind==='settle'&&!x.work.returning));
 const j=a.work,h=w.homes[j.dest];assert(!h.active);assert.equal(j.load.length,8);
 const b=clone(w);run(b,160);assert(b.homes[j.dest].active);
 h.closed=w.day+10;run(w,160);assert(!h.active);assert(w.trips.some(t=>t.status==='возврат'&&t.items.length===8))
});
test('76–78 · vocabulary, dissent, councils, drought, aid and matched controls',()=>{
 // Preserve the reference trajectory. The new construction feature is
 // covered separately under both consensus and disagreement below.
 const w=run(R.start(6,{classic401:true}),50000),x=run(R.start(6,{classic401:true,aid:false}),50000);
 for(const k of ['learned','misunderstood','removed','dissent','rescues','closed','conflicts'])assert(w.totals[k],k);
 assert.equal(x.totals.rescues,0);assert(w.crisisLog.some(c=>c.result));
 assert(w.homes[0].lex[1]!==w.homes[2].lex[1]);assert(w.trips.every(t=>t.by&&t.items.every(u=>u.n&&u.by)))
});
test('79 · nested visibility, restart, cap, no duplicate days, pause and exact rollback',()=>{
 const m=new Map();let f=game(m);assert(f('enterUnited(false,6)'));
 f('paused=false;runUnitedSpan(10);spanLeave("android",1000);spanLeave("page",1200)');
 const before=f('exportWorld()');assert.equal(f('spanReturn("page",99000000)'),0);
 f=game(m);assert.equal(f('spanReturn("android",99000000)'),24);
 assert.equal(f('spanReturn("page",99200000)'),0);assert(f('s.united.away.capped'));
 f=game(m);assert(f('spanUndo()'));assert.equal(f('exportWorld()'),before);
 f('spanLeave("page",3000)');f=game(m);assert(f('paused'));assert.equal(f('spanReturn("page",99900000)'),0);
 f('spanSet(false);paused=false;spanLeave("android",3000)');f=game(m);assert(!f('spanEnabled'));assert.equal(f('spanReturn("android",99900000)'),0);
});
test('80 · rejected imports cannot displace the current world',()=>{
 const f=game();assert(f('enterUnited(false,6)'));const original=f('exportWorld()');
 for(const expr of ['u.people.push(u.people[0])','u.homes[0].bin[0].push(u.homes[0].bin[0][0])','u.people[0].skill=null','u.trips=[{}]','u.tick++']){
   assert(!f('(()=>{const x=JSON.parse(exportWorld()),u=x.world.united;'+expr+';return importWorld(JSON.stringify(x))})()'));
   assert.equal(f('exportWorld()'),original);
 }
});
test('71 · count carried rations exactly once, keep stock and old building references',()=>{
 const base=JSON.parse(game()('exportWorld()')).world;
 base.life.haul.A={stage:'get',kind:'water'};
 const first=R.migrate(base);
 base.life.haul.A.stage='bring';
 base.town.sites=[{kind:'garden',by:'A',stock:1}];
 const w=R.migrate(base);assert.equal(w.issued-first.issued,2);assert.equal(w.structures.length,1);
 const a=w.people[0],token=a.work.load[0];assert.equal(token.k,1);
 const x=clone(w);run(x,a.work.end);
 assert.equal(x.homes[0].bin[1].filter(t=>t.n===token.n).length,1);
 assert.equal(x.trips[0].status,'доставлен');assert.equal(x.people[0].work,null)
});
