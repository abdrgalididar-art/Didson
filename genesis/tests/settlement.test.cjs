const {load,read,test,assert}=require('./harness.cjs');
const fs=require('node:fs');
const path=require('node:path');
function garden(){
  const ctx=load();
  ctx.run('seedHabitat(s);s.town.auto=false;window.onWorldFrame=()=>{}');
  return ctx;
}
function begin(kind='well'){
  const ctx=garden();
  assert.ok(ctx.run('startTown(s,"'+kind+'",townSpot(s))'));
  return ctx;
}
function finish(run){
  run('for(let n=0;n<240&&s.town.active;n++)step(true)');
  assert.equal(run('s.town.sites.length'),1);
  return read(run,'s.town.sites[0]');
}
test('the settlement screen ships with art loaded before the main scene and all controls present',()=>{
  const asset=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
  const html=asset('index.html'),js=asset('ui/settlement.js');
  assert.ok(html.indexOf('ui/settlement.js')>0&&html.indexOf('ui/settlement.js')<html.indexOf('ui/scene.js'));
  const ids=[...js.matchAll(/(?:\$|\btext|\bmetrics)\('([\w-]+)'(?=[,)])/g)].map(match=>match[1]);
  for(const id of [...ids,'townA','townB','badgeWell','badgeGarden','badgeHearth']){
    assert.ok(html.includes('id="'+id+'"'),id);
  }
});
test('importing a pre-settlement save preserves the map, private notes and history without opting in',()=>{
  const {run}=garden();
  run('askCreature(s,"B","Запомни, мой цвет синий");for(let n=0;n<140;n++)step()');
  const old=JSON.parse(run('exportWorld()'));
  delete old.world.town;
  const copy=load();
  assert.ok(copy.run('importWorld('+JSON.stringify(JSON.stringify(old))+')'));
  for(const expr of ['s.objects','s.dialogue','s.peer.intent.talk','s.habitat.days'])assert.deepEqual(read(copy.run,expr),read(run,expr));
  assert.equal(copy.run('s.town.since'),140);
  assert.equal(copy.run('s.town.auto'),false);
  assert.equal(copy.run('s.town.sites.length'),0);
});
test('an empty world stays manual and explicitly needs both sources, a clear site and trust',()=>{
  const {run}=load();
  assert.equal(run('s.town.auto'),false);
  assert.equal(run('startTown(s,"well",townSpot(s))'),false);
  run('placeObject(s,3,50,50)');
  assert.match(run('townCheck(s,"well")'),/Песок/);
  run('placeObject(s,18,270,220)');
  for(const spot of ['{x:7,y:10}','{x:45,y:50}','{x:80.5,y:90}','null']){
    assert.equal(run('startTown(s,"well",'+spot+')'),false);
  }
  run('s.peer.trust=-13');
  assert.equal(run('startTown(s,"well",townSpot(s))'),false);
  assert.ok(run('s.peer.trust=0;startTown(s,"well",{x:120,y:90})'));
  assert.deepEqual(read(run,'[s.town.active.x,s.town.active.y]'),[120,90]);
});
test('both A and B collect different samples and reach the site before it opens',()=>{
  const {run}=begin();
  const objects=read(run,'s.objects');
  assert.equal(run('startTown(s,"garden",townSpot(s))'),false);
  run('for(let n=0;n<150&&s.town.active&&!townPlaced(s.town.active);n++)step()');
  assert.equal(run('townPlaced(s.town.active)'),1);
  assert.equal(run('s.town.sites.length'),0);
  const site=finish(run);
  assert.deepEqual([site.A.taken.i,site.B.taken.i].sort((a,b)=>a-b),[3,18]);
  for(const job of [site.A,site.B]){
    const {x,y,i,tick}=job.taken;
    assert.ok(objects.some(o=>o.i===i&&o.x===x&&o.y===y));
    assert.ok(job.placed>tick);
    assert.ok(run('s.objects.some(o=>o.i==='+i+')'));
  }
  assert.equal(site.built,Math.max(site.A.placed,site.B.placed));
  assert.ok(run('[s,s.peer].every(a=>a.episodes.some(e=>e.text.includes("Мой вклад")))'));
  assert.equal(run('townAfter(s);s.town.sites.length'),1);
  assert.equal(run('startTown(s,"well",townSpot(s))'),false);
  assert.equal(run('startTown(s,"garden",s.town.sites[0])'),false);
});
test('paused carriers keep their samples, roles and route across a restart',()=>{
  const {run,storage}=begin();
  run('paused=true;for(let i=0;i<21;i++)step(true);persistWorld()');
  const state=read(run,'s.town');
  assert.ok(state.active.A.taken&&state.active.B.taken);
  run('clockPulse();step()');
  assert.deepEqual(read(run,'s.town'),state);
  const fresh=load(storage);
  assert.deepEqual(read(fresh.run,'s.town'),state);
  const site=finish(fresh.run);
  assert.deepEqual(site.A.taken,state.active.A.taken);
  assert.deepEqual(site.B.taken,state.active.B.taken);
});
test('a missing source suspends collection until restored, and urgent needs preempt a build',()=>{
  const {run}=begin();
  run('let src=townJob(s,"A").point;s.objects.splice(s.objects.indexOf(src),1)');
  assert.equal(run('townJob(s,"A")'),null);
  assert.ok(run('placeObject(s,src.i,src.x,src.y)'));
  assert.equal(run('townJob(s,"A").stage'),'load');
  assert.equal(run('townAction(s,s,"water")'),false);
  assert.equal(run('s.town.active.A.taken'),null);
  finish(run);
});
test('cancel, lost trust and the four-day deadline all halt work without creating a site',()=>{
  for(const [action,result] of [['cancelTown(s)','cancel'],['s.trust=-14;townBefore(s)','refusal'],['s.tick+=481;townBefore(s)','late']]){
    const {run}=begin();
    run('for(let i=0;i<22;i++)step();'+action);
    assert.equal(run('s.town.active'),null);
    assert.equal(run('s.town.sites.length'),0);
    assert.equal(run('s.town.events[0].type'),result);
    assert.equal(run('s.town.next'),run('s.tick')+240);
  }
});
for(const [kind,need,amount,interval] of [['well','thirst',60,72],['garden','hunger',55,108],['hearth','fatigue',50,0]]){
  test(kind+' benefits a visitor only on arrival and follows its refill rule',()=>{
    const {run}=begin(kind);
    finish(run);
    run('let site=s.town.sites[0];s.tick++;s.hunger=s.fatigue=s.thirst=0;s.'+need+'=90;s.x=10;s.y=10');
    assert.ok(run('townAction(s,s,null)'));
    assert.equal(run('s.'+need),90);
    assert.equal(run('site.visits.A'),0);
    run('s.x=site.x;s.y=site.y;s.tick++');
    assert.ok(run('townAction(s,s,null)'));
    assert.equal(run('s.'+need),90-amount);
    assert.equal(run('site.relief'),amount);
    assert.deepEqual(read(run,'site.visits'),{A:1,B:0});
    assert.equal(run('townAction(s,s,null)'),false);
    assert.equal(run('s.town.events[0].type'),'visit');
    if(interval){
      assert.equal(run('site.stock'),1);
      assert.equal(run('site.next-s.tick'),interval);
      run('s.tick=site.next-1;townBefore(s)');
      assert.equal(run('site.stock'),1);
      run('s.tick++;townBefore(s)');
      assert.equal(run('site.stock'),2);
    }
    assert.equal(run('site.next'),null);
  });
}
test('the final serving goes to the thirstier neighbour present at the well',()=>{
  const {run}=begin();
  finish(run);
  run('const site=s.town.sites[0];s.tick++;site.stock=1;s.x=s.peer.x=site.x;s.y=s.peer.y=site.y;s.thirst=58;s.peer.thirst=93');
  assert.equal(run('townAction(s,s,"water")'),false);
  assert.equal(run('townAction(s,s.peer,"water")'),true);
  assert.deepEqual(read(run,'[s.thirst,s.peer.thirst,site.stock,site.visits.B]'),[58,33,0,1]);
  assert.equal(run('townAction(s,s,"water")'),false);
});
test('user messages start construction, while quoted commands and model text have no side effects',()=>{
  for(const [q,kind] of [['Построй колодец','well'],['Разбей сад','garden'],['Разожги очаг','hearth']]){
    const {run}=garden();
    run('appendTurn(s,"A","Что делать?","'+q+'","gguf");askCreature(s,"B","Кто сказал «'+q+'»?")');
    assert.equal(run('s.town.active'),null);
    assert.ok(run('askCreature(s,"B","'+q+'")'));
    assert.equal(run('s.town.active.kind'),kind);
    assert.match(run('s.peer.intent.talk.at(-1).answer'),/Мой вклад/);
    run('askCreature(s,"A","Что мы строим?")');
    assert.match(run('s.intent.talk.at(-1).answer'),/Мой вклад/);
  }
});
test('import discards impossible deliveries, duplicate buildings and unearned visits',()=>{
  const {run}=begin();
  finish(run);
  const dump=run('exportWorld()');
  for(const edit of [p=>p.A.taken=null,p=>p.B.role=p.A.role,p=>p.A.placed=p.A.taken.tick,p=>p.built++,p=>p.x=-20,p=>p.A.taken.i=99]){
    const state=JSON.parse(dump);
    edit(state.world.town.sites[0]);
    assert.ok(run('importWorld('+JSON.stringify(JSON.stringify(state))+')'));
    assert.deepEqual(read(run,'s.town.sites'),[]);
    assert.ok(run('!s.town.events.some(e=>e.type==="opened")'));
  }
  const state=JSON.parse(dump),v=state.world.town;
  v.sites.push(v.sites[0]);v.sites[0].stock=999;
  v.events.unshift({actor:'B',kind:'well',tick:state.world.tick,type:'visit',before:98,after:7});
  assert.ok(run('importWorld('+JSON.stringify(JSON.stringify(state))+')'));
  assert.equal(run('s.town.sites.length'),1);
  assert.equal(run('s.town.sites[0].stock'),2);
  assert.equal(run('s.town.events.some(e=>e.type==="visit")'),false);
});
test('decision previews cannot finish a construction or consume resources in the real world',()=>{
  const {run}=begin();
  const before=run('exportWorld()');
  run('decisionTrial("A",240)');
  assert.equal(run('exportWorld()'),before);
});
test('a seeded world chooses and uses all three sites autonomously, with bounded, reloadable history',()=>{
  const {run,storage}=load();
  run('seedHabitat(s);window.onWorldFrame=()=>{};clockSpeed=8;for(let i=0;i<14;i++)clockPulse()');
  assert.equal(run('s.town.auto'),true);
  assert.equal(run('s.town.active'),null);
  run('for(let i=0;i<330;i++)clockPulse();persistWorld()');
  const v=read(run,'s.town');
  assert.deepEqual(v.sites.map(p=>p.kind).sort(),['garden','hearth','well']);
  for(const p of v.sites){
    assert.ok(p.start>=120&&['A','B'].includes(p.by));
    assert.ok(p.visits.A>0&&p.visits.B>0&&p.relief>0);
  }
  assert.equal(v.events.length,36);
  assert.ok(v.events.filter(e=>e.type==='visit').every(e=>e.before>e.after));
  assert.deepEqual(read(load(storage).run,'s.town'),v);
});
test('a research agreement on a mature map cannot occupy the whole construction window',()=>{
  const {run,storage}=load();
  run(`
    s.tick=480;s.x=180;s.y=140;s.peer.x=190;s.peer.y=140;
    for(const a of [s,s.peer]){a.hunger=a.thirst=a.fatigue=0;a.curiosity=100;a.trust=20}
    s.objects=[{i:3,x:180,y:140},{i:37,x:190,y:140},{i:5,x:200,y:140}];
    measureScience(s,3,'mass',s.tick);measureScience(s.peer,37,'mass',s.tick);
    proposeProject(s);s.tick++;projectTick(s);
    // A comparison needs the now-missing second object. Keep it on record.
    s.objects=s.objects.filter(o=>o.i!==37);placeObject(s,18,30,86);persistWorld();
  `);
  const restored=load(storage).run;
  assert.ok(restored('s.projects.active.agreement'));
  assert.ok(restored('askCreature(s,"A","Построй колодец")&&s.town.active'));
  assert.equal(restored('townJob(s,"A")'),null);
  const site=finish(restored);
  assert.ok(site.built-site.start>=24&&site.built-site.start<240);
  assert.equal(restored('s.projects.active.serial'),1);
  assert.equal(restored('s.projects.active.proofs.B'),null);
  assert.equal(restored('s.projects.stats.completed'),0);
});
