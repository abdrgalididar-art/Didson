const {test,assert,read}=require('./harness.cjs');
const scene=require('./mentor46.cjs');
test('46 · the pupil walks without reserving a rig or receiving knowledge at a distance',()=>{
 const r=scene();
 r('advance46(6)');
 assert.equal(r('v46.stats.asked'),1);
 assert.equal(r('v46.stats.answered'),0);
 assert.equal(r('v46.rigs.length'),1);
 assert(!r('v46.people.B?.known.length'));
 assert(Math.abs(r('s.peer.x')-115.8)<1e-6);
 assert(Math.abs(r('order46.job.effort')-.016*19.2)<1e-6);
});
test('46 · restore while searching, after meeting and on the road preserves the paid detour',()=>{
 const r=scene(),control=scene();control('advance46(140)');
 for(const n of [6,14,15]){
  r('advance46('+n+')');
  const before=read(r,'s.life.fieldwork');
  assert(r('importWorld(exportWorld())'));
  assert.deepEqual(read(r,'s.life.fieldwork'),before);
 }
 r('advance46(105)');
 assert.deepEqual(read(r,'s.life.learning'),read(control,'s.life.learning'));
 assert.equal(r('s.life.fieldwork.stats.student'),1);
 assert.equal(r('s.life.learning.lessons[0].state'),'used');
 assert(r('s.life.learning.lessons[0].request.walked>50'));
});
test('46 · cancelled trips, fleeing mentors, missing rig and thirst do not award a lesson',()=>{
 for(const change of ['s.x=330','v46.rigs=[]','s.peer.thirst=40','GenesisLogistics.cancel(s.life.logistics,"B",s.tick)']){
  const r=scene();r('advance46(2);'+change+';advance46(1);GenesisFieldwork.after(s)');
  assert.equal(r('v46.stats.missed'),1,change);
  assert(!r('v46.seeking.B'));assert(!r('v46.stats.student'));assert(!r('v46.stats.answered'));
 }
});
test('46 · invalid references cannot manufacture knowledge or bind a different cargo',()=>{
 for(const change of ['q.teacher="B"','q.uid++','q.key="bogus"','q.walked=111','q.started++']){
  const r=scene();r('advance46(4)');
  assert(r('(()=>{const x=JSON.parse(exportWorld()),q=x.world.life.fieldwork.seeking.B;'+change+';return importWorld(JSON.stringify(x))})()'));
  assert(!r('s.life.fieldwork.seeking.B'));assert(!r('s.life.learning.lessons.length'));
 }
});
test('46 · ordinary simulation completes a requested lesson after restart',()=>{
 const r=scene();r('advance46(6)');assert(r('importWorld(exportWorld())'));
 r('for(let i=0;i<140;i++)step(true)');
 assert.equal(r('s.life.fieldwork.stats.student'),1);
 assert.equal(r('s.life.learning.lessons.find(e=>e.request).state'),'used');
});
