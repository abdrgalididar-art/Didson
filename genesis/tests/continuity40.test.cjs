const {load,test,assert,read}=require('./harness.cjs');
const game=(storage=new Map(),isolated=false)=>load(storage,...Array(26).fill(true),{seed:3,start:'origin',isolated});
const view='[s.tick,s.life.continuity,s.life.legacy,s.life.grove.supply,s.life.spring.supply,s.life.population.governance.rules,s.life.discoveries]';
const wake=(run,n)=>run('batching=true;for(let n=0;n<'+n+';n++)step(true)');
test('40 · a solo founder, no manufactured history, and a read-only journal',()=>{
 const {run}=game();
 assert.equal(run('GenesisContinuity.report(s).now.people'),1);
 assert.equal(run('GenesisContinuity.report(s).days.length'),1);
 const raw=run('exportWorld()');
 run('for(const n of [10,30,100,200]){const x=GenesisContinuity.report(s,n);x.days[0].people=0;x.events.length=0}');
 assert.equal(run('exportWorld()'),raw);
 wake(run,120);
 assert.equal(run('s.life.continuity.days.length'),2);
 run('GenesisContinuity.after(s);GenesisContinuity.after(s)');
 assert.equal(run('s.life.continuity.days.length'),2);
});
test('40 · only completed steps count, retries and successful restarts retain their own cause and date',()=>{
 const {run}=game();
 run(`s.life.population.serial=1;s.tick=360;
 const event={goal:'baker',stage:2,actor:'C1',tick:s.tick,kind:'retry',reason:'unavailable'};
 const plan={since:140,blocked:'materials',retries:0};
 GenesisContinuity.plan(s,event,plan);
 GenesisContinuity.plan(s,{...event,kind:'stage'},plan);
 s.tick+=20;plan.retries++;plan.since=360;
 GenesisContinuity.plan(s,{...event,tick:s.tick,kind:'stage'},plan)`);
 const e=read(run,'GenesisContinuity.report(s).events');
 assert.equal(e.length,2);assert.deepEqual(e.map(x=>x.kind),['resume','retry']);
 assert.equal(e[1].wait,'materials');assert.equal(e[1].stage,2);assert.equal(e[0].tick,380);
 assert.equal(run("GenesisContinuity.report(s).totals.completed"),0);
});
test('40 · 100-day limits, actual stock, one new apprentice and late first practice',()=>{
 const {run}=game();
 run(`for(let i=1;i<=240;i++){
  s.tick=i*120;s.life.chains.baked=i;
  GenesisContinuity.after(s);
 }
 s.life.stock.food=['A','B'];s.life.population.community.stock.food=['C1'];
 GenesisContinuity.lesson(s,false);GenesisContinuity.lesson(s,true);`);
 for(const n of [10,30,100]){
  const x=read(run,'GenesisContinuity.report(s,'+n+')');
  assert.equal(x.days.length,n+1);assert.equal(x.totals.bread,n);
  assert.equal(x.now.food,3);assert.equal(x.totals.lessons,1);assert.equal(x.totals.used,1);
 }
 assert.equal(run('s.life.continuity.days.length'),101);
});
test('40 · old saves start a local history and forged or future facts are ignored',()=>{
 const {run}=game();wake(run,249);
 run('delete s.life.continuity');
 assert(run('importWorld(exportWorld())'));
 assert.equal(run('s.life.continuity.since'),249);
 assert.equal(run('GenesisContinuity.report(s).totals.born'),0);
 run(`const h=s.life.continuity;
 h.days.push({...h.days[0],tick:360},{...h.days[0],people:9},{...h.days[0],tick:249,bread:99999});
 h.events.push({tick:300,kind:'resume'},{kind:'retry',goal:'toString',reason:'needs',actor:'C1',tick:249,since:249,stage:0});`);
 assert(run('importWorld(exportWorld())'));
 assert.deepEqual(read(run,'[s.life.continuity.days.length,s.life.continuity.events.length]'),[1,0]);
 assert(run("makeNewWorld('origin')"));assert.equal(run('s.life.continuity.since'),0);
});
test('40 · partially completed training keeps work and effort, a save cannot create a reward',()=>{
 const E=require('../ui/evolution.js');
 const c={id:'C1',parent:'A',born:0,health:100,hunger:0,thirst:0,fatigue:0,x:100,y:100};
 const p={members:[c]},w={tick:360,life:{population:p,foodSystem:{skills:{C1:{harvest:1}}}}};
 p.evolution=E.restore(null,w.tick,p.members);
 const turn=()=>{w.tick++;const prev=E.before(w,p,c,'food');c.x+=1;E.record(w,p,c,'food',true,prev);E.after(w,p)};
 const loadAgain=()=>{
  const raw=JSON.parse(JSON.stringify(p.evolution));
  p.evolution=E.restore(raw,w.tick,p.members);E.resume(w,raw);E.after(w,p);
 };
 for(let i=0;i<159;i++)turn();
 const before={...p.evolution.people.C1.all.food};
 loadAgain();loadAgain();
 assert.deepEqual(p.evolution.people.C1.all.food,before);assert.equal(p.evolution.stats.success,0);
 turn();assert.equal(p.evolution.stats.failed,1);
 loadAgain();w.tick++;w.life.foodSystem.skills.C1.harvest++;E.after(w,p);
 assert.equal(p.evolution.stats.success,1);loadAgain();E.after(w,p);assert.equal(p.evolution.stats.success,1);
});
test('40 · the effective date of a normal reserve rule survives reload, future dates do not',()=>{
 const G=require('../ui/governance.js');
 const old=G.restore(null,120,[]);old.rules.water.since=999;
 const next=G.restore(old,360,[]);
 assert.equal(next.rules.food.since,120);assert.equal(next.rules.water.since,360);
});
test('40 · a running village with lessons, food and tools survives app restart, import and backup recovery',()=>{
 const {run,storage}=game(new Map(),true);
 wake(run,4300);
 const live=read(run,view),journal=read(run,'GenesisContinuity.report(s,100)');
 assert.ok(journal.totals.lessons>0&&journal.totals.born>0);
 assert.equal(journal.totals.lessons,run('s.life.legacy.links.length'));
 assert.equal(journal.totals.used,run('s.life.legacy.links.filter(e=>e.used!==null).length'));
 assert(run('checkpoint()&&persistWorld()'));
 const reloaded=game(storage,true).run;assert.deepEqual(read(reloaded,view),live);
 assert(reloaded('importWorld(exportWorld())'));assert.deepEqual(read(reloaded,view),live);
 assert(reloaded('checkpoint()'));wake(reloaded,170);
 assert(reloaded('openPrevious()'));assert.deepEqual(read(reloaded,view),live);
 assert.equal(reloaded('importWorld("{")'),false);assert.deepEqual(read(reloaded,view),live);
});
test('40 · the offline size check includes Cyrillic text, emojis and surrogate boundaries',()=>{
 const H=require('../ui/healthcheck.js');
 for(const s of ['Журнал','🌿 Мир','\ud800','🌊'.repeat(147),'⌘','\u0000\u007f\u0080\u0800'])assert.equal(H.byteLength(s),Buffer.byteLength(s));
});
test('40 · a thirsty courier can miss the deadline. The same physical portion can then be recovered exactly once',()=>{
 const E=require('../ui/exchange.js'),H=require('../ui/healthcheck.js');
 const a={id:'C19',born:0,x:78,y:109,hunger:37,thirst:73,fatigue:46,health:100};
 const b={...a,id:'C20',thirst:10,hunger:12,fatigue:5,x:185,y:49};
 const p={members:[a,b]},w={tick:30574,life:{population:p,healthcheck:H.restore(null,30574),camp:{x:200,y:100}}};
 const raw={tokens:[{id:'E26',kind:'food',owner:'C19',state:'carried',gatherer:'C15',before:2,after:1,acquired:30108,x:185,y:49}],
   jobs:{C19:{kind:'deliver',token:'E26',start:30395}}};
 const e=p.exchange=E.restore(raw,w.tick,p.members);
 const cargo=e.tokens[0];
 E.after(w,p);assert.equal(cargo.owner,'C19');
 w.tick++;E.after(w,p);E.after(w,p);
 assert.equal(e.jobs.C19,undefined);assert.equal(w.life.healthcheck.recovered,1);
 assert.deepEqual([cargo.id,cargo.x,cargo.y,cargo.state,cargo.owner],['E26',185,49,'abandoned',null]);
 assert.deepEqual(E.restore(raw,w.tick,p.members).tokens,e.tokens);
 w.tick+=12-w.tick%12;
 assert(E.action(w,p,b,()=>true));
 assert.equal(e.tokens.length,1);assert.equal(cargo.owner,'C20');assert.equal(cargo.gatherer,'C15');
 assert.equal(e.recovered,1);assert.equal(e.gathered,0);assert.equal(e.trades,0);
});
