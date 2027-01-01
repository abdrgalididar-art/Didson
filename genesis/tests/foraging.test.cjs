'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {R,M,start,step,copy}=require('../lab/field-game.cjs');
function until(w,t){
 while(w.tick<t)step(w);
 R.validateImport(w);
 return w
}
test('an existing world opts in at an active field pulse, not on viewing a save',()=>{
 const w=R.start700(512),prev=JSON.stringify(w);
 R.validateImport(w);assert.equal(JSON.stringify(w),prev);w.ego.learn=false;
 assert.equal(R.selfStudy(w),undefined);assert.equal(w.agency,undefined);
 w.ego.learn=true;R.selfStudy(w);
 assert.equal(w.agency.net.samples,0);
});
test('an actual delivery changes personal and common weights and grants cargo once',()=>{
 const w=start(52);until(w,26);
 const mine=w.people[0].practice.own.v.slice(),common=w.agency.net.v.slice(),h=w.homes[0],count=h.bin[0].length;
 assert.equal(w.agency.closed,0);assert.equal(w.agency.probes,3);
 assert.equal(w.people[0].work.load.length,3);
 until(w,27);
 assert.notDeepEqual(w.people[0].practice.own.v,mine);assert.notDeepEqual(w.agency.net.v,common);
 assert.equal(h.bin[0].length,count+2);assert.equal(w.agency.lost[0],1);
 assert.equal(w.agency.net.samples,4);
});
test('the live return and two non-mutating comparisons agree after reload',()=>{
 const w=until(start(52),259),r=copy(w);
 until(w,280);until(r,280);assert.deepEqual(r,w);
 const a=w.agency.comparison;
 assert.deepEqual([a.before,a.after,a.was,a.now,a.kept],[2,3,2,3,3]);
 const samples=w.agency.net.samples;
 until(w,400);assert(w.agency.net.samples>samples)
});
test('reject damaged memories before import',()=>{
 const w=until(start(52),259);
 for(const bad of [x=>x.agency.net.v.pop(),x=>x.people[0].practice.own.v[14]=null,x=>x.people[0].practice.own.replay[0].y.pop(),
     x=>x.people[0].work.fieldtrip.replayDecision.choices.splice(0),x=>x.agency.comparison.now=-1,x=>x.agency.net.samples++,
     x=>delete x.agency]){
  const b=copy(w);bad(b);assert.throws(()=>R.validateImport(b))
 }
 R.validateImport(w)
});
test('ordinary gifts still interrupt eligible trips and do not train on borrowed supplies',()=>{
 const w=start(52),a=w.people[0];
 assert(R.gift(w,0,a.x,a.y));until(w,1);
 assert.equal(a.work.kind,'gift');assert.equal(w.agency.net.samples,0);
 until(w,61);assert(w.agency.probes>0)
});
