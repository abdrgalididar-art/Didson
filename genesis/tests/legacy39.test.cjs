const {test,assert,load,read}=require('./harness.cjs');
const fresh=(storage=new Map())=>load(storage,...Array(26).fill(true),{start:'origin',seed:3});
let saves;
function start(stage){
 saves??=require('./village39.cjs')();
 const {run,storage}=fresh();
 const raw=saves[stage];
 assert(run('importWorld('+JSON.stringify(raw)+')'));
 assert.deepEqual(read(run,'s.life.legacy'),JSON.parse(raw).world.life.legacy);
 return {run,storage};
}
const link="s.life.legacy.links.find(x=>x.to==='C6'&&x.skill==='hauling')";
const snapshot='[s.tick,s.life.legacy,s.life.pacts,s.life.origin.groups,s.life.discoveries,s.life.conflict,s.life.kitchen]';
test('39 · observing a mentor does not count as work or create an object',()=>{
 const {run}=start('lesson'),record=read(run,link);
 assert.equal(record.from,'C1');assert.equal(record.used,null);
 const before=read(run,'[s.objects.length,s.life.population.vocations.profiles.C6.skills.hauling,s.life.population.community.stored]');
 run("GenesisLegacy.practiced(s,'C6','hauling');GenesisLegacy.after(s);GenesisLegacy.stories(s)");
 assert.deepEqual(read(run,link),record);
 assert.deepEqual(read(run,'[s.objects.length,s.life.population.vocations.profiles.C6.skills.hauling,s.life.population.community.stored]'),before);
 run('batching=true;for(let n=0;n<650&&!'+link+'.used;n++)step(true)');
 const learned=read(run,link);
 assert(learned.used>learned.at);
 assert.equal(run('s.life.population.vocations.profiles.C6.skills.hauling.last'),learned.used);
});
test('39 · a teacher leaves the active population while the apprentice retains the technique and uses it after a restart',()=>{
 const {run,storage}=start('departure');
 assert.equal(run(link+'.left'),run('s.tick'));
 assert.equal(run(link+'.again'),null);
 assert(!run("s.life.population.members.some(c=>c.id==='C1')"));
 assert(!run("Object.keys(s.life.conflict.memory).some(k=>k.split('.').includes('C1'))"));
 const old=read(run,snapshot);assert(run('persistWorld()'));
 const resumed=fresh(storage).run;
 assert.deepEqual(read(resumed,snapshot),old);
 assert(resumed("GenesisLegacy.preference(s,'C6','hauling')>0"));
 // Material prospecting changes when the successor next hauls stock. Observe up to 40 days; only real successful hauling counts.
 resumed('batching=true;for(let n=0;n<4800&&!'+link+'.again;n++)step(true)');
 const r=read(resumed,link);
 assert(r.again>r.left&&r.left>r.used);
 assert.equal(resumed('s.life.population.vocations.profiles.C6.skills.hauling.last'),r.again);
});
test('39 · the map, learning chain, prior group, moves, truce and gift recipe survive a round trip',()=>{
 const {run}=start('world');
 const x=read(run,'GenesisLegacy.stories(s)[0]');
 assert(x.continues&&x.confirmed);
 assert.deepEqual(x.steps.map(r=>r.from).concat(x.steps.at(-1).to),['B','C1','C6']);
 assert(x.steps[0].used<x.steps[1].at);
 const g=read(run,'s.life.legacy.groups'),rows=read(run,'s.life.legacy.events');
 assert(g.some(h=>h.ended!==null)&&g.some(h=>h.ended===null&&h.members.length>h.original.length));
 for(const kind of ['move','truce','trade','pact','plan','complete','discovery','death','birth','split'])assert(rows.some(e=>e.kind===kind),kind);
 for(const e of rows.filter(e=>e.kind==='discovery')){
  const d=read(run,'GenesisDiscoveries.find(s,'+JSON.stringify(e.key)+')');
  assert.equal(e.tick,d.tick);assert.deepEqual(e.people,d.by);
 }
 assert.equal(run('s.life.pacts.links.length'),1);
 const old=read(run,snapshot);
 for(let n=0;n<3;n++){assert(run('importWorld(exportWorld())'));run('GenesisLegacy.after(s);GenesisLegacy.stories(s)')}
 assert.deepEqual(read(run,snapshot),old);
});
test('39 · unsupported links, cycles, future completions and invalid group records are rejected',()=>{
 const {run}=start('world');
 run(`const legacy=s.life.legacy;
  legacy.links.unshift({from:'C6',to:'C6',skill:'crafting',older:1,younger:2,at:s.tick},
   {from:'C998',to:'C6',skill:'cooking',older:1,younger:2,at:s.tick},
   {from:'A',to:'C4',skill:'research',older:0,younger:1,at:s.tick+1});
  legacy.events.unshift({kind:'discovery',key:'not-an-item',tick:s.tick,groups:[],people:['B']});
  legacy.groups.unshift({id:'G99',formed:90,first:90,original:['A','A'],members:['A','A'],ended:100});
  const last=${link};last.used=s.tick+1;last.again=s.tick+2;`);
 assert(run('importWorld(exportWorld())'));
 assert.equal(run(link+'.used'),null);assert.equal(run(link+'.again'),null);
 assert(run("s.life.legacy.links.every(x=>x.from!==x.to&&x.from!=='C998'&&x.at<=s.tick)"));
 assert(run("!s.life.legacy.groups.some(g=>g.id==='G99')&&!s.life.legacy.events.some(e=>e.key==='not-an-item')"));
});
test('39 · migration from before community memory does not invent past membership, travel or work',()=>{
 const {run}=start('world');
 run('delete s.life.legacy');
 const before=read(run,'[s.tick,s.life.pacts,s.life.discoveries,s.life.origin.groups,s.objects.length]');
 assert(run('importWorld(exportWorld())'));
 assert.deepEqual(read(run,'[s.tick,s.life.pacts,s.life.discoveries,s.life.origin.groups,s.objects.length]'),before);
 assert.equal(run('s.life.legacy.since'),before[0]);
 assert.equal(run("s.life.legacy.events.filter(e=>e.kind==='move').length"),0);
 assert(run("s.life.legacy.events.filter(e=>e.kind==='discovery').every(e=>!e.groups.length)"));
 assert(run('s.life.legacy.groups.every(g=>g.first===s.tick)'));
 const first=read(run,'s.life.legacy');
 assert(run('importWorld(exportWorld())'));assert.deepEqual(read(run,'s.life.legacy'),first);
});
test('39 · one visit is not a migration, a second real rest changes home, repeated processing stays idempotent',()=>{
 const {run}=start('world');
 run(`const c=s.life.population.members.find(x=>x.id==='C6'),t=s.life.population.territories,h=t.outposts[0];
  h.condition=1;c.x=h.x;c.y=h.y;delete s.life.legacy.homes.C6;
  const rest=()=>{c.fatigue=68;c.hunger=8;c.thirst=7;s.tick+=125;
    GenesisTerritories.action(s,s.life.population,c,()=>true);GenesisLegacy.after(s);GenesisLegacy.after(s)};
  rest()`);
 assert.equal(run("GenesisLegacy.home(s,'C6')"),'camp');
 const old=run("s.life.legacy.events.filter(e=>e.kind==='move').length");
 run('rest()');assert.equal(run("GenesisLegacy.home(s,'C6')"),run('h.id'));
 assert.equal(run("s.life.legacy.events.filter(e=>e.kind==='move').length"),old+1);
});
test('39 · a pact ending on this tick releases a cross-group meal and its ingredients before reload',()=>{
 const {run}=start('world');
 run(`const k=s.life.kitchen,alliance=s.life.pacts.links[0];
  const fire=s.town.sites.find(t=>t.kind==='hearth');
  for(const i of [0,1]){
   placeObject(s,i,fire.x,fire.y);lifeObjectKeys(s);GenesisFood.ensureIds(s);
   GenesisProvenance.gift(s,s.objects.at(-1));
  }
  const [fruit,drink]=s.objects.slice(-2),meals=k.meals;
  k.job={reader:'A',cook:'C6',pan:s.objects.find(o=>o.i===49).uid,book:null,
    apple:fruit.foodUid,water:drink.foodUid,start:s.tick-10,since:s.tick,
    phase:'stir',read:true,placed:true,beats:1};
  alliance.since=alliance.last=s.tick-1319;
  const reserved=s.objects.filter(o=>GenesisKitchen.reserved(s,o));
  GenesisKitchen.before(s)`);
 assert(run('reserved.length===3&&!!k.job&&GenesisPacts.linked(s,"A","C6")'));
 run('step(true)');
 assert.equal(run('s.life.pacts.log[0].why'),'quiet');
 assert.equal(run('k.job'),null);
 assert(run("k.meals===meals&&k.history[0].kind==='apart'&&k.history[0].tick===s.tick"));
 assert(run("!GenesisKitchen.isMember(s,'A')&&!GenesisKitchen.isMember(s,'C6')"));
 assert(run("reserved.every(o=>s.objects.includes(o)&&!GenesisKitchen.reserved(s,o))"));
 const prior=read(run,'[s.life.kitchen,s.life.legacy.events,s.objects.map(o=>o.provenanceId)]');
 assert(run('importWorld(exportWorld())'));
 assert.deepEqual(read(run,'[s.life.kitchen,s.life.legacy.events,s.objects.map(o=>o.provenanceId)]'),prior);
});
test('39 · archive stays bounded and a new solitary world has no inherited lessons',()=>{
 const {run}=start('world');
 run(`for(let i=0;i<200;i++){s.tick++;s.life.population.lifeplans.log=[{kind:'start',actor:'C6',tick:s.tick,goal:'supplies'}];GenesisLegacy.after(s)}`);
 assert.equal(run('s.life.legacy.events.length'),160);
 assert(run("makeNewWorld('origin')"));
 assert.deepEqual(read(run,'[s.life.legacy.links,s.life.legacy.groups,s.life.legacy.events,s.life.legacy.homes]'),[[],[],[],{}]);
});
