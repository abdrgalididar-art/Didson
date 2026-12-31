'use strict';
const {test,assert}=require('./harness.cjs'),vm=require('node:vm');
const R=require('../ui/united.js'),Y=require('../ui/ego-shipyard.js'),current=R.ferry.policy;
const copy=structuredClone,base={revision:0,tape:[1]};
test('700 · neural compiler writes two languages and preserves identical behavior',()=>{
 let c=base,n;
 for(let s=700;s<=701;s++){
  const {report:r,net}=Y.evolve(c,Y.profile(),s,n);c=r.next;n=net;
  assert(Y.validNet(n));assert(r.updates>0&&r.changes>0&&r.count===60);assert(r.accepted);
  assert(r.fit.every(k=>!r.hold.includes(k)));
  const output=vm.runInNewContext(Y.source(c)+'\nGenesisDispatch');
  assert.deepEqual(Y.evaluate(c.tape,r.hold,r.profile,24,output.score),r.validation[1]);
  assert(Y.source(c,true).includes('int score(int[] x)'))
 }
 const no=Y.evolve(c,Y.profile(),702,n).report;assert.equal(no.accepted,false);assert(no.validation[1].miss>=no.validation[0].miss);
 if(current.revision===2)assert.deepEqual(c.tape,current.tape)
});
test('700 · rejects unsupported bytecode, malformed weights and source injection',()=>{
 for(const bad of [null,[],[29],[0,1],[0,1,28],[1,24],[-1],[3.1],[0,'test'],Array(68).fill(0)])
  assert.throws(()=>Y.source({revision:1,tape:bad}));
 assert.throws(()=>Y.source({revision:'</script>',tape:[1]}));
 const n=Y.network(5);assert(Y.validNet(n));n.b[0][5]=NaN;assert(!Y.validNet(n))
});
test('700 · a new network writes different code after receiving feedback',()=>{
 const a=Y.evolve(base,Y.profile(),700),b=Y.evolve(base,Y.profile(),700,null,{train:false});
 assert.notDeepEqual(a.net.b,b.net.b);assert.equal(b.report.changes,0);
 assert.deepEqual(a,Y.evolve(base,Y.profile(),700))
});
test('700 · the ferry consumes an actual numbered load and no cargo is duplicated on import',()=>{
 const w=R.start700(6);
 for(let n=0;n<12000&&!w.ferry.ship;n++)R.step(w);
 const q=w.ferry.ship;assert(q);R.validateImport(w);
 const restored=JSON.parse(JSON.stringify(w)),bad=copy(w),u=q.load[0];
 bad.homes[q.a].bin[q.k].push(copy(u));assert.throws(()=>R.validateImport(bad));
 assert(!w.homes[q.a].bin[q.k].some(t=>t.n===u.n));
 while(w.tick<q.end){R.step(w);R.step(restored)}
 assert.deepEqual(restored,w);assert(!w.ferry.ship);
 assert(w.homes[q.b].bin[q.k].some(t=>t.n===u.n));
 assert.equal(w.ferry.log[0].ids[0],u.n);R.validateImport(w);
 const deny=copy(w);deny.ferry.log[0].ids=[98262669];assert.throws(()=>R.validateImport(deny))
});
test('700 · old saves opt in explicitly, disabled aid and isolation stay separate',()=>{
 const legacy=R.start600(33),snapshot=copy(legacy);R.upgrade(legacy);assert.deepEqual(legacy,snapshot);
 R.ferry.enable(legacy);assert.equal(legacy.ferry.start,0);
 for(const flags of [{aid:false},{isolated:true}]){
  const w=R.start700(3,flags);for(let i=0;i<4800;i++)R.step(w);
  R.validateImport(w);assert.equal(w.ferry.trips,0)
 }
});
test('700 · higher costs or regressions do not reach the compiler gate',()=>{
 const a={cost:210,miss:2,need:100},b={...a,cost:115,miss:1};
 assert(Y.gate(a,b,a,b));for(const v of [{cost:220},{miss:2},{need:89}])assert(!Y.gate(a,b,a,{...b,...v}))
});
