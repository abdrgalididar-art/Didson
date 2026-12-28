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
test('unknown object creates an autonomous goal and real interaction completes it',()=>{
  const {run,nodes}=load();comfortable(run);
  run('s.objects=[{i:12,x:s.x,y:s.y}];s.tick=1;agentStep(s.peer);draw()');
  assert.equal(run("s.planning.history[0].id"),'discover:12');
  assert.equal(run("s.planning.history[0].outcome"),'completed');
  assert.equal(run('s.experience[12]'),1);
  assert.equal(run('s.planning.completed'),1);
  assert.equal(run('s.completedGoals'),1);
  assert.match(nodes.get('planHistory').textContent,/Открыть Фонарь/);
});
test('research plan executes observation A, observation B and actual experiment',()=>{
  const {run}=load();comfortable(run);
  run("s.objects=[{i:3,x:180,y:140},{i:19,x:205,y:140}];s.tick=1;updatePlanner(s,s.peer,null)");
  assert.equal(run('s.planning.active.id'),'research:0');
  assert.equal(run('s.planning.active.stage'),0);
  assert.equal(run('s.goal.name'),'Проверка материалов');
  assert.equal(run('s.skills["Проверка материалов"]'),undefined);
  run("window.seen=[];for(let i=0;i<180&&s.planning.completed===0;i++){s.tick++;agentStep(s.peer);if(s.planning.active)seen.push(s.planning.active.stage)}");
  assert.ok(run('seen.includes(1)&&seen.includes(2)'));
  assert.ok(run('s.experience[3]>=1&&s.experience[19]>=1'));
  assert.ok(run('s.skills["Проверка материалов"]!==undefined'));
  assert.equal(run('s.planning.history[0].id'),'research:0');
  assert.equal(run('s.planning.history[0].outcome'),'completed');
  assert.equal(run('s.goal'),null);
});
test('mastery requires two additional observations, not merely an existing preference',()=>{
  const {run}=load();comfortable(run);
  run('s.objects=[{i:7,x:s.x,y:s.y}];s.experience[7]=1;rememberObject(s,7,15,0);s.tick=1;updatePlanner(s,s.peer,null)');
  assert.equal(run('s.planning.active.id'),'mastery:7');
  assert.equal(run('s.planning.active.startCount'),1);
  run('s.tick++;agentStep(s.peer)');
  assert.equal(run('s.experience[7]'),2);
  assert.equal(run('s.planning.completed'),0);
  run('for(let i=0;i<90&&s.planning.completed===0;i++){s.tick++;agentStep(s.peer)}');
  assert.equal(run('s.experience[7]'),3);
  assert.equal(run('s.planning.history[0].outcome'),'completed');
});
test('an urgent need pauses and resumes the same persistent plan',()=>{
  const {run}=load();comfortable(run);
  run('s.objects=[{i:12,x:330,y:250}];s.tick=1;updatePlanner(s,s.peer,null);s.thirst=95;s.objects.push({i:1,x:s.x,y:s.y});s.tick++;agentStep(s.peer)');
  assert.equal(run('s.planning.active.id'),'discover:12');
  assert.equal(run('s.planning.active.started'),1);
  assert.equal(run('s.planning.active.phase'),'paused');
  assert.equal(run('s.planning.active.pauses'),1);
  assert.ok(run('s.thirst<40'));
  run('s.tick++;agentStep(s.peer)');
  assert.equal(run('s.planning.active.phase'),'active');
  assert.equal(run('s.planning.active.started'),1);
  assert.equal(run('s.planning.active.pauses'),1);
});
test('unavailable goals time out, are recorded and become temporarily less attractive',()=>{
  const {run}=load();comfortable(run);
  run('s.objects=[{i:12,x:330,y:250}];s.tick=1;updatePlanner(s,s.peer,null);s.objects=[];for(let i=0;i<100;i++){s.tick++;updatePlanner(s,s.peer,null)}');
  assert.equal(run('s.planning.active'),null);
  assert.equal(run('s.planning.history[0].outcome'),'abandoned');
  assert.equal(run('s.planning.outcomes["discover:12"].failure'),1);
  assert.ok(run('planOutcomeBias(s,"discover:12",s.tick+10,80)===-Infinity'));
  assert.ok(run('planOutcomeBias(s,"discover:12",s.tick+200,80)<0'));
});
test('a social goal requires a real new contact event',()=>{
  const {run}=load();comfortable(run);
  run("s.tick=50;s.objects=[];s.peer.x=s.x+10;s.peer.y=s.y;s.emotions.loneliness=95;relationshipEvent(s,1,'contact');updatePlanner(s,s.peer,null)");
  assert.equal(run('s.planning.active.id'),'social:0');
  assert.equal(run('s.planning.active.stage'),1);
  assert.equal(run('s.planning.completed'),0);
  run("s.tick++;relationshipEvent(s,s.tick,'contact');updatePlanner(s,s.peer,null)");
  assert.equal(run('s.planning.completed'),1);
  assert.equal(run('s.planning.history[0].id'),'social:0');
});
test('0.13 legacy research goal migrates; new plans survive import and reopening independently',()=>{
  const {run,storage}=load();comfortable(run);
  run("s.tick=44;s.completedGoals=7;s.goal={name:'Проверка материалов',a:3,b:19};rememberObject(s,3,5,4);s.experience[3]=1");
  const legacy=run("(()=>{const o=JSON.parse(exportWorld());delete o.world.planning;delete o.world.peer.planning;return JSON.stringify(o)})()");
  assert.equal(run("importWorld("+JSON.stringify(legacy)+")"),true);
  assert.equal(run('s.planning.active.id'),'research:0');
  assert.equal(run('s.completedGoals'),7);
  assert.equal(run('s.memory.objects[3].count'),1);
  run("s.peer.planning.active=createPlan(s.peer,'discover:12',s.tick);mirrorLegacyGoal(s.peer);s.planning.active.pauses=2;draw()");
  const saved=run('exportWorld()');
  assert.equal(run("importWorld("+JSON.stringify(saved)+")"),true);
  assert.equal(run('s.planning.active.pauses'),2);
  assert.equal(run('s.peer.planning.active.id'),'discover:12');
  const reopened=load(storage);
  assert.equal(reopened.run('s.planning.active.id'),'research:0');
  assert.equal(reopened.run('s.peer.planning.active.id'),'discover:12');
  assert.equal(reopened.run('s.completedGoals'),7);
  const snapshot=JSON.parse(reopened.run('makeAISnapshot(s,s)'));
  assert.equal(snapshot.goal,'Проверка материалов');
  assert.ok(snapshot.plan.step);
});
test('long simulation maintains bounded histories, independent planners and backup compatibility',()=>{
  const {run}=load();
  run('for(let i=0;i<types.length;i++)add(i);for(let j=0;j<1000;j++){if(j%30===0&&s.objects.length<37){add(0);add(1)}step()};draw()');
  assert.ok(run('s.planning.history.length>0&&s.peer.planning.history.length>0'));
  assert.ok(run('s.planning.history.length<=24&&s.peer.planning.history.length<=24'));
  const exported=run('exportWorld()');
  assert.ok(Buffer.byteLength(exported,'utf8')<524288);
  assert.equal(run("importWorld("+JSON.stringify(exported)+")"),true);
});
