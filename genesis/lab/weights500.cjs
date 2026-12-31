// Extra paired comparisons. Each seed contributes at most one snapshot,
// chosen by time and availability before examining either future.
'use strict';
const R=require('../ui/united.js'),P=require('../ui/ego-portable.js');
const assert=require('node:assert/strict');
const offset=Number(process.argv[2]||0),stride=Number(process.argv[3]||1);
assert(Number.isSafeInteger(offset)&&Number.isSafeInteger(stride)&&offset>=0&&offset<stride&&stride<=48);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const action=v=>v.code.map(row=>row.slice(0,5));
for(let seed=53101+offset;seed<=53148;seed+=stride){
 const w=R.start(seed,{noKit:true}),f=w.ego.forge;
 let row={seed,eligible:false};
 for(let d=1;d<=240&&!w.ended;d++){
  for(let i=0;i<120;i++)R.step(w);
  if(d<50||!f.code||f.next-w.day!==4||!f.stats.steps||w.ended)continue;
  assert.equal(w.totals.gifts,0);
  assert.equal(w.ego.stats.accepts,0);
  assert(!same(f.net.a,R.forge.Born.net.a)||!same(f.net.b,R.forge.Born.net.b));
  const raw=JSON.stringify(w),t=P.experiment(raw,'memory');
  assert.equal(raw,JSON.stringify(w));
  assert.equal(t.kind,'memory');assert.equal(t.start,d+1);
  const L=t.left,B=t.right;
  row={seed,eligible:true,day:t.start,steps:f.stats.steps,changed:t.changed,actionChanged:!same(action(L),action(B)),
    movedChanged:L.moved!==B.moved,peopleChanged:L.people!==B.people,missChanged:L.miss!==B.miss,
    current:f.code,learned:L,reset:B};
  break
 }
 console.log(JSON.stringify(row))
}
