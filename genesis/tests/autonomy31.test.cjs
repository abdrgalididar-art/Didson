'use strict';
const {test,assert,load,read}=require('./harness.cjs');
const plans=require('../ui/lifeplans.js'),areas=require('../ui/territories.js');
const vocation=require('../ui/vocations.js'),regional=require('../ui/regionalculture.js');
const actor=(id='C1')=>({id,x:90,y:90,born:0,hunger:12,thirst:12,fatigue:5,health:100});
const walk=(a,b)=>{const d=Math.hypot(a.x-b.x,a.y-b.y);if(d<=7)return true;a.x+=3*(b.x-a.x)/d;a.y+=3*(b.y-a.y)/d;return false};
function setup(){
 const a=actor(),b=actor('C2'),p={members:[a,b]};
 const w={tick:1200,objects:[],town:{sites:[{kind:'hearth',x:200,y:130}]},life:{camp:{x:180,y:145},population:p,
  foodSystem:{skills:{},trees:[],jobs:{},next:{}},grove:{x:55,y:205,supply:3},spring:{x:100,y:40,supply:3},
  materials:{grain:{stock:2},jobs:{},events:[]},chains:{jobs:{}},technology:{tools:[{kind:'support',condition:1,ids:[30,31]}],maintenance:[],dismantled:0}}};
 p.lifeplans=plans.restore(null,w.tick,p.members);p.territories=areas.restore(null,w.tick,p.members);
 p.vocations=vocation.restore(null,w.tick,p.members);p.regional=regional.restore(null,w.tick,p.members);
 return {w,p,a,b};
}
test('31: a failed project tries a prerequisite, preserves its progress and can resume',()=>{
 const {w,p,a}=setup();plans.choose(w,p,a,['food']);
 for(let i=0;i<24;i++){
  w.tick+=6;const b=plans.before(w,p,a);plans.record(w,p,a,'food',false,b);plans.after(w,p);
 }
 const pl=p.lifeplans.people.C1.plan;
 assert.equal(pl.retries,1);assert.equal(plans.guide(w,p,a,'food').priority,'economy');
 assert.equal(pl.blocked,'rethink');assert.equal(pl.stage,0);assert.equal(pl.progress,0);
 w.tick+=61;assert.equal(plans.guide(w,p,a,'food').priority,'food');
 assert.equal(pl.blocked,null);assert.equal(p.lifeplans.stats.resumed,1);
 assert.equal(p.lifeplans.stats.completed,0);
});
test('31: no credit for waiting, overheard work or a repeated production event, including after reload',()=>{
 const {w,p,a,b}=setup();
 assert.equal(plans.choose(w,p,a,['materials','chains']),'materials');
 const make=(event,outputType,actor=a)=>({event,outputType,tick:w.tick,actor:actor.id,kind:'mill'});
 w.life.materials.grain.stock=0;w.tick++;
 assert.equal(plans.guide(w,p,a,'materials').wait,'supply');
 plans.production(w,b.id,make('harvest',40,b));plans.after(w,p);
 assert.equal(plans.metric(p,a.id),'grain');
 w.life.materials.grain.stock=1;w.tick++;
 const e=make('harvest',40);plans.production(w,a.id,e);plans.production(w,a.id,e);
 plans.after(w,p);assert.equal(p.lifeplans.people.C1.work.grain,1);assert.equal(plans.metric(p,a.id),'milled');
 const saved=JSON.parse(JSON.stringify(p.lifeplans));saved.people.C1.plan.lastValue=-100;
 p.lifeplans=plans.restore(saved,w.tick,p.members);plans.after(w,p);
 assert.equal(p.lifeplans.stats.stages,1);assert.equal(plans.metric(p,a.id),'milled');
 w.tick++;plans.production(w,a.id,make('transform',41));plans.after(w,p);
 assert.equal(plans.metric(p,a.id),'baked');assert.equal(p.lifeplans.stats.completed,0);
 w.tick++;plans.production(w,a.id,make('bread',21));plans.after(w,p);assert.equal(p.lifeplans.stats.completed,1);
});
test('31: first use of grain is individual, temporary and does not change the physical inventory',()=>{
 const {w,p,a,b}=setup();plans.choose(w,p,a,['materials','chains']);
 w.objects.push({i:40,uid:7});w.tick++;
 const e={event:'harvest',actor:a.id,tick:w.tick,uid:7,outputType:40};w.life.materials.events.push(e);
 plans.production(w,a.id,e);plans.after(w,p);
 const taken=id=>{const z=new Set();plans.keepBatch(w,id,z);return [...z]};
 assert.deepEqual(taken(b.id),[7]);assert.deepEqual(taken(a.id),[]);
 w.tick+=181;assert.deepEqual(taken(b.id),[]);assert.equal(w.objects.length,1);
});
test('31: roles withstand a single diversion but can change with repeated practice',()=>{
 const {w,p,a}=setup();vocation.record(w,p,a.id,'research',3);
 w.tick+=10;vocation.record(w,p,a.id,'hauling',4);assert.equal(p.vocations.profiles.C1.role,'research');
 w.tick+=710;vocation.record(w,p,a.id,'hauling',4);assert.equal(p.vocations.profiles.C1.role,'hauling');
});
function construction(){
 const f=setup(),{w,p,a}=f,t=p.territories;
 const site={...areas.center(0),cell:0,tick:w.tick,actor:a.id,conditions:{}};
 t.surveys=[site];t.people.C1.visited=[0];t.people.C1.next=w.tick;
 w.objects=[{uid:1,i:3,x:70,y:121},{uid:2,i:25,x:90,y:90},{uid:3,i:30,x:90,y:90}];
 const duplicate={kind:'support',ids:[2,3],x:90,y:90,tick:120,last:120,uses:0,successes:0,condition:1};
 w.life.technology.tools.push(duplicate);
 return f;
}
test('31: only an idle duplicate at physical contact can be reused, same parts reserved once',()=>{
 const {w,p,a}=construction();
 const set=new Set([2,3]);assert.equal(areas.earmark(w,set),25);assert.ok(set.has(1));
 assert.equal(areas.action(w,p,a,walk),true);
 assert.equal(p.territories.stats.salvaged,1);assert.equal(w.life.technology.tools.length,1);
 assert.deepEqual(p.territories.jobs.C1.ids,[1,2]);assert.deepEqual(w.objects.map(o=>o.uid),[1,2,3]);
 for(let i=0;i<260&&!p.territories.stats.built;i++){w.tick++;areas.action(w,p,a,walk)}
 assert.equal(p.territories.stats.built,1);assert.deepEqual(w.objects.map(o=>o.uid),[3]);
 assert.equal(p.vocations.profiles.C1.skills.building.experience,3);
 const t=areas.restore(JSON.parse(JSON.stringify(p.territories)),w.tick,p.members);
 assert.equal(t.stats.salvaged,1);assert.deepEqual(t.outposts[0].parts,[1,2]);
});
test('31: used, sole, busy, missing and distant equipment are protected',()=>{
 for(const mode of ['used','sole','busy','missing','distant']){
  const {w,p,a}=construction(),t=w.life.technology;
  if(mode==='used')t.tools[1].uses=1;
  if(mode==='sole')t.tools.shift();
  if(mode==='busy')w.life.materials.jobs.C2={tool:{ids:[2,3]}};
  if(mode==='missing')w.objects.pop();
  if(mode==='distant')a.x=170;
  areas.action(w,p,a,walk);assert.equal(p.territories.stats.salvaged,0,mode);
  assert.equal(t.dismantled,0,mode);assert.equal(p.territories.outposts.length,0);
 }
});
test('31: listening requires an actual arrival and a meeting, and cannot override urgent needs',()=>{
 const {w,p,a,b}=setup();p.territories.outposts=[{id:'O1',x:90,y:90,condition:1}];
 p.regional.routes.C1={origin:'camp',destination:'O1',start:1120,arrived:1199,travelTicks:25,distance:98,
  report:{actor:a.id,station:'camp',tick:1120,x:180,y:145,season:null}};
 b.x=120;b.hunger=70;assert.equal(regional.meet(w,p,b,walk),false);assert.equal(b.x,120);
 b.hunger=0;assert.equal(regional.meet(w,p,b,walk),true);assert.equal(b.x,117);
 assert.equal(p.regional.stats.exchanges,0);
 for(let i=0;i<20&&!p.regional.stats.exchanges;i++){w.tick++;regional.meet(w,p,b,walk);regional.action(w,p,a,walk)}
 assert.equal(p.regional.stats.exchanges,1);assert.equal(p.regional.people.C2.knowledge[0].teacher,a.id);
 assert.equal(p.regional.routes.C1,undefined);
});
test('31: the full autonomous loop works without gifts and restores its real evidence',()=>{
 const {run}=load(new Map(),...Array(25).fill(true));
 run('batching=true;for(let k=0;k<4200;k++)step(true);batching=false');
 const metrics='[s.tick,s.life.population.lifeplans.stats.completed,s.life.population.territories.stats.built,s.life.chains.baked]';
 const snap=read(run,metrics);assert.ok(snap[1]>0);assert.ok(snap[2]>0);
 assert.equal(run('importWorld(exportWorld())'),true);assert.deepEqual(read(run,metrics),snap);
 assert.ok(run('s.objects.length<=52 && !s.life.healthcheck.lastIssues.length'));
});
