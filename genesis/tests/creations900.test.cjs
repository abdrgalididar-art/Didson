'use strict';
const {test,assert}=require('./harness.cjs'),vm=require('node:vm');
const C=require('../ui/ego-crafts.js'),R=require('../ui/united.js'),G=require('../ui/ego-genome.js');
const r=[0,1,1,1,0,1,2,4],chain=[3,3,1,2,1,0];
const plan=crafts=>({...G.seedPlan(),edition:1,crafts});
const run=(w,p,n)=>G.withPlan(p,()=>{for(let j=0;j<n;j++)R.step(w,true);R.validateImport(w)});
test('900 · candidates depend on the neural weights and prior state without mutating the input snapshot',()=>{
 let different=0;
 for(const seed of [81,1202,800,8805,21,4,98,187]){
  const w=R.start700(seed),s=JSON.stringify(w);
  const a=C.invent(w),b=C.invent(w,[],0,null,false);
  assert.equal(s,JSON.stringify(w));assert.deepEqual(a,C.invent(w));
  assert(C.validNet(a.net));assert.equal(a.net.steps,240);
  assert.equal(a.report.count,96);assert.equal(b.net.steps,0);
  assert(a.choices.every(C.validSet));
  if(C.key(a.choices[0][0])!==C.key(b.choices[0][0]))different++
 }
 assert(different>0)
});
test('900 · composition, dynamic fallback, full material accounting and no recursive pulses',()=>{
 const w=R.start700(60),h=w.homes[0],b=h.bin[2][0];
 b.by='игрок';b.mat=3;
 run(w,plan([r,chain]),120);
 const s=w.crafts900;
 assert.equal(s.total,2);assert.equal(s.linked,1);assert.equal(s.spent,2);
 const e=s.log.find(x=>x.id===C.key(r));
 assert(e.gift&&e.item===b.n&&e.mat===3);
 assert.equal(s.modules[0].sites[0].life,5);
 const values=C.invent(w,[r,chain],2);
 assert(values.choices.every(x=>x.length===3));
 run(w,plan([r,chain]),1200);
 assert.equal(C.invent(w,[r,chain],3,values.net).report.feedback,2);
 assert(w.crafts900.linked<w.crafts900.total)
});
test('900 · generated source and interpreter choose the same actions for all event and failure paths',()=>{
 const list=[r,chain,[1,4,3,1,6,5,2],[2,2,2,3,3,4,1]];
 const ctx=vm.createContext({});vm.runInContext(C.source(list),ctx,{timeout:500});
 function invoke(fn,event,mask){
  const trace=[];
  const cell={charge(n){trace.push(n);return !!(mask&128)},material(n){trace.push(n);return !!(mask&256)},commit(n,k){trace.push([n,k]);return true}};
  const tools=Object.fromEntries('forage collectWater rest repair teach gather treat'.split(' ').map((x,i)=>[x,()=>{trace.push(x);return !!(mask&(1<<i))}]));
  return [fn(event,cell,tools),trace]
 }
 for(let i=0;i<list.length;i++)for(let e=0;e<=2;e++)for(let mask=0;mask<512;mask++){
  assert.deepEqual(invoke(ctx.Devices900[i],e,mask),invoke(C.interpret.bind(null,list[i]),e,mask))
 }
});
test('900 · invalid bytecode, names and input strings cannot enter a source file',()=>{
 for(const v of [[chain],[r,r],[r,chain,r,r,r],[[2,5,1,0,6,2]],[[0,0,1,2,3,3]],[[0,0,1,1,1,'1']],[[1,3.5,1,1,2,3]],[[1,1,2,1,2,7]],null,['foo()'],[[9,8,-1,0,3,4]]]){
  assert(!C.validSet(v));assert(!G.valid(plan(v)));assert.throws(()=>C.source(v))
 }
 assert(G.valid(G.seedPlan()));assert.equal(C.validNet({a:[],b:[],steps:1}),false)
});
test('900 · restore, rollback, elapsed time and invalid inventory after expansion',()=>{
 const w=R.start700(6),p=plan([r,chain]);
 run(w,p,10800);assert.equal(w.homes.length,8);
 const s=structuredClone(w);R.validateImport(s);
 run(w,p,240);run(s,p,240);assert.deepEqual(w,s);
 const count=s.crafts900.total;run(s,null,360);assert.equal(s.crafts900.total,count);
 for(const change of [x=>x.log[0].id='<tag>',x=>x.modules[0].sites[0].ready=Infinity,x=>x.modules[1].uses++,x=>x.modules[0].output[4]=-5,x=>x.log[0].item=Number.MAX_SAFE_INTEGER]){
  const corrupt=structuredClone(w);change(corrupt.crafts900);assert.throws(()=>R.validateImport(corrupt))
 }
});
test('900 · rehearsal rejects a new rule with zero executions, without modifying live data',()=>{
 const w=R.start700(6,{tech:false}),before=JSON.stringify(w);
 const trial=G.rehearsal(R,w,G.seedPlan(),plan([r]),2);
 for(let j=0;j<4;j++)trial.step();
 assert.equal(trial.finish().ok,false);assert.equal(JSON.stringify(w),before)
});
test('900 · six generations keep at most four devices, including at least one independent source',()=>{
 const w=R.start700(43);let p=plan([]),n=null;
 for(let i=0;i<6;i++){
  const prior=p.crafts.map(C.key),next=C.invent(w,p.crafts,i,n);
  p=plan(next.choices[0]);n=next.net;
  assert(C.validSet(p.crafts));assert.equal(p.crafts.length,Math.min(4,i+1));
  assert(!prior.includes(C.key(p.crafts.at(-1))));
  run(w,p,1200);
  assert(w.crafts900.modules.length<=4);assert(w.crafts900.log.length<=32)
 }
});
test('900 · a rejected rehearsal and a productive one teach opposite directions',()=>{
 const w=R.start700(81),n=C.net(240),before={people:4,taught:2,goods:3,miss:0};
 const reject=C.feedback(n,w,r,{ok:false,before,after:before,fired:0});
 assert(reject.end<reject.start);assert.equal(n.steps,6);
 const approve=C.feedback(n,w,r,{ok:true,before,after:{...before,people:5},fired:12});
 assert(approve.end>approve.start);assert.equal(n.steps,12);assert(C.validNet(n))
});
test('900 · imported incomplete events and forged values cannot be replayed',()=>{
 const w=R.start700(42);run(w,plan([r]),360);
 for(const change of [o=>o.modules[0].sites.pop(),o=>o.modules.push(o.modules[0]),o=>o.log[0].target='</script>',o=>o.log[0].home=7,o=>o.linked=1e12]){
  const bad=structuredClone(w);change(bad.crafts900);assert.throws(()=>R.validateImport(bad))
 }
});
