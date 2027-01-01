'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const B=require('../ui/ego-experience.js');
require('../ui/ego-research.js');
const Q=globalThis.EgoResearch,R=require('../ui/united.js');
function started(){
 const w=R.start700(81);
 R.validateImport(w);
 assert.equal(w.ego.experience,undefined);
 const b=B.ensure(w.ego);
 for(let t=0;t<3500&&b.actual<2;t++)R.step(w,true);
 assert.ok(b.actual>=2);assert.ok(Q.question(w));R.validateImport(w);
 return w
}
function advance(w,ticks){
 for(let i=0;i<ticks;i++){
  R.step(w,true);
  const q=Q.question(w);
  if(q)Q.resolve(w,q,null,R.ego.measure,'offline')
 }
 R.validateImport(w);
 return w
}
test('past tool outcomes train the live world, persist, and reproduce after a reload',()=>{
 const w=advance(started(),9000),b=w.ego.experience;
 assert.ok(b.actual>6&&b.changes>0&&b.sim>0&&b.updates>b.actual);
 assert.notDeepEqual(b.weights,B.fresh().weights);
 assert.ok(b.tests.every(t=>!t.live&&t.mode==='offline'));
 assert.equal(b.rows.length,96);
 const v=JSON.parse(JSON.stringify(w));
 assert.deepEqual(advance(w,300).ego.experience,advance(v,300).ego.experience);
 for(const edit of [b=>b.weights[0]=Infinity,b=>b.weights.pop(),b=>b.rows[0].x[7]=.5,b=>b.knowledge[0].n++,b=>b.tests[0].live=true]){
  const bad=structuredClone(w);edit(bad.ego.experience);assert.throws(()=>R.validateImport(bad))
 }
});
test('only restricted terms become queries and only measured outcomes become labels',()=>{
 const w=started(),b=w.ego.experience,q=Q.question(w);
 const url=new URL(Q.urlFor(q));
 assert.equal(url.origin,'https://ru.wikipedia.org');assert.equal(url.searchParams.get('gsrsearch'),q.query);
 assert.throws(()=>Q.urlFor({...q,query:'private save'}));
 const poison={title:'<img onerror=1>',extract:'Сосуд для воды из глины, плетёная корзина из лозы.'};
 assert.equal(Q.pick(b,q,[poison]),null);
 const old=JSON.stringify([w.homes,w.people,w.loose]),weights=b.weights.slice();
 const t=Q.resolve(w,q,[{title:'Тест',extract:'Изделие из дерева, сосуд для воды или корзина.'}],R.ego.measure,'online');
 assert.ok(t.live&&t.mat===3&&t.n===12);assert.equal(b.sim,24);
 assert.equal(JSON.stringify([w.homes,w.people,w.loose]),old);assert.notDeepEqual(weights,b.weights);
 assert.equal(Q.question(w),null);R.validateImport(w);
 const w2=started(),fallback=Q.resolve(w2,Q.question(w2),[poison],R.ego.measure,'online');
 assert.ok(!fallback.live&&fallback.mode==='empty');R.validateImport(w2)
});
test('search bridge takes only indices, drops stale callbacks and respects the per-device switch',()=>{
 const calls=[],data=new Map();
 function open(child=false){
  const ctx={EgoExperience:B,EgoResearch:Q,GenesisUnited:R,World800:child,document:{hidden:false},
   atob,TextDecoder,setTimeout,clearTimeout,localStorage:{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)},
   GenesisAI:{materialSearch(...a){calls.push(a);return true},cancelMaterialSearch(){}}};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../ui/ego-field.js'),'utf8'),ctx);
  return ctx.EgoField
 }
 const w=started(),f=open(),b=w.ego.experience;
 open(true).pulse(w);assert.equal(calls.length,0);
 f.pulse(w);f.pulse(w);assert.equal(calls.length,1);
 const [id]=calls[0];assert.ok(calls[0].length===4&&calls[0].every(Number.isInteger));
 const payload=Buffer.from(JSON.stringify({query:{pages:[{title:'Кора',extract:'Сосуд для воды из бересты или плетёная корзина.'}]}})).toString('base64');
 f.receive(id+1,payload);f.pulse(w);assert.equal(b.sim,0);
 f.receive(id,payload);f.pulse(w);
 assert.equal(b.sim,24);assert.ok(b.tests[0].live);R.validateImport(w);
 f.pulse(started());assert.equal(calls.length,1);
 data.clear();const second=open(),w2=started();second.pulse(w2);
 second.toggle();assert.equal(open().enabled,false);
 second.receive(calls[1][0],payload);second.pulse(w2);
 assert.equal(w2.ego.experience.tests[0].mode,'disabled');assert.equal(calls.length,2)
});
