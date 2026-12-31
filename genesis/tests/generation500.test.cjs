'use strict';
const {test,assert}=require('./harness.cjs');
const R=require('../ui/united.js'),F=R.forge,P=require('../ui/ego-portable.js'),{bundle}=require('../lab/portable.cjs');
const vm=require('node:vm');
let start;
function picture(){
 if(!start){
  const w=R.start(52121,{noKit:true});for(let i=0;i<58*120;i++)R.step(w);
  R.validateImport(w);start=JSON.stringify(w)
 }
 return start
}
test('500 · no starter project. Adding one chair changes the installed program. Same stream and different learned weights also change it',()=>{
 const raw=picture(),a=P.experiment(raw,'chair'),b=P.experiment(raw,'memory');
 assert.equal(JSON.parse(raw).ego.forge.proto,null);
 assert.equal(a.number,2050);assert.equal(a.carrier,'U12');
 assert(a.changed&&b.changed);assert.deepEqual(a.left,b.left);
 assert.deepEqual([a.left.people,a.left.miss,a.right.people,a.right.miss],[38,0,40,1]);
 assert.equal(a.left.steps,3);assert.notDeepEqual(a.left.code,a.right.code);
 assert.notDeepEqual(b.left.code,b.right.code);assert.equal(b.right.steps,3);
 assert.deepEqual([b.left.moved,b.right.moved],[146,142]);
 assert.equal(raw,picture())
});
test('500 · build the next independent HTML and run its emitted code against the interpreter',()=>{
 const w=JSON.parse(picture()),f=w.ego.forge;
 const first=JSON.stringify(f.code);
 const context=vm.createContext({});
 const make=()=>{
  const html=bundle(w);
  const scripts=Array.from(html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi));
  assert.equal(scripts.length,4);assert.deepEqual(JSON.parse(scripts[1][2]),w);
  assert.equal(scripts[2][2],P.compile(f.code,F.S));
  vm.runInContext(scripts[0][2],context);vm.runInContext(scripts[2][2],context);
  const live=context.GenesisUnited.forge.Born,actions=[];
  live.cycle((...row)=>actions.push(row));
  assert.deepEqual(actions,f.code.map((r,i)=>[i,...r.slice(0,5)]));
  return html
 };
 const one=make();
 for(let i=0;i<1200;i++)R.step(w);
 assert.notEqual(first,JSON.stringify(f.code));assert.equal(f.stats.compiled,0);
 assert.equal(F.S.label(f.code),'Жёлоб двух потоков');
 assert.notEqual(make(),one);
 const raw=JSON.stringify(w),sim=vm.runInContext('JSON.parse('+JSON.stringify(raw)+')',context);
 for(let i=0;i<1200;i++){R.step(w);context.GenesisUnited.step(sim)}
 R.validateImport(w);context.GenesisUnited.validateImport(sim);
 const result=JSON.parse(JSON.stringify(sim));
 assert(result.ego.forge.stats.compiled>0);
 result.ego.forge.stats.compiled=f.stats.compiled;assert.deepEqual(result,w)
});
test('500 · HTML keeps saved text inert. Only valid numeric instructions become JavaScript',()=>{
 const w=JSON.parse(picture());
 const text='</script><script>neverRun()</script>';
 w.events[0].text=text;
 const html=bundle(w);assert(!html.includes(text));
 assert.equal(JSON.parse(Array.from(html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi))[1][2]).events[0].text,text);
 w.ego.forge.code[0][5]=text;
 assert.throws(()=>bundle(w));
 assert.throws(()=>P.compile(w.ego.forge.code,F.S))
});
