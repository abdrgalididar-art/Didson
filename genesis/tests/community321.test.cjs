'use strict';
const {test,assert,load,read}=require('./harness.cjs');
const O=require('../ui/origin.js');
const make=()=>({tick:0,x:60,y:60,trust:20,peer:{x:65,y:60,trust:20},life:{origin:O.start(0),
  population:{members:[],social:{log:[],relations:{}}}}});
function turn(w,n=1){for(let i=0;i<n;i++){w.tick++;O.after(w)}}
function people(w){
  const p=w.life.population;
  p.members=[1,2].map(n=>({id:'C'+n,x:200+n,y:60,health:100}));
  for(const id of ['C1','C2'])for(const b of ['A','B','C1','C2'])if(id!==b){
    p.social.relations[id+'.'+b]={trust:22};p.social.relations[b+'.'+id]={trust:22};
  }
  return p.members;
}
test('one steady group keeps its number and creation tick as residents arrive and leave',()=>{
 const w=make(),s=w.life.origin;O.join(w);turn(w,60);
 const {id,formed}=s.groups[0],p=people(w);p.splice(1);p[0].x=65;turn(w,60);
 assert.deepEqual(s.groups[0].members,['A','B','C1']);assert.equal(s.groups[0].id,id);
 assert.equal(s.groups[0].formed,formed);assert.equal(s.stats.formed,1);
 assert.equal(s.events[0].kind,'join');assert.equal(s.events[0].member,'C1');
 assert.equal(s.stats.joins,1);assert.equal(s.stats.dissolved,0);
 p[0].x=200;turn(w,481);
 assert.equal(s.stats.leaves,1);assert.equal(s.stats.dissolved,0);assert.equal(s.groups[0].id,id);
 assert.equal(s.events[0].reason,'away');
 const back=O.restore(JSON.parse(JSON.stringify(s)),w.tick);
 assert.deepEqual(back.groups,s.groups);assert.deepEqual(back.events,s.events);
 assert.equal(O.after({...w,life:{...w.life,origin:back}}),false);
});
test('two groups merge, split and lose a member without inventing dissolutions',()=>{
 const w=make(),s=w.life.origin;O.join(w);const peopleHere=people(w);turn(w,60);
 assert.equal(s.groups.length,2);
 const [first,second]=s.groups.map(g=>g.id);
 peopleHere.forEach(c=>c.x=58);turn(w,60);
 assert.equal(s.stats.merges,1);assert.equal(s.stats.formed,2);assert.equal(s.stats.dissolved,0);
 assert.equal(s.groups[0].id,first);assert.equal(s.events[0].other,second);
 peopleHere.forEach(c=>c.x=210);turn(w,481);
 assert.equal(s.stats.splits,1);assert.equal(s.groups.length,2);
 assert.equal(s.groups[0].id,first);assert.notEqual(s.groups[1].id,second);
 assert.equal(s.events[0].kind,'split');assert.equal(s.events[0].other,first);
 assert.equal(s.stats.joins+s.stats.leaves,0);peopleHere.pop();turn(w);
 assert.equal(s.stats.dissolved,1);assert.equal(s.events[0].reason,'missing');
 assert.deepEqual(O.restore(JSON.parse(JSON.stringify(s)),w.tick).events,s.events);
});
test('receipt direction survives sorted membership and reload, no replay of old evidence',()=>{
 const w=make(),p=w.life.population;w.tick=40;delete w.life.origin;
 w.life.community=O.community(null,w.tick);
 const s=w.life.community;w.aid={history:[{tick:40,caller:'A',result:'served',before:95,after:30}]};
 assert.equal(O.after(w),false);turn(w);assert.equal(s.stats.help,0);
 w.aid.history.unshift({tick:42,caller:'A',result:'served',before:95,after:30});
 p.apprentice={log:[{tick:42,teacher:'B',learner:'A'}]};turn(w);
 for(const e of s.events.filter(e=>e.tick===42))assert.deepEqual([e.from,e.to],['B','A']);
 assert.equal(s.stats.help,1);assert.equal(s.stats.lessons,1);
 p.social.log=[{kind:'lesson',tick:43,actor:'B',peer:'A'}];turn(w);
 const r=O.community(JSON.parse(JSON.stringify(s)),w.tick);assert.deepEqual(r.events,s.events);
 assert.ok(r.events.some(e=>e.from==='A'&&e.to==='B'));assert.equal(O.status(w).stats.lessons,2);
 assert.equal(O.after(w),false);assert.equal(r.started,40);
});
const full=()=>load(new Map(),...Array(26).fill(true));
test('upgrading an existing settlement starts recording at the current tick without restarting it',()=>{
 const {run}=full();
 run('batching=true;for(let n=0;n<92;n++)step(true);delete s.life.community');
 const before=read(run,'[s.tick,s.x,s.y,s.peer.x,s.peer.y,s.objects.length]');
 assert.ok(run('importWorld(exportWorld())'));assert.deepEqual(read(run,'[s.tick,s.x,s.y,s.peer.x,s.peer.y,s.objects.length]'),before);
 assert.equal(run('originSolo(s)||!!s.life.origin'),false);
 assert.deepEqual(read(run,'[s.life.community.started,s.life.community.events.length]'),[92,0]);
 run('step(true)');assert.equal(run('s.life.community.lastTick'),93);
 assert.ok(run('importWorld(exportWorld())'));assert.equal(run('s.life.community.started'),92);
 assert.ok(run("makeNewWorld('origin')"));assert.equal(run('!!s.life.community'),false);
});
test('no magic ignition: real metal and tinder, progress survives import, no duplicate hearth',()=>{
 const {run}=full();run("makeNewWorld('origin');batching=true;for(let i=0;i<360;i++)step(true)");
 assert.equal(run('s.objects.some(o=>o.i===12)'),false);
 assert.equal(run("townCheck(s,'hearth')"),'');
 run("let rope=s.objects.find(o=>o.i===30);s.objects.splice(s.objects.indexOf(rope),1)");
 assert.ok(run("townCheck(s,'hearth')"));run('s.objects.push(rope)');
 run('for(let i=0;i<250&&!(sparkRoute(s.town.active)?.strikes>1);i++)step(true)');
 const q=read(run,"sparkRoute(s.town.active)");assert.ok(q?.tinder&&q.strikes>0);
 assert.ok(q.taken.tick<q.tinder.tick);assert.equal(q.tinder.i,30);
 assert.ok(run('importWorld(exportWorld())'));
 assert.deepEqual(read(run,'sparkRoute(s.town.active)'),q);
 run('for(let n=0;n<100&&!s.town.sites.some(p=>p.kind==="hearth");n++)step(true)');
 assert.ok(run('importWorld(exportWorld())'));
 assert.equal(run('s.town.sites.filter(p=>p.kind==="hearth").length'),1);
 const data=JSON.parse(run('exportWorld()')),site=data.world.town.sites.find(p=>p.kind==='hearth');
 const fire=[site.A,site.B].find(j=>j.role===1);
 assert.ok(fire.strikes>1);delete fire.tinder;
 assert.ok(run('importWorld('+JSON.stringify(JSON.stringify(data))+')'));
 assert.equal(run('s.town.sites.some(p=>p.kind==="hearth")'),false);
});
test('a lantern opens the direct route without pretending to gather tinder',()=>{
 const {run}=full();
 run("makeNewWorld('origin');batching=true;placeObject(s,12,130,152);for(let i=0;i<600;i++)step(true)");
 assert.equal(run("s.town.sites.some(p=>p.kind==='hearth'&&[p.A,p.B].some(r=>r.taken.i===12&&!r.tinder))"),true);
});
test('shared oven uses only unclaimed bread physically present by the end of cooking prep',()=>{
 const F=require('../ui/food.js');
 for(const [mode,recipe] of [['here','pie'],['elsewhere','stew'],['claimed','stew']]){
  const a={x:100,y:100,hunger:5,thirst:5,fatigue:5};
  const hearth={kind:'hearth',x:100,y:100};
  const f=F.restore(null,200),w={...a,tick:200,life:{foodSystem:f},town:{sites:[hearth]},
    objects:[0,1,21].map(i=>({i,x:i===21&&mode==='elsewhere'?300:100,y:100}))};
  F.ensureIds(w);
  const ids=w.objects.map(o=>o.foodUid);
  f.jobs.A={kind:'cook',start:140,recipe:'stew',ids:ids.slice(0,2),target:hearth,index:2,stage:'finish'};
  if(mode==='claimed')f.jobs.B={kind:'cook',ids:[ids[2]]};
  assert.ok(F.action(w,a,'A',()=>true));
  assert.equal(f.pots[0].recipe,recipe);
  assert.equal(f.pots[0].ingredients.length,recipe==='pie'?3:2);
  assert.equal(w.objects.some(o=>o.i===21),recipe!=='pie');
  w.tick+=F.COOK;F.after(w);F.after(w);assert.equal(f.stats.cook,1);
 }
});
test('a gatherer can plant a real fruit but never creates orchard credit on pickup',()=>{
 const F=require('../ui/food.js'),point={x:120,y:110};
 const a={...point,hunger:10,thirst:10,fatigue:5};
 const f=F.restore(null,200),w={tick:200,life:{foodSystem:f,grove:{...point,supply:3},spring:{x:70,y:70,supply:2}},objects:[]};
 f.jobs.A={kind:'source',resource:'fruit',start:199};
 F.action(w,a,'A',()=>true);
 assert.equal(f.stats.plant,0);assert.equal(w.objects.length,1);
 assert.equal(f.jobs.A.kind,'plant');const seed=w.objects[0].foodUid;
 assert.deepEqual(f.jobs.A.ids,[seed]);assert.equal(w.life.grove.supply,2);
 w.life.foodSystem=F.restore(JSON.parse(JSON.stringify(f)),w.tick);
 for(let n=0;n<18;n++){
  w.tick++;F.action(w,a,'A',(agent,p)=>{agent.x+=Math.sign(p.x-agent.x)*3;agent.y+=Math.sign(p.y-agent.y)*3});
  if(w.life.foodSystem.trees.length)break;
 }
 assert.equal(w.life.foodSystem.trees[0].seed,seed);assert.equal(w.objects.length,0);
});
