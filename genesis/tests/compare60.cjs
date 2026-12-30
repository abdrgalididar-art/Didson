// Paired experiment. Run in a disposable VM. Only the second arm disables teaching.
// Each row contains initial serial, days lived, population, deepest generation,
// practice after mentor death, learned applications, improved trials, short days,
// shortage deaths and distinct successful designs.
const fs=require('fs'),{load}=require('./harness.cjs');
const raw=fs.readFileSync(require('node:path').join(__dirname,'../ui/realms.js'),'utf8');
function evaluate(src,first=1,n=100){
const {run}=load(new Map(),...Array(26).fill(true),{seed:3,isolated:true,start:'origin'});
run(src);
 run(`s.tick=3000;const R=GenesisRealms;s.life.population.members=[1,2].map(i=>({id:'C'+i,born:600,parent:'A'}));R.enable(s);const r=s.life.realms;r.people.C2.home=1;
 function simulate(n){
  delete r.settlement;r.serial=n;R.settlement(s);
  const d=r.settlement;
  for(let j=1;j<400&&d.people.length;j++){s.tick+=120;R.settlement(s)}
  if(d.people.length!==d.stats.born+2-d.stats.dead||d.stock.some(x=>x<0))throw Error(n)
  return [n,d.day,d.people.length,d.deep,d.stats.continued,d.stats.applied,d.stats.better,d.stats.short,d.stats.hunger,d.methods.length];
 }`);
return run('let rows=[];for(let j='+first+';j<'+(first+n)+';j++){s.tick=3000;rows.push(simulate(j))}rows')
}
for(const [label,src] of [['normal',raw],['noTeaching',raw.replace('if(safe&&!a.design','if(false&&!a.design')]]){
 if(label==='noTeaching'&&src===raw)throw Error('Control was not applied');
 const x=evaluate(src,101,300);console.log(label,x.filter(r=>r[2]).length,...[3,4,5,6,7,8,9].map(i=>x.reduce((s,r)=>s+r[i],0)/x.length));
 if(process.argv[2])fs.writeFileSync(require('node:path').join(process.argv[2],label+'60.json'),JSON.stringify(x))
}
