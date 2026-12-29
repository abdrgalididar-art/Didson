const {load,test,assert,read}=require('./harness.cjs');
test('18.0 actual witnessed vocational work reaches younger residents during autonomous progression',()=>{
 const {run}=load(new Map(),...Array(13).fill(true));run('window.onWorldFrame=()=>{};batching=true;for(let i=0;i<10000;i++)step(true)');
 const p=read(run,'({lessons:s.life.population.apprentice.lessons,family:s.life.population.apprentice.family,generations:s.life.population.apprentice.generations,log:s.life.population.apprentice.log.length,profiles:Object.keys(s.life.population.apprentice.profiles).length,pop:s.life.population.members.length})');assert.ok(p.lessons>0&&p.family>0&&p.generations>0);assert.ok(p.log<=48&&p.profiles===p.pop+2);assert.equal(run('importWorld(exportWorld())'),true);assert.equal(run('s.life.population.apprentice.lessons'),p.lessons);
});
