const {load,test,assert}=require('./harness.cjs');
const mind=require('../ui/personality.js');
test('different descendants develop separate interests and choose evidenced goals without copying facts',()=>{
 const w={tick:500,life:{grove:{x:20,y:20},spring:{x:300,y:20},camp:{x:160,y:200}},objects:[{uid:7,i:3,x:120,y:100}]};
 const a={id:'C1',x:100,y:100,hunger:0,thirst:0,fatigue:0,traits:{curiosity:1,caution:1},observations:0},b={...a,id:'C2'};
 const p={members:[a,b]};a.mind=mind.restore(null,a,w.tick);b.mind=mind.restore(null,b,w.tick);a.mind.interests.objects=100;b.mind.interests.camp=100;
 const walk=(c,t)=>{c.x=t.x;c.y=t.y;return true};
 assert.ok(mind.action(w,p,a,walk));assert.ok(mind.action(w,p,b,walk));
 assert.notEqual(a.mind.facts[0].key,b.mind.facts[0].key);
 assert.notStrictEqual(a.mind.memory,b.mind.memory);
 assert.equal(a.mind.completed,1);
 a.hunger=90;assert.equal(mind.action(w,p,a,walk),false);
});
test('old worlds migrate without inventing observations and individual minds survive round trip',()=>{
 const old=load(new Map(),true,true,true,true,true);
 old.run('s.tick=600;s.life.stock.food=["A"];s.life.stock.water=["A"];s.x=s.life.camp.x;s.y=s.life.camp.y;s.hunger=0;s.thirst=0;s.fatigue=0;GenesisPopulation.tick(s)');
 const n=load(new Map(),true,true,true,true,true,true);assert.ok(n.run('importWorld('+JSON.stringify(old.run('exportWorld()'))+')'));
 assert.ok(n.run('s.life.population.members[0].mind.memory.length===0'));
 n.run('window.onWorldFrame=()=>{};batching=true;for(let i=0;i<1800;i++)step(true)');
 assert.ok(n.run('s.life.population.members.some(c=>c.mind.completed>0&&c.mind.facts.length>0)'));
 assert.equal(n.run('importWorld(exportWorld())'),true);
 assert.ok(n.run('s.life.population.members.every(c=>c.mind.memory.length<=48&&c.mind.facts.length<=24)'));
});
