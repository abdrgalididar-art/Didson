const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const source=html.match(/<script>([\s\S]+)<\/script>/)[1];
function load(storage=new Map()){
  const nodes=new Map();
  const noop=()=>{};
  const canvas={clearRect:noop,fillText:noop,beginPath:noop,arc:noop,fill:noop,fillRect:noop};
  const element=()=>({textContent:'',innerHTML:'',append:noop,getContext:()=>canvas});
  let seed=0x12345678;const math=Object.create(Math);math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  const ctx={Math:math,document:{getElementById(id){if(!nodes.has(id))nodes.set(id,element());return nodes.get(id)},createElement:element},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},setInterval:noop,confirm:()=>true,console};
  ctx.window=ctx;vm.createContext(ctx);vm.runInContext(source,ctx);
  return {storage,run:(js)=>vm.runInContext(js,ctx),nodes};
}
function prepared(run){
  run("s.tick=480;s.x=180;s.y=140;s.peer.x=190;s.peer.y=140;s.hunger=s.thirst=s.fatigue=s.peer.hunger=s.peer.thirst=s.peer.fatigue=0;s.curiosity=s.peer.curiosity=100;s.trust=s.peer.trust=20;s.objects=[{i:3,x:180,y:140},{i:37,x:190,y:140},{i:5,x:200,y:140}];measureScience(s,3,'mass',s.tick);measureScience(s.peer,37,'mass',s.tick);");
  assert.equal(run('proposeProject(s)'),true);
}
function agreed(run){prepared(run);run('s.tick++;projectTick(s)');assert.equal(run('s.projects.stats.accepted'),1)}
function firstProof(run){agreed(run);run('s.tick++;projectAction(s,s,s.peer,null)');assert.equal(run('s.projects.stats.measurementsA'),1)}
function advance(run){
  run("for(let j=0;j<150&&s.projects.active;j++){s.tick++;projectAction(s,s,s.peer,null);projectAction(s,s.peer,s,null);projectTick(s)}");
}
const json=(run,expr)=>JSON.parse(run('JSON.stringify('+expr+')'));
test('new worlds and older backups start without fictitious projects',()=>{
  const {run}=load();
  assert.equal(run('s.projects.active'),null);
  assert.equal(run('s.projects.since'),0);
  assert.equal(run('projectModel(s,s.peer)'),null);
  assert.equal(JSON.parse(run('makeAISnapshot(s,s)')).project,undefined);
  const save=json(run,'JSON.parse(exportWorld())');delete save.world.projects;save.world.tick=1000;
  assert.equal(run('importWorld('+JSON.stringify(JSON.stringify(save))+')'),true);
  assert.equal(run('s.projects.since'),1000);
  assert.equal(run('s.projects.nextAt'),1480);
  assert.equal(run('s.projects.stats.proposed'),0);
});
test('separate proposal and consent cannot be replaced by model context or one partner',()=>{
  const {run,nodes}=load();prepared(run);
  assert.equal(run('s.projects.active.proposer'),'A');
  assert.equal(run('s.projects.active.decisions.B'),null);
  assert.equal(run('s.projects.active.accepted'),null);
  assert.equal(run('projectAction(s,s,s.peer,null)'),false);
  run('projectTick(s);draw()');
  assert.equal(run('s.projects.stats.accepted'),0);
  assert.match(nodes.get('projectReport').textContent,/Переговоры/);
  assert.equal(JSON.parse(run('makeAISnapshot(s.peer,s)')).project.state,'proposal');
  run('s.tick++;projectTick(s);draw()');
  assert.equal(run('s.projects.active.accepted'),481);
  assert.ok(run('s.projects.active.roles.A!==s.projects.active.roles.B'));
  assert.equal(run('s.projects.active.decisions.B.tick'),481);
  assert.equal(run('s.projects.stats.measurementsA+s.projects.stats.measurementsB'),0);
  assert.match(nodes.get('projectReport').textContent,/Независимые измерения/);
});
test('refusing due to trust or need is independent of the initiator',()=>{
  for(const reason of ['s.peer.trust=-1','s.peer.thirst=95']){
    const {run}=load();prepared(run);run(reason+';s.tick++;projectTick(s)');
    assert.equal(run('s.projects.active'),null);
    assert.equal(run('s.projects.stats.declined'),1);
    assert.equal(run('s.projects.history[0].decisions.A.accept'),true);
    assert.equal(run('s.projects.history[0].decisions.B.accept'),false);
    assert.equal(run('s.projects.stats.accepted'),0);
    assert.equal(run('s.projects.stats.completed'),0);
  }
});
test('a distant recipient may leave a proposal unanswered',()=>{
  const {run}=load();prepared(run);run('s.peer.x=345;s.peer.y=265;s.tick+=61;projectTick(s)');
  assert.equal(run('s.projects.active'),null);
  assert.equal(run('s.projects.history[0].outcome'),'expired');
  assert.equal(run('s.projects.history[0].decisions.B'),null);
});
test('personal goals and high-priority needs preempt joint work',()=>{
  const {run}=load();agreed(run);
  run("s.planning.active=createPlan(s,'discover:5',s.tick)");
  assert.equal(run('projectAction(s,s,s.peer,null)'),false);
  run('s.planning.active=null;s.thirst=95;s.objects.push({i:1,x:s.x,y:s.y})');
  assert.equal(run("projectAction(s,s,s.peer,'water')"),false);
  run('s.tick++;agentStep(s.peer,s)');
  assert.ok(run('s.thirst<40'));
  assert.equal(run('s.projects.stats.measurementsA'),0);
  run('s.tick++;projectAction(s,s,s.peer,null)');
  assert.equal(run('s.projects.stats.measurementsA'),1);
});
test('physical proximity, two fresh proofs and rendezvous are required',()=>{
  const {run}=load();agreed(run);
  run('s.x=30;s.y=30;s.tick++;projectAction(s,s,s.peer,null)');
  assert.equal(run('s.projects.active.proofs.A'),null);
  assert.ok(run('s.x>30&&s.y>30'));
  run('s.x=180;s.y=140;s.tick++;projectAction(s,s,s.peer,null);projectTick(s)');
  assert.equal(run('s.projects.stats.measurementsA'),1);
  assert.equal(run('s.projects.stats.completed'),0);
  assert.equal(run('s.projects.active.proofs.B'),null);
  assert.ok(run('!s.peer.science.facts[3]?.metrics.hardness'));
  assert.equal(JSON.parse(run('makeAISnapshot(s,s)')).project.state,'measured');
  run('s.x=30;s.y=30;s.tick++;projectAction(s,s.peer,s,null);projectTick(s)');
  assert.equal(run('s.projects.stats.measurementsB'),1);
  assert.equal(run('s.projects.stats.completed'),0);
  assert.ok(run('s.projects.active.meeting!==null'));
  advance(run);
  const h=json(run,'s.projects.history[0]');
  assert.equal(h.outcome,'completed');
  assert.equal(h.result,run('relationOf("hardness",properties[3].hardness,properties[37].hardness)'));
  assert.equal(h.proofs.A.value,run('properties[3].hardness'));
  assert.equal(h.proofs.B.value,run('properties[37].hardness'));
  assert.equal(run('s.projects.stats.measurementsA'),1);
  assert.equal(run('s.projects.stats.measurementsB'),1);
  assert.equal(run('s.projects.tested[0]'),h.key);
  assert.ok(run('!s.science.facts[37]?.metrics.hardness&&!s.peer.science.facts[3]?.metrics.hardness'));
  assert.ok(run('s.science.testimony.claims.some(c=>c.key==="fact:37:hardness"&&c.from==="B"&&c.status==="pending")'));
  assert.ok(run('s.peer.science.testimony.claims.some(c=>c.key==="fact:3:hardness"&&c.from==="A"&&c.status==="pending")'));
});
test('partial project persists through import and restart without remeasuring',()=>{
  const {run,storage}=load();firstProof(run);
  const partial=json(run,'s.projects');
  const saved=run('exportWorld()');
  assert.equal(run('importWorld('+JSON.stringify(saved)+')'),true);
  assert.deepEqual(json(run,'s.projects'),partial);
  const reopened=load(storage);
  assert.deepEqual(json(reopened.run,'s.projects'),partial);
  advance(reopened.run);
  assert.equal(reopened.run('s.projects.stats.completed'),1);
  assert.equal(reopened.run('s.projects.stats.measurementsA'),1);
  assert.deepEqual(json(reopened.run,'s.projects.history[0].proofs.A'),partial.active.proofs.A);
});
test('replication has two independent contact measurements and a rotated proposer',()=>{
  const {run}=load();agreed(run);advance(run);
  assert.equal(run('s.projects.stats.completed'),1);
  run('s.tick=s.projects.nextAt;s.hunger=s.thirst=s.fatigue=s.peer.hunger=s.peer.thirst=s.peer.fatigue=0;s.curiosity=s.peer.curiosity=100;proposeProject(s)');
  assert.equal(run('s.projects.active.proposer'),'B');
  assert.equal(run('projectDef(s.projects.active.key).kind'),'repeat');
  assert.equal(run('s.projects.active.roles.A'),run('s.projects.active.roles.B'));
  run('s.tick++;projectTick(s)');
  assert.equal(run('s.projects.active.proofs.A'),null);
  assert.equal(run('s.projects.active.proofs.B'),null);
  advance(run);
  assert.equal(run('s.projects.stats.completed'),2);
  assert.equal(run('s.projects.history[0].result'),'EQ');
  assert.equal(run('s.projects.stats.measurementsA'),2);
  assert.equal(run('s.projects.stats.measurementsB'),2);
});
test('loss of the second object archives a partial project without granting completion',()=>{
  const {run}=load();firstProof(run);
  run('s.objects=s.objects.filter(o=>o.i!==s.projects.active.roles.B);s.tick+=481;projectTick(s)');
  assert.equal(run('s.projects.active'),null);
  assert.equal(run('s.projects.history[0].outcome'),'interrupted');
  assert.ok(run('s.projects.history[0].proofs.A!==null'));
  assert.equal(run('s.projects.history[0].proofs.B'),null);
  assert.equal(run('s.projects.stats.completed'),0);
  assert.equal(run('s.projects.tested.length'),0);
});
test('invalid roles, future measurements and fabricated result fields do not restore as valid records',()=>{
  const {run}=load();firstProof(run);
  const saved=json(run,'JSON.parse(exportWorld())');
  const malformed=JSON.parse(JSON.stringify(saved));malformed.world.projects.active.roles.A=999;
  assert.equal(run('importWorld('+JSON.stringify(JSON.stringify(malformed))+')'),true);
  assert.equal(run('s.projects.active'),null);
  saved.world.projects.active.proofs.B={tick:99999,value:3};saved.world.projects.active.meeting={x:180,y:140};
  assert.equal(run('importWorld('+JSON.stringify(JSON.stringify(saved))+')'),true);
  assert.equal(run('s.projects.active.proofs.B'),null);
  assert.equal(run('s.projects.active.meeting'),null);
  advance(run);
  const finished=json(run,'JSON.parse(exportWorld())');finished.world.projects.history[0].result='LT';
  assert.equal(run('importWorld('+JSON.stringify(JSON.stringify(finished))+')'),true);
  assert.equal(run('s.projects.history[0].result'),'GT');
});
test('long autonomous simulation includes genuine completed comparison and replication and bounded data',()=>{
  const {run}=load();
  run('for(let i=0;i<types.length;i++)add(i);for(let j=0;j<4000;j++){if(j%30===0&&s.objects.length<37){add(0);add(1)}step()}');
  const v=json(run,'s.projects');
  assert.ok(v.stats.completed>=2);
  assert.ok(v.stats.declined>0);
  assert.ok(v.history.some(p=>p.outcome==='completed'&&p.key.startsWith('compare:')));
  assert.ok(v.history.some(p=>p.outcome==='completed'&&p.key.startsWith('repeat:')));
  for(const p of v.history.filter(x=>x.outcome==='completed')){
    assert.ok(p.decisions.A.accept&&p.decisions.B.accept&&p.proofs.A.tick>=p.accepted&&p.proofs.B.tick>=p.accepted);
    assert.ok(p.meeting&&v.tested.includes(p.key));
  }
  assert.ok(v.history.length<=18&&v.tested.length<=96&&Buffer.byteLength(run('exportWorld()'),'utf8')<524288);
  const saved=run('exportWorld()');
  assert.equal(run('importWorld('+JSON.stringify(saved)+')'),true);
  assert.deepEqual(json(run,'s.projects'),v);
});
