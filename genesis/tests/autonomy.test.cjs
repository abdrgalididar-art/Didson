const {load,read,test,assert}=require('./harness.cjs');
const fs=require('node:fs'),path=require('node:path');
function garden(storage){
  const env=load(storage,true);
  env.run('window.onWorldFrame=()=>{};batching=true');
  return env;
}
const tick=(run,n)=>run('for(let n=0;n<'+n+';n++)step(true)');
const gift=run=>run('placeObject(s,26,205,130);lifeObjectKeys(s)');
function until(run,condition,limit=480){
  assert.ok(run('(()=>{for(let j=0;j<'+limit+';j++){if('+condition+')return true;step(true)}return false})()'),condition);
}
test('the observer build bundles an inert lab, the map and all their referenced controls',()=>{
  const get=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
  const html=get('index.html'),lab=get('ui/observer.js');
  assert.ok(html.includes('data-mode="observe"'));
  assert.ok(html.includes('ui/observer.js')&&html.indexOf('ui/observer.js')<html.indexOf('ui/scene.js'));
  for(const [,id] of lab.matchAll(/(?:\$|\btext|\bmetrics|\bpicture)\('([\w-]+)'(?=[,)])/g))assert.ok(html.includes('id="'+id+'"'),id);
  assert.ok(!lab.includes('innerHTML'));
  assert.ok(!lab.includes('step('));
});
test('a fresh habitat is self-directed and cannot be commanded or taught via old actions',()=>{
  const {run}=garden();
  assert.ok(run('observerBuild&&spanEnabled&&s.life&&s.town.auto&&s.habitat.autoTalk&&!s.dialogue.questions'));
  const snapshot=run('exportWorld()');
  for(const call of ['teachWord(s,"A",4,"точка")','askWords(s,"user","A",["точка"])','requestAid(s,"A","water",true)',
    'askCreature(s,"B","Что дальше?")','conversationCommand(s,"A","Построй колодец")','startTown(s,"well",townSpot(s))'])
    assert.equal(run(call),false,call);
  assert.equal(run('exportWorld()'),snapshot);
  gift(run);
  assert.ok(run('s.objects.at(-1).uid>0&&!s.life.seen.A.includes(s.objects.at(-1).uid)&&!s.life.seen.B.includes(s.objects.at(-1).uid)'));
  assert.ok(run('!s.life.trials&&!s.life.checks'));
});
test('an upgrade preserves both minds, testimony totals, notes and all object positions',()=>{
  const {run,storage}=load();
  run('seedHabitat(s);askCreature(s,"A","Запомни, мой цвет зелёный");s.town.auto=false;s.habitat.autoTalk=false;s.inclination="science";s.peer.inclination="social";window.onWorldFrame=()=>{};batching=true');
  tick(run,260);run('persistWorld()');
  const prior=read(run,'s'),now=read(garden(storage).run,'s');
  assert.equal(now.tick,prior.tick);
  assert.deepEqual(now.objects.map(({i,x,y})=>({i,x,y})),prior.objects);
  for(const [from,to] of [[prior,now],[prior.peer,now.peer]]){
    assert.equal(to.inclination,'free');
    for(const field of ['science','experience','lexicon','skills','trust','name','traits'])assert.deepEqual(to[field],from[field],field);
  }
  assert.deepEqual(now.dialogue.A.notes,prior.dialogue.A.notes);
  assert.ok(now.town.auto&&now.habitat.autoTalk&&!now.dialogue.questions&&!now.dialogue.A.pending&&!now.dialogue.B.pending);
  assert.equal(now.life.since,prior.tick);
  assert.equal(now.life.book.length,0);
});
test('a distant ball is carried before contact, and hearing the result alone gives no skill',()=>{
  const {run}=garden();gift(run);
  until(run,'s.life.active?.stage==="carry"');
  assert.equal(run('s.life.active.i'),26);
  assert.ok(run('s.life.active.distance>90'));
  const first=read(run,'lifeMatch(s,s.life.active.left)');
  tick(run,3);
  assert.ok(run('townRange(lifeMatch(s,s.life.active.left),'+JSON.stringify(first)+')>0'));
  assert.ok(run('!s.life.book.length&&[s,s.peer].every(a=>!a.skills[recipes[5].name])'));
  until(run,'s.life.active?.stage==="check"');
  const r=read(run,'s.life.book[0]');
  assert.ok(r.shared>r.tick&&r.verified===null&&r.carry>0&&r.positive);
  assert.equal(run('projectAgent(s,s.life.active.lead).skills[recipes[5].name]'),r.tick);
  assert.equal(run('projectAgent(s,otherPerson(s.life.active.lead)).skills[recipes[5].name]'),undefined);
  until(run,'s.life.checks>0');
  assert.ok(run('s.life.book[0].verified>s.life.book[0].shared&&s.life.checks===1&&[s,s.peer].every(a=>a.skills[recipes[5].name])'));
  assert.ok(run('townRange(s.objects.find(o=>o.i===26),s.objects.find(o=>o.i===19))<=36'));
});
test('closing and reopening during a carry preserves the exact object, route and counters',()=>{
  const {run,storage}=garden();gift(run);
  until(run,'s.life.active?.carry>2');run('persistWorld()');
  const resumed=garden(storage).run;
  assert.deepEqual(read(resumed,'s.life'),read(run,'s.life'));
  assert.deepEqual(read(resumed,'s.objects'),read(run,'s.objects'));
  until(resumed,'s.life.checks>0');
  assert.equal(resumed('s.life.trials'),1);
  assert.equal(resumed('s.objects.filter(o=>o.i===26).length'),1);
});
test('a removed sample invalidates the active task without imaginary credit',()=>{
  const {run}=garden();gift(run);until(run,'s.life.active?.stage==="carry"');
  run('s.objects=s.objects.filter(o=>o.i!==26);lifeBefore(s)');
  assert.ok(run('!s.life.active&&!s.life.trials&&!s.skills[recipes[5].name]&&!s.peer.skills[recipes[5].name]'));
});
test('a missed prediction is personal until the second learner performs the test',()=>{
  const {run}=garden();
  assert.equal(run('lifePhysics("field",38,19)'),false);
  assert.equal(run('lifePhysics("field",26,19)'),true);
  assert.ok(run('lifePredict(s,"A","field",38,19)'));
  until(run,'s.life.book[0]?.i===12&&s.life.book[0]?.act==="field"');
  const r=read(run,'s.life.book[0]');
  assert.ok(r.guess&&!r.positive);
  assert.equal(run('lifePredict(s,s.life.book[0].lead,"field",38,19)'),false);
  assert.equal(run('lifePredict(s,otherPerson(s.life.book[0].lead),"field",38,19)'),true);
  until(run,'s.life.checks>0');
  assert.ok(run('projectPeople.every(id=>!lifePredict(s,id,"field",38,19))'));
});
test('a neighbour can refuse collaboration and no verification is credited',()=>{
  const {run}=garden();gift(run);until(run,'s.life.active?.stage==="test"');
  run('s.trust=s.peer.trust=-70');tick(run,1);
  assert.ok(run('s.life.trials===1&&s.life.checks===0&&!s.life.active&&s.life.book[0].shared===null'));
});
test('physical rules use sample properties and cannot assign every tool the same effect',()=>{
  const {run}=garden();
  assert.ok(run('lifePhysics("press",3,5)&&!lifePhysics("press",5,3)'));
  assert.ok(run('lifePhysics("warm",13,33)'));
  assert.ok(run('!lifeTestable("warm",8,33)&&!lifeTestable("field",26,26)&&!lifeTestable("press",4,4)'));
});
test('a cache has to be filled by hauling before another resident can draw on it',()=>{
  const {run}=garden();
  run('s.objects=[];s.life.haul.A={kind:"water",stage:"get",start:0};s.x=s.life.spring.x;s.y=s.life.spring.y;lifeHaul(s,s,"A")');
  assert.ok(run('s.life.spring.supply===2&&!s.life.stock.water.length&&s.life.haul.A.stage==="bring"'));
  run('s.x=s.life.camp.x;s.y=s.life.camp.y;lifeHaul(s,s,"A");s.peer.x=s.x;s.peer.y=s.y;s.peer.thirst=72');
  assert.deepEqual(read(run,'s.life.stock.water'),['A']);
  run('s.trust=-40;lifeRelief(s,s.peer,"B")');
  assert.equal(run('s.life.used'),0);
  run('s.trust=10;s.peer.x=s.x;s.peer.y=s.y;lifeRelief(s,s.peer,"B")');
  assert.ok(run('s.life.used===1&&s.life.shared===1&&s.life.gathered===1&&!s.life.stock.water.length&&s.peer.thirst===7'));
});
test('without user intervention they build, irrigate, harvest, share and teach each other',()=>{
  const {run}=garden();tick(run,2600);
  assert.ok(run('s.town.sites.length===3&&s.life.crops>0&&s.life.used>0&&s.life.shared>0'));
  assert.ok(run('s.life.trials>4&&s.life.checks>2&&s.life.checks<=s.life.trials'));
  assert.equal(run('new Set(s.life.known).size'),run('s.life.trials'));
  assert.ok(run('[s,s.peer].every(a=>Math.max(a.hunger,a.thirst,a.fatigue)<85)&&validateWorld(s)'));
  assert.ok(run('s.life.stock.food.length<=2&&s.life.stock.water.length<=2&&s.life.log.length<=40'));
});
test('an empty map permits survival and first experiments even without a gift',()=>{
  const {run}=garden();
  run('s.objects=[];initLife(s)');
  tick(run,2000);
  assert.ok(run('s.life.trials&&s.life.checks&&s.town.sites.some(p=>p.kind==="garden")&&s.life.crops'));
  assert.ok(run('s.objects.every(o=>Object.values(lifeSources).flat().includes(o.i))'));
  assert.ok(run('s.life.stock.food.length<=2&&s.life.stock.water.length<=2&&[s,s.peer].every(a=>Math.max(a.hunger,a.thirst,a.fatigue)<88)'));
});
test('a live day automatically records investigation and independent verification',()=>{
  const {run,storage}=garden();gift(run);tick(run,120);
  const day=read(run,'s.chronicle.records[0]');
  assert.equal(day.mode,'live');assert.equal(day.path.length,121);
  assert.deepEqual(day.events.filter(e=>e.item==='26').map(e=>e.kind),['trial','verified']);
  run('persistWorld()');
  assert.deepEqual(read(garden(storage).run,'s.chronicle.records[0]'),day);
});
test('a long absence runs at most 24 days and the last away report survives later live days',()=>{
  const {run}=garden();gift(run);
  run('spanLeave("android",1000);spanLeave("page",2000);spanReturn("page",3000)');
  assert.equal(run('spanReturn("android",1000+29*spanWindow)'),24);
  assert.ok(run('(()=>{while(spanJob)if(!spanChunk(32))return false;return true})()'));
  assert.equal(run('s.tick'),2880);
  assert.ok(run('s.chronicle.records[0].capped&&s.chronicle.records[0].path.length===2881&&s.life.checks&&s.life.trials'));
  assert.ok(run('s.skills[recipes[5].name]&&s.peer.skills[recipes[5].name]'));
  tick(run,480);
  assert.deepEqual(read(run,'s.chronicle.records.map(r=>r.mode)'),['live','live','away']);
  assert.ok(run('importWorld(exportWorld())&&s.chronicle.records[2].days===24'));
});
test('pause and interrupted calculation never charge skipped time twice',()=>{
  const {run}=garden();
  run('paused=true;spanLeave("android",1000)');
  assert.equal(run('spanReturn("android",1000+3*spanWindow)'),0);
  run('paused=false;spanLeave("android",1000)');
  assert.equal(run('spanReturn("android",1000+3*spanWindow)'),3);
  run('spanChunk(16);spanCancel()');
  assert.ok(run('!s.tick&&!s.life.trials&&spanReturn("android",6000000)===0'));
});
test('invalid experiment records and impossible transfers are discarded on import',()=>{
  const {run}=garden();gift(run);tick(run,120);
  const raw=JSON.parse(run('exportWorld()')),v=raw.world.life;
  v.book[0].positive=false;
  v.known=['field-90-19',null,'press-x-0','press-1-1'];
  v.active={stage:'check',lead:'C'};
  v.stock.food=['A','C','A'];v.haul.B={kind:'spring',stage:'bring',start:13};
  raw.world.chronicle.records[0].events.find(e=>e.kind==='trial').item='-1';
  assert.ok(run('importWorld('+JSON.stringify(JSON.stringify(raw))+')'));
  assert.ok(run('!s.life.book.length&&!s.life.active&&!s.life.known.length&&!s.life.haul.B&&!s.chronicle'));
  assert.deepEqual(read(run,'s.life.stock.food'),['A']);
});
