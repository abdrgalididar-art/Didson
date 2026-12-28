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
function start(run,key,value){
  comfortable(run);
  run("s.tick=1;s.objects=[{i:3,x:s.x,y:s.y},{i:37,x:300,y:230}];receiveScienceClaim(s,'B',"+JSON.stringify({key,value})+",s.tick);s.planning.active=createPlan(s,"+JSON.stringify('verify:'+key)+",s.tick)");
}
test('received claims preserve provenance and do not become personal observations',()=>{
  const {run}=load();
  run("receiveScienceClaim(s,'B',{key:'fact:3:mass',value:99},0)");
  assert.equal(run('Object.keys(s.science.facts).length'),0);
  assert.equal(run('s.science.testimony.claims[0].status'),'pending');
  assert.equal(run('s.science.testimony.stats.received'),1);
  assert.equal(run("scienceEstimate(s,3,'mass').kind"),'testimony');
  assert.equal(run('s.science.testimony.claims[0].from'),'B');
  assert.equal(run('nextScienceClaim(s,"A")'),null);
  run("receiveScienceClaim(s,'B',{key:'fact:3:mass',value:99},0);receiveScienceClaim(s,'A',{key:'fact:3:mass',value:5},0);receiveScienceClaim(s,'B',{key:'fact:0:mass',value:1},0);receiveScienceClaim(s,'B',{key:'pair:37:3:mass',value:'GT'},0)");
  assert.equal(run('s.science.testimony.stats.received'),1);
});
test('false claim is refuted by independent contact and the verification goal completes',()=>{
  const {run,nodes}=load();start(run,'fact:3:mass',99);
  assert.equal(run('s.science.testimony.claims[0].status'),'pending');
  run('properties[3].mass=7;s.tick++;agentStep(s.peer)');
  assert.equal(run('s.planning.active.verification.a.value'),7);
  assert.equal(run('s.science.testimony.claims[0].status'),'pending');
  run('s.tick++;agentStep(s.peer);draw()');
  assert.equal(run('s.science.testimony.claims[0].status'),'refuted');
  assert.equal(run('s.science.testimony.claims[0].proof.a.value'),7);
  assert.equal(run('s.science.testimony.stats.refuted'),1);
  assert.equal(run('s.science.testimony.stats.confirmed'),0);
  assert.equal(run('s.science.refuted'),0);
  assert.equal(run('s.planning.history[0].outcome'),'completed');
  assert.ok(run('claimReliability(s)<.5'));
  assert.match(nodes.get('testimonyA').textContent,/опровергнуто/);
  const body=JSON.parse(run('makeReviewRequest(s,s).snapshot'));
  assert.equal(body.testimony.verdict,'refuted');
  assert.equal(body.testimony.from,'B');
});
test('a claim corroborated by previous personal experience is verified without copying evidence',()=>{
  const {run}=load();
  run("measureScience(s,3,'mass',0);s.tick=3;receiveScienceClaim(s,'B',{key:'fact:3:mass',value:5},s.tick)");
  assert.equal(run('s.science.testimony.claims[0].status'),'confirmed');
  assert.equal(run('s.science.testimony.claims[0].proof.method'),'prior');
  assert.equal(run('s.science.testimony.claims[0].proof.a.tick'),0);
  assert.equal(run('s.science.facts[3].metrics.mass.observations'),1);
  assert.ok(run('claimReliability(s)>.5'));
  assert.equal(run('sharedScience(s,s.peer)'),0);
  run("measureScience(s.peer,3,'mass',3);draw()");
  assert.equal(run('sharedScience(s,s.peer)'),1);
});
test('pair verification requires both independent measurements and survives an interruption and reopening',()=>{
  const {run,storage}=load();start(run,'pair:3:37:mass','GT');
  run('s.tick++;agentStep(s.peer);draw()');
  assert.ok(run('s.planning.active.verification.a!==null&&s.planning.active.verification.b===null'));
  assert.equal(run('s.science.testimony.claims[0].status'),'pending');
  run('s.thirst=95;s.objects.push({i:1,x:s.x,y:s.y});s.tick++;agentStep(s.peer);draw()');
  assert.equal(run('s.planning.active.phase'),'paused');
  const reopen=load(storage);
  assert.ok(reopen.run('s.planning.active.verification.a!==null&&s.planning.active.verification.b===null'));
  reopen.run('for(let i=0;i<100&&s.science.testimony.claims[0].status==="pending";i++){s.tick++;agentStep(s.peer)}');
  assert.equal(reopen.run('s.science.testimony.claims[0].status'),'confirmed');
  assert.ok(reopen.run('s.science.testimony.claims[0].proof.a.tick<s.science.testimony.claims[0].proof.b.tick'));
  assert.equal(reopen.run('s.science.testimony.stats.confirmed'),1);
  const data=reopen.run('exportWorld()');
  assert.equal(reopen.run('importWorld('+JSON.stringify(data)+')'),true);
  assert.equal(reopen.run('s.science.testimony.claims[0].proof.method'),'contact');
  assert.equal(reopen.run('s.science.testimony.claims[0].status'),'confirmed');
});
test('agents share only their own measurements and checked experiments, without echoing hearsay',()=>{
  const {run,nodes}=load();
  run("s.peer.x=s.x;s.peer.y=s.y;s.tick=24;measureScience(s,3,'mass',s.tick);scienceCommunicate(s,s.peer);draw()");
  assert.equal(run('s.science.testimony.stats.sent'),1);
  assert.equal(run('s.peer.science.testimony.stats.received'),1);
  assert.equal(run('s.peer.science.testimony.stats.sent'),0);
  assert.equal(run('Object.keys(s.peer.science.facts).length'),0);
  run('s.tick=48;scienceCommunicate(s,s.peer)');
  assert.equal(run('s.science.testimony.stats.sent'),1);
  run("s.tick=72;recordHypothesis(s,{id:'hypothesis:3:37:mass',started:71,hypothesis:{prediction:'EQ',confidence:40,basis:'тест',a:measureScience(s,3,'mass',71),b:measureScience(s,37,'mass',72)}},hypothesisDefinition('hypothesis:3:37:mass'));scienceCommunicate(s,s.peer);draw()");
  assert.equal(run('s.peer.science.testimony.claims[0].key'),'pair:3:37:mass');
  assert.equal(run('s.peer.science.testimony.claims[0].value'),'GT');
  assert.equal(run('s.peer.science.testimony.claims[0].status'),'pending');
  assert.match(nodes.get('signals').textContent,/Наблюдение/);
});
test('a model can choose a verification goal with provenance, without inventing a result',()=>{
  const {run}=load();comfortable(run);
  run("s.objects=[{i:3,x:180,y:140},{i:37,x:240,y:140},{i:38,x:300,y:200}];s.tick=80;receiveScienceClaim(s,'B',{key:'fact:3:mass',value:5},s.tick);window.sent=null;window.GenesisAI={ready:()=>true,chooseGoal:(id,body)=>{sent={id,body};return true},decide:()=>true,reviewGoal:()=>true};requestAI()");
  const body=JSON.parse(run('sent.body'));
  const offered=body.candidates.find(c=>c.id?.startsWith('verify:')||c.label.startsWith('Проверить сообщение:'));
  assert.ok(offered);assert.match(offered.reason,/сообщение B/);
  run("applyGoalAI('A:1',"+JSON.stringify(offered.code)+",'Проверю утверждение');s.tick++;updatePlanner(s,s.peer,null)");
  assert.equal(run('s.planning.active.source'),'neural');
  assert.equal(run('s.planning.active.id'),'verify:fact:3:mass');
  assert.equal(run('s.science.testimony.claims[0].status'),'pending');
  assert.ok(JSON.parse(run('makeAISnapshot(s,s)')).plan.verification);
});
test('testimony archives are bounded and malformed claims are rejected on import',()=>{
  const {run}=load();
  run("for(let j=0;j<240;j++){s.tick++;receiveScienceClaim(s,'B',{key:'fact:3:mass',value:j},s.tick)}");
  assert.equal(run('s.science.testimony.claims.length'),72);
  assert.equal(run('s.science.testimony.seen.length'),192);
  assert.equal(run('s.science.testimony.stats.received'),240);
  const data=JSON.parse(run('exportWorld()'));data.world.science.testimony.claims[0].from='A';
  data.world.science.testimony.claims[1].proof={method:'contact',tick:99999,a:{value:1,tick:99999}};
  data.world.science.testimony.claims[1].status='confirmed';
  assert.ok(Buffer.byteLength(JSON.stringify(data),'utf8')<524288);
  assert.equal(run('importWorld('+JSON.stringify(JSON.stringify(data))+')'),true);
  assert.equal(run('s.science.testimony.claims.length'),71);
  assert.equal(run('s.science.testimony.claims[0].status'),'pending');
  assert.equal(run('s.science.testimony.stats.received'),240);
});
test('0.16 saves retain personal observations and gain empty testimony archives',()=>{
  const {run}=load();
  run("measureScience(s,3,'mass',0);measureScience(s.peer,37,'mass',0);s.tick=10");
  const data=JSON.parse(run('exportWorld()'));
  delete data.world.science.testimony;delete data.world.peer.science.testimony;
  assert.equal(run('importWorld('+JSON.stringify(JSON.stringify(data))+')'),true);
  assert.equal(run('s.science.facts[3].metrics.mass.value'),5);
  assert.equal(run('s.peer.science.facts[37].metrics.mass.value'),run('properties[37].mass'));
  assert.equal(run('s.science.testimony.claims.length'),0);
  assert.equal(run('s.peer.science.testimony.stats.received'),0);
});
test('extended autonomous simulation exchanges and verifies scientific messages in both directions',()=>{
  const {run}=load();
  run('for(let i=0;i<types.length;i++)add(i);for(let j=0;j<2200;j++){if(j%30===0&&s.objects.length<37){add(0);add(1)}step()}');
  for(const a of ['s','s.peer']){
    const stats=JSON.parse(run('JSON.stringify('+a+'.science.testimony.stats)'));
    assert.ok(stats.sent>0&&stats.received>0,JSON.stringify(stats));
    assert.ok(stats.confirmed+stats.refuted>0,JSON.stringify(stats));
    assert.ok(run(a+'.science.testimony.claims.every(c=>c.status==="pending"||!!c.proof)'));
  }
  assert.ok(run('sharedScience(s,s.peer)>0'));
});
