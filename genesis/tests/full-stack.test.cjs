const {load,test,assert}=require('./harness.cjs');
test('all six autonomous subsystems coexist in a long finite world and persist together',()=>{
 const {run}=load(new Map(),true,true,true,true,true,true,true,true,true,true);
 run('window.onWorldFrame=()=>{};batching=true;for(let i=0;i<20000;i++)step(true)');
 assert.ok(run('s.life.population.births>0&&s.life.population.members.length<=6&&s.life.production.made>0&&s.life.population.civic.built>0&&s.life.population.community.stored>0'));
 assert.ok(run('s.life.population.members.some(c=>c.mind.completed>0)&&s.life.population.invention.completed>0&&s.life.population.social.exchanges>0&&s.life.population.culture.confirmed>0&&s.life.population.adaptation.stats.surveys>0&&s.life.population.adaptation.stats.switches>0'));
 assert.ok(run('s.life.population.adaptation.covered.length<=24&&s.life.population.members.every(c=>c.mind.memory.length<=48&&c.mind.facts.length<=24)&&exportWorld().length<backupLimit'));
 assert.equal(run('importWorld(exportWorld())'),true);
 assert.ok(run('s.tick===20000&&s.life.population.adaptation.stats.surveys>0&&s.life.population.culture.confirmed>0'));
});
