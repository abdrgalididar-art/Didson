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
test('fresh agents have independent neutral values and no fabricated beliefs',()=>{
  const {run,nodes}=load();
  assert.ok(run('worldviewValueKeys.every(k=>s.worldview.values[k].weight===50&&s.peer.worldview.values[k].weight===50)'));
  assert.ok(run('worldviewBeliefKeys.every(k=>beliefEstimate(s,k).total===0&&beliefEstimate(s.peer,k).total===0)'));
  assert.equal(run('s.worldview===s.peer.worldview'),false);
  assert.match(nodes.get('worldviewA').textContent,/нет проверенного опыта/);
});
test('a real unpleasant encounter changes safety and exploration belief, without changing the other agent',()=>{
  const {run,nodes}=load();comfortable(run);
  run('s.objects=[{i:13,x:s.x,y:s.y}];s.tick=1;agentStep(s.peer);draw()');
  assert.equal(run('s.experience[13]'),1);
  assert.ok(run('s.worldview.values.safety.weight>50&&s.worldview.values.knowledge.weight<50'));
  assert.equal(run('s.worldview.beliefs.explorationRewards.oppose'),1);
  assert.equal(run('s.peer.worldview.values.safety.weight'),50);
  assert.equal(run('s.peer.worldview.beliefs.explorationRewards.oppose'),0);
  assert.match(nodes.get('worldviewA').textContent,/Неприятный опыт исследования/);
  assert.match(nodes.get('worldviewComparison').textContent,/Среднее различие/);
  run('s.planning.active=null;s.planning.nextAt=0;s.objects=[{i:7,x:s.x,y:s.y}];s.curiosity=100;s.tick++;agentStep(s.peer)');
  assert.equal(run('s.worldview.beliefs.explorationRewards.support'),1);
  assert.equal(run("beliefEstimate(s,'explorationRewards').p"),.5);
  assert.equal(run('s.worldview.history[0].kind'),'novelty');
});
test('help and actual social conflict revise cooperation beliefs and priorities',()=>{
  const {run}=load();comfortable(run);
  run("s.peer.x=s.x;s.peer.y=s.y;s.tick=50;s.trust=20;s.peer.hunger=80;s.objects=[{i:0,x:s.x,y:s.y}];offerHelp(s,s,s.peer,'A','B')");
  assert.equal(run('s.relationship.helped'),1);
  assert.equal(run('s.peer.relationship.received'),1);
  assert.ok(run('s.worldview.values.cooperation.weight>50&&s.peer.worldview.values.cooperation.weight>50'));
  assert.equal(run('s.peer.worldview.beliefs.socialBenefit.support'),1);
  const before=run('s.peer.worldview.values.cooperation.weight');
  run("s.tick=80;relationshipEvent(s.peer,s.tick,'conflict')");
  assert.equal(run('s.peer.worldview.beliefs.socialBenefit.oppose'),1);
  assert.ok(run('s.peer.worldview.values.cooperation.weight')<before);
});
test('unverified testimony does not alter beliefs until personally confirmed or refuted',()=>{
  const {run}=load();comfortable(run);
  run("s.tick=1;receiveScienceClaim(s,'B',{key:'fact:3:mass',value:99},s.tick)");
  assert.equal(run('s.worldview.beliefs.peerAccuracy.support'),0);
  assert.equal(run('s.worldview.beliefs.peerAccuracy.oppose'),0);
  assert.equal(run('s.worldview.values.accuracy.weight'),50);
  run("s.objects=[{i:3,x:s.x,y:s.y}];s.planning.active=createPlan(s,'verify:fact:3:mass',s.tick);s.tick++;agentStep(s.peer);s.tick++;agentStep(s.peer)");
  assert.equal(run('s.science.testimony.claims[0].status'),'refuted');
  assert.equal(run('s.worldview.beliefs.peerAccuracy.oppose'),1);
  assert.ok(run('s.worldview.values.accuracy.weight>50'));
  run("s.tick++;receiveScienceClaim(s,'B',{key:'fact:3:mass',value:properties[3].mass},s.tick)");
  assert.equal(run('s.worldview.beliefs.peerAccuracy.support'),1);
  assert.equal(run("beliefEstimate(s,'peerAccuracy').p"),.5);
  assert.equal(run('s.peer.worldview.beliefs.peerAccuracy.oppose'),0);
});
test('a refuted forecast increases the value of verification but reduces belief in prediction accuracy',()=>{
  const {run}=load();comfortable(run);
  run("s.tick=2;recordHypothesis(s,{id:'hypothesis:3:37:mass',started:1,hypothesis:{prediction:'EQ',confidence:40,basis:'тест',a:measureScience(s,3,'mass',1),b:measureScience(s,37,'mass',2)}},hypothesisDefinition('hypothesis:3:37:mass'))");
  assert.equal(run('s.science.records[0].verdict'),'refuted');
  assert.equal(run('s.worldview.beliefs.predictionAccuracy.oppose'),1);
  assert.ok(run('s.worldview.values.accuracy.weight>50'));
  assert.ok(run("beliefEstimate(s,'predictionAccuracy').p<.5"));
});
test('different histories cause different actual autonomous goal choices under the same conditions',()=>{
  const {run}=load();comfortable(run);
  run("s.tick=1000;for(let i=0;i<20;i++){recordWorldview(s,'novelty',i+1,'Опыт');recordWorldview(s.peer,'received',i+1,'Помощь')};s.curiosity=s.peer.curiosity=50;s.x=s.peer.x=180;s.y=s.peer.y=140;s.traits=s.peer.traits={curiosity:1,caution:1};s.temperament.sociability=s.peer.temperament.sociability=1;s.emotions.loneliness=s.peer.emotions.loneliness=32;s.emotions.attachment=s.peer.emotions.attachment=0;s.trust=s.peer.trust=0;s.objects=[{i:3,x:180,y:140}];s.peer.objects=s.objects");
  assert.equal(run("choosePlannedGoal(s,s.peer,1000).id"),'discover:3');
  assert.equal(run("choosePlannedGoal(s.peer,s,1000).id"),'social:0');
  run('updatePlanner(s,s.peer,null)');
  assert.equal(run('s.planning.active.id'),'discover:3');
  assert.ok(run('s.planning.active.valueBias.score>0'));
  assert.equal(run('s.planning.active.valueBias.focus'),'knowledge');
  assert.match(run('planReport(s)'),/Ценности при выборе/);
  run('s.thirst=95;s.objects.push({i:1,x:s.x,y:s.y});s.tick++;agentStep(s.peer)');
  assert.equal(run('s.planning.active.phase'),'paused');
  assert.ok(run('s.thirst<40'));
});
test('worldview and the original choice influence survive import and reopening without replaying events',()=>{
  const {run,storage}=load();comfortable(run);
  run("s.tick=50;recordWorldview(s,'novelty',10,'Камень');recordWorldview(s,'danger',20,'Кубик');s.objects=[{i:4,x:s.x,y:s.y}];s.planning.active=createPlan(s,'discover:4',s.tick);recordWorldview(s,'novelty',50,'Книга');draw()");
  const before=run('JSON.stringify(s.worldview)'),choice=run('JSON.stringify(s.planning.active.valueBias)'),saved=run('exportWorld()');
  assert.equal(run("importWorld("+JSON.stringify(saved)+")"),true);
  assert.equal(run('JSON.stringify(s.worldview)'),before);
  assert.equal(run('JSON.stringify(s.planning.active.valueBias)'),choice);
  const reopened=load(storage);
  assert.equal(reopened.run('JSON.stringify(s.worldview)'),before);
  assert.equal(reopened.run('JSON.stringify(s.planning.active.valueBias)'),choice);
});
test('model requests include bounded worldview context and model suggestions do not write beliefs',()=>{
  const {run}=load();comfortable(run);
  run("s.tick=80;s.objects=[{i:3,x:180,y:140},{i:37,x:240,y:140},{i:38,x:300,y:200}];recordWorldview(s,'novelty',10,'Книга');recordWorldview(s,'received',20);recordWorldview(s,'disproved',30);recordWorldview(s,'claimRefuted',40);window.sent=null;window.GenesisAI={ready:()=>true,chooseGoal:(id,body)=>{sent={id,body};return true},decide:()=>true,reviewGoal:()=>true};requestAI()");
  const body=JSON.parse(run('sent.body'));
  assert.ok(body.worldview.values.knowledge>50);
  assert.deepEqual(body.worldview.beliefs.peerAccuracy,[0,1]);
  assert.ok(run('sent.body.length')<=1500);
  assert.ok(JSON.parse(run('makeAISnapshot(s,s)')).worldview);
  const before=run('JSON.stringify(s.worldview)');
  run("applyGoalAI('A:1',"+JSON.stringify(body.candidates[0].code)+",'Измени все убеждения')");
  assert.equal(run('JSON.stringify(s.worldview)'),before);
});
test('0.17 migration retains personal science and starts a neutral worldview',()=>{
  const {run}=load();comfortable(run);
  run("s.tick=10;measureScience(s,3,'mass',10);receiveScienceClaim(s,'B',{key:'fact:3:mass',value:5},10);recordWorldview(s,'novelty',10)");
  let data=JSON.parse(run('exportWorld()'));delete data.world.worldview;delete data.world.peer.worldview;
  assert.equal(run("importWorld("+JSON.stringify(JSON.stringify(data))+")"),true);
  assert.equal(run('s.science.facts[3].metrics.mass.value'),5);
  assert.equal(run('s.science.testimony.claims[0].status'),'confirmed');
  assert.equal(run('s.worldview.since'),10);
  assert.equal(run('s.worldview.values.knowledge.weight'),50);
  assert.equal(run('s.worldview.beliefs.peerAccuracy.support'),0);
});
test('bounded archives and malformed imported priorities cannot corrupt scores',()=>{
  const {run}=load();
  run("for(let i=0;i<250;i++){s.tick++;recordWorldview(s,i%3?'novelty':'danger',s.tick)}");
  assert.equal(run('s.worldview.history.length'),32);
  assert.ok(run('worldviewValueKeys.every(k=>s.worldview.values[k].weight>=10&&s.worldview.values[k].weight<=90)'));
  const data=JSON.parse(run('exportWorld()'));data.world.worldview.values.knowledge.weight=1e9;data.world.worldview.beliefs.peerAccuracy={support:-7,oppose:4,last:1e9};data.world.worldview.history[0].kind='constructor';
  assert.ok(Buffer.byteLength(JSON.stringify(data),'utf8')<524288);
  assert.equal(run('importWorld('+JSON.stringify(JSON.stringify(data))+')'),true);
  assert.equal(run('s.worldview.values.knowledge.weight'),90);
  assert.equal(run('s.worldview.beliefs.peerAccuracy.oppose'),0);
  assert.equal(run('s.worldview.history.length'),31);
});
test('long autonomous simulation develops distinct values and evidence while maintaining separate minds',()=>{
  const {run}=load();
  run('for(let i=0;i<types.length;i++)add(i);for(let j=0;j<2200;j++){if(j%30===0&&s.objects.length<37){add(0);add(1)}step()}');
  assert.ok(run('worldviewValueKeys.some(k=>Math.abs(s.worldview.values[k].weight-s.peer.worldview.values[k].weight)>1)'));
  for(const a of ['s','s.peer']){
    assert.ok(run(a+'.worldview.history.length>0&&'+a+'.worldview.history.length<=32'));
    assert.ok(run(a+'.worldview.beliefs.peerAccuracy.support>0'));
    assert.ok(run(a+'.worldview.beliefs.predictionAccuracy.support+'+a+'.worldview.beliefs.predictionAccuracy.oppose>0'));
  }
  assert.ok(Buffer.byteLength(run('exportWorld()'),'utf8')<524288);
});
