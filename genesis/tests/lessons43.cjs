// Passive study of each demonstration through the next deliveries.
// Run in either release's tests/ directory with the corresponding harness.
const {load,read,assert}=require('./harness.cjs');
const seed=+process.argv[2]||42;
const {run}=load(new Map(),...Array(26).fill(true),{seed,start:'origin',isolated:true});
run(`batching=true;
const study43=[],trips43=[],events43=[];
const originalStudy=GenesisFieldwork.start;
GenesisFieldwork.start=function(w,a,id,j,dest){
 const v=w.life.fieldwork, c=lifeMatch(w,j.uid);
 const distance=townRange(c,dest);
 const cases=study43.filter(r=>r.id===id&&!r.success&&v.people[id]?.known.some(x=>x.tick===r.tick&&x.key===r.key));
 const loose=w.objects.filter(o=>!o.special&&o.uid!==j.uid&&!optionalParts(w,id).has(o.uid)).map(x=>x.i);
 const trip={tick:w.tick,id,cargo:j.type,uid:j.uid,mass:j.mass,distance};
 const possible=cases.map(r=>v.rigs.some(u=>u.key===r.key)||r.parts.every(i=>loose.filter(n=>n===i).length>=r.parts.filter(n=>n===i).length));
 originalStudy(...arguments);
 trip.key=v.tasks[id]?.key;trips43.push(trip);
 cases.forEach((r,n)=>{
   r.deliveries++;
   if(distance>=36){
    r.long++;if(possible[n])r.available++;
    if(r.key===trip.key)r.attempts++;
   }
 });
};
function track43(){
 const f=s.life.fieldwork;
 for(const e of f.log){
  if(e.tick!==s.tick)break;
  events43.push(e);
  if(e.kind==='lesson') study43.push({tick:s.tick,id:e.to,from:e.id,key:GenesisFieldwork.evaluate(e.parts).key,parts:e.parts,deliveries:0,long:0,available:0,attempts:0});
  if(e.kind==='student'){
   const row=study43.findLast(r=>r.id===e.id&&r.key===GenesisFieldwork.evaluate(e.parts).key&&r.from===e.from);
   if(row)row.success=e.tick;
  }
 }
}`);
for(let k=0;k<10;k++)run('for(let i=0;i<10000;i++){step(true);track43()}');
const data=read(run,'({tick:s.tick,lessons:study43,trips:trips43,actions:events43,field:s.life.fieldwork.stats,catalog:s.life.discoveries.entries.length,delivered:s.life.logistics.delivered})');
assert.equal(data.lessons.length,data.field.lesson);
assert.equal(data.lessons.filter(r=>r.success).length,data.field.student);
const reasons={};
for(const r of data.lessons){
 const category=r.success?'exact':r.attempts?'tried':r.available?'available':r.long?'missing':r.deliveries?'short':'none';
 reasons[category]=(reasons[category]||0)+1;
}
console.log(JSON.stringify({seed,reasons,...data}));
