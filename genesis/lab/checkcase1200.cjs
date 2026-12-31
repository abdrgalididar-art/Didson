// Read-only test of the import/export path, including the application and
// developer state. Each branch starts with an isolated, in-memory store.
'use strict';
const {load}=require('../tests/harness.cjs'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const foundry=fs.readFileSync(path.resolve(__dirname,'../ui/ego-foundry.js'),'utf8');
function open(){
 const run=load(new Map(),...Array(26).fill(true),{start:'origin',seed:81,isolated:true}).run;
 run('document.documentElement.dataset.browser="1200";'+foundry);return run
}
function verify(raw,name){
 const run=open(),data=JSON.parse(raw),day=data.world.united.day;
 assert(run('importWorld('+JSON.stringify(raw)+')'),name+' import');
 assert.equal(run('exportJourney()')===raw,true,name+' export');
 assert.deepEqual(JSON.parse(run('JSON.stringify(Foundry800.archive())')),data.developer);
 const after=run('for(let j=0;j<1200;j++)GenesisUnited.step(s.united);s.tick=s.united.tick;GenesisUnited.validateImport(s.united);exportJourney()');
 assert.equal(JSON.parse(after).world.tick,data.world.tick+1200);
 const second=open();assert(second('importWorld('+JSON.stringify(after)+')'));assert.equal(second('exportJourney()')===after,true);
 if(data.world.united.contact1200){
  const first=w=>w.people.find(a=>a.inquiry).inquiry;
  for(const edit of [w=>w.contact1200.host='z',w=>w.contact1200.log[0].at=w.tick+1,w=>first(w).results.push(-1),w=>first(w).aim=5,w=>first(w).last=w.tick+1,w=>first(w).place={x:3000,y:0}]){
   const bad=JSON.parse(raw);edit(bad.world.united);
   assert(!second('importWorld('+JSON.stringify(JSON.stringify(bad))+')'));assert(second('exportJourney()')===after);
  }
 }
 console.log('PASS',name,'day',day+1,'→',day+11,'edition',data.developer.plan.edition,'steps',data.developer.net?.steps||0,'bytes',Buffer.byteLength(raw))
}
if(require.main===module){
 const {files,capture}=require('./case1200.cjs');
 const cases=capture();
 for(const [i,f] of files.entries()){
  if(process.argv[2])assert(fs.readFileSync(path.join(process.argv[2],f+'.json'),'utf8')===cases[i]);
  verify(cases[i],f)
 }
}
module.exports={verify};
