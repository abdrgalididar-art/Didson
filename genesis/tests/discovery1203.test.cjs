'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const D=require('../ui/ego-discovery.js'),R=require('../ui/united.js'),B=require('../ui/ego-experience.js'),P=require('../ui/ego-purpose.js');
require('../ui/ego-research.js');
const Q=globalThis.EgoResearch;
function start(seed=81){
 const w=R.start700(seed);B.ensure(w.ego);P.enable(w);D.enable(w);return w
}
function advance(w,n=1){
 for(let i=0;i<n;i++){
  if(w.tick%8===0){const q=Q.question(w);if(q)Q.resolve(w,q,null,R.ego.measure,'disabled')}
  R.step(w)
 }
 return w
}
function until(w,predicate,n=3000){
 for(let i=0;i<n&&!predicate(w);i++)advance(w);
 assert.ok(predicate(w));R.validateImport(w);return w
}
test('a legacy save stays unmodified when learning is disabled',()=>{
 const w=R.start700(81);w.ego.learn=false;
 const raw=JSON.stringify(w);assert.equal(D.enable(w),undefined);
 assert.equal(JSON.stringify(w),raw);R.validateImport(w)
});
test('destinations, measures and targets depend on observations and disappear without evidence',()=>{
 const w=start(),h=w.homes[0],b=w.ego.discovery;
 assert.equal(D.choose(w,b),null);
 const keep=h.bin[2].length;
 for(const bin of h.bin)while(bin.length<4)bin.push({...bin[0],n:++w.issued});
 w.day=6;
 const candidate=(e,observations)=>{
  b.tracks=[{i:0,e,days:observations,last:5,after:0,loss:0}];
  return D.choose(w,b)
 };
 assert.equal(candidate(1,[[5,8,95,0,0,0,0]]),null);
 const first=candidate(1,[[3,2,24,0,0,0,0],[5,2,24,0,0,0,0]]);
 assert.equal(first.k,0);assert.equal(first.e,1);
 const second=candidate(2,[[3,7,84,746,0,0,7],[4,7,84,746,0,0,7],[5,7,84,746,0,0,7]]);
 assert.equal(second.e,2);assert.equal(second.k,1);assert.ok(second.also);assert.ok(second.target>first.target);
 const late=candidate(3,[[4,1,10,20,1,0,1],[5,2,22,20,2,0,2]]);
 assert.equal(late.k,2);
 const signal=candidate(3,[[4,3,21,0,0,2,0],[5,3,20,0,0,2,0]]);
 assert.equal(signal.k,3);
 h.bin[2].forEach(x=>x.special='book');assert.equal(D.choose(w,b),null);
 assert.ok(keep>0)
});
test('numbered parts and in-flight time savings survive a reload and cannot be duplicated',()=>{
 const w=until(start(),w=>w.people.some(a=>a.work?.kind==='way'));
 const job=w.people.find(a=>a.work?.kind==='way').work;
 const u=job.load[0];assert.equal(u.k,2);assert.equal(job.load.length,1);
 assert.ok(!w.homes[job.origin].bin[2].includes(u));
 const other=JSON.parse(JSON.stringify(w));R.validateImport(other);
 advance(w,185);advance(other,185);assert.deepEqual(w.ego.discovery,other.ego.discovery);
 assert.ok(w.ego.discovery.roads.some(v=>v.unit.n===u.n));
 until(w,w=>w.people.some(a=>a.work?.paving));
 const v=JSON.parse(JSON.stringify(w));R.validateImport(v);
 const bad=structuredClone(v);bad.people.find(a=>a.work?.paving).work.paving.cut=5000;
 assert.throws(()=>R.validateImport(bad));
 advance(w,125);advance(v,125);assert.deepEqual(w.ego.discovery,v.ego.discovery);
 const broken=structuredClone(w);broken.homes[0].bin[2].push(broken.ego.discovery.roads[0].unit);
 assert.throws(()=>R.validateImport(broken))
});
test('trial work is removed and material returns when a secondary goal is missed',()=>{
 const w=until(start(),w=>w.ego.discovery.roads.length);
 const b=w.ego.discovery,v=b.roads[0],h=w.homes[v.p.i];
 v.p.k=0;v.p.also=[1,20];v.gain[0]=v.p.target;v.uses=4;v.gain[1]=19;
 const id=v.unit.n;
 w.day=v.born+6;D.daily(w,()=>{});
 assert.equal(b.removed,1);assert.equal(b.kept,0);assert.ok(h.bin[2].some(u=>u.n===id));assert.equal(b.memory.flat().reduce((s,x)=>s+x,0),1)
});
test('prediction is scored on later traffic, including roads never built',()=>{
 const w=start(),b=w.ego.discovery,initial=b.weights.slice();
 const pending=until(w,w=>w.ego.discovery.tracks.some(t=>t.check));
 const day=pending.day;
 assert.equal(b.seen,0);advance(w,5*120);assert.equal(b.seen,0);
 advance(w,120);assert.equal(w.day,day+6);assert.ok(b.seen>0);
 assert.notDeepEqual(initial,b.weights);assert.ok(!D.trust(b).ok);
 const count=b.seen;w.ego.learn=false;advance(w,120);assert.equal(count,b.seen);
 w.ego.learn=true;advance(w,3600);R.validateImport(w);
 assert.ok(b.seen>b.built&&b.gain[0]>0&&b.uses>0);
 for(const edit of [q=>q.weights[0]=8,q=>q.memory[0][0]++,q=>q.tracks[0].e=200,q=>q.err[0][1]=-1,q=>q.log[0].k=999]){
  const bad=structuredClone(w);edit(bad.ego.discovery);assert.throws(()=>R.validateImport(bad))
 }
});
test('the post only turns back a redundant worker and cannot mint stock',()=>{
 const w=start(),h=w.homes[0],a=w.people[0],b=w.ego.discovery;
 const t=h.spots[2],j={kind:'gather',from:{x:h.x,y:h.y},to:{x:t.x,y:t.y},begin:1,end:13,k:2};
 b.roads.push({id:1,p:{i:0,e:3,k:3,mat:0},born:0,last:0,uses:0,gain:[0,0,0,0]});
 w.tick=2;a.x=h.x;a.y=h.y;
 assert.equal(D.begin(w,a,j,()=>{}),false);
 h.wild[2]=0;
 const raw=JSON.stringify(h.bin);
 assert.ok(D.begin(w,a,j,()=>{}));assert.equal(b.gain[3],1);
 assert.equal(JSON.stringify(h.bin),raw)
});
