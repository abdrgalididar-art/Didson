// Compare one function extracted from a phone build with that of 700.0.
// Do not execute untrusted input. Reconstruct the source and verify its bytes first.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const R=require('../ui/united.js'),Y=require('../ui/ego-shipyard.js');
const base=R.ferry.policy,output=process.argv[3],raw=fs.readFileSync(process.argv[2],'utf8');
const expected=Y.evolve(base,Y.profile(),7001).report;
assert(expected.accepted);assert.equal(raw,Y.source(expected.next));
const next=expected.next;
const fn=require('node:vm').runInNewContext(raw+'\nGenesisDispatch.score',{}, {timeout:2000,contextCodeGeneration:{strings:false,wasm:false}});
const score=x=>{const n=fn(x);assert.equal(n,Y.run(next.tape,x));return n};
const defaultScore=base.score;
function trip(w,ship){
 return {revision:ship.revision,from:w.homes[ship.a].name,to:w.homes[ship.b].name,item:ship.k?'вода':'еда',ids:ship.load.map(t=>t.n),end:ship.end}
}
function inspect(seed){
 const w=R.start700(seed);
 for(let i=0;i<120*185;i++){
  if(w.tick%120===60&&w.day>10){
   const a=structuredClone(w),b=structuredClone(w);
   R.step(a);
   try{
    base.score=score;base.revision=next.revision;R.step(b)
   }finally{base.score=defaultScore;base.revision=expected.previous.revision}
   const x=a.ferry.ship,y=b.ferry.ship;
   if(!x||!y||x.a===y.a&&x.b===y.b&&x.k===y.k){R.step(w);continue}
   const evidence={seed,day:w.day+1,tick:w.tick,main:trip(w,x),branch:trip(w,y)};
   for(const v of [a,b]){
    R.validateImport(v);while(v.ferry.ship)R.step(v);
    R.validateImport(v);assert(v.ferry.log[0].ok)
   }
   const ref=Array.from({length:18},(_,i)=>710000+i);
   evidence.test=[Y.evaluate(base.tape,ref,Y.profile(),24,defaultScore),Y.evaluate(next.tape,ref,Y.profile(),24,score)];
   fs.mkdirSync(output);
   fs.writeFileSync(path.join(output,'comparison.json'),JSON.stringify(evidence,null,2)+'\n');
   fs.writeFileSync(path.join(output,'before.json'),JSON.stringify({format:'genesis-world-1',world:{tick:w.tick,united:w}}));
   console.log(JSON.stringify([w.day+1,evidence.main,evidence.branch]));
   return true
  }
  R.step(w)
 }
 return false
}
assert([6,18,72101,72102,72103,72104].some(inspect));
