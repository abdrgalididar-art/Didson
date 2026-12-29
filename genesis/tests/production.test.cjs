const {load,test,assert}=require('./harness.cjs');
test('production requires travel, deducts raw stock, transports same item and survives export',()=>{
 const {run}=load(new Map(),true,true);
 run('s.tick=36;s.life.active=null;s.life.haul.A=null;s.town.active=null;s.objects=[];s.x=s.life.spring.x;s.y=s.life.spring.y');
 assert.equal(run('productionAction(s,s,"A")'),true);
 assert.ok(run('s.life.production.stock[3]===1&&s.life.production.jobs.A.stage==="bring"&&s.objects.length===1'));
 assert.equal(run('importWorld(exportWorld())'),true);
 assert.ok(run('lifeMatch(s,s.life.production.jobs.A.uid).i===3&&s.life.production.stock[3]===1'));
 run('const loadId=s.life.production.jobs.A.uid, original={...lifeMatch(s,loadId)};s.x=s.life.camp.x;s.y=s.life.camp.y;productionAction(s,s,"A")');
 assert.ok(run('s.life.production.delivered===0&&townRange(original,lifeMatch(s,loadId))===0'));
 assert.ok(run(`(()=>{
   for(let i=0;i<200&&s.life.production.jobs.A;i++){
     const before={...lifeMatch(s,loadId)};s.tick++;productionAction(s,s,'A');
     if(townRange(before,lifeMatch(s,loadId))>10.01)return false;
   }
   return townRange(lifeMatch(s,loadId),s.life.camp)<=5;
 })()`));
 assert.ok(run('s.life.production.delivered===1&&s.objects.length===1&&s.life.production.jobs.A===null'));
});
test('stock cannot be taken when absent; natural replenishment is bounded',()=>{
 const {run}=load(new Map(),true,true);
 run('s.life.production.stock[3]=0;s.life.production.jobs.A={i:3,stage:"get",uid:null,start:s.tick};s.x=s.life.spring.x;s.y=s.life.spring.y');
 assert.equal(run('productionAction(s,s,"A")'),false);
 run('s.tick=1000;productionTick(s);s.tick=2000;productionTick(s);s.tick=3000;productionTick(s)');
 assert.equal(run('s.life.production.stock[3]'),2);
});
test('unattended habitat gathers raw materials and physically assembles tools',()=>{
 const {run}=load(new Map(),true,true);
 run('window.onWorldFrame=()=>{};batching=true;for(let i=0;i<6000;i++)step(true)');
 assert.ok(run('s.life.production.delivered>0&&s.life.production.made>0&&s.craftTools.length>0'));
 assert.ok(run('s.craftTools.every(t=>t.ids.every(uid=>!!lifeMatch(s,uid)))&&s.objects.length<=40'));
});
