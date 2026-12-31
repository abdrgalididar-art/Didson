// Paired real-time sim runs. Only external inputs are loose items on the map.
// Each branch starts from the same serialized world at the selected day.
'use strict';
const assert=require('node:assert/strict');
const G=require('../ui/ego-genome.js'),R=require('../ui/united.js'),K=R.contact;
const seeds=[81,6,22,42,100,4988,2,3,19,23,29,37,54,97,177,400,905,3000,3003,8102,16003,58173,81101,81103];
const modes=['none','remote','burst','silence','place','follow','withdraw'];
const clone=v=>JSON.parse(JSON.stringify(v));
function run(seed,day=0){
 G.install(null);G.counts.fill(0);G.observed.forEach(v=>v.length=0);
 const original=R.start700(seed);
 while(original.tick<day*120)R.step(original);
 R.validateImport(original);
 const make=mode=>{
  const w=clone(original),home=w.homes.find(h=>h.active),remote={x:690,y:250};
  const next=n=>{for(let i=0;i<n;i++)R.step(w);R.validateImport(w)};
  const locations=[],visits=new Set();
  function give(loc){assert(R.gift(w,0,loc.x,loc.y));R.validateImport(w)}
  if(mode!=='none')give(mode==='remote'?remote:home);
  if(mode==='burst')give(home);
  next(120);
  if(mode!=='none'&&mode!=='burst')give(mode==='remote'?remote:home);
  const host=w.contact1200?.host||'',find=()=>w.people.find(x=>x.id===host);
  let asktick=0,stopped=0,shared=0,care=0,rest=0;
  const t0=original.tick,trail=[];
  for(let j=0;j<40;j++){
   next(60);
   const c=w.contact1200,s=c?.sign,a=find();
   if(a&&s?.lit&&!visits.has(s.lit)){
    visits.add(s.lit);locations.push([s.x,s.y]);
    if(!asktick)asktick=s.lit-t0
   }
   if(s?.lit&&a&&['place','follow','withdraw'].includes(mode)&&!(mode==='withdraw'&&c.attempt>2)){
    const t=mode==='place'?s.old:s;
    if(K.sees(a,t))give(t)
   }
   if(c?.log.find(e=>e.event===6))care=1;
   if(c?.log.find(e=>e.event===7))rest=1;
   if(c?.log.find(e=>e.event===8))shared=1;
   if(host&&!c?.host&&!stopped)stopped=w.tick-t0;
   if(a&&a.inquiry.results.length>trail.length)trail.push(...a.inquiry.results.slice(trail.length))
  }
  const final=find(),result=trail.join('')||'-',first=locations[0]||[];
  if(!day){
   if(mode==='none'||mode==='remote')assert(!w.contact1200);
   if(mode==='burst')assert(!host&&!asktick);
   if(mode==='silence')assert.equal(result,'33');
   if(mode==='follow')assert.equal(result,'1111');
   if(mode==='place')assert.equal(result,'22');
   if(mode==='withdraw')assert.equal(result,'1133')
  }
  return {seed,day,mode,host:host||'-',asktick,signs:visits.size,distinct:new Set(locations.map(a=>a.join('.'))).size,x:first[0]??'',y:first[1]??'',results:result,belief:final?K.belief(final.inquiry):-1,care,rest,shared,moved:+!!w.contact1200?.log.some(x=>x.event===12),abandoned:+!!w.contact1200?.log.some(x=>x.event===13),unseen:+!!w.contact1200?.log.some(x=>x.event===14),stopped,people:w.people.length,gifts:w.totals.gifts}
 };
 return modes.map(make)
}
if(require.main===module){
 const [from=0,to=seeds.length,day=0]=process.argv.slice(2).map(Number);let once=true;
 for(const seed of seeds.slice(from,to)){
  for(const row of run(seed,day)){
   if(once){console.log(Object.keys(row).join(','));once=false}
   console.log(Object.values(row).join(','))
  }
 }
}
module.exports={seeds,modes,run};
