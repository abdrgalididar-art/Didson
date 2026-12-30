const {load,assert}=require('./harness.cjs'),fs=require('node:fs');
const fresh=()=>load(new Map(),...Array(26).fill(true),{seed:+process.argv[2],isolated:true,start:'origin'}).run;
const run=fresh(),copy=fresh(),limit=+(process.argv[3]||30000);
run(`batching=true;GenesisRealms.enable(s);const R=GenesisRealms,r=s.life.realms;let cargo=0,errors=0;
function audited(){
 const pending=Object.values(r.jobs).filter(j=>j.type==='trade'&&!j.cargo);
 step(true);
 for(const j of pending)if(j.cargo)cargo++;
 if(s.tick%120)return;
 const d=r.settlement;
 if(d){
 if(d.serial!==d.stats.dead+d.people.length||d.stock.some(x=>x<0)||d.wild.some(x=>x<0)||d.people.length>12)throw Error('balance '+s.tick)
 }
 if(Object.values(r.people).some(p=>p.voice&&r.people[p.voice]?.home!==p.home))throw Error('votes');
 const units=r.homes.flatMap(h=>h.stock).concat(Object.values(r.people).map(x=>x.property),Object.values(r.jobs).map(j=>j.cargo)).filter(Boolean);
 if(new Set(units.map(x=>x.n)).size!==units.length)throw Error('double spend')
}`);
for(let t=5000;t<=limit;t+=5000){
 run('for(let i=0;i<5000;i++)audited()');
 const raw=run('exportWorld()'),v=JSON.parse(raw).world.life,r=v.realms,d=r.settlement;
 assert(copy('importWorld('+JSON.stringify(raw)+')'));
 assert.deepEqual(JSON.parse(copy('exportWorld()')).world.life.realms,r);
 console.log(JSON.stringify({t,people:v.population.members.length+2,discoveries:v.discoveries.entries.length,moves:r.stats.moves,trades:r.stats.trades,asked:v.fieldwork.stats.asked,applied:v.fieldwork.stats.student,cargo:run('cargo'),settlement:d&&[d.day,d.people.length,d.deep,d.methods.length,d.stats]}));
 if(t===limit&&process.argv[4])fs.writeFileSync(process.argv[4],raw);
}
