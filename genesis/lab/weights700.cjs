// Paired comparison. Same parent, RNG, training and selection cases. Only the gradient update differs.
// Count rejected proposals as keeping the parent. Evaluate both outcomes on fresh maps.
'use strict';
const Y=require('../ui/ego-shipyard.js'),assert=require('node:assert/strict');
const p=Y.profile(),parent={revision:0,tape:[1]};
console.log('seed,changed,weights,passed,control_passed,miss_before,miss_learning,miss_frozen,need');
for(let seed=10700;seed<10732;seed++){
 const on=Y.evolve(parent,p,seed).report,off=Y.evolve(parent,p,seed,null,{train:false}).report;
 assert.deepEqual(on.fit,off.fit);assert.deepEqual(on.hold,off.hold);
 assert(on.changes>0);assert.equal(off.changes,0);
 const maps=Array.from({length:24},(_,k)=>850000+(seed-10700)*24+k);
 const judge=r=>Y.evaluate(r?.accepted?r.next.tape:parent.tape,maps,p,24);
 const x=judge(null),a=judge(on),b=judge(off);
 assert.equal(a.need,x.need);assert.equal(b.need,x.need);
 const changed=Number(JSON.stringify(on.next.tape)!==JSON.stringify(off.next.tape));
 console.log([seed,changed,on.changes,+on.accepted,+off.accepted,x.miss,a.miss,b.miss,x.need].join(','))
}
