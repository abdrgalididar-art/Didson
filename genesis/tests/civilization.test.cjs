const {load,test,assert}=require('./harness.cjs');
test('actual materials, two contributors and work are required for civic infrastructure',()=>{
 const {run}=load(new Map(),true,true,true,true,true);
 run('s.tick=600;s.life.stock.food=["A"];s.life.stock.water=["A"];s.x=s.life.camp.x;s.y=s.life.camp.y;s.hunger=0;s.thirst=0;s.fatigue=0;GenesisPopulation.tick(s);s.tick=1200;s.life.stock.food=["A"];s.life.stock.water=["A"];s.x=s.life.camp.x;s.y=s.life.camp.y;s.hunger=0;s.thirst=0;s.fatigue=0;GenesisPopulation.tick(s)');
 run('s.tick=1224;s.life.population.community.stored=8;s.life.population.civic.next=0;s.life.active=null;s.craftTools=[];s.objects=[];placeObject(s,25,s.life.camp.x,s.life.camp.y);placeObject(s,30,s.life.camp.x,s.life.camp.y);lifeObjectKeys(s);s.life.production.jobs={A:null,B:null};s.peer.x=s.life.camp.x;s.peer.y=s.life.camp.y;s.peer.hunger=0;s.peer.thirst=0;s.peer.fatigue=0;GenesisCivilization.tick(s,s.life.population)');
 assert.ok(run('s.life.population.civic.active.kind==="store"&&s.life.population.civic.built===0&&s.objects.length===2'));
 run('s.tick+=12;GenesisCivilization.tick(s,s.life.population)');
 assert.equal(run('importWorld(exportWorld())'),true);
 run('for(let i=0;i<10;i++){s.tick+=12;GenesisCivilization.tick(s,s.life.population)}');
 assert.ok(run('s.life.population.civic.built===1&&s.objects.length===0&&GenesisCivilization.capacity(s.life.population)===6'));
});
test('unattended 16000-tick civilization maintains infrastructure, economy and multiple generations',()=>{
 const {run}=load(new Map(),true,true,true,true,true,true);
 run('window.onWorldFrame=()=>{};batching=true;for(let i=0;i<16000;i++)step(true)');
 assert.ok(run('s.life.population.civic.built===3&&s.life.population.civic.maintained>0&&s.life.population.community.stored>50&&s.life.population.community.lessons>0&&s.life.production.made>0'));
 assert.ok(run('s.life.population.members.length<=6&&s.life.population.members.some(c=>c.generation>=2)&&s.life.population.community.stock.food.length<=6&&s.life.population.community.stock.water.length<=6'));
 assert.equal(run('importWorld(exportWorld())'),true);
 assert.ok(run('s.life.population.civic.buildings.length===3&&s.life.population.civic.maintained>0'));
});
