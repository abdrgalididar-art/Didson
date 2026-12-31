'use strict';
const {test,assert,load}=require('./harness.cjs');
const R=require('../ui/united.js'),D=R.city,P=require('../ui/ego-portable.js'),V=require('../ui/ego-village.js');
const path=require('node:path'),fs=require('node:fs'),vm=require('node:vm');
const go=(w,n)=>{for(let i=0;i<n;i++)R.step(w);R.validateImport(w);return w};
const copy=structuredClone;
let trained;
function demo(){return copy(trained??=go(R.start600(18),43*120))}
function build(w){return V.build(w,P.lib.map(k=>fs.readFileSync(path.resolve(__dirname,'../ui',k+'.js'),'utf8')).join('\n;\n'))}
const android=m=>load(m,...Array(26).fill(true),{start:'origin',seed:6}).run;
test('501 · preserve the untouched 500 world and all work through update, 10-day advance, previous and restart',()=>{
 const old=go(R.start(18),1919),raw=JSON.stringify({tick:old.tick,united:old});
 const m=new Map([['genesis01',raw]]),a=android(m);
 assert.equal(m.get('genesis.before600'),raw);
 const updated=a('exportWorld()'),w=JSON.parse(updated).world.united;
 assert(w.ego.forge.city);assert.equal(w.v,600);delete w.ego.forge.city;w.v=500;
 assert.deepEqual(w,old);assert.equal(a('runUnitedSpan(10)'),10);
 const next=a('exportWorld()'),b=android(m);assert.equal(b('exportWorld()'),next);
 assert(b('restore500()'));assert.equal(b('exportWorld()'),updated);
 assert(b('openPrevious()'));assert.equal(b('exportWorld()'),next);
 assert.equal(m.get('genesis.before600'),raw)
});
test('510 · each resident has 88 private trainable parameters. An individual returns from real work before learning',()=>{
 const w=R.start600(8),a=D.get(w).minds.A,first=copy(a.net);
 assert.equal(a.net.a.flat().length+a.net.b.flat().length,88);
 go(w,2400);assert(a.net.steps>0);assert.notDeepEqual(a.net.a,first.a);
 assert.notEqual(a.net,D.get(w).minds.B.net);
 const b=D.get(w).minds.B.net.a[0][0];a.net.a[0][0]=0;
 assert.equal(D.get(w).minds.B.net.a[0][0],b);
 const u=go(R.start600(8,{train:false}),2400);assert.equal(D.get(u).counters.lessons,0);assert.equal(D.get(u).net.steps,0)
});
test('520 · structural properties and the identity of all parts survive real construction. No paper copies',()=>{
 for(const seed of [1,6]){
 const w=R.start600(seed);
 assert(R.gift(w,2,86,100,0,'chair'));assert(R.gift(w,2,89,97,0,'pan'));
 const nums=[w.issued-1,w.issued];let job;
 for(let n=0;n<2400&&!job;n++){R.step(w);job=w.people.find(a=>a.work?.kind==='city600'&&a.work.action===0)?.work}
 assert(job);const parts=job.load.map(x=>x.n);
 R.validateImport(w);const other=copy(w);go(w,job.end-w.tick);go(other,job.end-other.tick);assert.deepEqual(w,other);
 const z=D.get(w).teams[0].site;assert.deepEqual(z.parts.map(x=>x.n),parts);assert.equal(nums.some(n=>parts.includes(n)),seed===1);
 assert.equal(w.totals.gifts,2);
 assert.deepEqual(z.model,D.design(z.parts,z.model.form));assert.notDeepEqual(D.design([{mat:1},{mat:0}],1),D.design([{mat:1},{mat:0,special:'chair'}],1))
 }
});
test('540 · leadership, apprenticeship, physical exchange and closed borders',()=>{
 const w=go(demo(),1200),c=D.get(w);
 assert(c.counters.deals>0&&c.counters.leaders>0&&c.counters.classes>0);
 assert.equal(c.teams.flatMap(z=>z.partners).reduce((a,b)=>a+b),c.counters.deals*2);
 assert(w.people.some(a=>c.minds[a.id].mentor));
 const lone=go(R.start600(8,{isolated:true}),120*45);assert.equal(D.get(lone).counters.deals,0)
});
test('560 · independent 10-day comparisons leave parts, clocks and policy weights untouched',()=>{
 const w=demo(),c=D.get(w),text=JSON.stringify(w);
 const a=D.run(text,c.rules,10),b=D.run(text,c.rules,10);assert.deepEqual(a,b);
 assert(a.hits>0&&a.meals>0);assert.equal(text,JSON.stringify(w));
 assert(c.counters.made>=2&&c.counters.rebuilt>0)
});
test('580 · executed standalone code agrees with the interpreter, including the next autonomous change',()=>{
 const w=demo(),html=build(w),scripts=[...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)];
 assert.equal(scripts.length,4);assert.deepEqual(JSON.parse(scripts[1][2]),w);
 const ctx=vm.createContext({});vm.runInContext(scripts[0][2],ctx);vm.runInContext(scripts[2][2],ctx);
 const model=vm.runInContext('JSON.parse('+JSON.stringify(scripts[1][2])+')',ctx);
 assert.equal(ctx.GenesisCityScript.rows.length,3);
 for(let i=0;i<1200;i++){R.step(w);ctx.GenesisUnited.step(model)}
 assert.equal(JSON.stringify(model),JSON.stringify(w));assert.equal(D.get(w).rules.length,5);
 assert(!build(w).includes('src="https://'));assert.notEqual(build(w),html)
});
test('590 · incoming text cannot enter a program, invalid cargo, invalid weights and false totals fail closed',()=>{
 const w=demo();w.events[0].text='</script><script>bad()</script>';
 assert(!build(w).includes(w.events[0].text));
 for(const mutate of [c=>c.rules[0][3]=100,c=>c.net.a[0][1]=9,c=>c.teams[0].site.model.hp++,c=>c.teams[0].site.parts[0].n=c.teams[0].site.parts[1].n,c=>c.counters.trials++,c=>c.minds.A.net.b.pop(),c=>c.meters.pop()]){
  const b=copy(w);mutate(D.get(b));assert.throws(()=>R.validateImport(b))
 }
 assert.throws(()=>D.codeFor([[0,0,0,1,0,1],[0,1,1,'bad()',1,1]]))
});
test('600 · adoption, observation and automatic rollback in an unassisted world. No restoration of people or stocks',()=>{
 const w=demo(),c=D.get(w),first=copy(c.rules);
 go(w,1200);assert.notDeepEqual(c.rules,first);assert(c.pending);assert.equal(c.edition,2);
 const middle=copy(w),tick=w.tick;
 go(w,1200);assert.equal(c.edition,3);assert.equal(c.history[0].why,'rollback');assert(c.history[1].actual.bad);
 assert.deepEqual(c.rules,first);assert.equal(w.tick,tick+1200);assert(w.issued>middle.issued);assert.equal(w.totals.gifts,0);
 const m=D.get(middle);assert(D.revert(middle));assert.deepEqual(m.rules,first);assert(!m.auto);
 go(middle,1200);assert.equal(m.edition,3)
});
test('560 · drought consumes numbered surplus and imported duplicate water fails',()=>{
 const w=go(R.start600(60202,{isolated:true}),60*120),c=D.get(w),z=c.teams[0];
 assert(z.stored>z.given&&z.given>0&&z.pumped>0&&z.charge<=18);
 assert.equal(z.stored-z.given,z.cache.flat().length);
 const water=z.cache.find(k=>k.length>1);assert(water);water[1]=copy(water[0]);
 assert.throws(()=>R.validateImport(w))
});
test('501 · an old supply program has to beat a new passing proposal in a longer comparison',()=>{
 const w=go(R.start600(60201,{isolated:true}),70*120),c=D.get(w);
 const v=c.supply.find(x=>x.chosen!==-1),t=v.book.find(x=>x.when===v.chosen);
 assert(t.pass);assert(t.long[1]!==null&&t.long[0]>t.long[1]);
 assert.equal(c.counters.picked,1);assert.equal(w.totals.gifts,0)
});
test('600 · pausing new designs leaves the current observation window running',()=>{
 const w=demo(),c=D.get(w);go(w,1200);const tries=c.counters.trials;
 c.auto=false;go(w,2400);assert.equal(c.pending,null);
 assert.equal(c.counters.trials,tries);assert.equal(c.history[0].why,'rollback');
 c.history[1].actual.live.people=-1;assert.throws(()=>R.validateImport(w))
});
