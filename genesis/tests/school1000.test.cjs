'use strict';
const {test,assert,load}=require('./harness.cjs');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const R=require('../ui/united.js'),S=require('../ui/ego-school.js'),G=require('../ui/ego-genome.js'),Y=require('../ui/ego-shipyard.js');
const plan=(w,seed=81)=>({...G.seedPlan(),edition:1,school:S.invent(w,null,Y.network(seed)).program});
const move=(w,n)=>{for(let i=0;i<n*120;i++)R.step(w);R.validateImport(w);return w};
test('1000 · two learned selectors emit the same scores in source and interpreter',()=>{
 const app=vm.createContext({}),w=R.start700(81);
 const net=Y.network(81),frozen=structuredClone(net);
 const a=S.invent(w,null,net),b=S.invent(w,null,frozen,false);
 assert.equal(a.report.candidates,100);assert(net.steps>0&&!frozen.steps);
 assert.notDeepEqual(net.a,frozen.a);assert(S.valid(a.program)&&S.valid(b.program));
 vm.runInContext(S.source(a.program),app);
 for(let j=0;j<2048;j++){
  const x=Array.from({length:16},(_,i)=>(i*j+Math.floor(j/(i+1)))%17);
  for(let k=0;k<2;k++)assert.equal(app.SchoolRules1000[k](x),Y.run(a.program[k],x))
 }
 for(const bad of [[],[[28],[0]],[[1],[29]],[[2],[-1]],[[1,2],[0]],[[0],['1']],[[0],['</script>']]]){
  assert.throws(()=>S.source(bad));assert(!G.valid({...G.seedPlan(),school:bad}))
 }
});
test('1000 · only an actual harvest at home certifies a pupil and unlocks the extra unit',()=>{
 const q=[[0],[1]],p={...G.seedPlan(),edition:1,school:q};
 const w=R.start700(6),h=w.homes[0],group=['A','B'].map((id,i)=>({id,home:0,age:12,health:7,energy:90,x:h.x,y:h.y,skill:[i?0:10,0,0,0,0],trust:1}));
 w.people=group;w.day=2;
 const school=S.engine({note(){},label:a=>a.id,remember(a,k){a.skill[k]++}});
 G.withPlan(p,()=>{
  school.dinner(w,h,group);assert.equal(w.school1000.waiting.length,1);
  const student=group[1],job={kind:'gather',load:[{k:0,by:'B'}],begin:241,k:0};
  for(const bad of [{begin:239},{kind:'gift'},{cancelled:true},{k:1},{load:[{k:0,by:'A'}]},{load:[]}])school.delivered(w,student,{...job,...bad});
  assert.equal(w.school1000.proofs,0);assert.equal(school.boost(w,student,0,7),0);
  school.delivered(w,student,job);school.delivered(w,student,job);
  assert.equal(w.school1000.proofs,1);assert.equal(student.skill[0],1);
  assert.equal(school.boost(w,student,0,3),0);assert.equal(school.boost(w,student,0,4),1);
  assert.equal(school.boost(w,student,1,10),0);
  w.teach=false;assert.equal(school.boost(w,student,0,7),0)
 })
});
test('1000 · the school has an observable effect and pupils pass real skills on',()=>{
 const w=R.start700(81),p=plan(w),quiet=structuredClone(w);quiet.teach=false;
 G.withPlan(p,()=>{move(w,60);move(quiet,30)});
 assert(!quiet.school1000);
 const book=w.school1000;
 assert(book.lessons>book.proofs&&book.proofs>0&&book.relays>0&&book.expired>0);
 assert(book.longest.line.length>=3&&book.extra.some(Boolean));
 const c=structuredClone(w);
 G.withPlan(p,()=>{move(w,5);move(c,5)});
 assert.deepEqual(w,c);
 for(const corrupt of [b=>b.extra[1]=-1,b=>b.log[0].line.push('Z'),b=>b.outcomes[0].x.push(8),b=>b.proofs++,b=>b.trained.push(b.trained[0])]){
  const bad=structuredClone(w);corrupt(bad.school1000);assert.throws(()=>R.validateImport(bad))
 }
});
test('1000 · a second, later comparison uses the same snapshots without sampling the player',()=>{
 const w=R.start700(81),p=plan(w),start=JSON.stringify([w,G.observed,G.counts]);
 const pair=G.rehearsal(R,w,G.seedPlan(),p,60);
 for(let i=0;i<60;i++)pair.step();
 assert(pair.review(30).practical>0);
 assert.throws(()=>pair.finish());
 for(let i=0;i<60;i++)pair.step();
 const r=pair.finish();assert.equal(r.after.tick,7200);
 assert.equal(JSON.stringify([w,G.observed,G.counts]),start)
});
const fsrc=fs.readFileSync(path.resolve(__dirname,'../ui/ego-foundry.js'),'utf8');
function launch(files=new Map(),android=false){
 const run=load(files,...Array(26).fill(true),{start:'origin',seed:81,isolated:true}).run;
 if(!run('!!s.united'))assert(run('enterUnited(false,81)'));
 run('let now1000=1, seq1000=0, alarms1000=new Map(), frames1000=[], built1000=null;Date.now=()=>now1000;document.hidden=false;document.documentElement.dataset.browser="1000";'+
     'globalThis.setTimeout=(f,ms)=>{alarms1000.set(++seq1000,{f,t:now1000+ms});return seq1000};globalThis.clearTimeout=i=>alarms1000.delete(i);globalThis.requestAnimationFrame=f=>frames1000.push(f);'+
     (android?'globalThis.GenesisAI={release800:()=>"",compile800:p=>{built1000=JSON.parse(p);return true}};':''));
 run(fsrc);
 run('function advance1000(ms){now1000+=ms;for(const [k,t] of [...alarms1000])if(t.t<=now1000){alarms1000.delete(k);t.f()}let i=0;while(frames1000.length){frames1000.shift()();if(++i>500)throw Error("loop")}}');
 return run
}
let sample;
function archive(){
 if(!sample){
  const a=launch();
  a('Foundry800.tick(s.united);advance1000(1200);for(let i=0;i<3&&!Foundry800.latest;i++)advance1000(16000)');
  assert(a('Foundry800.latest?.applied'));
  a('for(let i=0;i<3600;i++)GenesisUnited.step(s.united);s.tick=s.united.tick');
  sample=a('exportJourney()')
 }
 return sample
}
const restore=(run,data)=>run('importWorld('+JSON.stringify(data)+')');
test('1000 · the world, experience, both networks, journal and next learned program survive a clean transfer',()=>{
 const data=archive(),f=launch(),store=new Map(),b=launch(store),empty=b('exportJourney()');
 for(const run of [f,b]){assert(restore(run,data));assert.equal(run('exportJourney()')===data,true)}
 assert(b('openPrevious()'));assert.equal(b('exportJourney()')===empty,true);
 assert(b('openPrevious()'));assert.equal(b('exportJourney()')===data,true);
 const reopened=launch(store);assert.equal(reopened('exportJourney()')===data,true);
 const advance=run=>run('Foundry800.tick(s.united);advance1000(61000);Foundry800.tick(s.united);advance1000(500);for(let i=0;i<2&&Foundry800.progress.edition===1;i++)advance1000(16000);exportJourney()');
 const a=advance(f),z=advance(reopened);assert(a===z);assert(JSON.parse(a).developer.net.steps>JSON.parse(data).developer.net.steps);
 const j=JSON.parse(data);assert(j.world.united.school1000.proofs>0&&j.developer.history.length);
 assert(Array.isArray(j.world.united.ego.receipts));assert(!/["](receipt|privateKey|sha|dex|source|signature)["]:/.test(JSON.stringify(j.developer)))
});
test('1000 · imported data cannot replace the local signing history or fetch executable text',()=>{
 const d=JSON.parse(archive());d.developer.plan.edition=85;
 const a=launch(new Map(),true);assert(restore(a,JSON.stringify(d)));
 assert.equal(a('GenesisGenome.current.edition'),85);assert(!a('Foundry800.status().includes("APK №85")'));
 a('Foundry800.tick(s.united);advance1000(61000);Foundry800.tick(s.united);advance1000(500);for(let i=0;i<2&&!built1000;i++)advance1000(16000)');
 // A restored design may legitimately lose the longer paired trial. Never
 // force promotion. Verify the imported program survives until a real pass.
 for(let round=0;round<4&&!a('built1000');round++){
  assert(a('Foundry800.records[0].applied===false&&GenesisGenome.current.edition===85'));
  a('for(let j=0;j<3600;j++)GenesisUnited.step(s.united);s.tick=s.united.tick;advance1000(61000);Foundry800.tick(s.united);advance1000(500)')
 }
 assert.equal(a('built1000?.edition'),1);
 assert.equal(a('Foundry800.state.working'),true);
 assert(!restore(a,archive()));
 a('Foundry800.compiled("")');assert.equal(a('GenesisGenome.current.edition'),85)
});
test('1000 · corrupt data and exhausted storage preserve both old slots and the current rules',()=>{
 const storage=new Map(),a=launch(storage),before=a('exportJourney()'),prior=[...storage];
 for(const edit of [v=>v.net.a[0][0]=123,v=>v.deviceNet.a[0]=[],v=>v.plan.school[0]=[77],v=>v.enabled=null,v=>v.samples.counts[0]=-1,v=>v.history[0].report.seed='<img>',v=>v.history[0].report.ferry={},v=>v.plan.rules[0]=['x']]){
  const d=JSON.parse(archive());edit(d.developer);assert(!restore(a,JSON.stringify(d)));assert.equal(a('exportJourney()')===before,true);assert.deepEqual([...storage],prior)
 }
 a('const oldSet=localStorage.setItem;localStorage.setItem=(k,v)=>{if(k===memorySlot)throw Error("storage");oldSet(k,v)}');
 assert(!restore(a,archive()));assert(a('exportJourney()')===before);
 for(const [k,v] of prior)assert.equal(storage.get(k),v)
});
