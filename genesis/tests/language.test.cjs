const {load,read,test,assert}=require('./harness.cjs');
function scene(){
  const h=load();
  h.run('s.x=128;s.y=140;s.peer.x=187;s.peer.y=140;s.objects=[{i:3,x:99,y:124},{i:4,x:201,y:140},{i:1,x:155,y:130}];s.tick=10');
  return h;
}
test('the first joint gesture teaches a word, not a successful recognition',()=>{
  const {run}=scene();
  assert.equal(run('s.lexicon.items.length+s.peer.lexicon.items.length'),0);
  assert.equal(run('namingGame(s,"A",3)'),'show');
  assert.equal(run('s.speech.records[0].guess'),null);
  assert.equal(run('s.lexicon.items[0].source'),'self');
  assert.equal(run('s.peer.lexicon.items[0].source'),'peer');
  assert.equal(run('s.speech.stats.matches'),0);
  assert.equal(run('s.peer.science.facts[3]'),undefined);
  assert.equal(run('s.peer.experience[3]'),undefined);
  assert.equal(run('s.tick++;namingGame(s,"B",3)'),'match');
  assert.equal(run('sharedWords(s).length'),0);
  assert.equal(run('s.tick++;namingGame(s,"A",3)'),'match');
  assert.equal(run('sharedWords(s).length'),1);
  assert.equal(run('s.speech.stats.coins'),1);
});
test('no guessing credit with only one object type or when actors are apart',()=>{
  const {run}=scene();
  run('s.objects=[s.objects[0],{...s.objects[0],x:132}];namingGame(s,"A",3)');
  assert.equal(run('namingGame(s,"B",3)'),'repeat');
  run('s.peer.x=345');
  assert.equal(run('namingGame(s,"A",3)'),false);
  assert.equal(run('s.speech.stats.matches'),0);
  assert.equal(run('sharedWords(s).length'),0);
});
test('a wrong guess is logged before pointing repairs a conflicting local mapping',()=>{
  const {run}=scene();
  run('teachWord(s,"A",3,"Ру");teachWord(s,"B",4,"ру")');
  assert.equal(run('interpretWord(s.peer,"ру").i'),4);
  assert.equal(run('namingGame(s,"A",3)'),'repair');
  assert.equal(run('s.speech.records[0].guess'),4);
  assert.equal(run('entryFor(s.peer,"ру",4).misses'),1);
  assert.equal(run('interpretWord(s.peer,"ру").i'),3);
  assert.equal(run('s.speech.stats.matches'),0);
  assert.equal(run('s.speech.stats.errors'),1);
  assert.equal(run('namingGame(s,"A",3)'),'match');
});
test('one or two previously taught words direct actual movement in order without creating scientific evidence',()=>{
  const {run}=scene();
  run('teachWord(s,"A",4,"ник");teachWord(s,"A",3,"ти")');
  assert.equal(run('askWords(s,"user","A",["ник","ти"])'),true);
  assert.equal(run('s.speech.stats.arrivals'),0);
  run('for(let i=0;i<30&&s.speech.journey?.step===0;i++)step()');
  assert.equal(run('s.speech.journey.step'),1);
  assert.ok(run('nearThing(s,s.objects.find(o=>o.i===4),12)'));
  run('for(let i=0;i<50&&s.speech.journey;i++)step()');
  assert.ok(run('nearThing(s,s.objects.find(o=>o.i===3),12)'));
  assert.equal(run('s.speech.stats.arrivals'),1);
  assert.equal(run('s.speech.stats.pairs'),1);
  assert.equal(run('s.science.facts[4]'),undefined);
});
test('the receiver decodes independently and a mismatched route is not credited',()=>{
  const {run}=scene();
  run('teachWord(s,"A",3,"ми");teachWord(s,"B",4,"ми");askWords(s,"A","B",["ми"])');
  assert.equal(run('s.speech.journey.path[0]'),4);
  run('for(let i=0;i<9&&s.speech.journey;i++)step()');
  assert.equal(run('s.speech.records[0].kind'),'confused');
  assert.equal(run('s.speech.stats.arrivals'),0);
});
test('unknown, ambiguous, missing and unsafe inputs cannot manufacture a trip',()=>{
  const {run}=scene();
  assert.equal(run('askWords(s,"user","A",["неизвестно"])'),false);
  assert.equal(run('teachWord(s,"A",0,"еда")'),false);
  assert.equal(run('teachWord(s,"A",3,"<script>")'),false);
  run('reinforceWord(s,"лу",3,"peer",s.tick);reinforceWord(s,"лу",4,"peer",s.tick)');
  assert.equal(run('askWords(s,"user","A",["лу"])'),false);
  run('teachWord(s,"A",3,"ка");s.objects.shift()');
  assert.equal(run('askWords(s,"user","A",["ка"])'),false);
  assert.equal(run('s.speech.journey'),null);
});
test('an urgent need and removed objects preempt an instruction; cancellations and timeouts do not count',()=>{
  const {run}=scene();
  run('teachWord(s,"A",4,"ник");askWords(s,"user","A",["ник"]);s.objects[2].x=s.x;s.objects[2].y=s.y;s.thirst=88;step()');
  assert.ok(run('s.thirst<35&&s.speech.journey!==null'));
  run('s.objects=s.objects.filter(o=>o.i!==4);step()');
  assert.equal(run('s.speech.journey'),null);
  run('teachWord(s,"A",3,"ту");askWords(s,"user","A",["ту"]);endJourney(s,"cancel");askWords(s,"user","A",["ту"]);s.tick+=161;step()');
  assert.equal(run('s.speech.stats.expired'),1);
  assert.equal(run('s.speech.stats.arrivals'),0);
});
test('a partial route, usage and distinct lexicons survive backup and reopening',()=>{
  const {run,storage}=scene();
  run('teachWord(s,"B",4,"ник");teachWord(s,"B",3,"ти");askWords(s,"user","B",["ник","ти"]);for(let i=0;i<5&&s.speech.journey.step===0;i++)step()');
  const prior=read(run,'[s.speech,s.lexicon,s.peer.lexicon]');
  assert.equal(prior[0].journey.step,1);
  assert.equal(run('importWorld('+JSON.stringify(run('exportWorld()'))+')'),true);
  const reopened=load(storage);
  assert.deepEqual(read(reopened.run,'[s.speech,s.lexicon,s.peer.lexicon]'),prior);
  reopened.run('for(let j=0;j<40&&s.speech.journey;j++)step()');
  assert.equal(reopened.run('s.speech.stats.pairs'),1);
});
test('legacy worlds start without language credit and malformed language records do not survive',()=>{
  const {run}=scene();
  run('namingGame(s,"A",3)');
  const save=JSON.parse(run('exportWorld()'));delete save.world.speech;delete save.world.lexicon;delete save.world.peer.lexicon;
  assert.equal(run('importWorld('+JSON.stringify(JSON.stringify(save))+')'),true);
  assert.equal(run('s.speech.since'),10);
  assert.equal(run('s.speech.stats.matches+s.lexicon.items.length+s.peer.lexicon.items.length'),0);
  run('namingGame(s,"A",3)');
  const bad=JSON.parse(run('exportWorld()'));bad.world.lexicon.items[0].i=999;bad.world.speech.records[0].tick=555;
  assert.equal(run('importWorld('+JSON.stringify(JSON.stringify(bad))+')'),true);
  assert.equal(run('s.lexicon.items.length+s.speech.records.length'),0);
});
test('vocabulary, history and GGUF prompt remain bounded',()=>{
  const {run}=scene();
  run('for(let j=0;j<135;j++){s.tick++;teachWord(s,"A",3,"ро"+String.fromCharCode(1072+Math.floor(j/25),1072+j%25))}');
  assert.equal(run('s.lexicon.items.length'),72);
  assert.equal(run('s.speech.records.length'),36);
  assert.ok(run('makeAISnapshot(s,s).length<=1500'));
});
