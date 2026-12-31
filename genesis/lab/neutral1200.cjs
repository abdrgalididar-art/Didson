'use strict';
const {seeds}=require('./field1200.cjs'),assert=require('node:assert/strict');
const path=require('node:path');
if(!process.argv[2])throw Error('Specify the trusted Genesis 1100.0 source directory');
const root=path.resolve(process.argv[2]);
const old=require(path.join(root,'lab/replay800.cjs')).load(root);
const current=require('./replay800.cjs').load(path.resolve(__dirname,'..'));
const A=old.GenesisUnited,B=current.GenesisUnited;
for(const seed of seeds){
 const w1=A.start700(seed),w2=B.start700(seed);
 const print=x=>JSON.stringify(x);
 for(const day of [0,2,4,10,21,30]){
  while(w1.tick<day*120){A.step(w1);B.step(w2)}
  A.validateImport(w1);B.validateImport(w2);
  assert(print(w1)===print(w2),'changed '+seed+'-'+day);
  assert(!w2.contact1200);
 }
 console.log('SAME',seed,w2.people.length,w2.issued)
}
