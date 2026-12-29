const {load,read,test,assert}=require('./harness.cjs');
const path=require('node:path'),fs=require('node:fs');
const create=()=>{
  const env=load();
  env.run('seedHabitat(s);window.onWorldFrame=()=>{};persistWorld()');
  return env;
};
function finish(run,size=24){
  assert.ok(run('spanJob!==null'));
  assert.equal(run('(()=>{let i=0;while(spanJob){if(++i>1000||!spanChunk('+size+'))return false}return true})()'),true);
}
function jump(run,n=1){
  assert.ok(run('spanBegin('+n+')'));
  finish(run);
}
const getReport=run=>read(run,'s.chronicle.records[0]');
test('chronicle is bundled before the shell and the Android hooks match the JavaScript clock',()=>{
  const get=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
  const html=get('index.html'),ui=get('ui/chronicle.js'),java=get('app/src/main/java/org/didson/genesis/MainActivity.java');
  assert.ok(html.includes('ui/chronicle.js')&&html.indexOf('ui/chronicle.js')<html.indexOf('ui/shell.js'));
  for(const [,id] of ui.matchAll(/(?:\$|\btext|\bmetrics)\('([\w-]+)'(?=[,)])/g))assert.ok(html.includes('id="'+id+'"'),id);
  assert.ok(java.includes("window.spanLeave('android')")&&java.includes("window.spanReturn('android')"));
  assert.ok(!ui.includes('innerHTML'));
});
test('a 4.0 world starts with no history or elapsed time and continues normally',()=>{
  const {run,storage}=create();
  run('askCreature(s,"B","Запомни, мой цвет синий");for(let i=0;i<40;i++)step();persistWorld()');
  const opened=load(storage).run;
  assert.ok(opened('!spanEnabled&&!spanLeft&&!spanJob&&!s.chronicle'));
  assert.deepEqual(read(opened,'s.dialogue'),read(run,'s.dialogue'));
  opened('spanLeave("android",1000);clockPulse();spanReturn("android",99999999);clockPulse()');
  assert.equal(opened('s.tick'),41);
  assert.ok(opened('!spanJob&&!s.chronicle'));
});
test('overlapping native and page signals count a single absence, keeping normal timers frozen',()=>{
  const {run}=create();
  run('spanSet(true);spanLeave("page",2000);spanLeave("android",99000);spanLeave("page",190000);clockPulse()');
  assert.equal(run('s.tick'),0);
  assert.equal(run('spanReturn("page",1810000)'),0);
  assert.equal(run('spanReturn("android",1810000)'),3);
  assert.equal(run('spanReturn("page",1815000)'),0);
  assert.equal(run('clockPulse();s.tick'),0);
  finish(run);
  assert.equal(run('s.tick'),360);
  assert.equal(run('s.chronicle.records.length'),1);
  assert.equal(getReport(run).mode,'away');
  assert.equal(run('spanReturn("android",5000000)'),0);
});
test('cold resume consumes a persisted departure once, and never sends the device time in JSON',()=>{
  const {run,storage}=create();
  run('spanSet(true);spanLeave("android",123456789)');
  assert.ok(!run('exportWorld()').includes('_localTime'));
  const cold=load(storage).run;
  assert.equal(cold('spanLeft'),123456789);
  assert.equal(cold('spanReturn("page",123456789+1199999)'),1);
  finish(cold);
  const fresh=load(storage).run;
  assert.ok(fresh('spanEnabled&&!spanLeft&&!spanJob&&s.tick===120'));
  assert.equal(fresh('spanReturn("page",123456789+9000000)'),0);
});
test('manual pause, clock rollback and short absences award no ticks',()=>{
  const {run,storage}=create();
  run('spanSet(true);paused=true;spanLeave("page",1000)');
  assert.ok(load(storage).run('paused&&!spanLeft'));
  assert.equal(run('spanReturn("page",3601000)'),0);
  run('paused=false');
  for(const elapsed of [-1,0,599999]){
    assert.equal(run('spanLeave("page",1000000);spanReturn("page",1000000+'+elapsed+')'),0);
  }
  assert.ok(run('!spanJob&&s.tick===0'));
});
test('long absences cap at seven days without bypassing the actual day, movement or project rules',()=>{
  const {run}=create();
  assert.equal(run('spanSet(true);spanLeave("page",1000);spanReturn("page",86401000)'),7);
  finish(run);
  const r=getReport(run);
  assert.equal(r.capped,true);
  assert.deepEqual(r.frames.map(x=>x.tick),[0,120,240,360,480,600,720,840]);
  assert.equal(r.path.length,841);
  assert.deepEqual(r.path[0],[117,129,219,115]);
  assert.deepEqual(r.path.at(-1),read(run,'spanPos(s)'));
  assert.ok(r.path.some(x=>x[0]!==117&&x[2]!==219));
  assert.equal(r.sites.length,run('s.town.sites.length'));
  for(const site of r.sites)assert.ok(r.events.some(e=>e.kind==='built'&&e.item===site.kind&&e.tick===site.built));
  assert.equal(run('s.habitat.days[0].tick'),840);
  assert.equal(run('spanReturn("page",86491000)'),0);
});
test('chunks can be cancelled mid-route with no changes to the world, saves or random stream',()=>{
  const {run,storage}=create(),other=create();
  const before=run('exportWorld()'),slots=new Map(storage);
  run('spanBegin(7);spanChunk(20);spanChunk(20)');
  assert.equal(run('spanJob.copy.tick'),40);
  assert.equal(run('exportWorld()'),before);
  assert.ok(run('spanCancel()'));
  assert.equal(run('spanChunk()'),false);
  assert.deepEqual(storage,slots);
  assert.equal(run('worldRandom()'),other.run('worldRandom()'));
});
test('different chunk sizes produce identical worlds, with no GGUF calls or trial decisions',()=>{
  const first=create(),second=create();
  for(const ctx of [first,second]){
    ctx.run('window.calls=0;window.GenesisAI={ready:()=>{window.calls++;return false}};spanBegin(3)');
    finish(ctx.run,ctx===first?1:31);
    assert.equal(ctx.run('calls'),0);
    assert.ok(ctx.run('[s,s.peer].every(a=>!a.intent.records.some(e=>e.mode==="trial"))'));
  }
  assert.deepEqual(getReport(first.run),getReport(second.run));
  assert.ok(first.run('exportWorld()')===second.run('exportWorld()'));
});
test('a manual jump leaves an independent checkpoint intact, including after restart and undo',()=>{
  const {run,storage}=create();
  run('checkpoint();askCreature(s,"A","Запомни, меня зовут Мира");for(let n=0;n<10;n++)step();persistWorld()');
  const raw=storage.get('genesis.previous.v1'),notes=read(run,'s.dialogue.A.notes');
  jump(run);
  assert.equal(storage.get('genesis.previous.v1'),raw);
  const other=load(storage).run;
  assert.ok(other('spanUndo()'));
  assert.equal(other('s.tick'),10);
  assert.deepEqual(read(other,'s.dialogue.A.notes'),notes);
  assert.ok(other('paused&&!s.chronicle&&!spanUndoKey'));
  assert.equal(other('spanUndo()'),false);
  assert.equal(storage.get('genesis.previous.v1'),raw);
});
test('delivery resumes inside a time jump, including rollback with the same samples',()=>{
  const {run}=create();
  run('s.town.auto=false;startTown(s,"well",townSpot(s));for(let n=0;n<21;n++)step()');
  const old=read(run,'s.town.active');
  assert.ok(old.A.taken&&old.B.taken);
  jump(run);
  const r=getReport(run);
  const open=r.events.find(x=>x.kind==='built');
  assert.equal(open.tick,run('s.town.sites[0].built'));
  assert.equal(open.item,'well');
  assert.ok(run('spanUndo()'));
  assert.deepEqual(read(run,'s.town.active'),old);
});
test('only three records survive, with personal factual reports after save and import',()=>{
  const {run,storage}=create();
  run('askCreature(s,"A","Запомни, мой цвет синий");spanSet(true)');
  for(let i=0;i<4;i++)jump(run);
  const history=read(run,'s.chronicle');
  assert.deepEqual(history.records.map(r=>r.start),[360,240,120]);
  assert.deepEqual(read(load(storage).run,'s.chronicle'),history);
  const next=load().run;
  const data=JSON.parse(run('exportWorld()'));
  data.world._localTime={enabled:true,left:1,undo:'360-480'};
  assert.ok(next('importWorld('+JSON.stringify(JSON.stringify(data))+')'));
  assert.ok(next('!spanEnabled&&!spanLeft&&!spanUndoKey'));
  assert.deepEqual(read(next,'s.chronicle'),history);
  for(const id of ['A','B']){
    assert.ok(next('askCreature(s,"'+id+'","Как прошёл твой день?")'));
    const answer=next('projectAgent(s,"'+id+'").intent.talk.at(-1).answer');
    assert.ok(answer.includes(next('spanVoice(s.chronicle.records[0],"'+id+'")')));
    assert.ok(!answer.includes('синий'));
  }
  assert.match(next('spanReply(s,"A","что было без меня")'),/нет записей/);
});
test('asking about absence uses the last return, even after a new manual jump',()=>{
  const {run}=create();
  run('spanSet(true);spanLeave("android",500);spanReturn("android",600500)');
  finish(run);jump(run);
  run('askCreature(s,"B","Что было без меня?")');
  assert.match(run('s.peer.intent.talk.at(-1).answer'),/0–120/);
  assert.equal(run('s.tick'),240);
});
test('invalid route, status and event data are discarded without losing the saved world',()=>{
  const {run}=create();
  jump(run,3);
  const raw=run('exportWorld()');
  for(const edit of [r=>r.days=8,r=>r.end++,r=>r.path[0][1]=999,r=>r.path.pop(),r=>r.frames[0].A.trust=-101,
    r=>r.frames[1].B=null,r=>r.events[0].kind='javascript',r=>r.events[0].tick=r.end+1,r=>r.events[0].who='C',
    r=>r.sites[0].kind='__proto__',r=>r.frames[1].A.goals=90000]){
    const a=JSON.parse(raw);edit(a.world.chronicle.records[0]);
    const next=load().run;
    assert.ok(next('importWorld('+JSON.stringify(JSON.stringify(a))+')'));
    assert.ok(next('s.tick===360&&!s.chronicle'));
    assert.deepEqual(read(next,'s.town'),a.world.town);
  }
});
test('a failed final save rolls back the undo slot and does not install a partial world',()=>{
  const {run,storage}=create();
  jump(run);
  const before=run('exportWorld()'),slots=new Map(storage);
  run('const put=localStorage.setItem;localStorage.setItem=(k,x)=>{if(k===memorySlot)throw Error("full");put(k,x)};spanBegin(1);while(spanJob&&spanChunk(24)){}');
  assert.deepEqual(storage,slots);
  assert.equal(run('exportWorld()'),before);
  assert.ok(run('localStorage.setItem=put;spanUndo()&&s.tick===0'));
});
test('in-flight changes, pending dialogue and user pause are respected',()=>{
  const {run}=create();
  run('window.isConversing=()=>true');
  assert.equal(run('spanBegin(1)'),false);
  run('window.isConversing=()=>false;paused=true;spanBegin(1);spanChunk();askCreature(s,"A","Запомни, мой цвет синий");while(spanJob&&spanChunk(24)){}');
  assert.ok(run('s.dialogue.A.notes.length===1&&s.tick===0&&!s.chronicle'));
  jump(run);
  assert.ok(run('paused&&s.tick===120'));
});
test('invalid durations, replacement worlds and background interruption stop the transaction',()=>{
  const {run}=create();
  for(const n of [0,-1,1.25,8,999])assert.equal(run('spanBegin('+n+')'),false);
  run('spanBegin(7);spanChunk(15);spanLeave("page",1000)');
  assert.ok(run('!spanJob&&!spanBegin(1)&&s.tick===0'));
  run('spanReturn("page",2000);spanSet(true);spanBegin(3);spanChunk(12);makeNewWorld("garden")');
  assert.ok(run('!spanJob&&!spanEnabled&&!spanUndoKey&&!s.chronicle&&s.tick===0'));
});
