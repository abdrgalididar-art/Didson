// Find the first dispatch where only replacing the source changes the chosen destination or cargo.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const R=require('../ui/united.js'),Y=require('../ui/ego-shipyard.js'),V=require('../ui/ego-village.js'),P=require('../ui/ego-portable.js');
const active=R.ferry.policy,original={...active};
const initial={score:x=>x[1],revision:0,tape:[1]};
const runtime=P.lib.map(k=>fs.readFileSync(path.resolve(__dirname,'../ui',k+'.js'),'utf8')).join('\n;\n');
const save=w=>JSON.stringify({format:'genesis-world-1',world:{tick:w.tick,united:w}});
const out=process.argv[2];
function simulate(seed){
 const w=R.start700(seed);
 for(let i=0;i<140*120;i++){
  if(w.tick%120===60&&w.day>12&&w.homes.filter(x=>x.active).length>=3){
   const old=structuredClone(w),sim=structuredClone(w);
   Object.assign(active,initial);
   try{R.step(old)}finally{Object.assign(active,original)}
   R.step(sim);R.validateImport(old);R.validateImport(sim);
   const a=old.ferry.ship,b=sim.ferry.ship;
   if(a&&b&&(a.b!==b.b||a.k!==b.k)&&a.a!==b.a){
    const record=q=>({from:w.homes[q.a].name,to:w.homes[q.b].name,cargo:q.k?'вода':'еда',items:q.load.map(u=>u.n),end:q.end});
    const proof={seed,day:w.day+1,tick:w.tick,before:record(a),after:record(b)};
    fs.mkdirSync(out);
    fs.writeFileSync(path.join(out,'Genesis-700-world.json'),save(w));
    fs.writeFileSync(path.join(out,'Genesis-700-workshop.html'),V.build(w,runtime));
    fs.writeFileSync(path.join(out,'first-route.json'),JSON.stringify(proof,null,2)+'\n');
    const load=JSON.parse(save(w)).world.united;R.step(load);
    assert.deepEqual(save(load),save(sim));
    while(load.ferry.ship)R.step(load);
    R.validateImport(load);assert(load.ferry.log[0].ok);
    console.log(JSON.stringify(proof));return true
   }
  }
  R.step(w)
 }
 return false
}
assert([6,18,16,72101,72102,72103,72104].some(simulate));
