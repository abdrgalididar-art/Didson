'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const G=require('../ui/ego-genome.js'),C=require('../ui/ego-crafts.js'),R=require('../ui/united.js');
test('1100 · a reserve is local, includes prepared suppers and water in tanks, and does not spend units',()=>{
 const w={homes:[0,1].map(i=>({i,bin:[[],[]]})),people:[{home:0},{home:0},{home:1}],commons:{towns:[{meals:[{}],water:[{}]},{meals:[],water:[]}]}};
 w.homes[1].bin[0]=Array(8).fill({});
 const before=JSON.stringify(w),v=G.ledger();
 G.reserve(w,v);assert.deepEqual(v,{food:9,water:2,lives:3,foodGap:1,waterGap:1});
 G.reserve(w,v);assert.equal(v.waterGap,2);assert.equal(v.lives,6);assert.equal(JSON.stringify(w),before)
});
test('1100 · one weak season at day 90 can veto an apparent success at day 60, same frozen parent reused',()=>{
 const w=R.start700(41),old=G.seedPlan(),p={...G.seedPlan(),edition:1};
 const start=JSON.stringify(w),ref={guard:true};
 let steps=0;
 const model={validateImport(){},step(u,shadow){
  assert.equal(shadow,false);u.tick++;steps++;
  if(u.tick%120===0)for(const h of u.homes){
   h.bin[0]=Array(9).fill({});
   h.bin[1]=G.active&&u.tick>7200?[]:Array(9).fill({})
  }
 }};
 const trial=G.rehearsal(model,w,old,p,120,ref);
 for(let i=1;i<=180;i++){
  trial.step();if(i===60||i===120)assert(trial.review(i/2).ok)
 }
 const r=trial.review(90);assert.equal(r.cause,7);assert(!r.ok);assert(r.after.dry>r.before.dry+100);
 const retry=G.rehearsal(model,w,old,old,120,ref);
 for(let i=0;i<240;i++)retry.step();
 assert.equal(steps,60*(180+240+240));
 const safe=retry.finish();assert(safe.ok);assert.deepEqual(safe.before,safe.after);assert.equal(JSON.stringify(w),start)
});
test('1100 · repair keeps the existing program and material and handles a collision with the parent',()=>{
 const a=[2,1,1,1,1,0,2],b=[0,1,3,4,2,0],r={before:{},after:{},cause:7};
 const next=C.revise([a,b],r,[a]);
 assert(C.validSet(next));assert.equal(next[0],a);assert.deepEqual(next[1],[2,1,1,2,1,0,2]);
 assert.deepEqual(b,[0,1,3,4,2,0]);assert.equal(C.revise(next,{...r,ok:true},[a]),null);
 assert.equal(C.revise(next,{...r,cause:8},[a])[1][4],0)
});
test('1100 · matched trial with worse water buffer changes actual learning target and network weights',()=>{
 const w=R.start700(211),x=C.net(216),y=structuredClone(x),r=[2,1,1,1,1,0];
 const v={dry:0,lean:0,people:10,miss:0,taught:0,goods:0};
 const go=(n,dry)=>C.feedback(n,w,r,{before:v,after:{...v,dry},ok:true,fired:5,cause:0});
 assert(go(x,0).gain>go(y,98).gain);assert.equal(x.steps,y.steps);assert.notDeepEqual(x,y)
});
