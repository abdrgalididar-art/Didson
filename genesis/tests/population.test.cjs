const {load,test,assert}=require('./harness.cjs');
test('birth requires resources and healthy parent; independent descendant preserves lineage and needs',()=>{
 const {run}=load(new Map(),true,true,true);
 run('s.tick=600;s.life.stock.food=["A"];s.life.stock.water=["B"];s.x=s.life.camp.x;s.y=s.life.camp.y;s.hunger=0;s.thirst=0;s.fatigue=0;GenesisPopulation.tick(s)');
 assert.ok(run('s.life.population.members.length===1&&s.life.population.members[0].parent==="A"&&s.life.population.members[0].generation===1&&s.life.stock.food.length===0&&s.life.stock.water.length===0'));
 run('s.life.population.members[0].thirst=80;s.life.population.members[0].x=s.life.spring.x;s.life.population.members[0].y=s.life.spring.y;s.life.spring.supply=3;GenesisPopulation.tick(s)');
 assert.ok(run('s.life.population.members[0].thirst<30&&s.life.spring.supply===2'));
 assert.equal(run('importWorld(exportWorld())'),true);
 assert.ok(run('s.life.population.members[0].id==="C1"&&s.life.population.members[0].water===1'));
});
test('offspring inherit traits from a mature descendant, finite population and no phantom birth',()=>{
 const {run}=load(new Map(),true,true,true);
 run('s.tick=600;s.life.stock.food=["A"];s.life.stock.water=["A"];s.x=s.life.camp.x;s.y=s.life.camp.y;s.hunger=0;s.thirst=0;s.fatigue=0;GenesisPopulation.tick(s)');
 run('s.tick=1200;s.hunger=100;s.peer.hunger=100;s.life.stock.food=["A"];s.life.stock.water=["B"];const c=s.life.population.members[0];c.x=s.life.camp.x;c.y=s.life.camp.y;c.hunger=0;c.thirst=0;c.fatigue=0;GenesisPopulation.tick(s)');
 assert.ok(run('s.life.population.members[1]?.parent==="C1"&&s.life.population.members[1]?.generation===2'));
 run('s.tick=1800;GenesisPopulation.tick(s)');
 assert.equal(run('s.life.population.members.length'),2);
});
test('unattended 12000-tick world develops several generations while retaining bounded population',()=>{
 const {run}=load(new Map(),true,true,true);
 run('window.onWorldFrame=()=>{};batching=true;for(let i=0;i<12000;i++)step(true)');
 assert.ok(run('s.life.population.births>=2&&s.life.population.members.some(c=>c.generation>=2)&&s.life.population.members.length<=6'));
 assert.ok(run('s.life.population.members.every(c=>Number.isFinite(c.health))&&s.life.production.made>0'));
 assert.equal(run('importWorld(exportWorld())'),true);
 assert.ok(run('s.life.population.members.some(c=>c.generation>=2)'));
});
