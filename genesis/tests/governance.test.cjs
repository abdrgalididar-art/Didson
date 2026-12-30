const {test}=require('node:test'),assert=require('node:assert/strict');
const G=require('../ui/governance.js');
const person=(id,x,hunger=0)=>({id,x,y:0,hunger,thirst:0,fatigue:0,health:100,born:0});
function fixture(){
 const a=person('C1',100,60),b=person('C2',100,60);
 const w={...person('A',0),tick:1008,peer:person('B',0),life:{camp:{x:0,y:0},grove:{x:100,y:0,supply:1},spring:{x:150,y:0,supply:3}}};
 const p={members:[a,b]};p.governance=G.restore(null,w.tick,p.members);return {w,p,a,b};
}
test('real depleted source encounters create proposals, no remote voting or automatic conservation',()=>{
 const {w,p,a,b}=fixture();G.after(w,p);
 assert.equal(p.governance.observed,2);assert.equal(p.governance.proposals.food.floor,2);
 assert.equal(p.governance.rules.food.floor,1);
 w.tick+=12;G.after(w,p);assert.equal(p.governance.meetings,0);
 a.x=b.x=0;a.hunger=b.hunger=20;w.tick+=12;G.after(w,p);
 assert.equal(p.governance.rules.food.floor,2);assert.equal(p.governance.agreements,1);
 assert.ok(p.governance.rules.food.yes.includes('C1'));
});
test('adopted rule actually preserves renewable reserve, but direct/urgent care bypasses',()=>{
 const {w,p,a,b}=fixture();G.after(w,p);a.x=b.x=0;a.hunger=b.hunger=20;w.tick+=12;G.after(w,p);
 a.x=100;w.life.grove.supply=2;
 assert.equal(G.canHarvest(w,p,a,'C1','food','reserve'),false);
 assert.equal(G.canHarvest(w,p,a,'C1','food','reserve'),false);
 assert.equal(p.governance.deferred,1);
 assert.equal(G.canHarvest(w,p,a,'C1','food','direct'),true);
 a.hunger=80;assert.equal(G.canHarvest(w,p,a,'C1','food','private'),true);
 assert.equal(G.recordAllocation(w,p,a,'C1','food','direct',2,1),false);
 w.life.grove.supply=1;assert.equal(G.recordAllocation(w,p,a,'C1','food','direct',2,1),true);
 assert.equal(G.recordAllocation(w,p,a,'C1','food','direct',2,1),false);
 assert.equal(p.governance.bypasses,1);assert.equal(p.governance.allocations,1);
});
test('burden/recovery observations allow revising the adopted rule with physical vote and dissent',()=>{
 const {w,p,a,b}=fixture();G.after(w,p);a.x=b.x=0;a.hunger=b.hunger=20;w.tick+=12;G.after(w,p);
 // Original shortage evidence ages out, then a recovered source encounters collection deferrals.
 w.tick+=264;w.life.grove.supply=2;a.x=b.x=100;
 assert.equal(G.canHarvest(w,p,a,'C1','food','reserve'),false);assert.equal(G.canHarvest(w,p,b,'C2','food','private'),false);
 G.after(w,p);assert.equal(p.governance.proposals.food.floor,1);
 a.x=b.x=0;w.tick+=12;G.after(w,p);
 assert.equal(p.governance.rules.food.floor,1);assert.equal(p.governance.reviews,1);
 assert.equal(p.governance.opinions.C1.food.yes,2);
});
test('old-world migration empty, expiration and death cleanup, distant actor cannot fabricate records',()=>{
 const {w,p,a}=fixture();assert.equal(p.governance.observed,0);
 assert.equal(G.recordAllocation(w,p,a,'C2','food','reserve',2,1),false);
 G.after(w,p);p.members=[];w.tick+=12;G.after(w,p);
 assert.equal(p.governance.proposals.food,undefined);assert.equal(p.governance.opinions.C1,undefined);
 const bad={rules:{food:{floor:2,since:0,expires:w.tick+900,proposer:'A',yes:['A','A'],no:[]}},log:new Array(100).fill({kind:'shortage',resource:'food',tick:12,actor:'A',stock:1})};
 const restored=G.restore(bad,w.tick,[]);assert.equal(restored.rules.food.floor,1);assert.ok(restored.log.length<=72);
});
test('real dissenting adult votes are recorded and tied proposals fail without forcing anyone',()=>{
 const {w,p,a,b}=fixture();G.after(w,p);
 a.x=b.x=0;a.hunger=b.hunger=20;w.hunger=w.peer.hunger=70;
 w.tick+=12;G.after(w,p);
 const e=p.governance.log.find(x=>x.kind==='reject');
 assert.ok(e);assert.deepEqual(e.yes.sort(),['C1','C2']);assert.deepEqual(e.no.sort(),['A','B']);
 assert.equal(p.governance.rules.food.floor,1);
 assert.equal(p.governance.opinions.A.food.no,1);
});
