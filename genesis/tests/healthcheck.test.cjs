const {test}=require('node:test'),assert=require('node:assert/strict');
const H=require('../ui/healthcheck.js');
function fixture(){
 const p={members:[{id:'C1'}],territories:{jobs:{C2:{kind:'build',ids:[1,2],start:10}},stats:{cancelled:0},outposts:[]},
  exchange:{jobs:{C1:{kind:'deliver',token:'E1',start:1}},tokens:[{id:'E1',owner:'C1',state:'carried'}]},regional:{routes:{C1:{destination:'O9',start:20}},stats:{failed:0}},
  governance:{proposals:{food:{proposer:'C2',tick:5}},next:{food:0}}};
 const w={tick:1400,objects:[{uid:1,i:3,x:10,y:10},{uid:2,i:25,x:20,y:20}],life:{population:p,healthcheck:H.restore(null,1400)}};
 return {w,p};
}
test('audit is read-only and reports measured bytes, jobs, refs and orphaned routes',()=>{
 const {w,p}=fixture(),before=JSON.stringify(w);const r=H.audit(w,p,{objectCap:46});
 assert.equal(JSON.stringify(w),before);
 assert.equal(r.metrics.serializedBytes,Buffer.byteLength(before,'utf8'));assert.equal(r.metrics.objects,2);
 assert.equal(r.metrics.jobs,4);assert.equal(r.metrics.objectCap,46);
 assert.ok(r.issues.some(x=>x.module==='territories'&&x.reason==='dead-owner'&&x.recoverable));
 assert.ok(r.issues.some(x=>x.module==='exchange'&&x.reason==='expired'&&!x.recoverable));
 assert.ok(r.issues.some(x=>x.module==='regional'&&x.reason==='missing-destination'));
});
test('recover releases only genuine orphan bookkeeping, retains physical cargo and all history',()=>{
 const {w,p}=fixture();p.territories.log=[{kind:'build',parts:[1,2],tick:0}];
 const objects=JSON.stringify(w.objects),tokens=JSON.stringify(p.exchange.tokens),history=JSON.stringify(p.territories.log);
 const r=H.recover(w,p);
 assert.equal(r.recovered,3);assert.equal(p.territories.jobs.C2,undefined);
 assert.equal(p.regional.routes.C1,undefined);assert.equal(p.governance.proposals.food,undefined);
 assert.ok(p.exchange.jobs.C1);assert.equal(JSON.stringify(w.objects),objects);assert.equal(JSON.stringify(p.exchange.tokens),tokens);
 assert.equal(JSON.stringify(p.territories.log),history);assert.equal(w.life.healthcheck.log.length,3);
 assert.equal(H.recover(w,p).recovered,0);
});
test('physical reservation collisions and duplicate UID are reported, never solved by deleting parts',()=>{
 const {w,p}=fixture();w.objects.push({...w.objects[0]});
 p.territories.jobs={C1:{kind:'build',ids:[1,2],start:1399}};
 w.life.materials={jobs:{C1:{started:1399,inputUid:1,tool:{ids:[2]}}}};
 const report=H.audit(w,p);assert.ok(report.issues.some(x=>x.reason==='duplicate-uid'));assert.ok(report.issues.some(x=>x.reason==='shared-reservation'));
 const before=JSON.stringify(w.objects);H.recover(w,p);assert.equal(JSON.stringify(w.objects),before);
 assert.ok(p.territories.jobs.C1);assert.ok(w.life.materials.jobs.C1);
});
test('known cancellation API called only for missing/dead/expired exact current jobs',()=>{
 const {w,p}=fixture(),done=[];
 global.GenesisMaterials={cancel(state,id,tick){done.push({id,tick});delete state.jobs[id];return true}};
 try{
  w.life.materials={jobs:{A:{started:1390,inputUid:999},B:{started:1390,inputUid:2}}};
  H.recover(w,p);assert.deepEqual(done,[{id:'A',tick:1400}]);assert.ok(w.life.materials.jobs.B);
 }finally{delete global.GenesisMaterials}
});
test('deterministic sampling and peaks, bounded restoration, no wall-clock dependency',()=>{
 const {w,p}=fixture();w.note='қазақша 🌱';let r=H.after(w,p,{recover:false});
 assert.ok(r);assert.equal(H.status(w).audits,1);
 assert.equal(H.after(w,p,{recover:false}),null);w.tick+=239;assert.equal(H.after(w,p),null);
 w.tick++;w.objects.push({uid:3,i:1});r=H.after(w,p,{recover:false});assert.equal(H.status(w).audits,2);
 assert.equal(H.status(w).peaks.objects,3);assert.ok(r.metrics.serializedBytes>0);
 const restored=H.restore(JSON.parse(JSON.stringify(w.life.healthcheck)),w.tick);assert.equal(restored.audits,2);
 assert.equal(restored.peaks.objects,3);
 const malformed=H.restore({audits:-2,log:new Array(100).fill({module:'x',reason:'dead-owner',owner:'A',tick:0,recovered:true})},w.tick);
 assert.equal(malformed.audits,0);assert.ok(malformed.log.length<=H.MAX_LOG);
});
test('large malformed maps are scan-bounded; unseen physical IDs and personal plan timeouts cannot trigger deletion',()=>{
 const {w,p}=fixture();w.objects=Array.from({length:300},(_,i)=>({uid:i+1,i:3}));
 p.territories.jobs={C1:{kind:'build',ids:[280,290],start:1390}};
 p.lifeplans={people:{C1:{plan:{kind:'crafting',started:0,limit:100}}}};
 const report=H.audit(w,p,{serialize:false});assert.equal(report.metrics.objects,300);assert.equal(report.metrics.scannedObjects,256);
 assert.ok(report.metrics.truncated>0&&report.issues.some(x=>x.module==='world'&&x.reason==='audit-limit'));
 assert.ok(report.issues.some(x=>x.module==='lifeplans'&&x.reason==='stage-overdue'&&!x.recoverable));
 assert.ok(!report.issues.some(x=>x.module==='territories'&&x.reason==='missing-ref'));
 H.recover(w,p);assert.ok(p.territories.jobs.C1);assert.ok(p.lifeplans.people.C1.plan);
});
