// Retrospective audit of daily coverage. CSVs contain the final device, not
// the state of every resident. Rebuild the rule proposals and enumerate the
// only two ways to keep them (full change or isolated device). Drop paths
// inconsistent with any recorded observation. Refuse ambiguous daily totals.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const G=require('../ui/ego-genome.js'),R=require('../ui/united.js'),Y=require('../ui/ego-shipyard.js');
function read(name){
 const [head,...lines]=fs.readFileSync(path.join(__dirname,'../docs/'+name+'.csv'),'utf8').trim().split(/\r?\n/);
 const keys=head.split(',');
 return lines.map(s=>Object.fromEntries(s.split(',').map((v,i)=>[keys[i],v])))
}
const stocks=read('reserves-1000.0');
const rows=[read('field-1000.0').map((r,i)=>({...r,...stocks[i]})),read('field-1100.0')];
function play(w,tally){
 for(let day=0;day<30;day++){
  for(let j=0;j<120;j++)R.step(w,false);
  G.reserve(w,tally)
 }
 R.validateImport(w)
}
function matches(w,before,r,ledger){
 const b=w.school1000;
 const actual={people:w.people.length,missed:w.commons.stats.shortMeals,starved:w.totals.hunger,tools:w.totals.made,lessons:w.totals.taught,cargo:w.ferry.carried,
  school:b?.lessons||0,practice:b?.proofs||0,relays:b?.relays||0,expiry:b?.expired||0,chain:b?.longest?.line.join('>')||'-',
  food:b?.extra[0]||0,water:b?.extra[1]||0,raw:b?.extra[2]||0,waterStock:ledger.water,foodStock:ledger.food,
  usesThisCycle:(w.crafts900?.total||0)-before,linkedTotal:w.crafts900?.linked||0};
 return Object.entries(actual).every(([k,x])=>String(x)===r[k])
}
function audit(seed,data){
 G.install(null);
 const start=R.start700(seed),saved=[];
 function search(i,base,parent,counter,net,features,tally){
  if(i===data.length){saved.push(tally);return}
  const row=data[i],profile=Y.profile(base);
  G.install(parent.edition?parent:null);
  const restore=()=>{
   G.counts.splice(0,5,...features.counts);
   G.observed.forEach((x,j)=>{x.splice(0,x.length,...structuredClone(features.values[j]))})
  };
  restore();
  let candidate,school;
  for(let j=0;j<+row.batches;j++){
   candidate=G.generate(parent,profile,counter++,net);net=candidate.net;
   school=G.school.invent(base,parent.school,net)
  }
  if(net.steps!==+row.neuralSteps||school.report.examples!==+row.examples||school.report.changed.filter(Boolean).length!==+row.revisions)return;
  const all={...candidate.plan,school:school.program,crafts:row.modules.split('|').map(k=>[...k].map(Number))};
  const keep={...all,rules:parent.rules,route:parent.route};
  const choices=+row.accepted?(JSON.stringify(keep)===JSON.stringify(all)?[all]:[all,keep]):[parent];
  for(const p of choices){
   assert(G.valid(p)&&p.edition===+row.version);restore();G.install(p.edition?p:null);
   const world=JSON.parse(JSON.stringify(base)),total={...tally};
   play(world,total);
   if(!matches(world,base.crafts900?.total||0,row,total))continue;
   const stage={counts:[...G.counts],values:structuredClone(G.observed)};
   search(i+1,world,p,counter,structuredClone(net),stage,total)
  }
 }
 search(0,start,G.seedPlan(),0,null,{counts:[0,0,0,0,0],values:[[],[],[],[],[]]},G.ledger());
 assert(saved.length,'Unmatched trajectory '+seed);
 assert(saved.every(t=>JSON.stringify(t)===JSON.stringify(saved[0])),'Ambiguous coverage '+seed);
 return saved[0]
}
console.log('seed,controller,lives,waterGap,foodGap');
for(let i=Number(process.argv[2]||0);i<12;i+=Number(process.argv[3]||1)){
 const seed=81+701*i;
 for(let v=0;v<2;v++){
  const sample=rows[v].filter(r=>+r.seed===seed);assert.equal(sample.length,4);
  const t=audit(seed,sample);
  console.log([seed,v?1100:1000,t.lives,t.waterGap,t.foodGap].join(','))
 }
}
