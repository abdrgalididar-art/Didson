const {test,load,assert,read}=require('./harness.cjs');
const full=(cache=new Map())=>load(cache,...Array(26).fill(true));
function origin(){
 const game=full(),{run}=game;
 assert.ok(run("makeNewWorld('origin')"));
 run('batching=true;for(let i=0;i<360;i++)step(true)');
 assert.equal(run('s.life.meeting.phase'),'notice');
 return game;
}
const until=(run,pred,limit=120)=>assert.ok(run('(()=>{for(let n=0;n<'+limit+'&&!('+pred+');n++)step(true);return !!('+pred+')})()'),pred);
const finish=run=>{until(run,'s.life.meeting.first');return read(run,'s.life.meeting.first')};
const addApple=`placeObject(s,0,136,131);lifeObjectKeys(s);GenesisFood.ensureIds(s);
  GenesisProvenance.gift(s,s.objects.at(-1));GenesisBehavior.offer(s,s.objects.at(-1));`;
test('spatial introduction: approach, visible example, pause, and one lesson from a real gesture',()=>{
 const {run}=origin();
 const before=read(run,'s.objects.map(o=>o.provenanceId)');
 assert.equal(run('s.life.meeting.known'),false);
 const distance=run('townRange(s,s.peer)');
 until(run,"s.life.meeting.phase==='approach'");
 assert.equal(run('townRange(s,s.peer)'),distance);
 until(run,"s.life.meeting.phase==='show'");
 assert.ok(run('townRange(s,s.peer)<=24 && !s.town.active'));
 const motion=run('s.life.meeting.motion');
 assert.ok(run('s.life.behavior.recent.some(e=>e.kind===s.life.meeting.motion&&e.actor==="A")'));
 until(run,"s.life.meeting.phase==='wait'");
 assert.equal(run('s.life.origin.stats.lessons'),0);
 assert.equal(run('GenesisBehavior.predict(s,s.peer,"B",{i:49})'),'look');
 const result=finish(run);
 assert.equal(result.kind,'imitate');assert.equal(result.motion,motion);
 assert.equal(run('s.life.meeting.known'),true);
 assert.equal(run('GenesisBehavior.predict(s,s.peer,"B",{i:49})'),'stir');
 assert.equal(run('s.life.behavior.practice.B?.stir||0'),0);
 assert.equal(run('s.life.foodSystem.stats.cook'),0);
 assert.deepEqual(read(run,'s.objects.map(o=>o.provenanceId)'),before);
 assert.equal(run('s.life.origin.stats.lessons'),1);
 assert.deepEqual(read(run,"s.life.origin.events.filter(e=>e.kind==='lesson').map(e=>[e.from,e.to])"),[['A','B']]);
 assert.equal(run('s.life.origin.groups.length'),0);
 assert.equal(run('GenesisOrigin.after(s)'),false);
 assert.equal(run('s.life.origin.stats.lessons'),1);
});
test('same physical clearing produces a friendly greeting, a retreat, a quarrel or imitation',()=>{
 const {run}=origin();const dawn=run('exportWorld()');
 for(const [edits,outcome] of [
  ['s.peer.emotions.fear=80','retreat'],
  ['s.peer.emotions.frustration=85;s.peer.temperament.risk=1.35','dispute'],
  ['s.hunger=54;s.peer.hunger=54;s.peer.emotions.frustration=26','dispute'],
  ['s.peer.traits.curiosity=1;s.peer.traits.caution=1;s.peer.temperament.sociability=1;s.peer.temperament.risk=1','greet'],
  ['s.peer.traits.curiosity=1.35','imitate']
 ]){
  assert.ok(run('importWorld('+JSON.stringify(dawn)+')'));run(edits);
  const e=finish(run);assert.equal(e.kind,outcome);
  if(outcome==='retreat')assert.ok(run('townRange(s,s.peer)>45 && s.peer.trust===0'));
  if(outcome==='dispute'){
   assert.equal(run('s.life.origin.stats.conflicts'),1);
   assert.ok(run('s.trust<0&&s.peer.trust<0&&!s.life.origin.groups.length'));
  }
  if(outcome==='greet')assert.ok(run('s.trust>0&&s.peer.trust>0&&s.life.origin.stats.lessons===0'));
  assert.equal(run('s.life.meeting.recent.length'),1);
 }
});
test('a well-timed gift lets B bring one real apple, including a restore while carrying it',()=>{
 const {run}=origin();run(addApple);
 const key=run('s.objects.at(-1).provenanceId');
 until(run,'s.aid.active?.phase==="carry"');
 assert.equal(run('s.life.meeting.phase'),'assist');
 assert.equal(run('s.life.origin.stats.help'),0);
 assert.equal(run('aidResource(s).provenanceId'),key);
 assert.ok(run('importWorld(exportWorld())'));
 assert.ok(run('meadowMove(s,aidResource(s),68,80)'));
 const e=finish(run);
 assert.deepEqual([e.kind,e.from,e.why],['help','B','food']);
 assert.ok(run('s.aid.history[0].result==="served"&&s.aid.history[0].before>s.aid.history[0].after'));
 assert.ok(!read(run,'s.objects.map(o=>o.provenanceId)').includes(key));
 assert.equal(run('s.life.origin.stats.help'),1);
 run('importWorld(exportWorld());step(true)');
 assert.equal(run('s.life.origin.stats.help'),1);
 assert.equal(run('s.life.meeting.recent.length'),1);
});
test('a lost supply gives no relief, credit or invented assistance',()=>{
 const {run}=origin();run(addApple);
 until(run,"s.life.meeting.phase==='assist'");
 run('s.objects.splice(s.objects.indexOf(aidResource(s)),1)');
 assert.equal(finish(run).kind,'interrupted');
 assert.equal(run('s.life.origin.stats.help'),0);assert.ok(run('s.hunger>40'));
});
test('each in-progress phase resumes once, even at the pause before the reply',()=>{
 const {run}=origin();const initial=run('exportWorld()');
 const expected=finish(run);
 for(const phase of ['notice','approach','show','wait']){
  assert.ok(run('importWorld('+JSON.stringify(initial)+')'));
  until(run,'s.life.meeting.phase==="'+phase+'"');
  const snapshot=read(run,'[s.x,s.y,s.peer.x,s.peer.y,s.life.meeting]');
  assert.ok(run('importWorld(exportWorld())'));
  assert.deepEqual(read(run,'[s.x,s.y,s.peer.x,s.peer.y,s.life.meeting]'),snapshot);
  assert.deepEqual(finish(run),expected);
  assert.equal(run('s.life.origin.stats.lessons'),1);
 }
});
test('saving after a first meeting preserves identity, response and trust without replay',()=>{
 const {run,storage}=origin();finish(run);assert.ok(run('persistWorld()'));
 const fields='[s.life.meeting,s.life.origin.stats,s.trust,s.peer.trust]';
 const second=full(storage).run;
 assert.deepEqual(read(second,fields),read(run,fields));
 second('step(true)');
 assert.equal(second('s.life.meeting.phase'),'done');
 assert.equal(second('s.life.origin.stats.lessons'),1);
 assert.equal(second('s.life.meeting.recent.length'),1);
});
test('recognition needs separation followed by three new close ticks, including mid-encounter restore',()=>{
 const {run}=origin();finish(run);
 const first=read(run,'s.life.meeting.first');
 run(`const encounter=near=>{s.tick++;s.x=150;s.y=s.peer.y=110;s.peer.x=near?162:302;GenesisOrigin.after(s);GenesisMeeting.after(s)};
  for(let n=0;n<6;n++)encounter(true);
  for(let n=0;n<380;n++)encounter(false);
  encounter(true);encounter(true)`);
 assert.equal(run('s.life.meeting.recent.length'),1);
 assert.ok(run('importWorld(exportWorld())'));run('encounter(true)');
 assert.equal(run('s.life.meeting.recent[0].kind'),'recognize');
 run('for(let n=0;n<380;n++)encounter(false);s.peer.trust=-18;encounter(true);encounter(true);encounter(true)');
 assert.equal(run('s.life.meeting.recent[0].kind'),'wary');
 assert.deepEqual(read(run,'s.life.meeting.first'),first);
});
test('previous aid and recent threats influence an otherwise identical decision',()=>{
 const {run}=origin();
 run('s.peer.traits.curiosity=1;s.peer.traits.caution=1;s.peer.temperament.sociability=1;s.peer.temperament.risk=1');
 const choice='GenesisMeeting.choose(s,"leaf")';
 assert.deepEqual(read(run,choice),['greet','welcome']);
 run('s.peer.relationship.received=1');
 assert.deepEqual(read(run,choice),['imitate','kindness']);
 run("s.life.origin.pairs['A.B']={conflicts:2,help:1,lastConflict:s.tick}");
 assert.equal(run(choice+'[0]'),'retreat');
});
test('urgent needs interrupt the meeting, and older established worlds never replay the entrance',()=>{
 const {run}=origin();
 run('s.peer.thirst=76');assert.equal(finish(run).why,'needs');
 assert.equal(run('s.life.origin.stats.lessons'),0);
 run("makeNewWorld('garden');delete s.life.meeting");assert.ok(run('importWorld(exportWorld())'));
 assert.equal(run('s.life.meeting.phase'),'done');assert.equal(run('s.life.meeting.first'),null);
 run('for(let i=0;i<100;i++)step(true)');assert.equal(run('s.life.meeting.first'),null);
});
test('invalid arrival data, unsupported actions and future timestamps cannot create an event',()=>{
 const {run}=origin();
 const safe=read(run,`GenesisMeeting.restore({phase:"show",start:0,since:0,motion:"unknown",
  first:{tick:500,kind:"imitate",why:"curiosity",motion:"stir"},
  recent:[{tick:360,kind:"markup",why:"fear",motion:"wave"}],learned:"stir"},360,s.life.origin)`);
 assert.equal(safe.phase,'done');assert.equal(safe.known,false);assert.equal(safe.learned,null);
 assert.deepEqual(safe.recent,[]);assert.equal(safe.first,null);
});
