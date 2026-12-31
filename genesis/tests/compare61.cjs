// Same 300 held-out starts per arm. Pass a 60.0 realms.js as first argument for the baseline.
// Columns: serial, days, alive, depth, continued, applied, improvements, shortageDays,
// deathsFromShortage, basic, variants, pupilUse, fromLesson, twoStage, attempts, successful.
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
  return [n,d.day,d.people.length,d.deep,d.stats.continued,d.stats.applied,d.stats.better,d.stats.short,d.stats.hunger,d.methods.length,d.advances?.length||0,d.stats.pupilUse||0,d.stats.fromLesson||0,d.stats.second||0,d.stats.prototypes||0,d.stats.upgrades||0];
 }`);
return run('let rows=[];for(let j='+first+';j<'+(first+n)+';j++){s.tick=3000;rows.push(simulate(j))}rows')
}

const off=raw.replace('&&prototype(d,a,need)','&&false');
if(off===raw)throw Error('Missing control');
const arms=[['release',raw],['noUpgrade',off]];
if(process.argv[2])arms.push(['previous',fs.readFileSync(process.argv[2],'utf8')]);
for(const [name,source] of arms){
 const rows=evaluate(source,401,300);
 console.log(name,rows.filter(x=>x[2]>0).length,rows[0].map((_,i)=>rows.reduce((s,x)=>s+x[i],0)));
 if(process.argv[3])fs.writeFileSync(require('node:path').join(process.argv[3],name+'.json'),JSON.stringify(rows))
}
