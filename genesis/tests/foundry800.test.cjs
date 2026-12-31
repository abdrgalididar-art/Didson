'use strict';
const {test,assert}=require('./harness.cjs');
const R=require('../ui/united.js'),G=require('../ui/ego-genome.js'),Y=require('../ui/ego-shipyard.js');
const {index}=require('../lab/sites800.cjs');
const empty=()=>Array.from({length:5},()=>[]),sample=()=>G.generate(G.seedPlan(),Y.profile(),0,null,empty());
test('800 · training changes the generated functions, control tasks reject regressions',()=>{
 const a=sample(),b=G.generate(G.seedPlan(),Y.profile(),0,null,empty(),false);
 assert(G.valid(a.plan)&&Y.validNet(a.net));
 assert.equal(a.report.candidates,310);
 assert.equal(a.report.changed,509);
 assert.equal(b.report.changed,0);
 assert.notDeepEqual(a.plan.rules,b.plan.rules);
 assert.deepEqual(a,sample());
 for(const k of a.report.accepted)assert(a.report.loss[k][2]<a.report.loss[k][0]);
 for(const loss of a.report.loss)assert(loss[2]<=loss[0]);
 const checkpoint=structuredClone(a);
 const next=G.generate(a.plan,Y.profile(),1,a.net,empty());
 assert.deepEqual(a,checkpoint);assert(next.net.steps>a.net.steps);
 assert.equal(next.plan.edition,2);assert(G.valid(next.plan))
});
test('800 · malformed programs and an interrupted simulation cannot overwrite accepted rules',()=>{
 const p=sample().plan;
 G.install(p);
 try{
  for(const bad of [[0,28],['0'],[],[0,1],[1.75],[-1],[Infinity],[']</script>'],Array(68).fill(2)]){
   const altered=structuredClone(p);altered.rules[3]=bad;
   assert(!G.valid(altered));assert.throws(()=>G.install(altered))
  }
  assert(!G.valid({...p,look:[3,1,6]}));
  assert.throws(()=>G.withPlan(G.seedPlan(),()=>{throw Error('stopped')}));
  assert.deepEqual(G.current,p);
  const test=G.rehearsal(R,R.start700(6),G.seedPlan(),p,30);
  test.step();assert.throws(()=>test.finish());
  assert.deepEqual(G.current,p);
 }finally{G.install(null)}
});
test('800 · a 30-day paired trial preserves the original, the network and its samples',()=>{
 const p=sample().plan,w=R.start700(6);
 const prior=JSON.stringify([w,G.observed,G.counts]);
 const pair=G.rehearsal(R,w,G.seedPlan(),p,30);
 for(let k=0;k<60;k++)pair.step();
 const report=pair.finish(),a=report.before,b=report.after;
 assert.equal(a.tick,3600);assert.equal(b.tick,a.tick);
 assert.equal(report.ok,b.people>0&&b.people>=a.people&&b.dead<=a.dead&&b.miss<=a.miss);
 assert.equal(JSON.stringify([w,G.observed,G.counts]),prior);
 assert(!G.active);
});
test('800 · offsets target real statements only and preserve licensing and literal text',()=>{
 const raw="// Copyright, keep\n// remove me\nconst str='// string';function f(x){'use strict';if(x)return true;return false}";
 const tree=index(raw,120);
 assert.equal(tree.edits.filter(x=>x[2]===5).length,1);
 const fold=tree.edits.find(x=>x[2]===0);
 assert.equal(raw.slice(fold[0]-120,fold[1]-120),'if(x)return true;return false');
 assert.equal(tree.points[0][0],fold[0]);
 assert.equal(raw.slice(tree.branches[0][0]-120,tree.branches[0][1]-120),'x')
});
