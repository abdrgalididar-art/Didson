const {test,load,assert,read}=require('./harness.cjs');
const full=(storage=new Map())=>load(storage,...Array(26).fill(true));
const at={},K='s.life.kitchen',J=K+'.job';
// Take snapshots of one uninterrupted, autonomous game. No editor or action
// injection supplies any of the inputs in the control case.
function fixture(stage){
 if(!at.read){
  const {run}=full();
  run("makeNewWorld('origin');batching=true");
  const snapshots=run(`(()=>{
    const states={};
    for(let n=0;n<4800&&!states.teach;n++){
      step(true);
      const k=s.life.kitchen,j=k.job;
      if(j&&!states[j.phase])states[j.phase]=exportWorld();
      if(j?.phase==='gather'&&(j.apple||j.water)&&!states.fetch)states.fetch=exportWorld();
      if(j?.phase==='stir'&&j.beats===15&&!states.last)states.last=exportWorld();
      if(k.meals&&!states.share)states.share=exportWorld();
      if(k.history[0]?.kind==='teach')states.teach=exportWorld();
    }
    return states;
  })()`);
  Object.assign(at,snapshots);
 }
 assert.ok(at[stage],'missing real phase '+stage);
 const game=full();
 assert.ok(game.run('importWorld('+JSON.stringify(at[stage])+')'));
 game.run('batching=true');
 return game;
}
test('book, pan, real deliveries and a meal, in order, in a live group',()=>{
 const {run}=fixture('share');
 assert.deepEqual(read(run,K+'.history.map(e=>e.kind).reverse()'),['read','show','gather','stir','share']);
 assert.ok(run(K+'.first.reader!=='+K+'.first.cook'));
 assert.deepEqual(read(run,'Object.keys('+K+'.known).sort()'),['A','B']);
 assert.equal(run(K+'.meals'),1);
 assert.equal(run(K+'.first.memory'),false);
 assert.equal(run("s.life.origin.groups.some(g=>g.members.includes('A')&&g.members.includes('B'))"),true);
 const {run:show}=fixture('show');
 assert.ok(show(J+'.read&&'+J+'.placed'));
 assert.ok(show('Math.hypot(s.x-s.peer.x,s.y-s.peer.y)<=14'));
 assert.equal(show(K+'.meals'),0);
});
test('the same supplies do not unlock the group method without a pair, book, pan or fire',()=>{
 for(const [change,expected] of [['',true],['s.life.origin.groups=[]',false],
   ['s.objects=s.objects.filter(o=>o.i!==5)',false],['s.objects=s.objects.filter(o=>o.i!==49)',false],
   ["s.town.sites=s.town.sites.filter(t=>t.kind!=='hearth')",false]]){
  const {run}=fixture('read');
  run("s.life.kitchen.job=null;s.tick+=6-s.tick%6;s.life.active=null;s.life.behavior.offers=[{tick:s.tick}];s.hunger=s.thirst=s.fatigue=s.peer.hunger=s.peer.thirst=s.peer.fatigue=20;s.trust=s.peer.trust=50;");
  run(change+';GenesisKitchen.before(s)');
  assert.equal(run('!!'+J),expected,change);
  assert.equal(run(K+'.meals'),0);
 }
});
test('items are reserved on the collection tick and every phase survives a restart',()=>{
 for(const phase of ['read','show','gather','fetch','stir','last','share','teach']){
  const {run,storage}=fixture(phase);
  const previous=JSON.parse(at[phase]).world.life.kitchen;
  assert.deepEqual(read(run,K),previous,phase);
  assert.ok(run('persistWorld()'));
  assert.deepEqual(read(full(storage).run,K),previous,'restart '+phase);
 }
 const {run}=fixture('fetch');
 assert.ok(run('s.objects.some(o=>o.foodUid&&GenesisKitchen.reserved(s,o)&&GenesisFood.reserved(s,o))'));
});
test('locked food and tools resist dragging. A split releases the same objects with no cooked result',()=>{
 const {run}=fixture('stir');
 run('const held=s.objects.filter(o=>GenesisKitchen.reserved(s,o));');
 assert.equal(run('held.length'),4);
 const before=read(run,'held');
 assert.ok(run('held.every(o=>meadowOwners(s).has(o)&&meadowMove(s,o,51,53))'));
 run('s.life.origin.groups=[];GenesisKitchen.before(s)');
 assert.equal(run(J),null);assert.equal(run(K+'.history[0].kind'),'apart');
 assert.equal(run(K+'.meals'),0);
 assert.ok(run('held.every(o=>s.objects.includes(o)&&!GenesisKitchen.reserved(s,o))'));
 assert.deepEqual(read(run,'held'),before);
});
test('shared dish has exactly two traceable ingredients and the hunger relief of one dish',()=>{
 const {run}=fixture('last');
 run(`const keys=[s.life.kitchen.job.apple,s.life.kitchen.job.water];
 const refs=keys.map(key=>s.objects.find(o=>o.foodUid===key).provenanceId);
 const cookedBefore=s.life.foodSystem.stats.cook;
 s.hunger=s.peer.hunger=40;s.thirst=s.peer.thirst=s.fatigue=s.peer.fatigue=10;step(true)`);
 assert.equal(run(K+'.meals'),1);
 assert.ok(run('Math.abs(s.hunger+s.peer.hunger-15.406)<.01'));
 assert.equal(run('s.life.foodSystem.stats.cook-cookedBefore'),1);
 assert.ok(run('!s.objects.some(o=>keys.includes(o.foodUid))'));
 assert.ok(run("refs.every(id=>s.life.provenance.items[id].state==='consumed')"));
 assert.ok(run("refs[0]!==refs[1]&&refs.every(id=>s.life.provenance.items[id].product&&s.life.provenance.items[id].product===s.life.provenance.items[refs[0]].product)"));
 assert.ok(run('importWorld(exportWorld())'));
 run('GenesisKitchen.after(s);GenesisKitchen.after(s);for(let n=0;n<15;n++)step(true)');
 assert.equal(run(K+'.meals'),1);
});
test('missing inputs or lost hearth cannot earn a meal. The remaining fruit stays available',()=>{
 for(const remove of ['s.objects=s.objects.filter(o=>o.foodUid!==s.life.kitchen.job.water)',"s.town.sites=[]"]){
  const {run}=fixture('last');
  run('const fruit=s.life.kitchen.job.apple;'+remove+';GenesisKitchen.before(s)');
  assert.equal(run(K+'.meals'),0);assert.equal(run(J),null);
  assert.ok(run('s.objects.some(o=>o.foodUid===fruit&&!GenesisFood.reserved(s,o))'));
 }
});
test('urgent thirst pauses a shared preparation and idle time never counts as stirring',()=>{
 const {run}=fixture('stir');
 run('s.thirst=92;step(true); GenesisKitchen.after(s)');
 assert.equal(run(J+'.beats'),0);assert.equal(run(K+'.meals'),0);
});
test('a student needs an actual meeting, learns once and can later cook from memory',()=>{
 const {run}=fixture('teach');
 run('const e=s.life.kitchen.history[0],p=techActor(s,e.cook),t=techActor(s,e.reader)');
 assert.ok(run('e.cook.startsWith("C")&&townRange(p,t)<=20&&s.life.kitchen.known[e.cook]===s.tick'));
 assert.ok(run("s.life.origin.events.some(q=>q.kind==='lesson'&&q.from===e.reader&&q.to===e.cook&&q.tick===s.tick)"));
 run(`const initial=s.life.kitchen.known[e.cook];s.life.kitchen.next=0;
 s.tick+=6-s.tick%6;s.life.origin.groups=[{members:[e.cook,e.reader]}];s.life.active=null;
 s.objects=s.objects.filter(o=>o.i!==5);s.town.active=null;s.aid.active=null;s.norms.active=null;
 for(const a of [p,t])a.hunger=a.thirst=a.fatigue=10;
 p.born=Math.min(s.tick-420,p.born);delete s.life.population.territories.jobs[p.id];delete s.life.population.regional.routes[p.id];
 s.life.population.lifeplans.people[p.id].plan=null;
 placeObject(s,0,150,128);lifeObjectKeys(s);GenesisFood.ensureIds(s);
 GenesisProvenance.gift(s,s.objects.at(-1)); GenesisBehavior.offer(s,s.objects.at(-1));GenesisKitchen.before(s)`);
 assert.equal(run(J+'?.book'),null);
 assert.ok(run('GenesisKitchen.isMember(s,p.id)'));
 assert.ok(run('s.life.kitchen.known[e.cook]===initial'));
});
test('malformed or future jobs are discarded without stealing world objects',()=>{
 for(const mutation of ['j.cook=j.reader','j.pan=-1','j.start=s.tick+1','j.water=j.apple','j.book=null']){
  const {run}=fixture('last'),before=read(run,'s.objects.map(o=>o.provenanceId)');
  assert.ok(run('const j=s.life.kitchen.job;'+mutation+';importWorld(exportWorld())'));
  assert.equal(run(J),null);assert.equal(run(K+'.meals'),0);
  assert.deepEqual(read(run,'s.objects.map(o=>o.provenanceId)'),before);
 }
});
