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
function comfortable(run){run('s.hunger=s.thirst=s.fatigue=0;s.curiosity=100;s.peer.hunger=s.peer.thirst=s.peer.fatigue=0;s.peer.x=340;s.peer.y=260;s.trust=0;')}
function startPair(run,a,b){comfortable(run);run("s.objects=[{i:"+a+",x:180,y:140},{i:"+b+",x:300,y:140}];measureScience(s,"+a+",'mass',0);s.tick=1;updatePlanner(s,s.peer,null)")}
test('ordinary contact produces one measured property and enables a non-recipe hypothesis',()=>{
  const {run}=load();comfortable(run);
  run('s.objects=[{i:12,x:s.x,y:s.y},{i:37,x:300,y:230}]');
  assert.equal(run('scienceCandidates(s,s.objects).length'),0);
  run('s.tick=1;agentStep(s.peer)');
  assert.equal(run('s.experience[12]'),1);
  assert.equal(run('Object.keys(s.science.facts[12].metrics).length'),1);
  assert.equal(run('s.science.facts[12].metrics.mass.value'),run('properties[12].mass'));
  assert.equal(run('s.science.facts[37]'),undefined);
  assert.ok(run("scienceCandidates(s,s.objects).some(x=>x.id==='hypothesis:12:37:mass')"));
  assert.ok(run("!recipes.some(r=>r.a===12&&r.b===37)"));
  assert.equal(run('Object.keys(s.peer.science.facts).length'),0);
});
test('forecasts use known observations, not the hidden ground-truth value',()=>{
  const {run}=load();startPair(run,3,37);
  assert.equal(run('s.planning.active.id'),'hypothesis:3:37:mass');
  const forecast=run('JSON.stringify(hypothesisForecast(s,hypothesisDefinition("hypothesis:3:37:mass")))');
  assert.equal(run('s.science.facts[37]'),undefined);
  run('properties[37].mass=80');
  assert.equal(run('JSON.stringify(hypothesisForecast(s,hypothesisDefinition("hypothesis:3:37:mass")))'),forecast);
  assert.equal(run('s.planning.active.hypothesis.prediction'),'EQ');
});
test('experiment moves to both objects and records a refuted hypothesis as a completed test',()=>{
  const {run,nodes}=load();startPair(run,3,37);
  assert.equal(run('s.planning.active.id'),'hypothesis:3:37:mass');
  run('s.tick++;agentStep(s.peer)');
  assert.equal(run('s.planning.active.hypothesis.a.value'),run('properties[3].mass'));
  assert.equal(run('s.planning.active.hypothesis.b'),null);
  assert.equal(run('s.science.records.length'),0);
  run('s.tick++;agentStep(s.peer)');
  assert.equal(run('s.planning.active.hypothesis.b'),null);
  run('for(let i=0;i<120&&s.science.records.length===0;i++){s.tick++;agentStep(s.peer)};draw()');
  assert.equal(run('s.science.records[0].prediction'),'EQ');
  assert.equal(run('s.science.records[0].actual'),'GT');
  assert.equal(run('s.science.records[0].verdict'),'refuted');
  assert.equal(run('s.science.refuted'),1);
  assert.equal(run('s.science.confirmed'),0);
  assert.ok(run('s.science.records[0].a.tick<s.science.records[0].b.tick'));
  assert.equal(run('s.planning.history[0].outcome'),'completed');
  assert.match(run('s.planning.history[0].reason'),/Опровергнуто/);
  assert.match(nodes.get('scienceA').textContent,/Опровергнуто/);
  assert.equal(run('s.peer.science.records.length'),0);
  assert.ok(run("!scienceCandidates(s,s.objects).some(x=>x.id==='hypothesis:3:37:mass')"));
  const review=JSON.parse(run('makeReviewRequest(s,s).snapshot'));
  assert.equal(review.science.verdict,'refuted');
  assert.equal(review.outcome,'completed');
});
test('a matching prediction is confirmed rather than counted as a refutation',()=>{
  const {run}=load();startPair(run,19,27);
  assert.equal(run('s.planning.active.id'),'hypothesis:19:27:mass');
  run('for(let i=0;i<120&&s.science.records.length===0;i++){s.tick++;agentStep(s.peer)}');
  assert.equal(run('s.science.records[0].prediction'),'EQ');
  assert.equal(run('s.science.records[0].actual'),'EQ');
  assert.equal(run('s.science.confirmed'),1);
  assert.equal(run('s.science.refuted'),0);
  assert.equal(run('s.science.records[0].a.value'),run('s.science.records[0].b.value'));
});
test('similar observed material can support an estimate without revealing an unmeasured property',()=>{
  const {run}=load();comfortable(run);
  run("measureScience(s,3,'mass',0);measureScience(s,33,'temperature',0)");
  assert.equal(run('s.science.facts[33].metrics.mass'),undefined);
  assert.equal(run("scienceEstimate(s,33,'mass').kind"),'material');
  assert.equal(run("scienceEstimate(s,33,'mass').value"),run('properties[3].mass'));
  assert.ok(run("hypothesisForecast(s,hypothesisDefinition('hypothesis:3:33:mass')).confidence>50"));
  assert.notEqual(run("scienceEstimate(s,33,'mass').value"),run('properties[33].mass'));
});
test('prediction and partial measurement survive import and reopening without being recomputed',()=>{
  const {run,storage}=load();startPair(run,3,37);
  run("s.tick++;agentStep(s.peer);measureScience(s,8,'mass',s.tick);draw()");
  assert.equal(run('s.planning.active.hypothesis.prediction'),'EQ');
  assert.equal(run("hypothesisForecast(s,hypothesisDefinition('hypothesis:3:37:mass')).prediction"),'LT');
  const saved=run('exportWorld()');
  assert.equal(run("importWorld("+JSON.stringify(saved)+")"),true);
  assert.equal(run('s.planning.active.hypothesis.prediction'),'EQ');
  assert.ok(run('s.planning.active.hypothesis.a!==null&&s.planning.active.hypothesis.b===null'));
  const reopened=load(storage);
  assert.equal(reopened.run('s.planning.active.hypothesis.prediction'),'EQ');
  assert.equal(reopened.run('s.planning.active.stage'),2);
  reopened.run('for(let i=0;i<120&&s.science.records.length===0;i++){s.tick++;agentStep(s.peer)}');
  assert.equal(reopened.run('s.science.records[0].verdict'),'refuted');
});
test('urgent needs interrupt the experiment without inventing measurements',()=>{
  const {run}=load();startPair(run,3,37);
  run("s.thirst=95;s.objects.push({i:1,x:s.x,y:s.y});s.tick++;agentStep(s.peer)");
  assert.equal(run('s.planning.active.phase'),'paused');
  assert.equal(run('s.planning.active.hypothesis.a'),null);
  assert.equal(run('s.science.records.length'),0);
  assert.ok(run('s.thirst<40'));
  run('s.tick++;agentStep(s.peer)');
  assert.equal(run('s.planning.active.phase'),'active');
  assert.ok(run('s.planning.active.hypothesis.a!==null'));
});
test('missing experimental object prevents a false result and the hypothesis can time out',()=>{
  const {run}=load();startPair(run,3,37);
  run('s.objects=s.objects.filter(o=>o.i!==37);for(let i=0;i<100;i++){s.tick++;updatePlanner(s,s.peer,null)}');
  assert.equal(run('s.planning.active'),null);
  assert.equal(run('s.planning.history[0].outcome'),'abandoned');
  assert.equal(run('s.science.records.length'),0);
  assert.equal(run('s.science.tested.length'),0);
});
test('GGUF can select a generated hypothesis and planned forecast is visible to the model',()=>{
  const {run}=load();comfortable(run);
  run("s.objects=[{i:3,x:180,y:140},{i:37,x:240,y:140},{i:38,x:300,y:200}];measureScience(s,3,'mass',0);s.tick=80;window.sent=null;window.GenesisAI={ready:()=>true,chooseGoal:(id,body)=>{sent={id,body};return true},decide:()=>true,reviewGoal:()=>true};requestAI()");
  const body=JSON.parse(run('sent.body'));
  const offered=body.candidates.find(c=>c.id?.startsWith('hypothesis:')||c.label.startsWith('Гипотеза:'));
  assert.ok(offered);
  assert.match(offered.reason,/уверенность/);
  assert.ok(run('sent.body.length')<=1500);
  run("applyGoalAI('A:1',"+JSON.stringify(offered.code)+",'Проверю закономерность');s.tick++;updatePlanner(s,s.peer,null)");
  assert.equal(run('s.planning.active.source'),'neural');
  assert.ok(run('s.planning.active.hypothesis!==null'));
  assert.ok(JSON.parse(run('makeAISnapshot(s,s)')).plan.hypothesis);
});
test('scientific archive is bounded, separate from goal completion, and fits native backup limit',()=>{
  const {run}=load();comfortable(run);
  run("const inds=types.map((_,i)=>i).filter(i=>types[i][2]==='explore');let tested=0;for(let i=0;i<inds.length&&tested<180;i++)for(let j=i+1;j<inds.length&&tested<180;j++){const a=inds[i],b=inds[j],d=hypothesisDefinition('hypothesis:'+a+':'+b+':mass');s.tick+=2;const x=measureScience(s,a,'mass',s.tick-1),y=measureScience(s,b,'mass',s.tick);recordHypothesis(s,{id:'hypothesis:'+a+':'+b+':mass',started:s.tick-1,source:'algorithm',hypothesis:{prediction:'EQ',confidence:30,basis:'Тест',a:x,b:y}},d);tested++}");
  assert.equal(run('s.science.records.length'),48);
  assert.equal(run('s.science.tested.length'),160);
  assert.equal(run('s.science.confirmed+s.science.refuted'),180);
  assert.equal(run('s.planning.completed'),0);
  const data=run('exportWorld()');
  assert.ok(Buffer.byteLength(data,'utf8')<524288);
  assert.equal(run("importWorld("+JSON.stringify(data)+")"),true);
  assert.equal(run('s.science.confirmed+s.science.refuted'),180);
  assert.equal(run('s.science.records.length'),48);
});
test('0.15.1 save imports without fabricating measurements from old encounters',()=>{
  const {run,storage}=load();comfortable(run);
  run("s.experience[3]=12;rememberObject(s,3,5,0);s.tick=10");
  const old=run("(()=>{const x=JSON.parse(exportWorld());delete x.world.science;delete x.world.peer.science;return JSON.stringify(x)})()");
  assert.equal(run("importWorld("+JSON.stringify(old)+")"),true);
  assert.equal(run('s.memory.objects[3].count'),1);
  assert.equal(run('s.experience[3]'),12);
  assert.equal(run('Object.keys(s.science.facts).length'),0);
  assert.equal(load(storage).run('s.science.records.length'),0);
});

test('both creatures autonomously form and test hypotheses in an extended world simulation',()=>{
  const {run}=load();
  run('for(let i=0;i<types.length;i++)add(i);for(let j=0;j<1800;j++){if(j%30===0&&s.objects.length<37){add(0);add(1)}step()}');
  assert.ok(run('s.science.confirmed>0&&s.science.refuted>0&&s.peer.science.confirmed>0&&s.peer.science.refuted>0'));
  assert.ok(run('s.science.records.every(r=>r.a.tick<=r.b.tick&&r.b.tick<=r.tick)'));
  assert.ok(run('s.peer.science.records.every(r=>r.a.tick<=r.b.tick&&r.b.tick<=r.tick)'));
  assert.ok(run('s.science.records.some(r=>{const d=hypothesisDefinition(r.id);return !recipes.some(x=>(x.a===d.a&&x.b===d.b)||(x.a===d.b&&x.b===d.a))})'));
});
