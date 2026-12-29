const {load,test,assert}=require('./harness.cjs');
function setup(){
 const {run}=load(new Map(),true,true,true,true);
 run('s.tick=600;s.life.stock.food=["A"];s.life.stock.water=["A"];s.x=s.life.camp.x;s.y=s.life.camp.y;s.hunger=0;s.thirst=0;s.fatigue=0;GenesisPopulation.tick(s)');
 return run;
}
test('shared stock is conserved through collection, delivery, transfer and import',()=>{
 const run=setup();
 run('s.tick=1000;const c=s.life.population.members[0],e=s.life.population.community;c.hunger=0;c.thirst=0;c.fatigue=0;c.x=s.life.grove.x;c.y=s.life.grove.y;s.life.grove.supply=3;e.jobs[c.id]={kind:"food",phase:"get"};GenesisPopulation.tick(s)');
 assert.ok(run('s.life.grove.supply===2&&s.life.population.community.jobs.C1.phase==="bring"&&s.life.population.community.stock.food.length===0'));
 run('c.x=s.life.camp.x;c.y=s.life.camp.y;GenesisPopulation.tick(s)');
 assert.ok(run('s.life.population.community.stock.food.length===1&&s.life.population.community.accounts.C1.food===1'));
 run('s.hunger=90;GenesisEconomy.takeFounder(s,s.life.population,s,"A","food")');
 assert.ok(run('s.hunger===35&&s.life.population.community.stock.food.length===0&&s.life.population.community.received===1'));
 assert.equal(run('importWorld(exportWorld())'),true);
 assert.ok(run('s.life.population.community.stored===1&&s.life.population.community.received===1'));
});
test('lesson requires proximity and real prior contribution; does not grant production credit',()=>{
 const run=setup();
 run('s.tick=630;s.life.labor.A.food=2;s.x=s.life.population.members[0].x;s.y=s.life.population.members[0].y;GenesisEconomy.after(s,s.life.population)');
 assert.ok(run('s.life.population.community.culture.C1.food.source==="A"&&s.life.population.community.lessons===1&&s.life.population.community.accounts.C1.food===0'));
 assert.equal(run('importWorld(exportWorld())'),true);
 assert.equal(run('s.life.population.community.culture.C1.food.source'),'A');
});
test('unattended society develops material sharing and lessons across generations',()=>{
 const {run}=load(new Map(),true,true,true,true);
 run('window.onWorldFrame=()=>{};batching=true;for(let i=0;i<12000;i++)step(true)');
 assert.ok(run('s.life.population.community.stored>10&&s.life.population.community.received>10&&s.life.population.community.lessons>0'));
 assert.ok(run('s.life.population.members.some(c=>c.generation>=2)&&s.life.population.community.stock.food.length<=4&&s.life.population.community.stock.water.length<=4'));
 assert.equal(run('importWorld(exportWorld())'),true);
 assert.ok(run('s.life.population.community.stored>10&&s.life.population.community.lessons>0'));
});
