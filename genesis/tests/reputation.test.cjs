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
function fulfillA(run){
  agreed(run);
  run('s.tick++;projectAction(s,s,s.peer,null);projectTick(s)');
  assert.equal(run('s.projects.active.agreement.roles.A.receipt'),482);
  assert.equal(run('s.projects.active.proofs.B'),null);
}
function runUntilExpiry(run,{role='B',blocked='none',steps=110}={}){
  const actor=role==='B'?'s.peer':'s';
  if(blocked==='need')run(actor+'.thirst=95');
  if(blocked==='absent')run('s.objects=s.objects.filter(o=>o.i!==s.projects.active.roles.'+role+')');
  if(blocked==='none')run(actor+".planning.active=createPlan("+actor+",'discover:5',s.tick)");
  run('for(let i=0;i<'+steps+';i++){s.tick++;projectAction(s,'+actor+','+(role==='B'?'s':'s.peer')+',null);projectTick(s)}');
  run('s.tick=Math.max(s.tick,s.projects.active.lastProgress+481,s.projects.active.terms.due+1);projectTick(s)');
  assert.equal(run('s.projects.active'),null);
}
test('new personal profiles have no evidence about partner promises',()=>{
  const {run,nodes}=load();
  for(const who of ['s','s.peer']){
    assert.equal(run('reputationEstimate('+who+').score'),50);
    assert.equal(run('reputationEstimate('+who+').evidence'),0);
    assert.equal(run(who+'.reputation.history.length'),0);
    assert.equal(run('reputationModel('+who+')'),null);
  }
  assert.match(nodes.get('reputationA').textContent,/нет достаточных данных/);
});
test('the offered deadline is explicit; a refusal or expiry does not create an obligation',()=>{
  const {run}=load();prepared(run);
  assert.equal(run('s.projects.active.terms.due'),900);
  assert.equal(run('s.projects.active.agreement'),undefined);
  assert.equal(JSON.parse(run('makeAISnapshot(s.peer,s)')).project.due,900);
  run('s.peer.trust=-1;s.tick++;projectTick(s)');
  assert.equal(run('s.projects.stats.declined'),1);
  assert.equal(run('s.reputation.history.length+s.peer.reputation.history.length'),0);
  const second=load().run;prepared(second);second('s.peer.x=345;s.peer.y=265;s.tick+=61;projectTick(s)');
  assert.equal(second('s.projects.stats.expired'),1);
  assert.equal(second('s.reputation.history.length+s.peer.reputation.history.length'),0);
});
test('a measured role alone cannot generate reputation points; actual delivery and settlement are needed',()=>{
  const {run}=load();agreed(run);
  run('s.peer.x=345;s.peer.y=265;s.tick++;projectAction(s,s,s.peer,null);projectTick(s)');
  assert.ok(run('s.projects.active.proofs.A'));
  assert.equal(run('s.projects.active.agreement.roles.A.receipt'),null);
  assert.equal(run('s.peer.reputation.counts.kept'),0);
  assert.equal(run('s.reputation.counts.kept'),0);
  run('s.peer.x=190;s.peer.y=140;s.tick++;projectTick(s)');
  assert.equal(run('s.projects.active.agreement.roles.A.receipt'),483);
  assert.ok(run('s.peer.science.testimony.claims.some(c=>c.key==="fact:3:hardness"&&c.from==="A")'));
  assert.equal(run('s.peer.science.facts[3]?.metrics.hardness'),undefined);
  assert.equal(run('s.peer.reputation.counts.kept'),0);
  advance(run);
  assert.equal(run('s.peer.reputation.counts.kept'),1);
  assert.equal(run('s.reputation.counts.kept'),1);
  assert.equal(run('reputationEstimate(s).score'),60);
  assert.equal(run('reputationEstimate(s.peer).score'),60);
});
test('one agent delivers and the other has ample available time but does not perform its role',()=>{
  const {run}=load();fulfillA(run);runUntilExpiry(run,{});
  assert.equal(run('s.projects.history[0].outcome'),'interrupted');
  assert.equal(run('s.projects.history[0].agreement.roles.B.opportunity'),111);
  assert.equal(run('s.peer.reputation.counts.kept'),1);
  assert.equal(run('s.reputation.counts.missed'),1);
  assert.equal(run('reputationEstimate(s).score'),40);
  assert.equal(run('reputationEstimate(s.peer).score'),60);
  assert.equal(run('s.reputation.history[0].partner'),'B');
  assert.equal(run('s.peer.reputation.history[0].partner'),'A');
  const stats=JSON.parse(run('makeAISnapshot(s,s)')).reputation;
  assert.deepEqual(stats,{score:40,n:1});
  assert.equal(run('worldviewBias(s,"social:0").score')<run('worldviewBias(s.peer,"social:0").score'),true);
  assert.ok(run('reputationBias(s)<0&&reputationBias(s.peer)>0'));
  const before=run('evaluateProject(s,s.projects.history[0],"A").score');
  run('s.reputation.counts.missed=0');
  assert.ok(run('evaluateProject(s,s.projects.history[0],"A").score')>before);
});
test('urgent needs and missing resources excuse the individual without harming trust',()=>{
  for(const blocked of ['need','absent']){
    const {run}=load();fulfillA(run);runUntilExpiry(run,{blocked});
    assert.equal(run('s.reputation.counts.excused'),1);
    assert.equal(run('s.reputation.counts.missed'),0);
    assert.equal(run('reputationEstimate(s).score'),50);
    assert.equal(run('reputationEstimate(s).evidence'),0);
    assert.equal(run('s.peer.reputation.counts.kept'),1);
    assert.ok(run('s.projects.history[0].agreement.roles.B.blocked.'+blocked+'>=110'));
  }
});
test('a prior personal plan is a recorded blocker, not an invented breach',()=>{
  const {run}=load();prepared(run);
  run("s.peer.planning.active=createPlan(s.peer,'discover:5',s.tick);s.tick++;projectTick(s);s.tick++;projectAction(s,s,s.peer,null);projectTick(s)");
  assert.equal(run('s.projects.active.agreement.roles.B.prior.id'),'discover:5');
  run('for(let j=0;j<110;j++){s.tick++;projectTick(s)};s.tick=s.projects.active.lastProgress+481;projectTick(s)');
  assert.equal(run('s.reputation.counts.excused'),1);
  assert.equal(run('s.reputation.counts.missed'),0);
  assert.ok(run('s.projects.history[0].agreement.roles.B.blocked.prior>=110'));
});
test('a real measurement that never reaches the other agent remains unverified',()=>{
  const {run}=load();agreed(run);
  run('s.peer.x=345;s.peer.y=265;s.tick++;projectAction(s,s,s.peer,null);projectTick(s);s.tick+=481;projectTick(s)');
  assert.equal(run('s.peer.reputation.counts.unverified'),1);
  assert.equal(run('s.peer.reputation.counts.kept'),0);
  assert.equal(run('reputationEstimate(s.peer).score'),50);
});
test('late delivery is distinguished from failure and timely contribution',()=>{
  const {run}=load();agreed(run);
  run('s.peer.x=345;s.peer.y=265;s.tick++;projectAction(s,s,s.peer,null);projectTick(s)');
  run('s.tick=s.projects.active.terms.due+1;s.peer.x=190;s.peer.y=140;projectTick(s);projectAction(s,s.peer,s,null);projectTick(s)');
  assert.equal(run('s.projects.stats.completed'),1);
  assert.equal(run('s.peer.reputation.counts.late'),1);
  assert.equal(run('s.reputation.counts.late'),1);
  assert.equal(run('reputationEstimate(s).score'),50);
  assert.equal(run('reputationEstimate(s).evidence'),1);
});
test('ongoing contract and individual receipts survive reload; assessments are never counted twice',()=>{
  const {run,storage}=load();fulfillA(run);
  const p=json(run,'s.projects.active');
  const save=run('exportWorld()');
  assert.equal(run('importWorld('+JSON.stringify(save)+')'),true);
  const reopened=load(storage);
  assert.deepEqual(json(reopened.run,'s.projects.active'),p);
  advance(reopened.run);
  const a=json(reopened.run,'s.reputation'),b=json(reopened.run,'s.peer.reputation');
  const final=reopened.run('exportWorld()');
  assert.equal(reopened.run('importWorld('+JSON.stringify(final)+')'),true);
  reopened.run('assessAgreement(s,s.projects.history[0])');
  assert.deepEqual(json(reopened.run,'s.reputation'),a);
  assert.deepEqual(json(reopened.run,'s.peer.reputation'),b);
});
test('a 0.21 project with partial results is not retrospectively called a promise',()=>{
  const {run}=load();fulfillA(run);
  const save=json(run,'JSON.parse(exportWorld())');
  delete save.world.reputation;delete save.world.peer.reputation;
  delete save.world.projects.active.terms;delete save.world.projects.active.agreement;
  assert.equal(run('importWorld('+JSON.stringify(JSON.stringify(save))+')'),true);
  assert.equal(run('s.projects.active.terms'),undefined);
  advance(run);
  assert.equal(run('s.projects.stats.completed'),1);
  assert.equal(run('s.reputation.history.length+s.peer.reputation.history.length'),0);
});
test('malformed deadline and future receipt cannot be restored as verified delivery',()=>{
  const {run}=load();fulfillA(run);
  const original=json(run,'JSON.parse(exportWorld())'),bad=JSON.parse(JSON.stringify(original));
  bad.world.projects.active.terms.due+=999;
  assert.equal(run('importWorld('+JSON.stringify(JSON.stringify(bad))+')'),true);
  assert.equal(run('s.projects.active.terms'),undefined);
  original.world.projects.active.agreement.roles.A.receipt=99999;
  assert.equal(run('importWorld('+JSON.stringify(JSON.stringify(original))+')'),true);
  assert.equal(run('s.projects.active.agreement.roles.A.receipt'),null);
  assert.equal(run('s.peer.reputation.counts.kept'),0);
});
test('long simulation produces bounded, distinct social experience and preserves it through import',()=>{
  const {run}=load();
  run('for(let i=0;i<types.length;i++)add(i);for(let j=0;j<5000;j++){if(j%30===0&&s.objects.length<37){add(0);add(1)}step()}');
  assert.ok(run('s.projects.stats.completed>=2'));
  assert.ok(run('s.reputation.counts.kept>0&&s.peer.reputation.counts.kept>0'));
  for(const name of ['s','s.peer']){
    const v=json(run,name+'.reputation');
    assert.ok(v.history.length<=40);
    assert.equal(new Set(v.history.map(x=>x.serial)).size,v.history.length);
    assert.ok(run('makeAISnapshot('+name+',s).length<=1500'));
  }
  const a=json(run,'s.reputation'),b=json(run,'s.peer.reputation'),save=run('exportWorld()');
  assert.equal(run('importWorld('+JSON.stringify(save)+')'),true);
  assert.deepEqual(json(run,'s.reputation'),a);
  assert.deepEqual(json(run,'s.peer.reputation'),b);
  assert.ok(Buffer.byteLength(save,'utf8')<524288);
});
