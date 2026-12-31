// A causal intervention at a fixed world snapshot. Restore only the matrices.
// Preserve RNG streams, update counters, jobs in flight, experience and memories.
'use strict';
const R=require('../ui/united.js'),D=R.city,assert=require('node:assert/strict');
const copy=x=>JSON.parse(JSON.stringify(x)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function originals(seed,days){
 const w=R.start600(seed),c=D.get(w),base={net:copy(c.net),workers:{}};
 for(let i=0;i<=days*120;i++){
  if(i%120===0)for(const [id,b]of Object.entries(c.minds))if(!base.workers[id]){
   assert.equal(b.net.steps,0);assert(!b.mentor);base.workers[id]=copy(b.net)
  }
  if(i<days*120)R.step(w)
 }
 R.validateImport(w);return {w,base}
}
function restore(w,base,mode){
 const c=D.get(w);let changes=0,arrays=0;
 const swap=(b,start)=>{
  let changed=false;
  for(const key of ['a','b']){
   for(let i=0;i<b[key].length;i++)for(let j=0;j<b[key][i].length;j++){
    if(b[key][i][j]!==start[key][i][j]){changes++;changed=true}
   }
   b[key]=copy(start[key])
  }
  if(changed)arrays++
 };
 if(mode==='generator')swap(c.net,base.net);
 if(mode==='people')for(const [id,m] of Object.entries(c.minds))swap(m.net,base.workers[id]);
 R.validateImport(w);return {arrays,changes}
}
function state(w){
 const c=D.get(w),q=c.counters;
 return {day:w.day+1,people:w.people.length,meals:q.cooked,deals:q.deals,teach:q.classes,miss:w.commons.stats.shortMeals,edition:c.edition,tests:q.trials,rollbacks:q.rolled,rules:c.rules}
}
function choice(a,b){
 const x=D.get(a),y=D.get(b);
 if(x.counters.trials!==y.counters.trials||!same(x.history[0]?.rows,y.history[0]?.rows))return {day:a.day+1,tick:a.tick,type:'proposal',a:x.history[0]?.rows,b:y.history[0]?.rows};
 for(let i=0;i<a.people.length;i++){
  const p=a.people[i],q=b.people[i],u=p?.work,v=q?.work;
  if(u?.kind!=='city600'&&v?.kind!=='city600')continue;
  if(u?.action!==v?.action||u?.form!==v?.form||u?.dest!==v?.dest)return {day:a.day+1,tick:a.tick,type:'job',id:p.id,place:a.homes[p.home].name,a:p.job,b:q?.job,action:[u?.action,v?.action]}
 }
 return null
}
function compare(seed=18,days=43,horizon=20){
 const {w,base}=originals(seed,days),before=state(w);
 const alt=['people','generator'].map(mode=>{
  const b=copy(w),swapped=restore(b,base,mode);assert.deepEqual(before,state(b));
  return {mode,b,swapped,first:null}
 });
 for(let n=0;n<120*horizon;n++){
  R.step(w);
  for(const t of alt){
   R.step(t.b);
   if(!t.first)t.first=choice(w,t.b)
  }
 }
 for(const t of alt){R.validateImport(t.b);t.after=state(t.b);delete t.b}
 R.validateImport(w);return {seed,before,after:state(w),alt}
}
module.exports={compare,originals,restore,state,choice};
if(require.main===module){
 const [seed,days,horizon]=process.argv.slice(2).map(Number);
 console.log(JSON.stringify(compare(seed,days,horizon),null,2))
}
