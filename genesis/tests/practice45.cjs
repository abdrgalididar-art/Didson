// Export the first independently completed lesson. No gifts or edits.
const {load,assert}=require('./harness.cjs');
const {run}=load(new Map(),...Array(26).fill(true),{seed:42,isolated:true,start:'origin'});
const raw=run(`(()=>{
 batching=true;
 while(s.tick<36000){
  step(true);
  if(s.life.fieldwork.stats.student)return exportWorld();
 }
})()`);
assert(raw);
const lesson=JSON.parse(raw).world.life.learning.lessons.find(r=>r.state==='used');
assert(lesson);
assert(run('importWorld('+JSON.stringify(raw)+')'));
assert(run('s.life.learning.lessons.some(e=>e.state==="used")'));
process.stdout.write(raw);
