const {test,assert,load}=require('./harness.cjs');
const R=require('../ui/united.js'),E=R.ego,K=E.kernel;
const developer=require('../lab/developer.cjs'),forecaster=require('../lab/forecast.cjs');
const copy=x=>JSON.parse(JSON.stringify(x));
const native=m=>load(m,...Array(26).fill(true),{start:'origin',seed:6}).run;
const pack=w=>JSON.stringify({format:'genesis-world-1',world:{tick:w.tick,united:w}});
const to=(w,t)=>{while(w.tick<t)R.step(w);R.validateImport(w);return w};
const next=(w,condition,limit=7200)=>{while(limit-->0&&!condition(w))R.step(w);assert(condition(w));R.validateImport(w);return w};
let sample;
const demo=()=>copy(sample??=to(R.start(6),15630));
const testJob=w=>w.people.find(a=>a.work?.kind==='egoTest');
function supplied(){
 const w=R.start(6,{isolated:true});
 for(const t of [600,900]){
  to(w,t);assert(R.gift(w,2,84,94,0,'chair'));assert(R.gift(w,2,96,94,0,'rope'))
 }
 return w
}
test('301 · carry all 300 fields, restore original and current saves in turn',()=>{
 const prev=to(R.start(32,{classic300:true,isolated:true}),2640);delete prev.ego;prev.v=300;R.validateImport(prev);
 const obj={tick:prev.tick,united:prev},text=JSON.stringify(obj);
 const m=new Map([['genesis01',text]]),f=native(m);
 const changed=JSON.parse(f('exportWorld()')).world.united,{v,ego,...other}=changed;
 assert.equal(v,600);assert(ego.on);assert.equal(ego.since,2640);assert.deepEqual({...other,v:300},prev);
 assert.equal(m.get('genesis.before400'),text);assert.equal(f('runUnitedSpan(10)'),10);
 const now=f('exportWorld()');assert(f('restore300()'));assert.equal(f('s.tick'),2640);
 assert(f('openPrevious()'));assert.equal(f('exportWorld()'),now);
 assert.equal(m.get('genesis.before400'),text)
});
test('302–305 · resident facts and retrieval prompts stay isolated',()=>{
 const w=demo(),a=w.people.find(a=>E.memory(w,a.id).length>0);
 const q=E.request(w,'PLAN',a.id);
 assert.equal(q.id,a.id);assert(q.records.length>=1&&q.records.length<=6);
 assert(q.records[0].includes(E.memory(w,a.id)[0].key));assert(!JSON.stringify(q).includes('weights'));
 assert(R.answer(w,a.id,'Что ты помнишь про опыт?').includes('проверил'));
 assert(Object.keys(w.ego.minds).every(k=>w.people.some(p=>p.id===k)));
 assert(Object.values(w.ego.minds).every(m=>m.episodes.length<=12));
 assert(w.ego.stats.legacy+w.ego.stats.borrowed>0)
});
test('306–310 · strict GGUF advice steers a real test, not an invented outcome',()=>{
 const w=R.start(6);
 let before;
 for(let i=0;i<3000;i++){
  if(w.tick%60===0)before=copy(w);
  R.step(w);if(testJob(w))break
 }
 const base=testJob(w),d=base.work.design;
 const q=E.request(before,'PLAN',base.id),code=d.k*3+(d.op+1)%3;
 assert(!E.accept(before,q,'other','words'));
 assert(E.accept(before,q,String.fromCharCode(65+code),'words'));
 to(before,w.tick);
 const job=testJob(before).work;
 assert.equal(job.design.source,'GGUF');assert.equal(job.design.op,code%3);
 assert.equal(before.ego.stats.tried,0);assert.equal(before.ego.stats.usedAdvice,1);
 next(before,b=>b.ego.stats.tried===1);assert(!E.accept(before,{...q,id:'U999999'},'A','empty'));
 to(before,2400);assert(!E.accept(before,q,'A','empty'))
});
test('311–320 · physical trials consume numbered stock and compare time-normalized returns',()=>{
 const w=next(R.start(6),testJob),a=testJob(w),j=a.work,h=w.homes[a.home],ids=j.load.map(u=>u.n);
 assert.equal(ids.length,2);assert(ids.every(id=>h.bin[2].every(t=>t.n!==id)));
 const m=copy(w);to(w,j.end);assert(j.returning);assert.equal(j.got,j.load.length-2);
 const volume=h.bin[j.k].length;to(w,j.end);to(m,j.end);assert.deepEqual(w,m);
 const d=w.ego.diary[0];assert.deepEqual(d.ids,ids);assert.equal(d.got,j.got);
 assert.equal(d.ok,d.got*j.normal>d.plain*d.time&&d.got>d.plain);
 assert.equal(h.bin[j.k].length,volume+j.got);assert.equal(d.forecast,E.forecast.predict(d.inputs))
});
test('320 · same mechanics apply to gifted chair and rope without a pair lookup',()=>{
 const w=supplied();to(w,1081);
 if(E.built.generation===0){
  const j=testJob(w).work;
  assert.deepEqual(j.load.map(u=>u.special),['chair','rope']);assert.equal(j.design.op,2);
  to(w,1109);const r=w.ego.diary[0];assert.equal(r.got,9);assert.equal(r.plain,3);assert(r.ok);
  assert.deepEqual(r.ids,[48,33]);assert.equal(w.totals.gifts,4)
 }else{to(w,2400);assert(w.ego.stats.tried>0)}
});
test('321–325 · interrupted trials leave the parts on the map and remove the dead resident’s memory',()=>{
 const w=next(R.start(6),testJob),a=testJob(w),j=a.work,ids=j.load.map(u=>u.n);
 a.life=a.age+1;j.end=w.tick+160;to(w,(Math.floor(w.tick/120)+1)*120);
 assert(!w.people.includes(a));assert(!w.ego.minds[a.id]);
 assert.equal(w.ego.stats.cancelled,1);
 for(const id of ids)assert.equal(w.loose.filter(x=>x.item.n===id).length,1)
});
test('326–330 · gradient updates change predictions, mistakes affect later decisions',()=>{
 const w=demo(),e=w.ego;
 assert(e.stats.retried>0&&e.stats.updates>0&&e.stats.failed>0&&e.stats.won>0);
 assert(e.diary.some(x=>x.before!==x.after));assert.notDeepEqual(e.weights,K.weights());
 const ablated=to(R.start(6,{learn:false}),4800);
 assert.equal(ablated.ego.stats.updates,0);assert.deepEqual(ablated.ego.weights,K.weights());
 assert(e.stats.remembered>0&&e.stats.borrowed>0);
 const x=K.weights(),f=[.6,.4,.5,.6,.5,.4,.3];const p=K.forward(x,f).p;
 K.learn(x,f,-3);assert(K.forward(x,f).p<p)
});
test('331–350 · no gifts or live user choices in a 130-day trace. Archive tracks actual trials',()=>{
 const w=demo(),e=w.ego,S=e.stats;
 assert.equal(w.totals.gifts,0);assert.equal(w.totals.firstGone,2);
 assert.equal(S.won+S.failed,S.tried);assert.equal(S.estimates,S.tried);
 assert(e.forecasts.length>=3&&e.forecasts[0].totals[0]<=S.tried);
 assert(w.people.length>5&&S.usedAdvice===0);assert.equal(e.archive.length,48)
});
test('351–370 · compiler rejects unrestricted statements and observes result gates',()=>{
 for(const bad of ['','process.exit(0)','++','VV','VM+Z',null,'1','V'.repeat(35)])assert(!K.valid(bad));
 for(const c of K.breed('V',demo().ego.archive,7,8)){
  assert(K.valid(c.code));assert(developer.generate(c.code).includes('score:f=>'));
  assert(Number.isFinite(K.compile(c.code)(Array(7).fill(.5))))
 }
 assert.throws(()=>developer.generate('V;throw 1'));
 const w=demo(),before=w.ego.program,q=E.request(w,'CODE');
 assert(!E.accept(w,q,'eval()','vector'));
 const nextRule=before==='VBT-+'?'VT-':'VBT-+';
 assert(E.accept(w,q,nextRule,'vector'));assert.equal(w.ego.program,before);
 to(w,w.ego.next*120);const result=w.ego.board[0];
 assert.equal(result.program,nextRule);assert.equal(result.source,'GGUF');
 assert.equal(w.ego.program,result.ok?nextRule:before)
});
test('371–380 · an independently synthesized forecast runs on held-out feature vectors',()=>{
 const data=Array.from({length:80},(_,i)=>({x:[i/80,...Array(10).fill(.2)],y:i>=35}));
 const tree=forecaster.train(data,3);
 assert(forecaster.emit(tree).includes('if (f[0]'));
 assert.equal(forecaster.evaluate(data,x=>forecaster.apply(tree,x)).balanced,1);
 assert.throws(()=>forecaster.emit({k:'0];',cut:1}));assert(E.forecast.generation>0);
 for(const d of demo().ego.diary)assert.equal(E.forecast.predict(d.inputs),d.forecast)
});
test('381–390 · two simulated worlds never mutate the source or consult Android',()=>{
 const w=demo(),raw=pack(w),x=E.compare(w,'SV+',5),y=E.compare(w,'SV+',5);
 assert.deepEqual(x,y);assert.equal(raw,pack(w));
 assert.equal(x.ok,E.passes(x.a,x.b));assert(!E.passes(x.a,x.a));
 assert(!E.passes(x.a,x.a.map((v,i)=>i===2?v+500:i===3?v+1:v)));
 assert.throws(()=>E.compare(w,'M+',2));assert.throws(()=>E.compare(w,'S',99))
});
test('391–395 · invalid memories, forged formulas and duplicate payload ids fail before installing',()=>{
 const w=demo(),m=new Map(),run=native(m);assert(run('importWorld('+JSON.stringify(pack(w))+')'));
 const previous=m.get('genesis.previous.v1'),before=run('exportWorld()');
 for(const change of [e=>e.stats.tried++,e=>e.weights.pop(),e=>e.program='V;',e=>e.diary[0].extra++,e=>e.labs[0].plans.push({key:'X'}),e=>e.board[0].ok=!e.board[0].ok]){
  const other=copy(w);change(other.ego);assert.throws(()=>R.validateImport(other));
  assert(!run('importWorld('+JSON.stringify(pack(other))+')'));assert.equal(run('exportWorld()'),before);
  assert.equal(m.get('genesis.previous.v1'),previous)
 }
 const b=next(R.start(3),testJob);testJob(b).work.load[1].n=testJob(b).work.load[0].n;assert.throws(()=>R.validateImport(b))
});
test('396–400 · unattended revisions, rejections, rollback, reload, pausing the engineer',()=>{
 const w=demo(),e=w.ego;
 // A new policy can move the day of the first passing proposal. Exercise
 // the actual acceptance and rejection paths before requesting rollback.
 if(E.built.generation===0)next(w,()=>e.stats.adopted>0&&e.stats.blocked>0,36000);
 assert.equal(e.stats.drafts,e.stats.adopted+e.stats.blocked);
 if(E.built.generation===0)assert(e.stats.adopted>0&&e.stats.blocked>0);
 if(e.checkpoint){
  const prev=e.checkpoint,history=w.tick;assert(E.revert(w));assert.equal(e.program,prev);assert.equal(w.tick,history);
  assert(!e.auto);assert(!E.revert(w))
 }
 e.auto=false;const count=e.stats.drafts,b=copy(w);
 to(w,w.tick+3600);to(b,b.tick+3600);assert.deepEqual(w,b);assert.equal(e.stats.drafts,count)
});
test('400 · independent cold starts preserve the entire chain of earlier backups',()=>{
 const m=new Map(),originals=[];
 for(const [v,target] of [[80,100],[100,120],[120,200],[200,300],[300,400],[400,401]]){
  const w=v===300?to(R.start(7,{classic300:true}),2800):null;
  if(w){delete w.ego;w.v=300}
  const text=JSON.stringify(w?{tick:w.tick,united:w}:require('./fixtures/united'+v+'.json').world);
  m.set('genesis01',text);
  const f=native(m);assert.equal(f('s.united.v'),600);assert.equal(f('s.tick'),JSON.parse(text).tick);
  originals.push(['genesis.before'+target,text]);
  for(const [key,saved] of originals)assert.ok(m.get(key)===saved,key)
 }
 const fresh=native(m);
 for(const v of [80,100,120,200,300,400]){assert.ok(fresh('restore'+v+'()'));assert.equal(fresh('s.united.v'),600)}
 for(const [key,saved] of originals)assert.ok(m.get(key)===saved,key)
});
