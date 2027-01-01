'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const P=require('../ui/ego-purpose.js'),B=require('../ui/ego-experience.js'),R=require('../ui/united.js');
require('../ui/ego-research.js');const Q=globalThis.EgoResearch;
function fresh(seed=81){
 const w=R.start700(seed);B.ensure(w.ego);P.enable(w);return w
}
function advance(w,steps){
 for(let i=0;i<steps;i++){
  if(w.tick%8===0){const q=Q.question(w);if(q)Q.resolve(w,q,null,R.ego.measure,'offline')}
  R.step(w);
 }
 R.validateImport(w);
 return w
}
test('prior saves retain their layout until the live policy is enabled, including in disabled worlds',()=>{
 const w=R.start700(81);
 assert.equal(w.ego.purpose,undefined);R.validateImport(w);
 const no=structuredClone(w);no.ego.learn=false;P.enable(no);assert.equal(no.ego.purpose,undefined);
 const prior=JSON.stringify(w);
 P.enable(w);assert.ok(w.ego.purpose);delete w.ego.purpose;assert.equal(JSON.stringify(w),prior)
});
test('the same materials lead to different research goals when needs are reversed',()=>{
 const w=fresh(),h=w.homes[0],b=w.ego.purpose;
 const forecast=(k)=>{
  const gap=[0,0,0,0,0],urg=gap.slice();gap[k]=3;urg[k]=1;
  b.sites[0].days=[{gap,urg,supply:[6,6,6,0,0]}];
  return P.propose(w,b)
 };
 const f=forecast(0),v=forecast(1);
 assert.equal(f.d[0],0);assert.equal(v.d[0],1);assert.ok(v.count>1);
 assert.ok(f.d[0]!==f.d[1]&&v.d[0]!==v.d[1]);
 h.bin[2].forEach(x=>x.special='book');assert.equal(forecast(0),null)
});
test('a resident carries two numbered pieces, reloads mid-walk, and keeps useful work',()=>{
 const w=fresh();
 for(let i=0;i<1600&&!w.people.find(a=>a.work?.kind==='prototype');i++)advance(w,1);
 const j=w.people.find(a=>a.work?.kind==='prototype').work;
 assert.equal(j.load.length,2);
 const ids=j.load.map(x=>x.n);assert.equal(new Set(ids).size,2);
 const v=JSON.parse(JSON.stringify(w));R.validateImport(v);
 advance(w,45);advance(v,45);
 const z=w.ego.purpose.sites[0].active;
 assert.deepEqual(z.parts.map(x=>x.n),ids);
 assert.deepEqual(w.ego.purpose,v.ego.purpose);
 const bad=structuredClone(w);bad.ego.purpose.sites[0].active.parts[0].n=ids[1];
 assert.throws(()=>R.validateImport(bad));
 const initial=w.ego.purpose.weights.slice();advance(w,1200);
 assert.ok(w.ego.purpose.kept>0);assert.notDeepEqual(w.ego.purpose.weights,initial)
});
test('feedback changes selection and updates the catalogue across villages without a scripted order',()=>{
 const w=advance(fresh(3),12000),b=w.ego.purpose;
 assert.ok(b.built>1&&b.kept>0&&b.copied>0&&b.changed>0&&b.steps>0);
 assert.ok(b.archive.length<=12&&b.log.length<=18&&b.replay.length<=36);
 assert.ok(b.seen.filter(Boolean).length>=3&&b.output.filter(Boolean).length>=3);
 for(const edit of [p=>p.weights[2]=NaN,p=>p.replay[0].x[1]=-5,p=>p.archive[0].d[3]=7,p=>p.log[0].event=9,p=>p.sites[0].days.push(null),p=>p.refs[0].source='<b>']){
  const v=structuredClone(w);edit(v.ego.purpose);assert.throws(()=>R.validateImport(v))
 }
 const frozen=JSON.stringify(w),fork=JSON.parse(frozen);advance(fork,120);assert.equal(JSON.stringify(w),frozen)
});
test('abandonment recovers two physical pieces and trains on a failure',()=>{
 const w=fresh(),b=w.ego.purpose,h=w.homes[0],site=b.sites[0];
 for(let t=0;t<1000&&!site.active;t++)advance(w,1);
 const v=site.active;assert.ok(v&&!v.rounds);
 const ids=v.parts.map(t=>t.n);
 for(let n=0;n<4;n++){
  w.day++;h.wild=[0,0,0];v.ready=w.day;
  P.serve(w,h,w.people,()=>{throw Error('invented stock')},()=>{},()=>{})
 }
 assert.equal(site.active,null);assert.equal(b.discarded,1);assert.equal(b.kept,0);
 assert.ok(ids.every(id=>h.bin[2].some(x=>x.n===id)));
 assert.equal(b.replay[0].y,0);R.invariant(w)
});
test('five restricted research domains test hints without using the text as training data',()=>{
 const w=advance(fresh(),165),b=w.ego.purpose;
 const weights=b.weights.slice(),raw=JSON.stringify(w.homes);
 for(let k=0;k<5;k++){
  const q={at:0,k,variant:0,query:Q.terms[k][0],project:[k,(k+1)%5,1,3,2],time:20,why:'Проверка'};
  assert.equal(new URL(Q.urlFor(q)).hostname,'ru.wikipedia.org');
  Q.resolve(w,q,null,R.ego.measure,'offline');assert.equal(b.refs[0].k,k);assert.equal(b.refs[0].live,false)
 }
 assert.throws(()=>Q.urlFor({k:3,query:'private text'}));
 assert.deepEqual(b.weights,weights);assert.equal(JSON.stringify(w.homes),raw);R.validateImport(w)
});
test('relatives provision a move from real surplus and return the same goods when a road closes',()=>{
 const w=fresh(7412903);
 let migrant;
 for(let t=0;t<12000&&!migrant;t++){
  if(t%8===0){const q=Q.question(w);if(q)Q.resolve(w,q,null,R.ego.measure,'disabled')}
  R.step(w);
  migrant=w.people.find(a=>a.work?.kind==='move'&&a.work.load?.length===2&&!a.work.returning)
 }
 assert.ok(migrant);
 const {origin,dest,load}=migrant.work,home=w.homes[origin];
 assert.deepEqual(load.map(x=>x.k),[0,1]);
 for(const x of load){
  assert.equal(x.owner,origin);
  assert.ok(!home.bin[x.k].includes(x));
  assert.ok(home.bin[x.k].length>=w.people.filter(a=>a.home===origin).length)
 }
 R.validateImport(w);
 const blocked=JSON.parse(JSON.stringify(w));
 blocked.homes[dest].closed=w.day+5;
 const relative=blocked.people.find(a=>a.id===migrant.id);
 while(relative.work&&blocked.tick<w.tick+450)R.step(blocked);
 assert.equal(relative.home,origin);
 for(const x of load)assert.ok(blocked.homes[origin].bin[x.k].some(y=>y.n===x.n));
 R.validateImport(blocked);
 const deadline=w.tick+200;
 while(migrant.work&&w.tick<deadline)R.step(w);
 assert.equal(migrant.home,dest);
 for(const x of load)assert.ok(w.homes[dest].bin[x.k].some(y=>y.n===x.n&&y.owner===dest));
 R.validateImport(w)
});
