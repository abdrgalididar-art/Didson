const {load,test,assert,read}=require('./harness.cjs');
test('17.0 fresh world gathers and physically processes distinct materials with persistent identity',()=>{
 const {run}=load(new Map(),...Array(12).fill(true));run('window.onWorldFrame=()=>{};batching=true;for(let i=0;i<9000;i++)step(true)');
 const q=read(run,`({counts:s.life.materials.counts,harvest:s.life.materials.harvested,physical:s.objects.filter(o=>o.i>=41&&o.i<=43).map(o=>o.uid),ledger:Object.values(s.life.provenance.items).filter(r=>r.events.some(e=>e.kind==='transform'&&e.to===r.type)).length,objects:s.objects.length})`);
 assert.ok(q.counts.mill>0&&q.counts.shape>0&&q.counts.fire>0,JSON.stringify(q));assert.ok(q.harvest>0&&q.ledger>0);assert.equal(new Set(q.physical).size,q.physical.length);assert.ok(q.objects<=46);assert.equal(run('importWorld(exportWorld())'),true);
});
