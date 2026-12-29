const {load,read,test,assert}=require('./harness.cjs');

function firstDiscovery(){
  const h=load();
  h.run('s.x=110;s.y=110;s.objects=[{i:3,x:110,y:110}];s.curiosity=100;s.tick=1;agentStep(s.peer)');
  return h;
}
const pair='s.objects=[{i:3,x:100,y:75},{i:4,x:240,y:161}]';

test('an existing plan from 1.1 keeps its progress without a retroactive prediction',()=>{
  const {run}=load();
  run('s.objects=[{i:3,x:60,y:60}];s.tick=17;s.curiosity=97;updatePlanner(s,s.peer,null);delete s.intent;delete s.peer.intent');
  const before=read(run,'s.planning.active');
  assert.equal(before.id,'discover:3');
  assert.ok(run('importWorld(exportWorld())'));
  assert.deepEqual(read(run,'s.planning.active'),before);
  assert.ok(run('s.intent.since===17&&s.peer.intent.since===17&&!s.intent.now'));
  assert.match(run('intentVoice(s,"A").question'),/до записи/);
  run('s.experience[3]=1;s.tick++;updatePlanner(s,s.peer,null)');
  assert.equal(run('s.completedGoals'),1);
  assert.equal(run('s.intent.records.length'),0);
  assert.equal(run('s.intent.next'),null);
});

test('a successful discovery leads to a new intention that survives reload and urgent needs',()=>{
  const {run}=firstDiscovery();
  assert.deepEqual(read(run,'s.intent.next'),{id:'mastery:3',from:'discover:3',issued:1});
  assert.ok(run('importWorld(exportWorld())'));
  run('s.tick=9;updatePlanner(s,s.peer,"water")');
  assert.ok(run('!s.planning.active&&s.intent.next.id==="mastery:3"'));
  run('s.tick++;s.curiosity=100;updatePlanner(s,s.peer,null)');
  assert.equal(run('s.intent.now.mode'),'return');
  assert.equal(run('s.intent.now.from'),'discover:3');
  assert.ok(run('s.intent.records[0].resolution==="used"&&!s.intent.next'));
  const trace=read(run,'s.intent.now');
  run('s.tick++;updatePlanner(s,s.peer,"food")');
  assert.equal(run('s.planning.active.phase'),'paused');
  assert.ok(run('importWorld(exportWorld())'));
  assert.deepEqual(read(run,'s.intent.now'),trace);
  assert.equal(run('s.peer.intent.records.length'),0);
});

test('removing the target or waiting too long releases the intention with a reason',()=>{
  for(const reason of ['missing','expired']){
    const {run}=firstDiscovery();
    if(reason==='missing')run('s.objects=[];s.tick=12;updatePlanner(s,s.peer,null)');
    else run('s.tick=301;s.planning.nextAt=350;step()');
    assert.equal(run('s.intent.next'),null);
    assert.equal(run('s.intent.records[0].resolution'),reason);
    assert.ok(run('importWorld(exportWorld())&&!s.intent.next'));
  }
});

test('an interrupted plan does not train timing or launch a dependent plan',()=>{
  const {run}=load();
  run('s.objects=[{i:3,x:50,y:60}];s.curiosity=100;s.tick=1;updatePlanner(s,s.peer,null);s.objects=[]');
  assert.equal(run('s.intent.now.follow'),'mastery:3');
  run('for(let k=0;k<100;k++){s.tick++;updatePlanner(s,s.peer,null)}');
  assert.equal(run('s.intent.records[0].cause'),'unavailable');
  assert.equal(run('s.intent.records[0].resolution'),'invalid');
  assert.equal(run('s.intent.next'),null);
  assert.equal(run('travelForecast(s,s.peer,[],"discover:3").samples'),0);
});

test('timing learns from this individual and method, and can change a close choice before thirst',()=>{
  const {run}=load();
  run(`for(const i of [3,4]){
    s.tick+=15;s.objects=[{i,x:s.x,y:s.y}];s.curiosity=100;updatePlanner(s,s.peer,null);
    s.tick+=60;s.experience[i]=1;updatePlanner(s,s.peer,null);
  }
  s.objects=[{i:5,x:s.x,y:s.y},{i:1,x:120,y:130}];
  const choices=[{id:'discover:5',score:18},{id:'social:0',score:16}]`);
  assert.deepEqual(read(run,'travelForecast(s,s.peer,s.objects,"discover:5")'),{raw:1,estimate:31,samples:2});
  assert.equal(run('travelForecast(s.peer,s,s.objects,"discover:5").samples'),0);
  assert.equal(run('travelForecast(s,s.peer,s.objects,"mastery:5").samples'),0);
  assert.equal(run('s.thirst=0;weighIntentions(s,s.peer,choices,s.tick)[0].id'),'discover:5');
  run('s.thirst=67;const options=weighIntentions(s,s.peer,choices,s.tick)');
  assert.equal(run('options[0].id'),'social:0');
  assert.equal(run('selectFreeChoice(s,options,s.tick).trace.mode'),'time');
});

test('import requires matching reviews, ignores duplicates and rejects invalid forecasts and chat timestamps',()=>{
  const {run}=firstDiscovery();
  run(`const original=s.intent.records[0];
    s.intent.records=[{...original,mode:'trial'},{...original,started:0},{...original,mode:'return'},
      {...original,estimate:9999},{...original,cause:'effort'},original];
    s.intent.talk=[null,{question:'a',answer:'b',tick:s.tick+1}];
    s.intent.next.id='mastery:4';s.intent.now=original`);
  assert.ok(run('importWorld(exportWorld())'));
  assert.equal(run('s.intent.records.length'),1);
  assert.equal(run('s.intent.records[0].cause'),'success');
  assert.ok(run('!s.intent.next&&!s.intent.now&&!s.intent.talk.length'));
});

test('each actor can compare two actual choices with identical seeds and no live side effects',()=>{
  const {run,storage}=load();
  run(pair+`;target=s.objects[0];peerTarget=s.objects[1];paused=true;aiPending={id:"B:9",at:0};
    const main=s,activeRequest=aiPending;let leaks=0;
    window.onWorldFrame=Math.random=()=>{leaks++;return 0};
    window.GenesisAI={ready:()=>{leaks++;return false}};
    const before=exportWorld()`);
  const current=new Map(storage);
  for(const who of ['A','B']){
    const expr='decisionTrial("'+who+'",120)';
    const outcome=read(run,expr);
    assert.deepEqual(read(run,expr),outcome);
    const {usual,alternate}=outcome;
    assert.notEqual(usual.choice.id,alternate.choice.id);
    assert.equal(usual.choice.alternative,alternate.choice.id);
    assert.equal(usual.end,alternate.end);
    assert.equal(usual.end-usual.choice.tick+1,120);
    assert.ok(run('s===main&&target===s.objects[0]&&peerTarget===s.objects[1]&&paused&&aiPending===activeRequest'));
    assert.ok(run('exportWorld()===before&&leaks===0&&!branchRun'));
    assert.deepEqual(storage,current);
  }
});

test('trials wait for the next decision before counting progress and respect the selected duration',()=>{
  const {run}=load();
  run('seedHabitat(s);step();const start=s.tick;const existing=s.planning.active');
  const short=read(run,'decisionTrial("A",120)'),long=read(run,'decisionTrial("A",240)');
  assert.ok(short.usual.choice.tick>short.tick+1);
  for(const key of ['usual','alternate']){
    assert.deepEqual(short[key].choice,long[key].choice);
    assert.equal(long[key].end-short[key].end,120);
    assert.ok(long[key].goals>=short[key].goals);
  }
  assert.ok(run('start===s.tick&&existing===s.planning.active'));
});

test('a trial never invents another choice, and rejects invalid input',()=>{
  const {run}=load();
  run('s.trust=s.peer.trust=-90');
  assert.equal(run('decisionTrial("A",120).alternate'),null);
  assert.equal(run('decisionTrial("B",240).usual.end'),run('s.tick+intentLimits.search'));
  assert.equal(run('decisionTrial("A",1)'),null);
  assert.equal(run('decisionTrial("C",120)'),null);
});

test('restore live references even if the simulated step is interrupted',()=>{
  const {run}=load();
  run(pair+`;const live=s,priorStep=step;target=s.objects[0];peerTarget=s.objects[1];
    step=()=>{s.objects=[];target=null;peerTarget=null;throw Error('stop')}`);
  assert.throws(()=>run('decisionTrial("B")'),/stop/);
  assert.ok(run('s===live&&target===s.objects[0]&&peerTarget===s.objects[1]&&!branchRun'));
  run('step=priorStep;step()');
  assert.equal(run('s.tick'),1);
});

test('a simulated delivery leaves the original object and real transfer available exactly once',()=>{
  const {run}=load();
  run(`s.x=50;s.y=100;s.peer.x=150;s.peer.y=100;
    s.hunger=57;s.thirst=20;s.fatigue=8;s.peer.thirst=10;s.peer.hunger=12;s.peer.fatigue=12;
    s.objects=[{i:0,x:180,y:100},{i:1,x:75,y:92},{i:4,x:132,y:140}];
    requestAid(s,'A','food',true);for(let n=0;n<8;n++)step();const before=exportWorld()`);
  assert.equal(run('s.aid.active.phase'),'carry');
  assert.ok(run('decisionTrial("B");exportWorld()===before&&s.relationship.received===0'));
  run('for(let i=0;i<60&&s.aid.active;i++)step()');
  assert.ok(run('s.aid.history[0].result==="served"&&s.relationship.received===1&&s.peer.relationship.helped===1'));
  assert.match(run('voiceAnswer(s,"A","Кто помог?")'),/Мне помог B/);
  assert.match(run('voiceAnswer(s,"B","Кто помог?")'),/Я помог A/);
});

test('questions describe the actual goal, outcome, personal vocabulary and changing state',()=>{
  const {run}=firstDiscovery();
  assert.match(run('voiceAnswer(s,"A","Что дальше?")'),/Закрепить опыт/);
  assert.match(run('voiceAnswer(s,"A","Какой итог?")'),/Прогноз совпал/);
  run('s.objects.push({i:0,x:95,y:100});teachWord(s,"A",0,"алма");s.trust=71;s.peer.trust=-12');
  assert.match(run('voiceAnswer(s,"A","Что значит алма?")'),/Яблоко/);
  assert.doesNotMatch(run('voiceAnswer(s,"B","Что значит алма?")'),/Яблоко/);
  assert.match(run('voiceAnswer(s,"A","Ты доверяешь B?")'),/71/);
  assert.match(run('voiceAnswer(s,"B","Ты доверяешь A?")'),/-12/);
  assert.match(run('s.thirst=82;voiceAnswer(s,"A","Как дела?")'),/жажда 82/);
});

test('conversations stay separate, bounded and persistent, without creating new experiences',()=>{
  const {run,storage}=load();
  run('seedHabitat(s);step()');
  assert.ok(!run('askCreature(s,"X","Привет")||askCreature(s,"A","  ")'));
  const before=read(run,'s');
  run(`for(let n=0;n<25;n++)askCreature(s,'A','Что дальше? '+n);
    askCreature(s,'B','<b>почему</b>'+'а'.repeat(200));persistWorld()`);
  const saved=read(run,'s'),a=saved.intent.talk,b=saved.peer.intent.talk;
  assert.equal(a.length,16);assert.match(a[0].question,/ 9$/);
  assert.equal(b.length,1);assert.equal(b[0].question.length,120);
  const h=load(storage);
  assert.deepEqual(read(h.run,'s.intent.talk'),a);
  assert.deepEqual(read(h.run,'s.peer.intent.talk'),b);
  saved.intent.talk=[];saved.peer.intent.talk=[];
  assert.deepEqual(saved,before);
});

test('a deferred GGUF goal is offered again on a free turn while urgent actions still go first',()=>{
  for(const urgent of [false,true]){
    const {run}=load();
    run(`s.tick=240;s.planning.neural.cycle=1;s.curiosity=100;
      s.objects=[{i:12,x:60,y:60},{i:37,x:200,y:220},{i:38,x:320,y:100},{i:1,x:160,y:80}];
      const calls=[];window.GenesisAI={ready:()=>true,decide:()=>{calls.push('action');return true},
        chooseGoal:()=>{calls.push('goal');return true}}`);
    if(urgent)run('s.thirst=81');
    run('requestAI()');
    assert.deepEqual(read(run,'calls'),[urgent?'action':'goal']);
  }
});
