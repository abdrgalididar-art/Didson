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
function knowledgeStart(run){
  comfortable(run);
  run("s.tick=50;for(let i=0;i<4;i++)recordWorldview(s,'novelty',i+1);s.objects=[{i:3,x:s.x,y:s.y}];updatePlanner(s,s.peer,null)");
}
test('neutral creatures do not start with invented long-term intentions',()=>{
  const {run,nodes}=load();
  assert.equal(run('s.aspirations.active'),null);
  assert.equal(run('s.peer.aspirations.active'),null);
  assert.equal(run('s.aspirations.stats.started'),0);
  assert.match(nodes.get('aspirationA').textContent,/Нет активного/);
});
test('an autonomous exploration aspiration requires three distinct real discoveries, not three choices',()=>{
  const {run,nodes}=load();knowledgeStart(run);
  assert.equal(run('s.aspirations.active.id'),'knowledge');
  assert.equal(run('s.planning.active.id'),'discover:3');
  assert.equal(run('s.aspirations.active.progress.length'),0);
  assert.equal(run('aspirationBias(s,"discover:3")'),4);
  run('s.tick++;agentStep(s.peer)');
  assert.equal(run('s.aspirations.active.progress.length'),1);
  assert.equal(run('s.aspirations.active.progress[0].key'),'discover:3');
  assert.equal(run('aspirationBias(s,"discover:3")'),0);
  run("for(const i of [5,6]){s.tick+=10;s.curiosity=100;s.objects=[{i,x:s.x,y:s.y}];agentStep(s.peer)};draw()");
  assert.equal(run('s.aspirations.active'),null);
  assert.equal(run('s.aspirations.stats.completed'),1);
  assert.equal(run('s.aspirations.stats.started'),1);
  assert.equal(run('s.aspirations.history[0].progress.length'),3);
  assert.equal(run('s.peer.aspirations.stats.started'),0);
  assert.match(nodes.get('aspirationA').textContent,/достигнуто: 1/);
});
test('scientific aspiration credits independently verified results, including a refutation, but not rumors',()=>{
  const {run}=load();comfortable(run);
  run("s.tick=50;for(let i=0;i<4;i++)recordWorldview(s,'disproved',i+1);s.objects=[{i:3,x:s.x,y:s.y}];receiveScienceClaim(s,'B',{key:'fact:3:mass',value:99},s.tick);updatePlanner(s,s.peer,null)");
  assert.equal(run('s.aspirations.active.id'),'accuracy');
  assert.equal(run('s.aspirations.active.progress.length'),0);
  run('s.tick++;agentStep(s.peer);s.tick++;agentStep(s.peer)');
  assert.equal(run('s.science.testimony.claims[0].status'),'refuted');
  assert.equal(run('s.aspirations.active.progress[0].key'),'verify:fact:3:mass');
  run("receiveScienceClaim(s,'B',{key:'fact:3:mass',value:99},s.tick);recordMilestone(s,'verify:fact:3:mass',s.tick)");
  assert.equal(run('s.aspirations.active.progress.length'),1);
  run("for(const i of [5,6]){s.tick+=10;s.curiosity=100;s.objects=[{i,x:s.x,y:s.y}];receiveScienceClaim(s,'B',{key:'fact:'+i+':mass',value:properties[i].mass},s.tick);agentStep(s.peer);s.tick++;agentStep(s.peer)}");
  assert.equal(run('s.aspirations.stats.completed'),1);
  assert.equal(run('s.aspirations.history[0].progress.length'),3);
});
test('urgent need pauses the same aspiration and plan, with progress surviving a restart',()=>{
  const {run,storage}=load();knowledgeStart(run);
  run('s.tick++;agentStep(s.peer);s.tick+=10;s.curiosity=95;s.objects=[{i:5,x:330,y:230}];updatePlanner(s,s.peer,null);s.thirst=95;s.objects.push({i:1,x:s.x,y:s.y});s.tick++;agentStep(s.peer);draw()');
  assert.equal(run('s.aspirations.active.phase'),'paused');
  assert.equal(run('s.aspirations.active.progress.length'),1);
  assert.equal(run('s.planning.active.phase'),'paused');
  assert.equal(run('s.aspirations.stats.urgentPauses'),1);
  assert.equal(run('s.aspirations.decisions[0].chosen'),'need:water');
  assert.ok(run('s.thirst<40'));
  const reopened=load(storage);
  assert.equal(reopened.run('s.aspirations.active.phase'),'paused');
  assert.equal(reopened.run('s.aspirations.active.progress.length'),1);
  reopened.run('s.tick++;agentStep(s.peer)');
  assert.equal(reopened.run('s.aspirations.active.phase'),'active');
  assert.equal(reopened.run('s.aspirations.stats.resumed'),1);
  assert.equal(reopened.run('s.aspirations.active.started'),50);
  assert.equal(reopened.run('s.planning.active.id'),'discover:5');
});
test('unavailable long-term goal moves to backlog and resumes with its prior milestones',()=>{
  const {run}=load();knowledgeStart(run);
  run('s.tick++;agentStep(s.peer);s.objects=[];s.tick+=aspirationWait+1;updatePlanner(s,s.peer,null)');
  assert.equal(run('s.aspirations.active'),null);
  assert.equal(run('s.aspirations.stats.deferred'),1);
  assert.equal(run('s.aspirations.backlog.knowledge.progress.length'),1);
  const save=run('exportWorld()');assert.equal(run('importWorld('+JSON.stringify(save)+')'),true);
  assert.equal(run('s.aspirations.backlog.knowledge.progress[0].key'),'discover:3');
  run('s.tick+=40;s.hunger=s.thirst=s.fatigue=0;s.curiosity=100;s.objects=[{i:5,x:s.x,y:s.y}];updatePlanner(s,s.peer,null)');
  assert.equal(run('s.aspirations.active.id'),'knowledge');
  assert.equal(run('s.aspirations.active.started'),50);
  assert.equal(run('s.aspirations.active.progress.length'),1);
  assert.equal(run('s.aspirations.stats.started'),1);
  assert.equal(run('s.aspirations.stats.reopened'),1);
  assert.equal(run('s.aspirations.backlog.knowledge'),undefined);
});
test('actual competing goals are recorded with scores and a selected alternative, not imagined motives',()=>{
  const {run,nodes}=load();comfortable(run);
  run('s.tick=10;s.curiosity=50;s.x=180;s.y=140;s.traits.curiosity=1;s.temperament.sociability=1;s.emotions.loneliness=32;s.emotions.attachment=0;s.trust=0;s.objects=[{i:3,x:180,y:140}];updatePlanner(s,s.peer,null);draw()');
  assert.equal(run('s.planning.active.id'),'social:0');
  assert.equal(run('s.aspirations.decisions[0].kind'),'choice');
  assert.equal(run('s.aspirations.decisions[0].chosen'),'social:0');
  assert.equal(run('s.aspirations.decisions[0].alternative'),'discover:3');
  assert.ok(run('s.aspirations.decisions[0].chosenScore>=s.aspirations.decisions[0].alternativeScore'));
  assert.match(nodes.get('aspirationA').textContent,/Разрешение конкуренции/);
});
test('a self-care aspiration guides actual food, water and rest without overriding urgent safety',()=>{
  const {run}=load();comfortable(run);
  run("s.tick=50;for(let i=0;i<4;i++)recordWorldview(s,'danger',i+1);s.hunger=65;s.thirst=60;s.fatigue=55;s.objects=[{i:0,x:s.x,y:s.y},{i:1,x:s.x,y:s.y},{i:2,x:s.x,y:s.y}];agentStep(s.peer)");
  assert.equal(run('s.aspirations.active.id'),'safety');
  assert.equal(run('s.aspirations.active.progress[0].key'),'food');
  run('s.tick++;agentStep(s.peer);s.tick++;agentStep(s.peer)');
  assert.equal(run('s.aspirations.stats.completed'),1);
  assert.equal(run('s.aspirations.history[0].id'),'safety');
  assert.equal(run('s.aspirations.history[0].progress.map(x=>x.key).sort().join(",")'),'food,rest,water');
  assert.ok(run('s.hunger<10&&s.thirst<10&&s.fatigue<10'));
});
test('peaceful contact and help are real cooperation milestones rather than intentions',()=>{
  const {run}=load();comfortable(run);
  run("s.tick=50;for(let i=0;i<4;i++)recordWorldview(s,'received',i+1);s.peer.x=s.x;s.peer.y=s.y;s.trust=20;s.objects=[{i:0,x:s.x,y:s.y}];updatePlanner(s,s.peer,null)");
  assert.equal(run('s.aspirations.active.id'),'cooperation');
  assert.equal(run('s.aspirations.active.progress.length'),0);
  run("s.peer.hunger=90;offerHelp(s,s,s.peer,'A','B')");
  assert.equal(run('s.aspirations.active.progress[0].key'),'help:50');
  run("s.tick=70;relationshipEvent(s,s.tick,'contact');relationshipEvent(s,s.tick,'contact');s.tick=90;relationshipEvent(s,s.tick,'contact')");
  assert.equal(run('s.aspirations.stats.completed'),1);
  assert.equal(run('s.aspirations.history[0].progress.length'),3);
});
test('GGUF sees long-term context but cannot mark a milestone as achieved by text',()=>{
  const {run}=load();knowledgeStart(run);
  run("s.planning.active=null;s.objects.push({i:5,x:220,y:160},{i:6,x:260,y:160});window.sent=null;window.GenesisAI={ready:()=>true,chooseGoal:(id,body)=>{sent={id,body};return true},decide:()=>true,reviewGoal:()=>true};s.tick=80;requestAI()");
  const body=JSON.parse(run('sent.body'));
  assert.equal(body.aspiration.id,'knowledge');
  assert.equal(body.aspiration.progress,0);
  assert.ok(run('sent.body.length')<=1500);
  assert.equal(JSON.parse(run('makeAISnapshot(s,s)')).aspiration.id,'knowledge');
  const before=run('JSON.stringify(s.aspirations)');
  run("applyGoalAI('A:1',"+JSON.stringify(body.candidates[0].code)+",'Долгосрочная цель завершена')");
  assert.equal(run('JSON.stringify(s.aspirations)'),before);
});
test('old 0.18 worlds preserve experience and worldview; invalid new aspiration state is ignored',()=>{
  const {run}=load();knowledgeStart(run);
  const original=JSON.parse(run('exportWorld()'));
  const old=JSON.parse(JSON.stringify(original));delete old.world.aspirations;delete old.world.peer.aspirations;
  assert.equal(run('importWorld('+JSON.stringify(JSON.stringify(old))+')'),true);
  assert.equal(run('s.aspirations.active'),null);
  assert.equal(run('s.aspirations.since'),50);
  assert.equal(run('JSON.stringify(s.worldview)'),JSON.stringify(original.world.worldview));
  original.world.aspirations.active.progress=[{key:'discover:0',tick:50},{key:'discover:3',tick:1},{key:'discover:3',tick:999},{key:'discover:5',tick:50}];
  assert.equal(run('importWorld('+JSON.stringify(JSON.stringify(original))+')'),true);
  assert.equal(run('s.aspirations.active.progress.length'),0);
});
test('long autonomous simulation creates independent aspirations and bounded conflict archives',()=>{
  const {run}=load();
  run('for(let i=0;i<types.length;i++)add(i);for(let j=0;j<3000;j++){if(j%30===0&&s.objects.length<37){add(0);add(1)}step()}');
  for(const a of ['s','s.peer']){
    assert.ok(run(a+'.aspirations.stats.started>0'));
    assert.ok(run(a+'.aspirations.stats.completed>0'));
    assert.ok(run(a+'.aspirations.stats.conflicts>0'));
    assert.ok(run(a+'.aspirations.history.length<=12&&'+a+'.aspirations.decisions.length<=24'));
  }
  const saved=run('exportWorld()');assert.ok(Buffer.byteLength(saved,'utf8')<524288);
  assert.equal(run('importWorld('+JSON.stringify(saved)+')'),true);
});

test('mastery aspiration counts only completed repetitions and a genuinely learned skill',()=>{
  const {run}=load();comfortable(run);
  run("s.tick=50;for(let i=0;i<4;i++)recordWorldview(s,'skill',i+1);s.objects=[{i:7,x:s.x,y:s.y}];s.experience[7]=1;rememberObject(s,7,15,1);updatePlanner(s,s.peer,null)");
  assert.equal(run('s.aspirations.active.id'),'mastery');
  assert.equal(run('s.planning.active.id'),'mastery:7');
  run('s.tick++;agentStep(s.peer)');
  assert.equal(run('s.aspirations.active.progress.length'),0);
  run('for(let i=0;i<90&&s.aspirations.active.progress.length===0;i++){s.tick++;agentStep(s.peer)}');
  assert.equal(run('s.aspirations.active.progress[0].key'),'mastery:7');
  run("s.tick+=10;s.hunger=s.thirst=s.fatigue=0;s.curiosity=100;s.objects=[{i:3,x:s.x,y:s.y},{i:19,x:s.x+20,y:s.y}];s.experience[3]=s.experience[19]=1;updatePlanner(s,s.peer,null)");
  assert.equal(run('s.planning.active.id'),'research:0');
  run('s.tick++;agentStep(s.peer)');
  assert.ok(run('s.skills["Проверка материалов"]!==undefined'));
  assert.equal(run('s.aspirations.active.progress[1].key'),'research:0');
  run('s.tick+=10;s.curiosity=100;s.objects=[{i:5,x:s.x,y:s.y}];s.experience[5]=1;rememberObject(s,5,5,s.tick);updatePlanner(s,s.peer,null)');
  run('for(let i=0;i<90&&s.aspirations.active;i++){s.tick++;agentStep(s.peer)}');
  assert.equal(run('s.aspirations.stats.completed'),1);
  assert.equal(run('s.aspirations.history[0].id'),'mastery');
});
