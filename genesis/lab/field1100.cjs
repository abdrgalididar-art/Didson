// Run the browser's real scheduler with a stepped clock. No Android bridge or APK claims.
'use strict';
const path=require('node:path'),fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const R=require('../ui/united.js'),G=require('../ui/ego-genome.js'),C=require('../ui/ego-crafts.js'),Y=require('../ui/ego-shipyard.js');
const source=fs.readFileSync(path.resolve(__dirname,'../ui/ego-foundry.js'),'utf8');
function run(seed,cycles=4,observe=null){
 const queue=[],alarms=new Map(),memory=new Map();
 let id=0,clock=5000;
 G.install(null);
 G.observed.forEach(x=>x.length=0);G.counts.fill(0);
 const scope=vm.createContext({Date:{now:()=>clock},console,GenesisUnited:R,GenesisGenome:G,Crafts900:C,GenesisYard:Y,
  document:{hidden:false,documentElement:{dataset:{browser:'1100'}}},
  requestAnimationFrame:f=>queue.push(f),
  setTimeout:(f,d)=>{alarms.set(++id,{f,deadline:clock+d});return id},
  clearTimeout:key=>alarms.delete(key),
  localStorage:{getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)}});
 vm.runInContext(source,scope);
 const a=R.start700(seed),b=R.start700(seed),F=scope.Foundry800;
 assert(F.web);
 function flush(ms){
  clock+=ms;
  for(const [key,v] of [...alarms])if(v.deadline<=clock){alarms.delete(key);v.f()}
  let j=0;while(queue.length){queue.shift()();assert(++j<640)}
 }
 const output=[];let attempts=0;
 for(let round=0;round<cycles;round++){
  const former=G.current?.edition||0;
  const start=JSON.stringify(b);
  clock+=60000;F.tick(b);flush(1200);
  for(let i=0;i<2&&alarms.size&&former===(G.current?.edition||0);i++)flush(16000);
  assert.equal(start,JSON.stringify(b));assert(!F.state.working);
  const current=G.current?.edition||0;
  assert(current===former||current===former+1);
  const record=JSON.parse(memory.get('genesis.900.preview'));
  const result=record.history[0],batches=record.counter-attempts;
  assert(batches>=1&&batches<=3);
  const outcomes=record.history.slice(0,batches).flatMap(x=>x.report.design.trials);
  assert.equal(outcomes.filter(t=>t.passed).length,+(current>former));
  attempts=record.counter;
  assert(F.validArchive(F.archive()));
  for(const t of outcomes){
   assert.equal(t.points.length,t.days/30);
   assert(!t.passed||t.days===120);
   assert(t.points.every(([p,q,uses,cause],i)=>i===t.points.length-1?!cause===t.passed:!cause));
  }
  if(current>former)assert(result.applied&&result.replay.ok&&result.replay.fired>0);
  const before=b.crafts900?.total||0;
  G.withPlan(null,()=>{for(let j=0;j<3600;j++)R.step(a,false)});
  for(let j=0;j<3600;j++){
   R.step(b,false);
   if(observe)observe(b,F)
  }
  R.validateImport(a);R.validateImport(b);
  const buf=w=>{const c=G.ledger();G.reserve(w,c);return [c.water,c.food]};
  const info=w=>[w.people.length,w.commons.stats.shortMeals,w.totals.hunger,w.totals.made,w.totals.taught,w.ferry.carried];
  output.push([seed,b.day,current,+(current>former),C.program().map(C.key).join('|')||'-',record.deviceNet.steps,batches,outcomes.length,outcomes.filter(t=>!t.passed).length,
   (b.crafts900?.total||0)-before,b.crafts900?.linked||0,...info(a),...info(b),...['lessons','proofs','relays','expired'].map(k=>b.school1000?.[k]||0),
   ...(b.school1000?.extra||[0,0,0]),b.school1000?.longest?.line.join('>')||'-',record.net.steps,
   result.report.school.changed.filter(Boolean).length, result.report.school.examples,outcomes.filter(t=>!t.passed&&t.days===60).length,
   ...[90,120].map(d=>outcomes.filter(t=>!t.passed&&t.days===d).length),outcomes.filter(t=>t.cause>=7).length,
   outcomes.filter(t=>t.repairOf).length,outcomes.filter(t=>t.passed&&t.repairOf).length,...buf(a),...buf(b),JSON.stringify(record).length])
 }
 G.install(null);return output
}
if(require.main===module){
 const labels='people,missed,starved,tools,lessons,cargo'.split(',');
 console.log(['seed','day','version','accepted','modules','trainingSteps','batches','trials','rejected','usesThisCycle','linkedTotal',...labels.map(x=>'base_'+x),...labels,'school','practice','relays','expiry','food','water','raw','chain','neuralSteps','revisions','examples','reject60','reject90','reject120','supplyRejects','repairs','recovered','base_waterStock','base_foodStock','waterStock','foodStock','bytes'].join(','));
 for(let i=0;i<Number(process.argv[2]||12);i++){
  for(const line of run(81+701*(i+Number(process.argv[4]||0)),Number(process.argv[3]||4)))console.log(line.join(','))
 }
}
module.exports={run};
