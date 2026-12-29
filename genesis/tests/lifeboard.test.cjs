const {load,test,assert}=require('./harness.cjs');
const board=require('../ui/lifeboard.js');
test('board reads actual histories and does not mutate the world',()=>{
 const {run}=load(new Map(),true,true,true,true,true);
 run('s.tick=600;s.life.stock.food=["A"];s.life.stock.water=["A"];s.x=s.life.camp.x;s.y=s.life.camp.y;s.hunger=0;s.thirst=0;s.fatigue=0;GenesisPopulation.tick(s)');
 const w=JSON.parse(run('exportWorld()')).world,status=JSON.parse(run('JSON.stringify(GenesisPopulation.birthStatus(s,s.life.population))'));
 const before=JSON.stringify(w),view=board.snapshot(w,status,[{id:'A',task:'добывает сырьё'}]);
 assert.ok(view.birth.includes('родилось 1')&&view.events.some(x=>x.label.includes('C1 родился от A')));
 assert.equal(JSON.stringify(w),before);
 assert.ok(view.tasks.includes('A добывает сырьё')&&view.tasks.includes('C1'));
 assert.equal(board.age(0),'новорождённый');assert.equal(board.age(180),'растёт');assert.equal(board.age(360),'взрослый');
});
test('birth readiness is derived from the same conditions that actually permit birth',()=>{
 const {run}=load(new Map(),true,true,true,true,true);
 assert.equal(run('GenesisPopulation.birthStatus(s,s.life.population).state'),'wait');
 run('s.tick=600;s.life.stock.food=[];s.life.stock.water=[]');
 assert.equal(run('GenesisPopulation.birthStatus(s,s.life.population).state'),'stock');
 run('s.life.stock.food=["A"];s.life.stock.water=["A"];s.x=s.life.camp.x;s.y=s.life.camp.y;s.hunger=0;s.thirst=0;s.fatigue=0');
 assert.equal(run('GenesisPopulation.birthStatus(s,s.life.population).state'),'ready');
 run('GenesisPopulation.tick(s)');
 assert.ok(run('s.life.population.members.length===1&&GenesisPopulation.birthStatus(s,s.life.population).state==="wait"'));
});
