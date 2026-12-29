const {load,test,assert}=require('./harness.cjs');
test('only finished work builds complementary experience; both can still collect essentials',()=>{
  const {run}=load(new Map(),true);
  run('s.life.stock.food=[];s.life.stock.water=[];s.life.haul.A=null;s.life.haul.B=null;s.life.active=null;s.town.active=null;s.hunger=20;s.thirst=20;s.fatigue=0;s.life.spring.supply=3;s.life.grove.supply=3;for(let i=0;i<5;i++){lifeSignal(s,"store","A","food");lifeSignal(s,"store","B","water")}');
  assert.ok(run('laborAdvantage(s,"A","food")>0&&laborAdvantage(s,"B","water")>0'));
  run('lifeStockPlan(s,"A");lifeStockPlan(s,"B")');
  assert.ok(run('s.life.haul.A?.kind==="food"&&s.life.haul.B?.kind==="water"'));
  run('s.life.haul.A=null;s.life.haul.B=null;s.life.stock.food=["B"];lifeStockPlan(s,"A")');
  assert.equal(run('s.life.haul.A?.kind'),'water');
});
test('contributions survive import without fabricating historical work',()=>{
  const {run}=load(new Map(),true);
  assert.equal(run('s.life.labor.A.food'),0);
  run('lifeSignal(s,"store","A","food");lifeSignal(s,"harvest","B","farm")');
  assert.equal(run('importWorld(exportWorld())'),true);
  assert.ok(run('s.life.labor.A.food===1&&s.life.labor.B.farm===1&&s.life.labor.A.water===0'));
});
