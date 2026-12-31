'use strict';
const {test,load,assert}=require('./harness.cjs');
const R=require('../ui/united.js'),F=R.forge,S=F.S;
const compiler=require('../lab/architect.cjs');
const copy=o=>JSON.parse(JSON.stringify(o));
function go(w,n){
 while(n-->0)R.step(w);
 R.validateImport(w);return w
}
const matches=prog=>prog.some(row=>row[0]===2);
let cached;
function living(){
 if(!cached){
  const w=R.start(51005),f=w.ego.forge;
  for(let i=0;i<18000&&(!f.stats.built||!f.stats.moved||!f.installed.some(r=>!r.kit));i++)R.step(w);
  R.validateImport(w);cached=w
 }
 return copy(cached)
}
test('402–410 · the generated JS executes just the selected actions and widgets',()=>{
 compiler.verify(F.Born);
 assert.equal(S.params,527);
 assert.equal(F.Born.generation>=1,true);
 const {net,code,generation}=F.Born;
 assert(require('node:fs').readFileSync(require.resolve('../ui/ego-born.js'),'utf8')===compiler.emit(generation,net,code));
 assert.throws(()=>compiler.emit(5,net,[[3,0,1,1,0,0],[0,0,0,0,1,'eval()']]));
 assert(!S.valid([[0,0,0,0,0,0],[2,1,1,1,1,1]]));
 const a=S.start(1),b=copy(a);
 for(let i=0;i<100;i++){
  const p=S.sample(a,Array(12).fill(.2)),q=S.sample(b,Array(12).fill(.2));
  assert.deepEqual(p.code,q.code);assert(S.valid(p.code))
 }
});
test('411–420 · gradients update both layers and affect decoding with an identical random stream',()=>{
 const a=S.start(4),x=S.state(R.start(7)),{tape}=S.sample(a,x);
 const b=copy(a);
 for(let i=0;i<16;i++)S.teach(b,tape,1);
 assert.notDeepEqual(a.a,b.a);assert.notDeepEqual(a.b,b.b);
 assert.equal(b.seed,a.seed);assert(S.check(b));assert.notDeepEqual(S.sample(a,x).code,S.sample(b,x).code)
});
test('421–430 · old JSON keeps prior learning, active work and an independent restore point',()=>{
 const old=JSON.stringify(require('./fixtures/united401.json').world),m=new Map([['genesis01',old]]);
 const game=()=>load(m,...Array(26).fill(true),{start:'origin',seed:6}).run;
 const f=game();const now=f('exportWorld()'),w=JSON.parse(now).world;
 assert.equal(m.get('genesis.before500'),old);assert.equal(w.united.v,500);
 assert(w.united.ego.forge);delete w.united.ego.forge;w.united.v=401;assert.deepEqual(w,JSON.parse(old));
 assert.equal(f('runUnitedSpan(10)'),10);const more=f('exportWorld()');
 const d=game();assert.equal(d('exportWorld()'),more);assert(d('restore401()'));assert.equal(d('exportWorld()'),now);
 assert(d('openPrevious()'));assert.equal(d('exportWorld()'),more);assert.equal(m.get('genesis.before500'),old)
});
test('431–440 · a resident uses a real part, and cargo stays unique after dispatch and restoration',()=>{
 const w=R.start(24),f=w.ego.forge;
 let seen=null;
 for(let i=0;i<18000&&!seen;i++){
  R.step(w);seen=w.people.find(a=>a.work?.kind==='assemble500')
 }
 assert(seen);const raw=copy(w),j=seen.work,n=j.load[0].n,index=seen.home;
 assert(!w.homes[index].bin[2].some(o=>o.n===n));R.validateImport(w);
 go(w,j.end-w.tick);go(raw,j.end-raw.tick);assert.deepEqual(w,raw);
 assert.equal(f.sites[index].part.n,n);assert.equal(f.sites[index].by,seen.id);
 go(w,2500);assert(f.stats.moved>0);assert(w.totals.gifts===0);
 assert(f.sites.every(z=>z.stock.length<=F.capacity(z)))
});
test('441–450 · same initial stores, conservation of goods through deposits and releases',()=>{
 const w=living(),f=w.ego.forge,h=w.homes.find(h=>f.sites[h.i].part),z=f.sites[h.i];
 const system=()=>h.bin[0].length+h.bin[1].length+h.wild[0]+h.wild[1]+z.stock.length;
 const n=system(),pre=w.issued,old=f.stats.taken;
 F.pulse(w,h,8);assert.equal(system(),n);assert.equal(w.issued-pre,f.stats.taken-old);
 R.validateImport(w);assert(z.log.every(e=>e.numbers.length===new Set(e.numbers).size))
});
test('451–460 · automatic local synthesis and independent rollback without undoing the world',()=>{
 const w=living(),f=w.ego.forge;
 assert(f.history.length&&f.canUndo&&f.stats.steps&&f.installed.some(r=>!r.kit));
 assert(f.installed.every(r=>r.days===10&&F.better(r.a,r.b)));
 assert.equal(f.stats.rejected+f.stats.accepted,f.stats.drafts);
 const raw=JSON.stringify(w),prior=copy(f.prior),inventory=JSON.stringify(f.sites.map(z=>[z.stock,z.part]));
 const t=F.trial(w);assert.equal(t.days,10);assert.deepEqual(t,F.trial(copy(w)));assert.equal(JSON.stringify(w),raw);
 const tick=w.tick;assert(F.undo(w));assert(!F.undo(w));assert.equal(w.tick,tick);
 assert.deepEqual(f.code,prior);assert.equal(inventory,JSON.stringify(f.sites.map(z=>[z.stock,z.part])));
 const epoch=f.epoch;go(w,4000);assert.equal(epoch,f.epoch);assert(!f.auto)
});
test('461–470 · no selected program can excuse more starvation or fewer inhabitants in its trial',()=>{
 const a={dead:0,miss:0,people:5,stress:25,discover:4,won:2,moved:1,buffer:0};
 const best={...a,stress:1};assert(F.better(a,best));
 for(const x of [{miss:1},{dead:1},{people:4},{discover:2},{moved:0}]){
  assert(!F.better(a,{...best,...x}))
 }
});
test('471–480 · stress held equal. A dissenting group challenges its chief in a drought',()=>{
 const w=go(R.start(6,{isolated:true}),45*120-1);
 const h=w.homes[0],a=w.people.find(b=>b.id===h.chief);
 assert(a);const other=w.people.find(b=>b.id!==a.id&&b.age+1<b.life);assert(other);
 for(const p of w.people)p.custom=a.custom;
 const split=copy(w);split.people.find(p=>p.id===other.id).custom=(a.custom+1)%3;
 const pre=w.totals.conflicts;
 go(w,1);go(split,1);assert.equal(w.totals.conflicts,pre);assert.equal(split.totals.conflicts,pre+1);
 assert.equal(w.storm,split.storm)
});
test('481–490 · reject malformed weights, scripts, material IDs and forged counts',()=>{
 const w=living();
 for(const change of [f=>f.code[0][4]=123,f=>f.code[0][1]='script',f=>f.stats.taken=1e12,
  f=>f.net.a[0][0]=NaN,f=>f.net.b.pop(),f=>f.sites.find(z=>z.part).part.n=0,
  f=>f.installed[0].score=Infinity,f=>f.sites[0].meters.push([4,1,3])]){
   const q=copy(w);change(q.ego.forge);assert.throws(()=>R.validateImport(q))
 }
});
test('491–500 · a world can create its own feature without any shipped starter or language model',()=>{
 const w=go(R.start(51005,{noKit:true}),12000),f=w.ego.forge;
 assert.equal(f.proto,null);assert(f.stats.accepted>0&&f.stats.rejected>0);
 assert(f.stats.built&&f.stats.moved>0);assert(!f.stats.compiled);
 assert.equal(w.totals.gifts,0);assert(!w.ego.stats.accepts);
 assert(f.installed.every(r=>!r.kit));const q=copy(w);
 go(q,480);go(w,480);assert.deepEqual(w,q)
});
