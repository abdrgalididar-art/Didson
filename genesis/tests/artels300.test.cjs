const {test,assert,load}=require('./harness.cjs');
const R=require('../ui/united.js'),old=require('./fixtures/united200.json');
const copy=o=>JSON.parse(JSON.stringify(o)),native=(storage=new Map())=>load(storage,...Array(26).fill(true),{start:'origin',seed:6}).run;
const dump=w=>JSON.stringify({format:'genesis-world-1',world:{tick:w.tick,united:w}});
const find=(w,k)=>w.people.find(a=>a.work?.kind===k);
const seek=(w,p,limit=w.tick+36000)=>{
 while(w.tick<limit&&!p(w))R.step(w);assert(p(w),'event not reached by '+w.tick);R.validateImport(w);return w
};
const to=(w,tick)=>seek(w,w=>w.tick>=tick,tick);
let sample;
function demo(){if(!sample)sample=to(R.start(6,{classic300:true}),28989);return copy(sample)}
test('201–205 · upgrade 200.0 from its real APK. Preserve 8 homes, numbered loads and restore points',()=>{
 const source=JSON.stringify(old.world),earlier=JSON.stringify(require('./fixtures/united120.json').world);
 const files=new Map([['genesis01',source],['genesis.before200',earlier]]);
 const f=native(files),w=JSON.parse(f('exportWorld()')).world.united;
 assert.equal(w.v,600);assert.equal(w.artels.since,26057);assert.equal(w.artels.stats.assemblies,0);
 const {ego,artels,v,...carry}=w;assert.deepEqual({...carry,v:200},old.world.united);
 assert(w.people.some(a=>a.work?.load?.length));
 assert.equal(files.get('genesis.before300'),source);assert.equal(f('runUnitedSpan(24)'),24);
 assert(f('s.united.artels.stats.assemblies>0'));const now=f('exportWorld()');
 const g=native(files);assert(g('restore200()'));assert.equal(g('s.tick'),26057);
 assert(g('openPrevious()'));assert.equal(g('exportWorld()'),now);
 assert.equal(files.get('genesis.before300'),source);
 assert.equal(files.get('genesis.before200'),earlier);assert(g('restore120()'));
 assert.equal(g('s.tick'),JSON.parse(earlier).tick);assert.equal(files.get('genesis.before300'),source);
 const a=copy(w);R.upgrade(a);assert.deepEqual(a,w)
});
test('206–213 · the council cannot create a cistern. Two builders must reach the site',()=>{
 const w=seek(R.start(6,{classic300:true}),w=>find(w,'joinTank')),a=find(w,'joinTank'),z=w.artels.local[a.home],j=a.work;
 const b=w.people.find(x=>x.id===j.mate),n=j.load[0].n;
 assert(z.vote.ok&&z.vote.yes>z.vote.n/2);assert.equal(z.parts.length,0);assert.equal(b.work.mate,a.id);
 assert.equal(b.work.kind,'brace');assert(!w.homes[a.home].bin[2].some(x=>x.n===n));
 const r=copy(w);to(w,j.end);to(r,j.end);assert.deepEqual(w,r);
 assert.equal(z.parts[0].n,n);assert.equal(z.builders[0],a.id);assert.equal(z.helpers[0],b.id);
 assert(a.trade.xp[5]&&b.trade.xp[5]);assert(R.artels.trust(w,a.id,b.id)>0);
 seek(w,w=>z.parts.length===4);assert.equal(w.artels.stats.assemblies,1);
 assert.equal(new Set(z.parts.map(x=>x.n)).size,4);assert.equal(z.stock.length,0)
});
test('214–218 · losing a partner cancels work and returns precisely one part',()=>{
 const w=seek(R.start(6,{classic300:true}),w=>find(w,'joinTank')),a=find(w,'joinTank'),j=a.work,b=w.people.find(x=>x.id===j.mate),n=j.load[0].n;
 // Artificial death on the next sunset, before either worker may complete.
 b.life=b.age+1;j.end=w.tick+125;b.work.end=j.end+1;
 to(w,j.end);assert(!w.people.some(x=>x.id===b.id));assert.equal(w.artels.stats.broken,1);
 assert.equal(w.artels.local[a.home].parts.length,0);
 assert.equal(w.homes[a.home].bin[2].filter(u=>u.n===n).length,1);
 assert(!w.artels.bonds.some(x=>[x.a,x.b].includes(b.id)))
});
test('219–224 · the same numbered water is absent from the depot during travel and enters storage once',()=>{
 const w=seek(R.start(6,{classic300:true}),w=>find(w,'storeWater')),a=find(w,'storeWater'),j=a.work;
 const z=w.artels.local[a.home],numbers=j.load.map(u=>u.n);
 assert(j.load.length<=5);assert(j.load.every(u=>u.k===1));
 assert(w.homes[a.home].bin[1].every(u=>!numbers.includes(u.n)));
 assert(z.stock.every(u=>!numbers.includes(u[0])));
 to(w,j.end);assert.equal(z.stock.filter(x=>numbers.includes(x[0])).length,numbers.length);
 assert(z.stock.every(x=>x[6]===a.id));
 const b=copy(w);b.artels.local[a.home].stock[0][0]=b.artels.local[a.home].parts[0].n;
 assert.throws(()=>R.validateImport(b),/unit/)
});
test('225–231 · isolate known vulnerable worlds. Compare an unmodified control and new decisions',()=>{
 for(const seed of [32,162]){
  const c=to(R.start(seed,{classic200:true,isolated:true}),6600);
  assert(c.ended);assert.equal(c.day,55);assert.equal(c.totals.hunger,7);
  const w=to(R.start(seed,{isolated:true,classic300:true}),6600);assert(!w.ended);
  assert.equal(w.totals.gifts+w.totals.rescues,0);assert.equal(w.storm,56);
  assert(w.artels.stats.used>0);assert(w.artels.local[0].history.some(e=>e.day>=45))
 }
});
test('232–239 · skills arise through work. Living pairs can work again. No friendship survives a death',()=>{
 const w=demo(),f=w.artels;
 assert(f.assigned.every(x=>x>0));assert(f.stats.friendships>0&&f.stats.reunions>0);
 const t=f.bonds.find(x=>x.n>=2);assert(t);const a=w.people.find(a=>a.id===t.a);
 assert(R.artels.partners(w,a).some(x=>x.id===t.b));assert(R.answer(w,a.id,'Кто твой напарник?').includes('общие дела'));
 assert(w.people.some(a=>[4,6,7,8].includes(a.trade.role)));
 const c=to(R.start(6,{friends:false}),7200);assert.equal(c.artels.bonds.length+c.artels.stats.assists,0);
 assert(c.artels.stats.assemblies>0)
});
test('240–245 · surplus has a history beyond both founders. Separate use for meals and gardens',()=>{
 const w=demo(),f=w.artels,z=f.local[0],s=f.stats;
 assert.equal(w.totals.firstGone,2);assert.equal(w.totals.gifts,0);
 const e=z.history[0];assert.deepEqual(e.hands,['B','U3','U3']);assert.deepEqual(e.ids,[434,506,507]);
 assert.deepEqual(e.days,[38,41,41]);assert.equal(e.day,201);assert.equal(e.past,3);
 assert.equal(s.stored,s.used+s.diverted+f.local.reduce((n,c)=>n+c.stock.length,0));
 assert(s.after&&s.used>=s.after);assert(s.irrigated&&s.collected&&s.collected<s.bonus);
 assert.equal(s.collected,207);assert.equal(s.bonus,211)
});
test('246–250 · irrigation reserves physical water. More food is credited only on actual harvest',()=>{
 const w=seek(R.start(6,{classic300:true}),w=>find(w,'irrigate')),a=find(w,'irrigate'),j=a.work,z=w.artels.local[a.home],ids=j.load.map(u=>u.n);
 assert.equal(ids.length,2);assert(z.stock.every(u=>!ids.includes(u[0])));
 const s=w.artels.stats,prior=s.collected;
 const b=copy(w);to(w,j.end);to(b,j.end);assert.deepEqual(w,b);
 assert.equal(s.collected,prior);const p=w.artels.farm[0];
 assert.deepEqual(p.water,ids);assert.equal(p.actual,0);assert(p.expected>=2);
 seek(w,w=>w.artels.stats.collected>prior);assert(w.artels.stats.collected<=s.bonus)
});
test('251–256 · refit returns old component. Confirmation requires water above the old capacity',()=>{
 const w=seek(R.start(6,{classic300:true}),w=>find(w,'refitTank')),a=find(w,'refitTank'),j=a.work,z=w.artels.local[a.home];
 const old=z.parts[j.i].n,replacement=j.load[0].n;
 to(w,j.end);assert.equal(z.parts[j.i].n,replacement);assert(w.homes[a.home].bin[2].some(x=>x.n===old));
 assert.equal(z.refit.ok,false);assert(z.refit.cap>z.refit.previous);
 const before=z.refit.previous;seek(w,w=>z.refit.ok);
 assert(z.stock.length>before);assert.equal(z.refit.proved,w.day);assert(w.artels.stats.tested>0)
});
test('257–263 · eight villages. Actual aid reaches named residents, failed cargo never counts as supplied',()=>{
 const w=demo(),s=w.artels.stats;
 assert.equal(w.homes.filter(h=>h.active).length,8);assert.equal(s.sent,78);
 const p=w.artels.orders[0];assert.equal(p.by,'U123');assert.equal(p.src,5);assert.equal(p.dst,2);
 assert.equal(p.day,239);assert.equal(p.meal,240);assert.deepEqual(p.people,['U128','U135']);
 const a=w.people.find(x=>x.work?.bill&&!x.work.returning),j=a.work,ids=j.load.map(x=>x.n),before=s.returns;
 const original=copy(w);w.homes[j.dest].closed=w.day+5;to(w,j.end);
 assert(j.cancelled&&j.returning);assert.equal(s.returns,before+ids.length);
 assert(!w.artels.parcels.some(x=>x.i===j.bill));assert.deepEqual(j.load.map(u=>u.n),ids);
 to(original,w.tick);assert(original.artels.stats.received>s.received)
});
test('264–270 · shipping receipts expire at four days. Late goods remain useful, without double credit',()=>{
 const w=demo(),f=w.artels,p=f.orders.find(p=>p.people.length),before=f.stats.eaten;
 const h=w.homes[p.dst],a=w.people.find(a=>a.home===h.i);
 R.artels.ate(w,h,a,p.first,p.first);assert.equal(f.stats.eaten,before);
 assert.equal(f.stats.received,f.stats.eaten+f.stats.unsettled+f.parcels.reduce((n,t)=>n+t.left.length,0));
 assert(f.stats.unsettled>0);assert(f.stats.later>0)
});
test('271–277 · replay every new experiment on two snapshots, leave the source byte-for-byte untouched',()=>{
 const w=demo(),raw=dump(w);
 for(const k of R.artels.options){
  const t=R.compare(w,k,3);assert.equal(t.start,28989);
  assert(t.branches.every(b=>[b.built,b.wet,b.pairs,b.effective,b.proof,b.grown].every(Number.isFinite)))
 }
 const result=R.compare(w,'irrigation',40);assert.deepEqual(result.branches.map(x=>x.grown),[93,6]);
 assert.deepEqual(result.branches.map(x=>x.loss),[0,0]);assert.equal(dump(w),raw)
});
test('278–284 · old inventories, paired construction, refitting and active parcels survive reload and span rollback',()=>{
 const w=R.upgrade(demo()),raw=dump(w),m=new Map(),f=native(m);
 assert(f('importWorld('+JSON.stringify(raw)+')'));assert.equal(f('exportWorld()'),raw);
 const g=native(m);assert.equal(g('exportWorld()'),raw);assert.equal(g('runUnitedSpan(24)'),24);
 assert(g('s.united.away.consumedAid>=0&&s.united.away.waterSaved>=0'));assert(g('spanUndo()'));assert.equal(g('exportWorld()'),raw)
});
test('285–291 · malformed inventories, crews, deliveries and forged counters cannot replace either save',()=>{
 const w=demo(),m=new Map(),f=native(m);assert(f('importWorld('+JSON.stringify(dump(w))+')'));
 const before=f('exportWorld()'),prior=m.get('genesis.previous.v1');
 for(const change of [
  x=>x.local[0].stock.pop(),x=>x.local[0].parts.pop(),x=>x.bonds[0].a=x.bonds[0].b,
  x=>x.stats.collected++,x=>x.orders[0].people.pop(),x=>x.local[0].refit.cap+=1,x=>x.stats.sent++,x=>x.trials[0].at=9,
  x=>x.local[1].stock[0][0]=x.local[0].stock[0][0],x=>x.farm[0].actual=99
 ]){
  const b=copy(w);change(b.artels);assert.throws(()=>R.validateImport(b));
  assert(!f('importWorld('+JSON.stringify(dump(b))+')'));assert.equal(f('exportWorld()'),before);assert.equal(m.get('genesis.previous.v1'),prior)
 }
});
test('292–300 · autonomous 24-day segments include generational turnover, finite repairs and bounded records',()=>{
 const w=demo(),prior=w.artels.stats.collected;
 for(let i=0;i<6;i++)to(w,w.tick+2880);
 const f=w.artels;assert(w.depth>10&&f.stats.repairs>0&&f.stats.collected>prior);
 assert(f.bonds.length<=180&&f.log.length<=36&&f.orders.length<=20&&f.farm.length<=24);
 assert.equal(w.totals.gifts,0);assert(Buffer.byteLength(dump(w))<500000)
});
