const {load,test,assert,read}=require('./harness.cjs');
const full=(storage=new Map())=>load(storage,...Array(26).fill(true));
function glade(){
  const game=full();
  assert.equal(game.run("makeNewWorld('origin')"),true);
  return game;
}
test('33.0 moving a free item keeps its provenance, composition, identity and count across reload',()=>{
  const {run,storage}=glade();
  const ids=read(run,'s.objects.map(o=>o.provenanceId)');
  const old=read(run,'s.objects.find(o=>o.i===5)');
  assert.equal(run("const book=s.objects.find(o=>o.i===5);meadowMove(s,book,68,133)"),'');
  assert.ok(run('s.objects.includes(book) && s.objects.length===9 && persistWorld()'));
  for(const fn of [run,full(storage).run]){
    assert.deepEqual(read(fn,'s.objects.map(o=>o.provenanceId)'),ids);
    assert.deepEqual(read(fn,'s.objects.find(o=>o.i===5)'),{...old,x:68,y:133});
  }
});
test('33.0 a late job, consumption, world swap or invalid drop cannot create a replacement',()=>{
  const {run}=glade();
  run('const pan=s.objects.find(o=>o.i===49);const pos=[pan.x,pan.y];');
  for(const loc of ['NaN,60','100,Infinity','33,-1','400,8'])assert.ok(run('meadowMove(s,pan,'+loc+')'));
  run("s.life.production.jobs.A={uid:pan.uid}");
  assert.match(run('meadowMove(s,pan,45,188)'),/^A · /);
  assert.ok(run('pos[0]===pan.x && pos[1]===pan.y'));
  run('delete s.life.production.jobs.A;s.objects.splice(s.objects.indexOf(pan),1)');
  assert.ok(run('meadowMove(s,pan,45,188) && s.objects.length===8'));
  assert.ok(run("makeNewWorld('origin') && meadowMove(s,pan,45,188) && s.objects.length===9"));
  assert.equal(run('meadowMove(s,s.objects[0],360,0)'), '');
  assert.deepEqual(read(run,'[s.objects[0].x,s.objects[0].y]'),[343,18]);
});
test('33.0 independent pantry and workshop ID spaces cannot block the wrong item',()=>{
  const {run}=glade();
  run('const item=i=>s.objects.find(o=>o.i===i),apple=item(0),book=item(5),water=item(1)');
  assert.ok(run('apple.foodUid===book.uid'));
  run('s.life.foodSystem.jobs.A={ids:[apple.foodUid],water:water.foodUid}');
  assert.equal(run('meadowOwners(s).get(apple).owner'),'A');
  assert.equal(run('meadowOwners(s).get(water).owner'),'A');
  assert.equal(run('meadowMove(s,book,82,60)'),'');
  run("s.life.logistics.jobs.C1={uid:book.uid};delete s.life.foodSystem.jobs.A");
  assert.equal(run('meadowOwners(s).get(book).owner'),'C1');
  assert.match(run('meadowMove(s,book,97,99)'),/доставка/);
  assert.equal(run('meadowMove(s,apple,97,99)'),'');
});
test('33.0 reserves parts, live experiments, jobs, construction and exact nearby targets without writing a world',()=>{
  const {run}=glade();
  run("const byType=i=>s.objects.find(o=>o.i===i);s.craftTools.push({creator:'A',ids:[byType(3).uid]});s.life.active={left:byType(5).uid,right:byType(7).uid,lead:'B',stage:'carry'};s.life.population.civic.active={ids:[byType(30).uid],contributors:['C1']};s.life.materials.jobs.C2={inputUid:byType(48).uid};s.life.technology.job={ids:[byType(49).uid],actor:'C3'};target=byType(47);s.x=target.x;s.y=target.y");
  const state=run('JSON.stringify(s)');
  assert.deepEqual(read(run,'[3,5,7,30,48,49,47].map(i=>meadowOwners(s).get(byType(i)).owner)'),['A','B','B','C1','C2','C3','A']);
  assert.ok(run('s.objects.filter(o=>o.uid).every(o=>meadowMove(s,o,82,134))'));
  assert.equal(run('JSON.stringify(s)'),state);
});
test('33.0 actual handoff preserves a carried item, then the recipient alone consumes it',()=>{
  const {run}=full();
  run("s.x=50;s.y=100;s.peer.x=150;s.peer.y=100;s.hunger=57;s.thirst=20;s.fatigue=8;s.peer.thirst=10;s.peer.hunger=12;s.peer.fatigue=12;s.objects=[{i:0,x:180,y:100},{i:1,x:75,y:92},{i:4,x:132,y:140}];const fruit=s.objects[0]");
  assert.ok(run("requestAid(s,'A','food')"));
  assert.equal(run('meadowOwners(s).get(fruit).owner'),'B');
  run("for(let i=0;i<40&&s.aid.active?.phase==='fetch';i++)step()");
  assert.ok(run("s.aid.active?.phase==='carry'&&aidResource(s)===fruit"));
  assert.match(run('meadowMove(s,fruit,10,10)'),/^B · /);
  run("for(let i=0;i<60&&s.aid.active;i++)step()");
  assert.ok(run("s.aid.history[0].result==='served'&&!s.objects.includes(fruit)&&meadowMove(s,fruit,90,90)"));
});
test('33.0 observation is read-only during the actual arrival and a second founder can receive a gift',()=>{
  const {run}=glade();
  run('batching=true;for(let i=0;i<450;i++){step(true);const a=JSON.stringify(s);const owners=meadowOwners(s);if(a!==JSON.stringify(s))throw Error("mutation "+i);for(const o of s.objects)if((lifeReserved(s).has(o.uid)||GenesisFood.reserved(s,o))&&!owners.has(o))throw Error("unprotected "+i)}');
  assert.ok(run('s.life.origin.joined===360 && !originSolo(s)'));
  assert.ok(run('placeObject(s,48,223,118)'));
  assert.deepEqual(read(run,'[s.objects.at(-1).x,s.objects.at(-1).y]'),[223,118]);
});
test('33.0 the first real contact locks exactly one item, survives a save and expires on the next step',()=>{
  const {run}=glade();
  run('batching=true;for(let n=0;n<45&&!s.life.origin.solo.last;n++)step(true)');
  assert.ok(run('s.life.origin.solo.last?.tick===s.tick&&s.life.origin.solo.last.kind==="explore"'));
  assert.ok(run("meadowOwners(s).size===1&&[...meadowOwners(s).values()][0].owner==='A'"));
  const id=run('[...meadowOwners(s).keys()][0].provenanceId');
  run('const seen=[...meadowOwners(s).keys()][0];placeObject(s,seen.i,s.x,s.y);lifeObjectKeys(s)');
  assert.ok(run('meadowMove(s,seen,120,111) && !meadowMove(s,s.objects.at(-1),122,88)'));
  assert.ok(run('importWorld(exportWorld())'));
  assert.equal(run('[...meadowOwners(s).keys()][0].provenanceId'),id);
  run('step(true)');
  assert.equal(run('meadowOwners(s).size'),0);
});
test('33.0 when another founder checks an experiment, the marker follows the checker',()=>{
  const {run}=full();
  run("const specimens=s.objects.filter(o=>o.uid).slice(0,2);s.life.active={lead:'A',left:specimens[0].uid,right:specimens[1].uid,stage:'test'}");
  assert.ok(run("specimens.every(o=>meadowOwners(s).get(o).owner==='A')"));
  run("s.life.active.stage='check'");
  assert.ok(run("specimens.every(o=>meadowOwners(s).get(o).owner==='B' && meadowMove(s,o,41,55))"));
});
