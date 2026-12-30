const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const repo=path.resolve(__dirname,'../ui/territories.js'),territory=require(fs.existsSync(repo)?repo:'./territories.js');
const walk=(a,p)=>{const d=Math.hypot(a.x-p.x,a.y-p.y);if(d<=7)return true;const step=Math.min(3.2,d);a.x+=(p.x-a.x)/d*step;a.y+=(p.y-a.y)/d*step;return false};
function setup(objects=[]){
 const c={id:'C1',born:0,x:70,y:55,hunger:10,thirst:10,fatigue:0,health:100,goal:'explore'};
 const p={members:[c]},w={tick:600,objects:objects.map(o=>({...o})),town:{sites:[]},life:{camp:{x:200,y:140},spring:{x:42,y:46,supply:3},grove:{x:320,y:240,supply:2},population:p}};
 p.territories=territory.restore(null,w.tick,p.members);return {w,p,c};
}
function advance(w,p,c,predicate,limit=1000,options={}){
 for(let i=0;i<limit&&!predicate();i++){w.tick++;territory.action(w,p,c,walk,options);territory.after(w,p)}
 assert.ok(predicate(),'expected physical action did not complete');
}
test('survey requires actual travel, records only locally observed stock and real fatigue',()=>{
 const {w,p,c}=setup();const t=p.territories;w.tick=660;const original={x:c.x,y:c.y};
 assert.equal(territory.action(w,p,c,walk),true);assert.equal(t.surveys.length,0);
 advance(w,p,c,()=>t.stats.surveys===1);
 const s=t.surveys[0];assert.ok(Math.hypot(c.x-territory.center(s.cell).x,c.y-territory.center(s.cell).y)<=7);
 assert.ok(s.distance>0&&s.travelTicks>0&&s.elapsed>0&&c.fatigue>0);
 assert.equal(s.conditions.water,3);assert.equal(s.conditions.food,undefined,'remote grove not observed');
 assert.equal(t.stats.distance,t.people.C1.distance);assert.notDeepEqual({x:c.x,y:c.y},original);
});
test('outpost requires personal survey, two actual transported parts and time; save resumes without teleport',()=>{
 const {w,p,c}=setup([{uid:1,i:3,x:200,y:140},{uid:2,i:25,x:210,y:140},{uid:3,i:5,x:160,y:80}]);
 advance(w,p,c,()=>p.territories.stats.surveys===1);const site=p.territories.surveys[0];assert.equal(w.objects.length,3);
 w.tick=p.territories.people.C1.next;territory.action(w,p,c,walk);assert.equal(p.territories.jobs.C1.kind,'build');
 assert.deepEqual([...territory.reserved(p)],[1,2]);assert.equal(w.objects.length,3);
 advance(w,p,c,()=>p.territories.jobs.C1?.index===1);
 assert.equal(w.objects.length,3);assert.ok(Math.hypot(w.objects[0].x-site.x,w.objects[0].y-site.y)<=1);
 const snap=JSON.parse(JSON.stringify(p.territories));p.territories=territory.restore(snap,w.tick,p.members);
 assert.equal(p.territories.jobs.C1.index,1);assert.deepEqual([...territory.reserved(p)],[1,2]);
 advance(w,p,c,()=>p.territories.jobs.C1?.stage==='work');
 assert.equal(w.objects.length,3);assert.equal(p.territories.outposts.length,0);
 advance(w,p,c,()=>p.territories.outposts.length===1);
 const b=p.territories.outposts[0];assert.equal(b.cell,site.cell);assert.equal(b.creator,'C1');assert.equal(b.capacity,3);
 assert.deepEqual(b.parts,[1,2]);assert.deepEqual(w.objects.map(x=>x.uid),[3]);
 assert.ok(p.territories.stats.distance>100);assert.equal(territory.reserved(p).size,0);
});
test('rest service is local, costs condition only after physical arrival and never generates resources',()=>{
 const {w,p,c}=setup();const t=p.territories;t.outposts=[{id:'O1',cell:0,x:42.5,y:46.25,built:400,creator:'C1',condition:1,uses:0,repairs:0,parts:[1,2],capacity:3}];
 c.x=70;c.y=60;c.fatigue=80;const before={x:c.x,y:c.y};
 assert.equal(territory.action(w,p,c,walk),true);assert.equal(t.outposts[0].uses,0);assert.ok(c.fatigue>=80);assert.notDeepEqual({x:c.x,y:c.y},before);
 advance(w,p,c,()=>t.stats.rests===1);
 assert.ok(c.fatigue<35);assert.ok(t.outposts[0].condition<1);assert.equal(t.outposts[0].uses,1);
 assert.equal(w.life.spring.supply,3);assert.equal(w.objects.length,0);
});
test('unavailable or reserved gifts cannot create free outpost and urgent needs interrupt travel',()=>{
 const {w,p,c}=setup([{uid:1,i:3,x:200,y:140},{uid:2,i:25,x:210,y:140}]);
 advance(w,p,c,()=>p.territories.stats.surveys===1);w.tick=p.territories.people.C1.next;
 territory.action(w,p,c,walk,{reserved:o=>o.uid===2});assert.notEqual(p.territories.jobs.C1?.kind,'build');
 const before={x:c.x,y:c.y};c.hunger=80;assert.equal(territory.action(w,p,c,walk),false);assert.deepEqual({x:c.x,y:c.y},before);assert.equal(w.objects.length,2);
 assert.equal(p.territories.stats.built,0);
});
test('repair needs one actual material and work; bounded restore rejects unvisited construction and overlapping parts',()=>{
 const {w,p,c}=setup([{uid:4,i:25,x:140,y:100}]);const t=p.territories;
 t.outposts=[{id:'O1',cell:0,x:42.5,y:46.25,built:400,creator:'C1',condition:.35,uses:10,repairs:0,parts:[1,2],capacity:3}];
 advance(w,p,c,()=>t.stats.repairs===1);assert.equal(w.objects.length,0);assert.ok(t.outposts[0].condition>.8);
 const old=JSON.parse(JSON.stringify(t));old.jobs.C1={kind:'build',cell:10,start:w.tick,ids:[5,6],target:territory.center(10),index:0,stage:'fetch',work:0};
 old.outposts.push({...old.outposts[0],id:'O2'});const r=territory.restore(old,w.tick,p.members);
 assert.equal(r.jobs.C1,undefined);assert.equal(r.outposts.length,1);assert.equal(r.outposts[0].parts.length,2);
});
test('departure prunes active resident job reservations but preserves historical survey and outpost',()=>{
 const {w,p,c}=setup();advance(w,p,c,()=>p.territories.stats.surveys===1);
 const t=p.territories;t.jobs.C1={kind:'build',ids:[7,8]};p.members=[];territory.after(w,p);
 assert.equal(territory.reserved(p).size,0);assert.equal(t.surveys.length,1);assert.equal(Object.keys(t.people).length,0);
});
