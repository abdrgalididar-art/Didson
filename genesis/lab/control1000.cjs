'use strict';
// Factor out a single choice of device. Keep the six base decisions fixed,
// do not enable a school or later redesigns. Local settlement mechanics stay on.
// node genesis/lab/control1000.cjs [first index] [count] > control.csv
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {createHash}=require('node:crypto');
const R=require('../ui/united.js'),G=require('../ui/ego-genome.js'),C=require('../ui/ego-crafts.js');
const code=fs.readFileSync(path.join(__dirname,'../ui/ego-crafts.js'),'utf8');
const anchor='const examples=candidates.slice(0,48)';
assert.equal(code.split(anchor).length,2);
const trace=vm.createContext({});
vm.runInContext(code.replace(anchor,'globalThis.sequence=JSON.stringify(candidates);'+anchor),trace);
// Verify all 96 designs and the finalist order without using the traced
// implementation for any world simulation or choice.
function proposal(w,learn){
 const copy=structuredClone(w),result=C.invent(w,[],1,null,learn);
 const other=trace.Crafts900.invent(copy,[],1,null,learn);
 assert.deepEqual(copy,w);
 assert.equal(JSON.stringify(result.choices),JSON.stringify(other.choices));
 assert.equal(JSON.parse(trace.sequence).length,96);
 assert.equal(result.net.steps,learn?240:0);
 return {result,sequence:trace.sequence}
}
function measure(w){
 const t=w.totals,b=w.commons.stats,m=w.crafts900?.modules[0];
 const stock=k=>w.homes.reduce((n,h)=>n+h.bin[k].length,0);
 return {people:w.people.length,miss:b.shortMeals,starved:t.hunger,foodShort:t.shortagesFood,waterShort:t.shortagesWater,
  food:stock(0),water:stock(1),raw:stock(2),fed:t.fed,served:b.served,tools:t.made,taught:t.taught,
  ferry:w.ferry.carried,work:t.duty,harvest:t.harvest,parts:w.crafts900?.spent||0,uses:m?.uses||0,
  deviceFood:m?.output[0]||0,deviceWater:m?.output[1]||0,deviceRaw:m?.output[5]||0}
}
function select(origin,choices,parent,reference){
 let early=0,late=0;
 for(const crafts of choices.slice(0,5)){
  const plan={...parent,edition:1,crafts};
  assert(G.valid(plan));assert(!plan.school);
  const test=G.rehearsal(R,origin,parent,plan,60,reference);
  for(let j=0;j<60;j++)test.step();
  const start=test.review(30);
  if(!start.ok){early++;continue}
  for(let j=0;j<60;j++)test.step();
  const end=test.finish();
  if(!end.ok){late++;continue}
  assert(start.fired>0&&end.fired>0);
  return {plan,early,late,expected:[start.after,end.after]}
 }
 return {plan:null,early,late}
}
function run(seed){
 G.install(null);
 const origin=R.start700(seed),unchanged=JSON.stringify(origin);
 const frozen=proposal(origin,false),trained=proposal(origin,true);
 assert.equal(trained.sequence,frozen.sequence);
 assert.notDeepEqual(trained.result.net.a,frozen.result.net.a);
 const sequence=createHash('sha256').update(trained.sequence).digest('hex');
 const parent=G.seedPlan(),reference={},rows=[];
 for(const [group,data] of [['base',null],['frozen',frozen],['trained',trained]]){
  const {plan,early,late,expected}=data?select(origin,data.result.choices,parent,reference):{plan:null,early:0,late:0};
  const w=structuredClone(origin);
  G.withPlan(plan,()=>{
   for(const day of [30,60,90,120]){
    while(w.tick<120*day)R.step(w,false);
    R.validateImport(w);assert(!w.school1000&&!w.totals.gifts);
    if(expected&&day<=60)assert.deepEqual(G.summary(w),expected[day/30-1]);
    rows.push({seed,day,group,pool:sequence,steps:data?.result.net.steps||0,first:data?C.key(data.result.choices[0][0]):'-',
     device:plan?C.key(plan.crafts[0]):'-',early,late,...measure(w)})
   }
  })
 }
 assert.equal(JSON.stringify(origin),unchanged);
 return rows
}
if(require.main===module){
 const first=Number(process.argv[2]??0),n=Number(process.argv[3]??12);
 assert(Number.isInteger(first)&&first>=0&&Number.isInteger(n)&&n>0&&first+n<=12);
 for(let i=first;i<first+n;i++){
  const rows=run(320153+859*i);
  if(i===first)console.log(Object.keys(rows[0]).join(','));
  for(const r of rows)console.log(Object.values(r).join(','))
 }
}
module.exports={run};
