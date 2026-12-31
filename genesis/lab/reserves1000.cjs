// Re-observe earlier trajectories without changing their controller or teaching rules.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {run}=require('./field1000.cjs'),G=require('../ui/ego-genome.js');
const data=fs.readFileSync(path.join(__dirname,'../docs/field-1000.0.csv'),'utf8').trim().split(/\r?\n/);
console.log('seed,day,waterStock,foodStock');
for(let i=Number(process.argv[2]||0);i<12;i+=Number(process.argv[3]||1)){
 const rows=[],seed=81+701*i;
 const sample=run(seed,4,w=>{
  if(w.tick%3600===0){
   const stocks=G.ledger();G.reserve(w,stocks);rows.push([seed,w.day,stocks.water,stocks.food])
  }
 });
 assert.equal(rows.length,4);
 for(const j of [0,1,2,3]){
  assert(data.includes(sample[j].join(',')),'Prior simulation differs '+seed+' '+j);
  console.log(rows[j].join(','))
 }
}
