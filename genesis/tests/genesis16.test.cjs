const {load,read,test,assert}=require('./harness.cjs');
const full=()=>load(new Map(),...Array(11).fill(true));
const advance=(run,n)=>run(`window.onWorldFrame=()=>{};batching=true;for(let i=0;i<${n};i++)step(true)`);
test('16.0 unattended integrated workshop produces multiple physical functions and applies actual benefits',()=>{
 const {run}=full();advance(run,6000);
 const result=read(run,`({kinds:[...new Set(s.life.technology.tools.map(t=>t.kind))],made:s.life.technology.made,used:s.life.technology.used,failed:s.life.technology.failed,delivered:s.life.technology.delivered,all:s.life.technology.tools.every(t=>t.ids.every(uid=>!!lifeMatch(s,uid))),unique:new Set(s.life.technology.tools.flatMap(t=>t.ids)).size===s.life.technology.tools.flatMap(t=>t.ids).length,roles:Object.values(s.life.population.vocations.profiles).filter(p=>p.role).length,history:s.life.technology.history.length,objects:s.objects.length})`);
 assert.ok(result.kinds.length>=3,JSON.stringify(result));assert.ok(result.used>0&&result.failed>0&&result.delivered>0);assert.ok(result.all&&result.unique);assert.ok(result.roles>=2);assert.ok(result.history<=192&&result.objects<=46);
 assert.equal(run('let saved16=exportWorld();importWorld(saved16)'),true);
 assert.equal(run('s.life.technology.tools.every(t=>t.ids.every(uid=>!!lifeMatch(s,uid)))'),true);
 advance(run,500);assert.ok(run('exportWorld().length<backupLimit'));
});
test('old crowded world retains every starting gift on import and records unknown rather than fabricated provenance',()=>{
 const legacy=load(new Map(),...Array(10).fill(true)),{run}=full();
 legacy.run(`window.onWorldFrame=()=>{};batching=true;while(s.objects.length<38)placeObject(s,3+(s.objects.length%16),30+s.objects.length*5,130);lifeObjectKeys(s);`);
 const old=legacy.run('exportWorld()');
 assert.equal(run('importWorld('+JSON.stringify(old)+')'),true);
 assert.equal(run('s.objects.length'),38);assert.equal(run('Object.values(s.life.provenance.items).every(r=>r.origin.kind===\'unknown\')'),true);
 assert.equal(run(`placeObject(s,21,150,120)&&GenesisProvenance.gift(s,s.objects.at(-1))`),true);
 assert.equal(run('s.life.provenance.items[s.objects.at(-1).provenanceId].origin.kind'), 'gift');
 advance(run,1800);assert.ok(run('s.objects.length<=46&&s.objects.filter(o=>!o.workshopRaw).length<=40'));
 assert.equal(run('importWorld(exportWorld())'),true);
});
