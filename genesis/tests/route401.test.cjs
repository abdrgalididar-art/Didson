const {test,assert,load}=require('./harness.cjs');
const R=require('../ui/united.js'),E=R.ego,A=E.Route;
const dev=require('../lab/sensor.cjs'),source=require('./fixtures/united400.json');
const native=m=>load(m,...Array(26).fill(true),{start:'origin',seed:6}).run;
const dup=x=>JSON.parse(JSON.stringify(x)),to=(w,t)=>{while(w.tick<t)R.step(w);R.validateImport(w);return w};
let cache;const mature=()=>dup(cache??=to(R.start(6),15630));
test('401 · real chair experiment from APK 400.0 can finish without a retrospective prediction',()=>{
 const original=JSON.stringify(source.world),m=new Map([['genesis01',original]]),f=native(m);
 const newGame=f('exportWorld()'),w=JSON.parse(newGame).world.united;
 assert.equal(m.get('genesis.before401'),original);assert.equal(w.v,500);
 const before=dup(w);delete before.ego.route;delete before.ego.forge;before.v=400;assert.deepEqual(before,source.world.united);
 to(w,1109);const d=w.ego.diary[0];assert.equal(d.key,'chair.rope.2.0');assert.equal(d.got,9);assert.equal(d.plain,3);
 assert.equal(d.route,undefined);assert.equal(w.ego.route.n,0);
 assert.equal(f('runUnitedSpan(10)'),10);
 const a=f('exportWorld()');assert.notEqual(a,newGame);
 assert(f('restore400()'));assert(f('exportWorld()')===newGame);
 assert(f('openPrevious()'));assert(f('exportWorld()')===a);
 assert.equal(m.get('genesis.before401'),original)
});
test('401 · outbound claims are observations, not items. Reordering a priority does not issue resources',()=>{
 const w=R.start(3),h=w.homes[0];
 h.wild[1]=8;const storage=JSON.stringify(h.bin),seq=w.issued;
 const peers=[{work:{kind:'egoTest',k:0,capacity:6,returning:true,got:5}}],v=[5,6,8];
 const primary=A.coordinate(w,peers,h,v,k=>v[k],0);
 assert.equal(primary,1);assert.equal(v[0],10);
 assert.equal(w.issued,seq);assert.equal(JSON.stringify(h.bin),storage);
 peers[0].work.got=0;assert.equal(A.coordinate(w,peers,h,[5,6],k=>k,0),0);
 assert.equal(w.ego.route.signals,1);assert.equal(w.ego.route.rerouted,1)
});
test('401 · outcome is private until return. Empty trips update the choice network',()=>{
 const w=R.start(6),r=w.ego.route;
 let seen=false;
 for(let i=0;i<14400&&!seen;i++){
  const prior=r.trained,weights=r.weights.slice(),empty=r.empty;
  R.step(w);
  if(r.empty>empty){
   const d=w.ego.diary.slice(0,r.trained-prior).find(x=>x.got===0);
   assert(d&&d.route&&d.plain===0);assert(prior<r.trained);assert.notDeepEqual(weights,r.weights);seen=true
  }
 }
 assert(seen);R.validateImport(w);assert.equal(r.trained,w.ego.stats.tried);
 assert.equal(r.n,r.trained);assert.equal(r.wins,w.ego.stats.won)
});
test('401 · choice has a measured alternative and both errors use the prediction made at departure',()=>{
 const w=mature(),r=w.ego.route,a=r.last;
 assert(r.n>100&&r.signals>0&&r.rerouted>0&&a&&r.changes>0);
 assert(a.p>a.other&&a.key!==a.alt);assert(r.goodChanges<=r.changes);
 const b=R.start(4),m=b.ego.route;
 let n=0,s=0,base=0;
 for(let i=1;i<=3000;i++){
  R.step(b);const done=m.n-n;
  for(const d of b.ego.diary.slice(0,done).reverse()){
   s=Math.round((s+(d.route.p-(+d.ok))**2)*1e6)/1e6;
   base=Math.round((base+(d.route.prior-(+d.ok))**2)*1e6)/1e6;
  }
  n=m.n
 }
 assert(n>0);assert.equal(s,m.loss);assert.equal(base,m.meanLoss)
});
test('401 · identical clones, fixed rules, same fork after JSON round trip, no writes to the live game',()=>{
 const w=mature(),raw=JSON.stringify(w),a=E.compareRoutes(w),b=E.compareRoutes(JSON.parse(raw));
 assert.deepEqual(a,b);assert.equal(JSON.stringify(w),raw);
 assert.equal(a.rows.length,3);
 for(const r of a.rows)assert(r.tried>=r.won+r.empty&&r.food+r.water>=r.extra&&r.people>0);
 const live=dup(w);live.ego.auto=false;const before=E.delta(live);
 to(live,w.tick+1200);
 const [tried,won,extra,miss]=E.progress(before,live),row=a.rows[2];
 assert.deepEqual([row.tried,row.won,row.extra,row.miss],[tried,won,extra,miss])
});
test('401 · immutable sensor dimensions, bounded weights, counters, trace probabilities and saved alternatives',()=>{
 const w=mature();
 for(const alter of [r=>r.net.hidden[0].pop(),r=>r.net.head[0]=Infinity,r=>r.weights[1]=9,r=>r.trained=r.n+1,
  r=>r.rerouted=r.signals+1,r=>r.empty=r.n,r=>r.last.alt='<script>',r=>r.meanLoss=-1]){
  const b=dup(w);alter(b.ego.route);assert.throws(()=>R.validateImport(b))
 }
 const b=dup(w);b.ego.diary[0].route.p=-.01;assert.throws(()=>R.validateImport(b));
 const c=dup(source.world.united);c.ego.route={};assert.throws(()=>R.upgrade(c))
});
test('401 · generated projection is deterministic. Imported strings cannot be emitted as JS',()=>{
 const rows=Array.from({length:100},(_,i)=>({x:[i/100,...Array(14).fill(.5)],y:+(i>=50)}));
 const model=dev.train(rows,4,8,4);
 assert.deepEqual(model,dev.train(rows,4,8,4));assert(dev.score(model,rows).balanced>.88);
 assert(dev.emit({...model,generation:1}).includes('GenesisSensor'));
 model.hidden[0][2]='console.log()';assert.throws(()=>dev.emit({...model,generation:1}));
 const w=mature(),q=dup(w);w.ego.route.net.hidden[0][0]=0;
 assert.deepEqual(q.ego.route.net,A.sensor)
});
test('401 · controlled seeds neither invoke a model nor change classic trajectories through observation',()=>{
 const a=to(R.start(21,{classic400:true}),6300);
 const b=to(R.start(21,{freezeRoute:true,coordinate:false}),6300);
 assert.deepEqual(a.people.map(p=>[p.id,p.home,p.age]),b.people.map(p=>[p.id,p.home,p.age]));
 assert.deepEqual(a.totals,b.totals);assert.deepEqual(a.ego.stats,b.ego.stats);assert.equal(a.totals.gifts,0);
 assert.equal(b.ego.route.trained,0);assert.equal(b.ego.stats.accepts,0)
});
