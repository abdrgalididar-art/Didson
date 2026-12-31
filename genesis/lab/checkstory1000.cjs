// Contract checks for a trusted, locally generated story. No network or browser needed.
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {load}=require('../tests/harness.cjs');
function verify(file){
 const root=fs.readFileSync(file,'utf8');
 const scripts=html=>[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
 const code=scripts(root);assert.equal(code.length,1);
 const elements={},blobs=[],messages=[],handlers={};
 const element=()=>({style:{},children:[],append(v){this.children.push(v)},setAttribute(k,v){this[k]=v},focus(){},remove(){},
  contentWindow:{postMessage:v=>messages.push(v)}});
 const document={createElement:element,querySelector:id=>elements[id]??=element(),getElementById:id=>elements[id]??=element()};
 const scope=vm.createContext({document,Blob:class{constructor([raw]){blobs.push(raw)}},URL:{createObjectURL(){return 'blob:demo'},revokeObjectURL(){}},
  confirm:()=>true,addEventListener:(k,f)=>handlers[k]=f,setTimeout(){},clearTimeout(){}});
 vm.runInContext(code[0],scope);
 assert.equal(elements.nav.children.length,5);
 const controls=elements.nav.children;
 const source=fs.readFileSync(require('node:path').join(__dirname,'../ui/ego-foundry.js'),'utf8');
 function start(store=new Map()){
  const {run}=load(store,...Array(26).fill(true),{start:'origin',seed:81,isolated:true});
  run('document.documentElement.dataset.browser="1000";'+source);
  return run
 }
 for(const i of [4,0,1,2,3]){
  controls[i].onclick();
  const raw=blobs.at(-1),archive=JSON.parse(raw),w=archive.world.united;
  assert.equal(archive.format,'genesis-journey-1000');
  assert.equal(elements.student.textContent,['U2','U1','U15','U41','U47'][i]);
  assert.equal(elements.people.textContent,w.people.length);
  assert.equal(elements.proofs.textContent,w.school1000.proofs);
  assert.equal(elements.file.download,'Genesis1000-81-day'+(w.day+1)+'.json');
  elements.go.onclick();
  const frame=elements.play.children.at(-1),blocks=scripts(frame.srcdoc);
  assert.equal(blocks.length,96);
  for(const part of blocks)new vm.Script(part);
  assert(!frame.srcdoc.includes('DAY_RECORD'));
  assert(!frame.srcdoc.includes('localStorage'));
  assert(!frame.sandbox.includes('allow-same-origin'));
  const data=JSON.parse(blocks.at(-1).match(/window\.importWorld\((.*)\)\)\{/)[1]);
  assert.equal(data,raw);
  const store=new Map(),game=start(store);
  assert(game('importWorld('+JSON.stringify(data)+')'));
  assert.equal(game('exportJourney()')===raw,true);
  const next=start(store);
  assert.equal(next('exportJourney()')===raw,true);
  const step='for(let j=0;j<1200;j++)GenesisUnited.step(s.united);s.tick=s.united.tick;GenesisUnited.validateImport(s.united);exportJourney()';
  const after=game(step);
  assert.equal(after===next(step),true);
  assert.equal(JSON.parse(after).world.tick,w.tick+1200);
  handlers.message({source:frame.contentWindow,data:'story-ready'});
  assert(elements.loading.hidden);
  elements.back.onclick();assert.equal(messages.at(-1),'hold');
  elements.go.onclick();assert.equal(messages.at(-1),'resume');
  elements.back.onclick();
  console.log('PASS',elements.day.textContent,w.tick,'->',w.tick+1200,archive.developer.plan.edition,w.school1000.proofs)
 }
}
if(require.main===module)verify(process.argv[2]);
module.exports={verify};
