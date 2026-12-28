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
const json=(run,expr)=>JSON.parse(run('JSON.stringify('+expr+')'));
function setContest(run,{tick=599,proposer='A',hungerA=52,hungerB=60,ax=120,bx=200,fx=160}={}){
  run("s.tick="+tick+";s.norms.nextAt="+(tick+1)+";s.norms.nextProposer='"+proposer+"';s.x="+ax+";s.y=140;s.peer.x="+bx+";s.peer.y=140;s.hunger="+hungerA+";s.peer.hunger="+hungerB+";s.thirst=s.fatigue=s.peer.thirst=s.peer.fatigue=0;s.curiosity=s.peer.curiosity=0;s.trust=s.peer.trust=20;s.planning.active=s.peer.planning.active=null;s.aspirations.active=s.peer.aspirations.active=null;target=peerTarget=null;s.objects=[{i:0,x:"+fx+",y:140},{i:1,x:180,y:200},{i:2,x:180,y:220}]");
}
function offered(run,options){setContest(run,options);run('step()');assert.equal(run('s.norms.stats.proposed'),1);assert.equal(run('s.norms.active.accepted'),null)}
function agreed(run,options){offered(run,options);run('step()');assert.equal(run('s.norms.stats.agreed'),1);assert.ok(run('s.norms.active.accepted!==null'))}
function finish(run){run('for(let i=0;i<45&&s.norms.active;i++)step()');assert.equal(run('s.norms.active'),null)}
test('the social norm system begins neutral with no invented experiences',()=>{
  const {run,nodes}=load();
  assert.equal(run('s.norms.current'),null);
  assert.equal(run('s.norms.stats.resolved'),0);
  assert.equal(run('Object.values(s.normMind.rules).reduce((n,r)=>n+r.count,0)'),0);
  assert.equal(run('Object.values(s.peer.normMind.rules).reduce((n,r)=>n+r.count,0)'),0);
  assert.equal(JSON.parse(run('makeAISnapshot(s,s)')).norm,undefined);
  assert.match(nodes.get('normReport').textContent,/Общего испытанного правила пока нет/);
});
test('two separate responses are required; consent alone is not an established rule',()=>{
  const {run,nodes}=load();offered(run);
  assert.equal(run('s.norms.active.proposer'),'A');
  assert.equal(run('s.norms.active.winner'),'B');
  assert.equal(run('s.norms.active.decisions.B'),null);
  assert.equal(run('s.norms.current'),null);
  assert.equal(JSON.parse(run('makeAISnapshot(s.peer,s)')).norm.state,'offer');
  assert.equal(run('s.normMind.rules.need.count'),0);
  run('step()');
  assert.equal(run('s.norms.active.accepted'),601);
  assert.equal(run('s.norms.active.decisions.B.accept'),true);
  assert.equal(run('s.norms.current'),null);
  assert.equal(run('s.normMind.rules.need.count'),0);
  assert.equal(run('s.normMind.negotiation.need.accepted'),1);
  assert.match(nodes.get('normReport').textContent,/согласовано/);
});
test('a voluntary allocation is resolved by physical consumption, not a message',()=>{
  const {run,nodes}=load();agreed(run);
  const kind=run('s.norms.active.rule');
  assert.equal(run('s.norms.active.winner'),'B');
  assert.equal(run('s.norms.stats.resolved'),0);
  assert.ok(run('s.objects.some(o=>o.i===0)'));
  finish(run);
  const h=json(run,'s.norms.history[0]');
  assert.equal(h.outcome,'resolved');
  assert.equal(h.proof.actor,'B');
  assert.ok(h.proof.relief>=50);
  assert.equal(run('s.objects.some(o=>o.i===0)'),false);
  assert.equal(run('s.norms.current.rule'),kind);
  assert.equal(run('s.norms.current.uses'),1);
  assert.equal(run('s.normMind.yielded'),1);
  assert.equal(run('s.peer.normMind.received'),1);
  assert.equal(run('s.normMind.received'),0);
  assert.equal(run('s.peer.normMind.yielded'),0);
  assert.notEqual(run('s.normMind.rules["'+kind+'"].value'),run('s.peer.normMind.rules["'+kind+'"].value'));
  assert.match(nodes.get('normReport').textContent,/Действующее испытанное правило/);
  assert.ok(run('s.peer.hunger<5&&s.hunger>50'));
});
test('refusal changes the proposer response history but cannot create a shared rule or punish the recipient',()=>{
  const {run}=load();offered(run);
  const kind=run('s.norms.active.rule'),before=run('negotiationBias(s,"'+kind+'")');
  run('s.peer.trust=-30;s.tick++;normBeforeStep(s);draw()');
  assert.equal(run('s.norms.active'),null);
  assert.equal(run('s.norms.stats.refused'),1);
  assert.equal(run('s.norms.current'),null);
  assert.equal(run('s.normMind.rules["'+kind+'"].count'),0);
  assert.equal(run('s.normMind.negotiation["'+kind+'"].refused'),1);
  assert.equal(run('s.peer.normMind.negotiation["'+kind+'"].refused'),0);
  assert.ok(run('negotiationBias(s,"'+kind+'")')<before);
  assert.equal(run('s.peer.trust'),-30);
});
test('an actually consumed resource without mutual consent is not a cooperation success',()=>{
  const {run}=load();
  setContest(run,{bx:160});
  run('step()');
  assert.equal(run('s.norms.active'),null);
  assert.equal(run('s.norms.stats.unagreed'),1);
  assert.equal(run('s.norms.history[0].proof.actor'),'B');
  assert.equal(run('s.norms.current'),null);
  assert.equal(run('s.normMind.received+s.normMind.yielded+s.peer.normMind.received+s.peer.normMind.yielded'),0);
});
test('when the agreed resource disappears, neither agent receives credit for an imagined outcome',()=>{
  const {run}=load();agreed(run);
  run('s.objects=s.objects.filter(o=>o.i!==0);step()');
  assert.equal(run('s.norms.stats.unavailable'),1);
  assert.equal(run('s.norms.stats.resolved'),0);
  assert.equal(run('s.norms.current'),null);
  assert.equal(run('s.normMind.yielded+s.peer.normMind.received'),0);
});
test('safety overrides a reservation so urgent food is not withheld',()=>{
  const {run}=load();agreed(run);
  run('s.hunger=98;s.x=160;s.y=140;target=null;step()');
  assert.equal(run('s.norms.stats.override'),1);
  assert.equal(run('s.norms.stats.resolved'),0);
  assert.ok(run('s.hunger<40'));
  assert.equal(run('s.normMind.yielded+s.peer.normMind.received'),0);
});
test('a loser may continue personal activities; the allocated item alone is reserved',()=>{
  const {run}=load();agreed(run);
  run('s.objects.push({i:20,x:s.x,y:s.y})');
  assert.equal(run('types[20][2]'),'food');
  assert.equal(run('normDirective(s,s,null).avoid.i'),0);
  assert.equal(run('normDirective(s,s.peer,null).target.i'),0);
  run('s.tick++;agentStep(s.peer,s)');
  assert.ok(run('s.hunger<5'));
  assert.ok(run('s.objects.some(o=>o.i===0)'));
  finish(run);
  assert.equal(run('s.norms.stats.resolved'),1);
});
test('turn-taking can replace an earlier norm and repays a real previous concession',()=>{
  const {run}=load();agreed(run,{proposer:'B'});finish(run);
  assert.equal(run('s.norms.lastRecipient'),'B');
  assert.equal(run('s.normMind.yielded'),1);
  assert.equal(run('s.norms.current.rule'),'need');
  const t=run('s.norms.nextAt')-1;
  setContest(run,{tick:t,proposer:'A',hungerA:52,hungerB:60,ax:115,bx:190,fx:165});
  run('step()');
  assert.equal(run('s.norms.active.rule'),'turn');
  assert.equal(run('s.norms.active.winner'),'A');
  run('step()');finish(run);
  assert.equal(run('s.norms.stats.resolved'),2);
  assert.equal(run('s.norms.current.rule'),'turn');
  assert.equal(run('s.norms.lastRecipient'),'A');
  for(const who of ['s','s.peer']){
    assert.equal(run(who+'.normMind.received'),1);
    assert.equal(run(who+'.normMind.yielded'),1);
  }
});
test('different resources or urgent needs do not manufacture a dispute',()=>{
  const {run}=load();setContest(run);
  run('s.objects.push({i:20,x:s.x,y:s.y},{i:20,x:s.peer.x,y:s.peer.y});step()');
  assert.equal(run('s.norms.stats.proposed'),0);
  setContest(run,{tick:700,hungerA:80});run('step()');
  assert.equal(run('s.norms.stats.proposed'),0);
});
test('proposal, actual consent, and learned rule survive export and restart without replay',()=>{
  const {run,storage}=load();offered(run);let p=json(run,'s.norms');
  assert.equal(run('importWorld('+JSON.stringify(run('exportWorld()'))+')'),true);
  assert.deepEqual(json(run,'s.norms'),p);
  run('step()');p=json(run,'s.norms');
  const saved=run('exportWorld()');
  assert.equal(run('importWorld('+JSON.stringify(saved)+')'),true);
  const reopened=load(storage);
  assert.deepEqual(json(reopened.run,'s.norms'),p);
  finish(reopened.run);
  const a=json(reopened.run,'s.normMind'),b=json(reopened.run,'s.peer.normMind'),v=json(reopened.run,'s.norms');
  const end=reopened.run('exportWorld()');assert.equal(reopened.run('importWorld('+JSON.stringify(end)+')'),true);
  assert.deepEqual(json(reopened.run,'s.norms'),v);
  assert.deepEqual(json(reopened.run,'s.normMind'),a);
  assert.deepEqual(json(reopened.run,'s.peer.normMind'),b);
  assert.ok(reopened.run('makeAISnapshot(s,s).length<=1500'));
});
test('old worlds and malformed norms never create new proof or replay a resolved case',()=>{
  const {run}=load();agreed(run);finish(run);
  const saved=json(run,'JSON.parse(exportWorld())');
  const bad=JSON.parse(JSON.stringify(saved));bad.world.norms.active=bad.world.norms.history[0];
  assert.equal(run('importWorld('+JSON.stringify(JSON.stringify(bad))+')'),true);
  assert.equal(run('s.norms.active'),null);
  assert.equal(run('s.normMind.yielded'),1);
  const prior=JSON.parse(JSON.stringify(saved));delete prior.world.norms;delete prior.world.normMind;delete prior.world.peer.normMind;
  assert.equal(run('importWorld('+JSON.stringify(JSON.stringify(prior))+')'),true);
  assert.equal(run('s.norms.since'),saved.world.tick);
  assert.equal(run('s.norms.current'),null);
  assert.equal(run('s.normMind.yielded+s.peer.normMind.received'),0);
});
test('extended autonomous simulation can discover a rule through real scarcity trials and keep its evidence',()=>{
  const {run}=load();
  run('for(let i=0;i<types.length;i++)add(i);for(let j=0;j<6000;j++){if(j%30===0&&s.objects.length<37){add(0);add(1)}step()}');
  const v=json(run,'s.norms');
  assert.ok(v.stats.resolved>=1&&v.current!==null);
  assert.ok(v.history.length<=30);
  for(const h of v.history.filter(e=>e.outcome==='resolved')){
    assert.ok(h.decisions.A.accept&&h.decisions.B.accept&&h.proof.actor===h.winner&&h.proof.tick>=h.accepted&&h.proof.relief>0);
  }
  assert.ok(run('s.normMind.received+s.peer.normMind.received===s.norms.stats.resolved'));
  assert.ok(run('s.normMind.yielded+s.peer.normMind.yielded===s.norms.stats.resolved'));
  assert.ok(run('makeAISnapshot(s,s).length<=1500&&makeAISnapshot(s.peer,s).length<=1500'));
  const a=json(run,'s.normMind'),b=json(run,'s.peer.normMind'),saved=run('exportWorld()');
  assert.ok(Buffer.byteLength(saved,'utf8')<524288);
  assert.equal(run('importWorld('+JSON.stringify(saved)+')'),true);
  assert.deepEqual(json(run,'s.norms'),v);
  assert.deepEqual(json(run,'s.normMind'),a);
  assert.deepEqual(json(run,'s.peer.normMind'),b);
});
