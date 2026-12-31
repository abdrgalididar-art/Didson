// Repeated inputs across generations; no changes to a resident's decisions or needs.
'use strict';
const G=require('../ui/ego-genome.js'),R=require('../ui/united.js'),assert=require('node:assert/strict');
const seeds=[81,6,100,4988,42,8102,58173,81103];
function run(seed,days=180){
 G.install(null);G.counts.fill(0);G.observed.forEach(v=>v.length=0);
 let w=R.start700(seed);
 const residents=new Set(),reports=new Set();
 let trials=0,round=0,relocations=0,marks=0,ends=0,deaths=0,maxHistory=0,prior='',saves=0,block=0,peak=0;
 for(let i=0;i<days*4&&!w.ended;i++){
  const c=w.contact1200,s=c?.sign;
  const host=w.people.find(a=>a.id===c?.host);
  if(host){
   if(!prior){residents.add(host.id);trials++}
   if(s?.lit&&R.contact.sees(host,s)&&R.contact.sees(host,s.old)){
    const key=s.lit;
    if(!reports.has(key)){
     reports.add(key);marks++;
     let p=round%4===2?s.old:s;
     if(round%4!==3&&!(round%4===1&&c.attempt>2))R.gift(w,round%2,p.x,p.y)
    }
   }
  }else{
   if(prior){round++;ends++}
   const homes=w.homes.filter(h=>h.active&&w.people.some(x=>x.home===h.i&&x.age>=3));
   if(homes.length&&i%2===0){
    const h=homes[round%homes.length];R.gift(w,(i>>1)%2,h.x,h.y)
   }
  }
  prior=host?.id||'';
  for(let k=0;k<30&&!w.ended;k++)R.step(w);
  R.validateImport(w);block++;
  if(w.contact1200){
   const list=w.contact1200.log;
   for(const e of list)if(e.at>w.tick-30){if(e.event===12)relocations++;if(e.event===11)deaths++}
   maxHistory=Math.max(maxHistory,list.length);assert(list.length<=40);
   for(const a of w.people)if(a.inquiry)assert(a.inquiry.results.length<=6)
  }
  if(w.tick%600===0){
   const raw=JSON.stringify(w);
   peak=Math.max(peak,Buffer.byteLength(raw));
   w=JSON.parse(raw);R.validateImport(w);assert(raw===JSON.stringify(w));saves++
  }
 }
 return {seed,days:w.day,people:w.people.length,generation:w.depth,gifts:w.totals.gifts,trials,authors:residents.size,marks,ends,relocations,deaths,maxHistory,checks:block,saves,peak}
}
if(require.main===module){
 const [from=0,to=seeds.length]=process.argv.slice(2).map(Number);
 let first=true;
 for(const seed of seeds.slice(from,to)){
  const row=run(seed);
  if(first){console.log(Object.keys(row).join(','));first=false}
  console.log(Object.values(row).join(','))
 }
}
module.exports={run};
