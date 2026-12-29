const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
function dep(name){const p=path.resolve(__dirname,'../ui/'+name+'.js');return require(fs.existsSync(p)?p:'./'+name+'.js')}
const economy=dep('economy'),adapt=dep('adaptation');
function world(){
 const c={id:'C1',parent:'A',born:0,x:180,y:140,hunger:10,thirst:10,fatigue:10,health:100,goal:'explore',food:0,water:0};
 const p={members:[c]};const w={tick:600,x:180,y:140,peer:{x:180,y:140},life:{camp:{x:180,y:140},spring:{x:310,y:100,supply:3},grove:{x:35,y:220,supply:3}}};
 p.community=economy.restore(null,w.tick,p.members);p.adaptation=adapt.restore(null,w.tick,p.members);return {w,p,c};
}
const walk=(c,t)=>{const d=Math.hypot(c.x-t.x,c.y-t.y);if(d<=7)return true;const step=Math.min(d,3.2);c.x+=step*(t.x-c.x)/d;c.y+=step*(t.y-c.y)/d;return false};
test('survey goal persists, completes only after travel and records physical discovery',()=>{
 const {w,p,c}=world();w.tick=660;assert.equal(adapt.action(w,p,c,walk),true);
 const m=p.adaptation.people.C1;assert.ok(m.goal);assert.equal(m.surveys,0);
 const id=m.goal.cell,at=adapt.point(id);assert.ok(Math.hypot(c.x-at.x,c.y-at.y)>7);
 p.adaptation=adapt.restore(JSON.parse(JSON.stringify(p.adaptation)),w.tick,p.members);
 assert.equal(p.adaptation.people.C1.goal.cell,id);
 for(let i=0;i<100&&p.adaptation.people.C1.goal;i++){w.tick++;adapt.action(w,p,c,walk);adapt.after(w,p)}
 assert.equal(p.adaptation.people.C1.surveys,1);assert.equal(p.adaptation.stats.surveys,1);
 assert.ok(Math.hypot(c.x-at.x,c.y-at.y)<=7);assert.ok(p.adaptation.covered.some(x=>x.cell===id));
 assert.deepEqual(p.community.stock,{food:[],water:[]});assert.equal(w.life.spring.supply,3);
});
test('urgent needs interrupt exploration and existing resource jobs retain priority',()=>{
 const {w,p,c}=world();w.tick=660;adapt.action(w,p,c,walk);const before={x:c.x,y:c.y};
 c.thirst=85;assert.equal(adapt.action(w,p,c,walk),false);assert.deepEqual({x:c.x,y:c.y},before);
 c.thirst=10;p.community.jobs.C1={kind:'water',phase:'bring'};assert.equal(adapt.action(w,p,c,walk),false);
 assert.deepEqual(p.community.jobs.C1,{kind:'water',phase:'bring'});
});
test('observed scarcity redirects to real shared stock and transfers exactly one portion',()=>{
 const {w,p,c}=world();c.x=w.life.spring.x;c.y=w.life.spring.y;c.thirst=70;w.life.spring.supply=1;p.community.stock.water=['A'];
 assert.equal(adapt.action(w,p,c,walk),true);assert.equal(p.adaptation.people.C1.strategy,'shared');
 assert.equal(p.community.stock.water.length,1);assert.equal(c.thirst,70);
 for(let i=0;i<100&&p.community.stock.water.length;i++){w.tick++;adapt.action(w,p,c,walk)}
 assert.equal(p.community.stock.water.length,0);assert.equal(c.thirst,15);assert.equal(c.water,1);
 assert.equal(w.life.spring.supply,1);assert.equal(p.adaptation.stats.redirects,1);
 assert.equal(p.community.received,1);assert.equal(p.community.log[0].kind,'take');
});
test('scarcity changes a later real collection assignment, not stock or contribution credits',()=>{
 const {w,p,c}=world();w.tick=600;c.x=w.life.spring.x;c.y=w.life.spring.y;w.life.spring.supply=1;adapt.after(w,p);
 c.x=w.life.grove.x;c.y=w.life.grove.y;w.tick=624;adapt.after(w,p);
 assert.equal(adapt.action(w,p,c,walk),false);assert.deepEqual(p.community.jobs.C1,{kind:'food',phase:'get'});
 assert.equal(p.community.stock.food.length,0);assert.equal(w.life.grove.supply,3);
 assert.equal(p.adaptation.stats.alternates,1);
 assert.equal(economy.action(w,p,c,walk),true);assert.equal(w.life.grove.supply,2);assert.equal(p.community.jobs.C1.phase,'bring');
});
test('save normalization bounds histories, prunes departed villagers and rejects future evidence',()=>{
 const {w,p,c}=world();const old={people:{C1:{visited:Array(200).fill(2),goal:{kind:'survey',cell:25,start:100},sources:{water:{tick:900,supply:1}}},C2:{visited:[2]}},covered:Array(30).fill({cell:2,id:'C1',tick:10}),log:Array(60).fill({kind:'discover',cell:2,id:'C1',tick:1})};
 const r=adapt.restore(old,w.tick,p.members);assert.deepEqual(r.people.C1.visited,[2]);assert.equal(r.people.C1.goal,null);assert.equal(r.people.C1.sources.water,undefined);
 assert.equal(r.people.C2,undefined);assert.equal(r.covered.length,1);assert.ok(r.log.length<=48);
 p.adaptation=r;p.members=[];adapt.after(w,p);assert.deepEqual(p.adaptation.people,{});
});
