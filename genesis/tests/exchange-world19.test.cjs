const {load,test,assert,read}=require('./harness.cjs');
test('19.0 residents independently collect, carry and exchange actual complementary resource portions',()=>{
 const {run}=load(new Map(),...Array(14).fill(true));
 run(`window.onWorldFrame=()=>{};batching=true;s.tick=431;s.life.grove.supply=3;s.life.spring.supply=3;let p=s.life.population;p.members=[{id:'C1',parent:'A',generation:1,born:0,x:s.life.grove.x,y:s.life.grove.y,hunger:5,thirst:25,fatigue:2,health:100,traits:{curiosity:1,caution:1},goal:'explore',lastBirth:0,food:0,water:0,observations:0},{id:'C2',parent:'B',generation:1,born:0,x:s.life.spring.x,y:s.life.spring.y,hunger:25,thirst:5,fatigue:2,health:100,traits:{curiosity:1,caution:1},goal:'explore',lastBirth:0,food:0,water:0,observations:0}];p.serial=2;p.next=2000;p.community.stock.food=['A'];p.community.stock.water=['B'];p.exchange=GenesisExchange.restore(null,s.tick,p.members);`);
 assert.equal(run('p.exchange.tokens.length'),0);run('for(let i=0;i<300;i++)step(true)');
 const e=read(run,'p.exchange');assert.equal(e.gathered,2);assert.equal(e.trades,1);assert.equal(e.consumed,2);assert.ok(e.tradeRelief>70);const trade=e.log.find(x=>x.kind==='trade');assert.ok(e.log.filter(x=>x.kind==='gather').every(x=>[trade.token,trade.otherToken].includes(x.token)));assert.equal(run('importWorld(exportWorld())'),true);
});
