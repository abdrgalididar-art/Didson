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
function readyWorld(run){
  run("s.hunger=s.thirst=s.fatigue=0;s.curiosity=100;s.peer.hunger=s.peer.thirst=s.peer.fatigue=0;s.peer.curiosity=100;s.peer.x=340;s.peer.y=260;s.trust=0;s.objects=[{i:12,x:60,y:60},{i:37,x:200,y:220},{i:38,x:320,y:100}];s.tick=80;window.sent=[];window.GenesisAI={ready:()=>true,decide:(id,body)=>{sent.push({mode:'action',id,body});return true},chooseGoal:(id,body)=>{sent.push({mode:'goal',id,body});return true},reviewGoal:(id,body)=>{sent.push({mode:'review',id,body});return true}}");
}
test('GGUF can choose a feasible alternative and its actual application is recorded',()=>{
  const {run,nodes}=load();readyWorld(run);
  run('requestAI()');
  assert.equal(run('sent[0].mode'),'goal');
  const snapshot=JSON.parse(run('sent[0].body'));
  assert.ok(snapshot.candidates.length>=2&&snapshot.candidates.length<=5);
  assert.ok(run('sent[0].body.length')<=1500);
  const selected=run("aiPending.offers.find(o=>o.code==='G2').id");
  assert.notEqual(selected,run('planCandidates(s,s.peer,s.objects,s.tick)[0].id'));
  run("applyGoalAI('A:1','G2','Сравню новый материал')");
  assert.equal(run('s.planning.neural.suggestion.id'),selected);
  assert.equal(run('s.planning.active'),null);
  run('s.tick++;updatePlanner(s,s.peer,null);draw()');
  assert.equal(run('s.planning.active.id'),selected);
  assert.equal(run('s.planning.active.source'),'neural');
  assert.equal(run('s.planning.neural.stats.used'),1);
  assert.equal(run('s.peer.planning.neural.stats.used'),0);
  assert.match(nodes.get('planA').textContent,/Источник: GGUF/);
});
test('current plan is never replaced early; neural choice waits for the next goal',()=>{
  const {run}=load();readyWorld(run);
  run("s.planning.active=createPlan(s,'discover:12',s.tick);mirrorLegacyGoal(s);requestAI()");
  assert.equal(run('sent[0].mode'),'goal');
  assert.ok(run("aiPending.offers.every(o=>o.id!=='discover:12')"));
  const selected=run('aiPending.offers[0].id');
  run("applyGoalAI('A:1','G1','Следующая цель');s.tick++;updatePlanner(s,s.peer,null)");
  assert.equal(run('s.planning.active.id'),'discover:12');
  assert.equal(run('s.planning.neural.suggestion.id'),selected);
  run("s.experience[12]=1;finishPlan(s,'completed','Подтверждено действием');s.tick+=8;updatePlanner(s,s.peer,null)");
  assert.equal(run('s.planning.active.id'),selected);
  assert.equal(run('s.planning.active.source'),'neural');
});
test('unoffered or no longer available neural suggestions cannot change behavior',()=>{
  const {run}=load();readyWorld(run);
  run("requestAI();applyGoalAI('A:1','G9','Невозможный вариант')");
  assert.equal(run('s.planning.neural.stats.rejected'),1);
  assert.equal(run('s.planning.neural.suggestion'),null);
  const second=load();readyWorld(second.run);
  second.run("requestAI();const picked=aiPending.offers[0].id;s.objects=s.objects.filter(o=>o.i!==planDefinition(picked).i);applyGoalAI('A:1','G1','Устаревшая цель')");
  assert.equal(second.run('s.planning.neural.suggestion'),null);
  assert.equal(second.run('s.planning.neural.stats.rejected'),1);
});
test('a queued recommendation is revalidated at execution time and urgent needs win',()=>{
  const {run}=load();readyWorld(run);
  run("requestAI();applyGoalAI('A:1','G1','Проверить новый предмет');s.thirst=95;s.objects.push({i:1,x:s.x,y:s.y});s.tick++;updatePlanner(s,s.peer,'water')");
  assert.equal(run('s.planning.active'),null);
  assert.ok(run('s.planning.neural.suggestion!==null'));
  run("const absent=planDefinition(s.planning.neural.suggestion.id).i;s.objects=s.objects.filter(o=>o.i!==absent);s.thirst=10;s.tick++;updatePlanner(s,s.peer,null)");
  assert.equal(run('s.planning.neural.suggestion'),null);
  assert.equal(run('s.planning.neural.stats.used'),0);
  assert.equal(run('s.planning.neural.stats.discarded'),1);
  assert.equal(run('s.planning.active.source'),'algorithm');
});
test('review is grounded in a completed goal and cannot change verified results',()=>{
  const {run,nodes,storage}=load();readyWorld(run);
  run("s.planning.active=createPlan(s,'discover:12',77);mirrorLegacyGoal(s);s.experience[12]=1;finishPlan(s,'completed','Подтверждено действием');s.planning.neural.cycle=2;requestAI()");
  assert.equal(run('sent[0].mode'),'review');
  assert.equal(JSON.parse(run('sent[0].body')).outcome,'completed');
  run("applyReviewAI('A:1','AVOID','Ошибочная оценка')");
  assert.equal(run('s.planning.history[0].outcome'),'completed');
  assert.equal(run('s.planning.history[0].review'),undefined);
  assert.equal(run('s.planning.neural.stats.rejected'),1);
  run("s.tick=320;aiTurn='A';s.planning.neural.cycle=2;requestAI();applyReviewAI('A:2','KEEP','Опыт подтверждён')");
  assert.equal(run('s.planning.history[0].review.verdict'),'KEEP');
  assert.equal(run('s.planning.history[0].outcome'),'completed');
  assert.equal(run('s.planning.neural.stats.reviewed'),1);
  assert.ok(run("modelReviewBias(s,'discover:12')>0"));
  assert.match(nodes.get('neuralA').textContent,/факт: достигнуто/);
  run("applyReviewAI('A:2','KEEP','Повтор')");
  assert.equal(run('s.planning.neural.stats.reviewed'),1);
  const reopened=load(storage);
  assert.equal(reopened.run('s.planning.history[0].review.verdict'),'KEEP');
  assert.ok(reopened.run("modelReviewBias(s,'discover:12')>0"));
});
test('abandoned goal review creates bounded feedback without overriding hard cooldowns',()=>{
  const {run}=load();readyWorld(run);
  run("s.planning.active=createPlan(s,'discover:12',77);mirrorLegacyGoal(s);finishPlan(s,'abandoned','Предмет недоступен');s.planning.neural.cycle=2;requestAI();applyReviewAI('A:1','AVOID','Не повторять без предмета')");
  assert.equal(run('s.planning.history[0].outcome'),'abandoned');
  assert.equal(run('s.planning.history[0].review.verdict'),'AVOID');
  assert.ok(run("modelReviewBias(s,'discover:12')<0 && modelReviewBias(s,'discover:12')>=-6"));
  assert.ok(run("planOutcomeBias(s,'discover:12',s.tick+10,80)===-Infinity"));
  assert.ok(run("!planCandidates(s,s.peer,s.objects,s.tick+10).some(o=>o.id==='discover:12')"));
});
test('expired, mismatched or reset-world callbacks cannot modify a new world',()=>{
  const {run}=load();readyWorld(run);
  run("requestAI();applyReviewAI('A:1','KEEP','Wrong callback mode')");
  assert.equal(run('aiPending.mode'),'goal');
  run("s.tick+=481;applyGoalAI('A:1','G1','Поздний ответ')");
  assert.equal(run('s.planning.neural.suggestion'),null);
  assert.equal(run('s.planning.neural.stats.rejected'),1);
  run("s=fresh();migrate();society();aiPending=null;applyGoalAI('A:1','G1','Старый мир')");
  assert.equal(run('s.planning.neural.stats.accepted'),0);
});
test('new neural memory and feedback persist on import and reopening; 0.14 saves migrate',()=>{
  const {run,storage}=load();readyWorld(run);
  const legacy=run("(()=>{const o=JSON.parse(exportWorld());delete o.world.planning.neural;delete o.world.peer.planning.neural;return JSON.stringify(o)})()");
  assert.equal(run("importWorld("+JSON.stringify(legacy)+")"),true);
  assert.equal(run('s.planning.neural.stats.accepted'),0);
  run("requestAI();applyGoalAI('A:1','G1','Следующий предмет');draw()");
  const chosen=run('s.planning.neural.suggestion.id');
  const saved=run('exportWorld()');
  assert.equal(run("importWorld("+JSON.stringify(saved)+")"),true);
  assert.equal(run('s.planning.neural.suggestion.id'),chosen);
  const reopened=load(storage);
  assert.equal(reopened.run('s.planning.neural.suggestion.id'),chosen);
  assert.equal(reopened.run('s.planning.neural.stats.accepted'),1);
  assert.equal(reopened.run('s.peer.planning.neural.stats.accepted'),0);
  reopened.run("s.tick++;updatePlanner(s,s.peer,null);draw()");
  assert.equal(reopened.run('s.planning.active.source'),'neural');
  assert.equal(reopened.run('s.planning.neural.stats.used'),1);
});
test('model unavailability leaves the autonomous algorithm active',()=>{
  const {run}=load();readyWorld(run);
  run("window.GenesisAI.ready=()=>false;requestAI();s.tick++;updatePlanner(s,s.peer,null)");
  assert.equal(run('sent.length'),0);
  assert.equal(run('s.planning.active.source'),'algorithm');
});
test('the bridge alternates successful requests between A and B',()=>{
  const {run}=load();readyWorld(run);
  run("requestAI();applyGoalAI('A:1','G1','A');s.tick=120;requestAI()");
  assert.equal(run('sent[0].id'),'A:1');
  assert.equal(run('sent[1].id'),'B:2');
  run("applyGoalAI('B:2','G1','B')");
  assert.equal(run('s.planning.neural.stats.accepted'),1);
  assert.equal(run('s.peer.planning.neural.stats.accepted'),1);
});

test('temporary low curiosity keeps a valid neural recommendation until attention returns',()=>{
  const {run}=load();readyWorld(run);
  run("requestAI();s.curiosity=3;applyGoalAI('A:1','G1','Цель после восстановления');s.tick++;updatePlanner(s,s.peer,null)");
  const id=run('s.planning.neural.suggestion.id');
  assert.ok(id);
  assert.equal(run('s.planning.active'),null);
  assert.equal(run('s.planning.neural.stats.discarded'),0);
  run("s.curiosity=70;s.tick+=10;updatePlanner(s,s.peer,null)");
  assert.equal(run('s.planning.active.id'),id);
  assert.equal(run('s.planning.active.source'),'neural');
});

test('delayed model responses guide both agents in a long-running world',()=>{
  const {run}=load();
  run("window.queue=[];const reply=(mode,id,body)=>{queue.push({mode,id,body,tick:s.tick+8});return true};window.GenesisAI={ready:()=>true,decide:(id,b)=>reply('action',id,b),chooseGoal:(id,b)=>reply('goal',id,b),reviewGoal:(id,b)=>reply('review',id,b)};for(let i=0;i<types.length;i++)add(i);for(let j=0;j<1400;j++){if(j%30===0&&s.objects.length<37){add(0);add(1)}step();while(queue[0]?.tick<=s.tick){const q=queue.shift(),b=JSON.parse(q.body);if(q.mode==='goal')applyGoalAI(q.id,b.candidates[1].code,'Проверка альтернативы');else if(q.mode==='review')applyReviewAI(q.id,b.outcome==='completed'?'KEEP':'AVOID','Проверка результата');else applyAI(q.id,b.urgent?b.urgent.toUpperCase():b.available.includes('explore')?'EXPLORE':b.available[0]?.toUpperCase()||'','Проверка стратегии')}}");
  assert.ok(run('s.planning.neural.stats.used>0&&s.peer.planning.neural.stats.used>0'));
  assert.ok(run('s.planning.neural.stats.reviewed>0&&s.peer.planning.neural.stats.reviewed>0'));
  assert.ok(run('s.planning.history.some(e=>e.source==="neural")&&s.peer.planning.history.some(e=>e.source==="neural")'));
});
