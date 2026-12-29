const {load,read,test,assert}=require('./harness.cjs');
function example(){
  const h=load();
  h.run(`s.x=50;s.y=100;s.peer.x=150;s.peer.y=100;
    s.hunger=57;s.thirst=20;s.fatigue=8;s.peer.thirst=10;s.peer.hunger=12;s.peer.fatigue=12;
    s.objects=[{i:0,x:180,y:100},{i:1,x:75,y:92},{i:4,x:132,y:140}];`);
  return h;
}
test('both agents can ask for supplies, and help requires an actual meeting and consumption',()=>{
  const {run}=example();
  assert.ok(run("requestAid(s,'A','food',true)"));
  assert.equal(run('s.aid.active.word'),'');
  run("step();step()");
  assert.equal(run('s.relationship.received+s.peer.relationship.helped'),0);
  assert.equal(run('s.objects.length'),3);
  run("for(let n=0;n<60&&s.aid.active;n++)step()");
  const e=run('s.aid.history[0]');
  assert.equal(e.result,'served');assert.equal(e.after,Math.max(0,e.before-65));
  assert.ok(run("s.objects.length===2&&!s.objects.some(o=>o.i===0)&&s.experience[0]===1&&s.peer.experience[0]===undefined"));
  assert.equal(run("s.relationship.received===1&&s.peer.relationship.helped===1"),true);
  assert.ok(run('s.memory.events.some(e=>e.text.includes("Яблоко"))&&s.peer.memory.events.some(e=>e.text.includes("Яблоко"))'));
  assert.ok(run('s.peer.thirst=42;requestAid(s,"B","water",true)'));
  run('for(let i=0;i<60&&s.aid.active;i++)step()');
  assert.ok(run('s.peer.relationship.received===1&&s.relationship.helped===1&&s.peer.thirst<10&&s.objects.length===1'));
  run('aidAfterStep(s);aidAfterStep(s)');
  assert.equal(run('s.aid.history.length'),2);
});
test('a confirmed common word enables distant help, and a lesson alone does not',()=>{
  const {run}=example();
  run("s.peer.x=114;s.objects[0].x=115;teachWord(s,'A',0,'алма');teachWord(s,'B',0,'алма');s.peer.x=202;s.objects[0].x=221");
  assert.equal(run("requestAid(s,'A','food',true)"),false);
  run("s.peer.x=114;s.objects[0].x=115;namingGame(s,'A',0);namingGame(s,'B',0);s.peer.x=202;s.objects[0].x=221");
  assert.ok(run("requestAid(s,'A','food',true)"));
  assert.equal(run("s.aid.active.word"),'алма');
  assert.equal(run("askWords(s,'user','A',['алма'])"),false);
  run('for(let n=0;n<64&&s.aid.active;n++)step()');
  assert.ok(run("s.aid.history[0].word==='алма'&&s.aid.history[0].result==='served'"));
});
test('cancelling while carrying leaves a single accessible item at the carrier without trust credit',()=>{
  const {run}=example();
  run("requestAid(s,'A','food',true);for(let n=0;n<8;n++)step()");
  assert.equal(run('s.aid.active.phase'),'carry');
  assert.equal(run('s.objects[0].x'),run('s.peer.x'));
  const before=run('s.trust');
  assert.equal(run("closeAid(s,'cancel')"),true);
  assert.equal(run("closeAid(s,'cancel')"),false);
  assert.equal(run('s.trust'),before);
  assert.equal(run("s.objects.filter(o=>o.i===0).length"),1);
  assert.equal(run("s.peer.relationship.helped"),0);
});
test('a resource with identical coordinates cannot silently replace a removed one',()=>{
  const {run}=example();
  run("requestAid(s,'A','food',true);s.objects[0]={...s.objects[0]};step()");
  assert.ok(run("!s.aid.active&&s.aid.history[0].result==='gone'&&s.relationship.received===0"));
});
test('survival, personal refusal, commitments and timeout prevent false deliveries',()=>{
  const {run}=example();
  run('s.peer.trust=-40');assert.equal(run("requestAid(s,'A','food',true)"),false);
  run("s.peer.trust=20;s.norms.active={winner:'B'}");
  assert.equal(run("requestAid(s,'A','food',true)"),false);
  run("s.norms.active=null;s.projects.active={agreement:{}}");
  assert.equal(run("requestAid(s,'A','food',true)"),false);
  run("s.projects.active=null;requestAid(s,'A','food',true);s.peer.thirst=85;s.objects[1].x=s.peer.x;s.objects[1].y=s.peer.y;step()");
  assert.ok(run("s.aid.history[0].result==='urgent'&&s.peer.thirst<30&&!s.relationship.received"));
  run("requestAid(s,'A','food',true);s.tick+=65;aidBeforeStep(s)");
  assert.ok(run("s.aid.history[0].result==='timeout'&&s.aid.history.length===2&&!s.relationship.received"));
});
test('autonomous aid is optional, respects distance and does not use up a personal instruction',()=>{
  const {run}=example();
  run("s.tick=4;s.habitat.autoTalk=false;aidBeforeStep(s)");
  assert.equal(run('s.aid.active'),null);
  run("s.habitat.autoTalk=true;teachWord(s,'A',4,'ми');askWords(s,'user','A',['ми']);aidBeforeStep(s)");
  assert.equal(run('s.aid.active'),null);
  run("endJourney(s,'cancel');aidBeforeStep(s)");
  assert.ok(run("s.aid.active?.caller==='A'&&!s.aid.active.manual"));
  run("s.habitat.autoTalk=false;aidBeforeStep(s)");
  assert.ok(run("!s.aid.active&&s.aid.history[0].result==='cancel'"));
});
test('a 1.0 world has no fabricated assistance and retains its personal memory and supplies',()=>{
  const {run}=example();
  const old=JSON.parse(run('exportWorld()'));
  delete old.world.aid;old.world.relationship.received=12;old.world.habitat.autoTalk=false;
  assert.equal(run('importWorld('+JSON.stringify(JSON.stringify(old))+')'),true);
  assert.deepEqual(read(run,'s.aid'),{version:1,next:0,active:null,history:[]});
  assert.deepEqual(read(run,'s.objects'),old.world.objects);
  assert.equal(run('s.relationship.received'),12);
  assert.equal(run('s.habitat.autoTalk'),false);
});
test('export and restore during a trip bind the same item and award help once',()=>{
  const {run,storage}=example();
  run("requestAid(s,'A','food',true);for(let n=0;n<7;n++)step();persistWorld()");
  const old=read(run,'s.aid');
  assert.equal(old.active.phase,'carry');
  const next=load(storage);
  assert.deepEqual(read(next.run,'s.aid'),old);
  assert.ok(next.run('aidResource(s)===s.objects[0]'));
  assert.equal(next.run('importWorld(exportWorld())'),true);
  next.run('for(let n=0;n<50&&s.aid.active;n++)step();persistWorld()');
  const final=load(storage);
  assert.ok(final.run("!s.aid.active&&s.aid.history[0].result==='served'&&s.relationship.received===1&&s.objects.length===2"));
});
test('a forged in-transit item, mismatched word or impossible result is discarded on import',()=>{
  const {run}=example();
  run("requestAid(s,'A','food',true)");
  const data=JSON.parse(run('exportWorld()'));
  data.world.aid.active.phase='carry';
  data.world.aid.history=[{...data.world.aid.active,tick:0,result:'served',before:25,after:20}];
  for(const phase of ['carry','fetch']){
    if(phase==='fetch'){data.world.aid.active.phase=phase;data.world.aid.active.word='неизвестно'}
    assert.ok(run('importWorld('+JSON.stringify(JSON.stringify(data))+')'));
    assert.ok(run('!s.aid.active&&!s.aid.history.length&&!s.relationship.received&&s.objects.length===3'));
  }
});
test('the bounded history never converts repeated cancellations into successes',()=>{
  const {run}=example();
  run("for(let i=0;i<65;i++){s.tick++;requestAid(s,'A','food',true);closeAid(s,'cancel')}");
  assert.equal(run('s.aid.history.length'),24);
  assert.ok(run("importWorld(exportWorld())&&s.aid.history.every(e=>e.result==='cancel')&&s.aid.history[0].tick===65"));
});
