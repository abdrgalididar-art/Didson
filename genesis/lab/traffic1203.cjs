// No play state or connection required. Run with Node from genesis.
// node lab/traffic1203.cjs 0 1          -> live, all 12 independent worlds
// node lab/traffic1203.cjs 0 1 observe  -> learn, withhold forecast at ranking only
// Compare the online model with a frozen snapshot on the same future traffic.
// Forecasts crossing the freeze are deliberately excluded from that comparison.
'use strict';
const {readFileSync}=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const R=require('../ui/united.js'),D=require('../ui/ego-discovery.js'),B=require('../ui/ego-experience.js'),P=require('../ui/ego-purpose.js');
require('../ui/ego-research.js');
const Q=globalThis.EgoResearch;
function observeOnly(){
 const src=readFileSync(path.join(__dirname,'../ui/ego-discovery.js'),'utf8'),local={},gate='const use=trust(b).ok;';
 assert.equal(src.split(gate).length,2);
 vm.runInNewContext(src.replace(gate,'const use=false;'),local);
 D.daily=local.EgoDiscovery.daily
}
function measure(seed,mode){
 const w=R.start700(seed);B.ensure(w.ego);P.enable(w);
 const b=D.enable(w),shadow=new WeakMap(),routes=new Map();
 let frozen;
 for(let period=1;period<=5;period++){
  const before={...b};
  const row={seed,period,mode,n:0,hits:0,net:0,base:0,paired:0,continuing:0,stationary:0,local:0,frequency:0};
  if(period===2)frozen={weights:b.weights.slice()};
  for(let j=0;j<12000;j++){
   if(w.tick%8===0){const q=Q.question(w);if(q)Q.resolve(w,q,null,R.ego.measure,'disabled')}
   const evening=w.tick%120===119;
   const due=evening?b.tracks.filter(t=>t.check?.until===w.day+1).map(t=>[t.i*40+t.e,t.check]):[];
   R.step(w);
   if(!evening)continue;
   for(const [key,q] of due){
    const y=+(q.n>=3),err=x=>(x-y)**2;
    row.n++;row.hits+=y;row.net+=err(q.forecast);row.base+=err(q.base);
    if(shadow.has(q)){
     const [fixed,local]=shadow.get(q);
     row.paired++;row.continuing+=err(q.forecast);row.stationary+=err(fixed);row.local+=err(local);row.frequency+=err(q.base)
    }
    const prev=routes.get(key)||[0,0];prev[0]+=y;prev[1]++;routes.set(key,prev)
   }
   if(frozen)for(const t of b.tracks){
    const q=t.check;if(!q||q.until!==w.day+6)continue;
    // Historical success on this route with three prior observations at the global rate.
    const [hits,n]=routes.get(t.i*40+t.e)||[0,0];
    shadow.set(q,[D.predict(frozen,q.x),(hits+3*q.base)/(n+3)])
   }
  }
  R.validateImport(w);
  assert.equal(row.n,b.seen-before.seen);assert.equal(row.hits,b.hits-before.hits);
  Object.assign(row,{plans:b.started-before.started,ranked:b.judged-before.judged,changed:b.changed-before.changed,
   built:b.built-before.built,kept:b.kept-before.kept,removed:b.removed-before.removed});
  console.log(JSON.stringify(row))
 }
}
if(require.main===module){
 const start=Number(process.argv[2]||0),stride=Number(process.argv[3]||1),observe=process.argv[4]==='observe';
 assert(Number.isSafeInteger(start)&&start>=0&&Number.isSafeInteger(stride)&&stride>0);
 if(observe)observeOnly();
 for(let i=start;i<12;i+=stride)measure(27182818+9973*i,observe?'base':'live')
}
