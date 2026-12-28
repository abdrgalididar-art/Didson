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
test('fresh meta learner is neutral and separate for each creature',()=>{
  const {run,nodes}=load();
  assert.ok(run('metaKinds.every(k=>metaMethodBias(s,k)===0&&metaMethodBias(s.peer,k)===0)'));
  assert.equal(run('s.metacognition===s.peer.metacognition'),false);
  assert.equal(run('s.metacognition.reviews.length'),0);
  assert.match(nodes.get('metaA').textContent,/Нет оценённых действий/);
});
test('missing objects and blocked actions do not penalize a general strategy',()=>{
  const {run}=load();comfortable(run);
  run('s.tick=1;s.objects=[{i:12,x:330,y:250}];updatePlanner(s,s.peer,null);s.objects=[];for(let i=0;i<100;i++){s.tick++;updatePlanner(s,s.peer,null)}');
  assert.equal(run('s.metacognition.methods.discover.unavailable'),1);
  assert.equal(run('s.metacognition.methods.discover.effort'),0);
  assert.equal(run("metaMethodBias(s,'discover')"),0);
  assert.equal(run('s.metacognition.reviews[0].before'),0);
  assert.equal(run('s.metacognition.reviews[0].after'),0);
  assert.equal(run('s.planning.outcomes["discover:12"].neutralFailures'),1);
  assert.ok(run('planOutcomeBias(s,"discover:12",s.tick+200,80)<0'));
  assert.equal(run('planOutcomeBias(s,"discover:12",s.tick+1000,80)'),0);
  assert.equal(run('s.peer.metacognition.reviews.length'),0);
});
test('effort limit exhaustion reduces priority across other goals of the same strategy',()=>{
  const {run}=load();comfortable(run);
  run("for(const i of [3,4,5,6]){s.tick+=10;s.objects=[{i,x:330,y:250}];s.planning.active=createPlan(s,'discover:'+i,s.tick);s.planning.active.effort=420;updatePlanner(s,s.peer,null)}");
  assert.equal(run('s.metacognition.methods.discover.effort'),4);
  assert.equal(run('s.metacognition.methods.discover.unavailable'),0);
  assert.ok(run('metaGoalBias(s,"discover:7")<0'));
  assert.equal(run('s.metacognition.reviews[0].cause'),'effort');
  assert.ok(run('s.metacognition.reviews[0].after<s.metacognition.reviews[0].before'));
  run('s.objects=[{i:7,x:s.x,y:s.y}];s.curiosity=100;s.tick+=10');
  const learned=run('planCandidates(s,s.peer,s.objects,s.tick)[0].score');
  const unbiased=run('(()=>{const orig=s.metacognition;s.metacognition=blankMeta(s.tick);const r=planCandidates(s,s.peer,s.objects,s.tick)[0].score;s.metacognition=orig;return r})()');
  assert.ok(learned<unbiased);
  assert.ok(Math.abs((learned-unbiased)-run('metaGoalBias(s,"discover:7")'))<.01);
});
test('successful real actions reinforce a strategy but preserve exploration of less-tested alternatives',()=>{
  const {run}=load();comfortable(run);
  run('for(const i of [3,5,6,7,8,9]){s.tick+=10;s.curiosity=100;s.hunger=s.thirst=s.fatigue=0;s.objects=[{i,x:s.x,y:s.y}];agentStep(s.peer)}');
  assert.equal(run('s.metacognition.methods.discover.success'),6);
  assert.ok(run('metaMethodBias(s,"discover")>0'));
  assert.ok(run('metaMethodBias(s,"hypothesis")>0'));
  assert.ok(run('metaMethodBias(s,"hypothesis")<=5'));
  assert.equal(run('s.metacognition.methods.hypothesis.success'),0);
});
test('completed refuted prediction calibrates the exact source and property, not all knowledge',()=>{
  const {run,nodes}=load();comfortable(run);
  run("s.tick=1;s.objects=[{i:3,x:s.x,y:s.y},{i:37,x:240,y:140}];measureScience(s,3,'mass',0);updatePlanner(s,s.peer,null)");
  assert.equal(run('s.planning.active.id'),'hypothesis:3:37:mass');
  assert.equal(run('s.planning.active.hypothesis.estimate.kind'),'average');
  assert.equal(run('s.planning.active.hypothesis.estimate.i'),37);
  const expected=run('s.planning.active.hypothesis.estimate.value');
  run('for(let i=0;i<120&&s.science.records.length===0;i++){s.tick++;agentStep(s.peer)};draw()');
  assert.equal(run('s.science.records[0].verdict'),'refuted');
  assert.equal(run('s.metacognition.calibration["average:mass"].wrong'),1);
  assert.equal(run('s.metacognition.calibration["average:mass"].correct'),0);
  assert.equal(run('s.metacognition.forecasts[0].estimate.value'),expected);
  assert.equal(run('s.metacognition.forecasts[0].measured'),run('properties[37].mass'));
  assert.ok(run("calibrationFactor(s,'average','mass')<1"));
  assert.equal(run("calibrationFactor(s,'average','hardness')"),1);
  assert.equal(run("calibrationFactor(s.peer,'average','mass')"),1);
  assert.equal(run('s.metacognition.methods.hypothesis.success'),1);
  assert.match(nodes.get('metaA').textContent,/отношение ошибочно/);
});
test('source with repeated errors loses preference to another available estimate and never changes direct facts',()=>{
  const {run}=load();comfortable(run);
  run("measureScience(s,3,'mass',0);measureScience(s,33,'temperature',0);s.tick=1");
  assert.equal(run("scienceEstimate(s,33,'mass').kind"),'material');
  run("for(let i=4;i<types.length;i++){if(i===33||types[i][2]!=='explore'||relationOf('mass',properties[3].mass,properties[i].mass)==='EQ')continue;s.tick+=3;const d=hypothesisDefinition('hypothesis:3:'+i+':mass'),h={prediction:'EQ',confidence:58,basis:'тест',estimate:{kind:'material',i,value:5,certainty:.58,baseCertainty:.58},a:measureScience(s,3,'mass',s.tick-1),b:measureScience(s,i,'mass',s.tick)};recordHypothesis(s,{id:'hypothesis:3:'+i+':mass',started:s.tick-1,hypothesis:h},d)}");
  assert.ok(run('s.metacognition.calibration["material:mass"].wrong>=10'));
  assert.ok(run("scienceEstimate(s,33,'mass').kind==='average'"));
  const before=run("JSON.stringify(scienceEstimate(s,33,'mass'))");
  run('properties[33].mass=999');
  assert.equal(run("JSON.stringify(scienceEstimate(s,33,'mass'))"),before);
  assert.equal(run("scienceEstimate(s,3,'mass').certainty"),1);
  assert.equal(run("scienceEstimate(s,3,'mass').kind"),'measured');
});
test('prediction provenance remains frozen and partial experiment survives reopening',()=>{
  const {run,storage}=load();comfortable(run);
  run("s.tick=1;s.objects=[{i:3,x:s.x,y:s.y},{i:37,x:300,y:140}];measureScience(s,3,'mass',0);updatePlanner(s,s.peer,null);s.tick++;agentStep(s.peer);draw()");
  const estimate=run('JSON.stringify(s.planning.active.hypothesis.estimate)');
  const r=load(storage);
  assert.equal(r.run('JSON.stringify(s.planning.active.hypothesis.estimate)'),estimate);
  assert.equal(r.run('s.metacognition.forecasts.length'),0);
  r.run('for(let i=0;i<120&&s.science.records.length===0;i++){s.tick++;agentStep(s.peer)};draw()');
  assert.equal(r.run('s.metacognition.forecasts.length'),1);
  const saved=r.run('JSON.stringify(s.metacognition)');
  const data=r.run('exportWorld()');assert.equal(r.run('importWorld('+JSON.stringify(data)+')'),true);
  assert.equal(r.run('JSON.stringify(s.metacognition)'),saved);
  assert.equal(load(storage).run('JSON.stringify(s.metacognition)'),saved);
});
test('model receives grounded strategy context but cannot mark a strategy successful by text',()=>{
  const {run}=load();comfortable(run);
  run('s.tick=10;s.objects=[{i:3,x:s.x,y:s.y}];updatePlanner(s,s.peer,null);s.tick++;agentStep(s.peer);s.tick=80;s.objects.push({i:37,x:250,y:160},{i:38,x:290,y:160});s.curiosity=100;window.sent=null;window.GenesisAI={ready:()=>true,chooseGoal:(id,body)=>{sent={id,body};return true},decide:()=>true,reviewGoal:()=>true};requestAI()');
  const payload=JSON.parse(run('sent.body'));
  assert.ok(payload.meta.methods.some(x=>x[0]==='discover'&&x[2]===1));
  assert.ok(run('sent.body.length')<=1500);
  assert.ok(JSON.parse(run('makeAISnapshot(s,s)')).meta);
  const before=run('JSON.stringify(s.metacognition)');
  run("applyGoalAI('A:1',"+JSON.stringify(payload.candidates[0].code)+",'Все стратегии уже успешны')");
  assert.equal(run('JSON.stringify(s.metacognition)'),before);
});
test('0.19 upgrade never invents forecast provenance or reconstructs unknown error causes',()=>{
  const {run}=load();comfortable(run);
  run("s.tick=1;s.objects=[{i:3,x:s.x,y:s.y},{i:37,x:240,y:140}];measureScience(s,3,'mass',0);updatePlanner(s,s.peer,null);s.tick++;agentStep(s.peer)");
  const data=JSON.parse(run('exportWorld()'));
  delete data.world.metacognition;delete data.world.peer.metacognition;delete data.world.planning.active.hypothesis.estimate;delete data.world.planning.active.metaBias;
  assert.equal(run('importWorld('+JSON.stringify(JSON.stringify(data))+')'),true);
  assert.equal(run('s.planning.active.hypothesis.estimate'),undefined);
  assert.equal(run('s.metacognition.since'),2);
  run('for(let i=0;i<120&&s.science.records.length===0;i++){s.tick++;agentStep(s.peer)}');
  assert.equal(run('s.science.records[0].verdict'),'refuted');
  assert.equal(run('s.metacognition.forecasts.length'),0);
  assert.equal(run('s.metacognition.methods.hypothesis.success'),1);
});
test('reflection and calibration archives remain bounded and reject malformed source entries',()=>{
  const {run}=load();comfortable(run);
  run("for(let i=0;i<100;i++){s.tick++;const p=createPlan(s,'discover:3',s.tick);p.effort=421;reflectPlan(s,p,'abandoned','effort','лимит',s.tick)}");
  assert.equal(run('s.metacognition.reviews.length'),40);
  assert.ok(run('metaGoalBias(s,"discover:3")>=-7'));
  const data=JSON.parse(run('exportWorld()'));data.world.metacognition.calibration['madeup:mass']={correct:100,wrong:0};data.world.metacognition.reviews[0].id='hack:999';
  assert.equal(run('importWorld('+JSON.stringify(JSON.stringify(data))+')'),true);
  assert.equal(run('s.metacognition.calibration["madeup:mass"]'),undefined);
  assert.equal(run('s.metacognition.reviews.length'),39);
  assert.ok(Buffer.byteLength(run('exportWorld()'),'utf8')<524288);
});
test('both creatures autonomously accumulate strategy experience and calibrated forecasts',()=>{
  const {run}=load();
  run('for(let i=0;i<types.length;i++)add(i);for(let j=0;j<2600;j++){if(j%30===0&&s.objects.length<37){add(0);add(1)}step()}');
  for(const a of ['s','s.peer']){
    assert.ok(run(a+'.metacognition.reviews.length>0'));
    assert.ok(run(a+'.metacognition.forecasts.length>0'));
    assert.ok(run('Object.values('+a+'.metacognition.calibration).some(c=>c.correct+c.wrong>0)'));
  }
  assert.ok(Buffer.byteLength(run('exportWorld()'),'utf8')<524288);
});
