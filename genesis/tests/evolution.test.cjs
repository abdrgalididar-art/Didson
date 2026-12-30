const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const dep=n=>require(path.resolve(__dirname,'../ui/'+n+'.js'));
const E=dep('evolution','./evolution'),T=dep('territories','../genesis23-territories/territories'),Eco=dep('ecology','../genesis21-ecology/ecology'),X=dep('exchange','../genesis19-exchange/exchange');
const walk=(a,p)=>{const d=Math.hypot(a.x-p.x,a.y-p.y);if(d<=7)return true;const n=Math.min(3.2,d);a.x+=(p.x-a.x)/d*n;a.y+=(p.y-a.y)/d*n;return false};
function world(stock=3){const c={id:'C1',born:0,x:70,y:55,hunger:10,thirst:10,fatigue:0,health:100,parent:'A'},p={members:[c]},w={tick:600,objects:[],town:{sites:[]},life:{camp:{x:70,y:55},spring:{x:72,y:55,supply:stock},grove:{x:82,y:55,supply:stock},population:p}};p.territories=T.restore(null,w.tick,p.members);p.exchange=X.restore(null,w.tick,p.members);p.evolution=E.restore(null,w.tick,p.members);return {w,p,c}}
function run(w,p,c,key,fn,n){for(let i=0;i<n;i++){w.tick++;const b=E.before(w,p,c,key),h=fn();E.record(w,p,c,key,h,b);E.after(w,p);if(c.fatigue>35)c.fatigue=10}}
test('physical survey evidence only after arrival; repeated real surveys change rank',()=>{
 const {w,p,c}=world();w.life.camp={x:200,y:140};
 run(w,p,c,'territories',()=>T.action(w,p,c,walk),1100);
 assert.ok(p.territories.stats.surveys>=3);assert.ok(p.evolution.stats.success>=3);assert.ok(p.territories.stats.distance>0);
 assert.ok(E.score(w,p,c,'territories')>0);assert.deepEqual(E.rank(w,p,c,['food','territories']),['territories','food']);assert.equal(w.objects.length,0);
});
test('different available stock yields divergent learning through actual finite exchange gathering',()=>{
 const rich=world(3),poor=world(1);
 for(const {w,p,c} of [rich,poor]){
   run(w,p,c,'exchange',()=>X.action(w,p,c,walk),150);
   // Real ecology replenishes at most one stock per due event. Here leave controlled scarcity unchanged,
   // while initial plentiful supplies permit two distinct finite acquisitions.
 }
 assert.ok(rich.p.exchange.gathered>=2);assert.equal(poor.p.exchange.gathered,0);
 assert.ok(rich.p.evolution.stats.success>=2);assert.equal(poor.p.evolution.stats.success,0);
 assert.ok(E.score(rich.w,rich.p,rich.c,'exchange')>E.score(poor.w,poor.p,poor.c,'exchange'));
 assert.equal(rich.w.life.spring.supply+rich.w.life.grove.supply+rich.p.exchange.tokens.length,6);
 assert.equal(poor.w.life.spring.supply+poor.w.life.grove.supply,2);
});
test('work with no outcomes slowly reduces preference; no-op and urgent calls cannot poison learning',()=>{
 const {w,p,c}=world();
 run(w,p,c,'workshop',()=>true,320);assert.ok(E.score(w,p,c,'workshop')<0);assert.equal(p.evolution.stats.failed,2);
 const snap=JSON.stringify(p.evolution.people.C1.all);run(w,p,c,'workshop',()=>false,200);assert.equal(JSON.stringify(p.evolution.people.C1.all),snap);
 c.hunger=75;assert.equal(E.score(w,p,c,'workshop'),0);assert.equal(E.before(w,p,c,'workshop'),null);
});
test('actual same-tick delayed personal completion credited once, old counter baseline not credited',()=>{
 const {w,p,c}=world();w.life.foodSystem={skills:{C1:{cook:40},C2:{cook:0}}};
 const b=E.before(w,p,c,'food');assert.equal(E.record(w,p,c,'food',true,b),false);
 w.life.foodSystem.skills.C2.cook++;E.after(w,p);assert.equal(p.evolution.stats.success,0);
 w.life.foodSystem.skills.C1.cook++;E.after(w,p);E.after(w,p);assert.equal(p.evolution.stats.success,1);
 p.evolution=E.restore(JSON.parse(JSON.stringify(p.evolution)),w.tick,p.members);E.after(w,p);assert.equal(p.evolution.stats.success,1);
});
test('mortality archives outcomes, a newborn does not inherit destiny and urgency overrides a veteran',()=>{
 const {w,p,c}=world();run(w,p,c,'workshop',()=>true,320);
 p.members=[{...c,id:'C2',parent:'C1',born:w.tick}];E.after(w,p);
 assert.equal(p.evolution.people.C1,undefined);assert.equal(p.evolution.archive[0].failed,2);assert.equal(E.score(w,p,p.members[0],'workshop'),0);
 assert.equal(E.before(w,p,p.members[0],'workshop'),null);assert.equal(p.evolution.people.C2.parent,'C1');
});
test('known weather and local supply context, remote source not silently known; invalid saves bounded',()=>{
 const {w,p,c}=world(1);assert.equal(E.context(w,p,c),'camp:scarce:spring');
 c.x=300;c.y=200;assert.equal(E.context(w,p,c),'wild:unknown:spring');
 w.tick=Eco.PERIOD*3;assert.equal(E.context(w,p,c),'wild:unknown:winter');
 const bad={people:{C1:{all:{workshop:{wins:Infinity,misses:-4}},contexts:{'bad-key':{food:{wins:1000}}}},C999:{}}};
 p.evolution=E.restore(bad,w.tick,p.members);assert.equal(E.score(w,p,c,'workshop'),0);assert.deepEqual(Object.keys(p.evolution.people),['C1']);assert.deepEqual(p.evolution.people.C1.contexts,{});
});
test('real workshop success and measured equipment failure produce opposing learned preferences',()=>{
 const W=dep('workshopevolution','../genesis20-workshop/genesis/ui/workshop-evolution'),Tech=dep('technology','../genesis20-workshop/genesis/ui/technology');
 const sim=good=>{
   const {w,p,c}=world();c.x=100;c.y=100;
   const s=w.life.workshopEvolution=W.restore(null,w.tick,[],['C1']),api=W.create(Tech);
   const material=hardness=>({mass:1,hardness,length:3,flexibility:0,tensile:1,material:'дерево',temperature:20});
   const items=[{id:1,uid:1,i:25,x:100,y:100,physical:material(good?8:4)},{id:2,uid:2,i:3,x:100,y:100,physical:material(good?8:4)}];
   for(let i=0;i<3;i++){w.tick+=60;
     const input={id:3+i,uid:3+i,i:42,x:100,y:100,physical:material(8)},device={kind:'support',ids:[1,2],x:100,y:100,condition:good?1:.55};
     const ctx={tick:w.tick,actorId:'C1',actor:c,input,kind:'wood',equipment:{device,items},transform:(o,i)=>{o.i=i;return true}};
     assert.equal(api.begin(s,ctx).status,'started');
     for(let j=0;j<4;j++){w.tick+=W.STEP;const b=E.before(w,p,c,'workshop'),r=api.advance(s,{...ctx,tick:w.tick});E.record(w,p,c,'workshop',['working','complete','failed'].includes(r.status),b);E.after(w,p)}
     assert.equal(input.i,good?44:42);
   }
   return {w,p,c,s};
 };
 const rich=sim(true),poor=sim(false);
 assert.equal(rich.s.completed,3);assert.equal(poor.s.failed,3);
 assert.ok(E.score(rich.w,rich.p,rich.c,'workshop')>0);
 assert.ok(E.score(poor.w,poor.p,poor.c,'workshop')<0);
});

test('material transform events with operation kind count exactly once for their own actor',()=>{const {w,p,c}=world();w.life.materials={events:[]};const b=E.before(w,p,c,'materials');w.life.materials.events.push({event:'transform',kind:'mill',actor:'C1',tick:w.tick,uid:42});assert.equal(E.record(w,p,c,'materials',true,b),true);E.after(w,p);assert.equal(p.evolution.stats.success,1);w.tick++;const x=E.before(w,p,c,'materials');w.life.materials.events.push({event:'transform',kind:'mill',actor:'C2',tick:w.tick,uid:43});assert.equal(E.record(w,p,c,'materials',true,x),false);E.after(w,p);assert.equal(p.evolution.stats.success,1);});
