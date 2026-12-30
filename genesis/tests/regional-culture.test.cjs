const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const repo=path.resolve(__dirname,'../ui/regionalculture.js'),regional=require(fs.existsSync(repo)?repo:'./regionalculture.js');
const walk=(a,p)=>{const d=Math.hypot(a.x-p.x,a.y-p.y);if(d<=7)return true;const s=Math.min(3.2,d);a.x+=(p.x-a.x)/d*s;a.y+=(p.y-a.y)/d*s;return false};
function setup(){
 const a={id:'C1',born:0,x:100,y:100,hunger:10,thirst:10,fatigue:0,health:100,goal:'explore'},b={...a,id:'C2',x:250,y:100};
 const p={members:[a,b],territories:{outposts:[{id:'O1',x:250,y:100,condition:.8}]},community:{jobs:{},stock:{food:[],water:[]}}};
 const w={tick:600,objects:[{i:0,x:100,y:100},{i:1,x:250,y:100}],life:{camp:{x:100,y:100},spring:{x:100,y:115,supply:1},grove:{x:290,y:220,supply:3},population:p}};
 p.regional=regional.restore(null,w.tick,p.members);return {w,p,a,b};
}
function advance(w,p,c,predicate,limit=300){for(let i=0;i<limit&&!predicate();i++){w.tick++;regional.action(w,p,c,walk);regional.after(w,p)}assert.ok(predicate(),'expected regional action did not complete')}
test('firsthand station observations include only nearby actual resources and no remote source',()=>{
 const {w,p,a,b}=setup();regional.after(w,p);
 const x=p.regional.people.C1.observations.camp,y=p.regional.people.C2.observations.O1;
 assert.equal(x.spring,1);assert.equal(x.grove,undefined);assert.equal(x.foodObjects,1);assert.equal(x.waterObjects,0);
 assert.equal(y.spring,undefined);assert.equal(y.grove,undefined);assert.equal(y.waterObjects,1);assert.equal(y.condition,.8);
 assert.deepEqual(p.regional.people.C1.knowledge,[]);
});
test('physical journey precedes teaching and records real distance/time, save resumes mid-route',()=>{
 const {w,p,a,b}=setup();regional.after(w,p);w.tick=660;regional.action(w,p,a,walk);
 const j=p.regional.routes.C1;assert.equal(j.origin,'camp');assert.equal(j.destination,'O1');assert.equal(p.regional.stats.exchanges,0);
 assert.ok(a.x>100&&a.x<250);
 p.regional=regional.restore(JSON.parse(JSON.stringify(p.regional)),w.tick,p.members);
 advance(w,p,a,()=>p.regional.stats.exchanges===1);
 const k=p.regional.people.C2.knowledge[0];assert.equal(k.teacher,'C1');assert.equal(k.destination,'O1');assert.equal(k.report.station,'camp');
 assert.ok(k.distance>130&&k.travelTicks>0&&k.learned>j.start);assert.equal(p.regional.stats.journeys,1);
 assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<=14);
});
test('no nearby listener means arrival then bounded wait, not invented exchange',()=>{
 const {w,p,a,b}=setup();regional.after(w,p);w.tick=660;regional.action(w,p,a,walk);b.x=330;b.y=240;
 advance(w,p,a,()=>p.regional.stats.journeys===1);assert.equal(p.regional.stats.exchanges,0);
 for(let i=0;i<101;i++){w.tick++;regional.action(w,p,a,walk);regional.after(w,p)}
 assert.equal(p.regional.stats.exchanges,0);assert.equal(p.regional.routes.C1,undefined);assert.ok(p.regional.stats.failed>0);
});
test('recipient uses observed scarcity to assign a real alternate economy job, not free supplies',()=>{
 const {w,p,a,b}=setup();regional.after(w,p);w.tick=660;regional.action(w,p,a,walk);advance(w,p,a,()=>p.regional.stats.exchanges===1);
 assert.equal(p.regional.people.C2.knowledge[0].report.spring,1);assert.equal(w.life.grove.supply,3);
 assert.equal(regional.action(w,p,b,walk),false);assert.deepEqual(p.community.jobs.C2,{kind:'food',phase:'get'});
 assert.equal(p.community.stock.food.length,0);assert.equal(w.life.grove.supply,3);
 assert.equal(p.regional.stats.strategies,1);assert.ok(p.regional.people.C2.knowledge[0].used);
});
test('learned outpost guides actual urgent rest travel but never applies free rest; arrival yields to Territory',()=>{
 const {w,p,a,b}=setup();regional.after(w,p);w.tick=660;regional.action(w,p,b,walk);advance(w,p,b,()=>p.regional.stats.exchanges===1);
 // C1 learned actual outpost condition from C2 after the latter travelled to camp.
 assert.equal(p.regional.people.C1.knowledge[0].report.station,'O1');assert.equal(p.regional.people.C1.knowledge[0].report.condition,.8);
 a.x=210;a.y=100;a.fatigue=70;assert.equal(regional.action(w,p,a,walk),true);assert.equal(a.fatigue,70);assert.equal(p.regional.stats.restGuides,0);
 advance(w,p,a,()=>p.regional.stats.restGuides===1);assert.equal(a.fatigue,70);assert.equal(p.territories.outposts[0].condition,.8);
 assert.equal(regional.action(w,p,a,walk),false);
});
test('survival interrupts knowledge travel; restore rejects fabricated zero-distance lesson and other actor observation',()=>{
 const {w,p,a,b}=setup();regional.after(w,p);w.tick=660;regional.action(w,p,a,walk);const x=a.x;a.hunger=90;
 assert.equal(regional.action(w,p,a,walk),false);assert.equal(a.x,x);
 const old=JSON.parse(JSON.stringify(p.regional));
 old.people.C1.observations.O1=old.people.C2.observations.O1;
 old.people.C1.knowledge=[{report:old.people.C2.observations.O1,teacher:'C2',destination:'camp',learned:w.tick,distance:0,travelTicks:0}];
 const r=regional.restore(old,w.tick,p.members);assert.equal(r.people.C1.observations.O1,undefined);assert.equal(r.people.C1.knowledge.length,0);
 p.members=[b];regional.after(w,p);assert.equal(p.regional.routes.C1,undefined);assert.equal(p.regional.people.C1,undefined);
});
