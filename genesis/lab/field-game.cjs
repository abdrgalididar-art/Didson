'use strict';
const R=require('../ui/united.js'),D=require('../ui/ego-discovery.js'),P=require('../ui/ego-purpose.js'),B=require('../ui/ego-experience.js'),M=require('../ui/ego-foraging.js');
require('../ui/ego-research.js');const Q=globalThis.EgoResearch;
const copy=w=>JSON.parse(JSON.stringify(w));
function start(seed,kind='live'){
 const w=R.start700(seed);
 B.ensure(w.ego);P.enable(w);D.enable(w);
 if(kind!=='original')R.selfStudy(w);
 return w
}
function step(w){
 if(w.tick%8===0){
  const q=Q.question(w);
  if(q)Q.resolve(w,q,null,R.ego.measure,'disabled')
 }
 R.step(w)
}
function run(seed,days=25,kind='live',show=false){
 let w=start(seed,kind);
 const firstSeed=w.seed;
 let k={seed,days,kind,trips:0,goal:0,units:0,priority:0,loss:0,effort:0,changes:0,path:0,cook:0,rehearsal:0,error:0,waiting:0,tired:0};
 for(let t=0;t<days*120&&!w.ended;t++){
  const n=w.agency?.closed;
  step(w);
  if(w.agency&&w.agency.closed>n)for(const r of w.agency.reasons.slice(0,w.agency.closed-n)){
   k.trips++;k.units+=r.kept;k.loss+=r.lost;k.goal+=+(r.site===r.goal&&r.kept>0);
   if(r.goal===r.site)k.priority+=r.kept;
   k.changes+=+(r.redoBefore!==r.redoAfter);k.error+=Math.abs(r.expected-r.kept);
   if(show&&r.at<1000)console.error('trip',r.at,r.by,r.id,r.goal,r.packed,r.kept,r.redoBefore,r.redoAfter,r.expected)
  }
  if(t%120===119){
   k.tired+=w.people.filter(x=>x.energy<25).length;
   if(show||w.day%5===0)R.validateImport(w);
   if(show&&w.day%25===0)console.error('day',w.day,w.people.length,Buffer.byteLength(JSON.stringify(w)),w.commons.stats.shortMeals,w.ego.discovery.built)
  }
 }
 R.validateImport(w);
 Object.assign(k,{firstSeed,miss:w.commons.stats.shortMeals,hunger:w.totals.hunger,people:w.people.length,effort:w.totals.effort,
  path:w.ego.discovery.built,cook:w.ego.purpose.starts,rehearsal:w.agency?.probes||0,bytes:Buffer.byteLength(JSON.stringify(w)),trials:w.ego.stats.tried,attempts:w.agency?.attempts});
 return k
}
if(require.main===module){
 let [mode='live',n='1',day='25',seed='81',skip='4051']=process.argv.slice(2);
 for(let i=0;i<+n;i++)console.log(JSON.stringify(run(+seed+i*(+skip),+day,mode,n==='1')))
}
module.exports={R,M,P,B,D,Q,start,step,run,copy};
