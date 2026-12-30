const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const pathInRepo=path.resolve(__dirname,'../ui/food.js'),food=require(fs.existsSync(pathInRepo)?pathInRepo:'./food.js');
const walk=(a,p)=>{const d=Math.hypot(a.x-p.x,a.y-p.y);if(d<=7)return true;const step=Math.min(3.2,d);a.x+=(p.x-a.x)/d*step;a.y+=(p.y-a.y)/d*step;return false};
function setup(objects=[],fire=false){
 const a={id:'C1',born:0,x:100,y:100,hunger:10,thirst:10,fatigue:0,goal:'explore',health:100,food:0,water:0};
 const w={tick:1000,objects:objects.map(o=>({...o})),town:{sites:fire?[{kind:'hearth',x:100,y:100}]:[]},life:{grove:{x:200,y:120,supply:2},spring:{x:60,y:100,supply:3},camp:{x:150,y:80},population:{members:[a]}}};
 w.life.foodSystem=food.restore(null,w.tick);food.ensureIds(w);return {w,a,f:w.life.foodSystem};
}
function advance(w,a,predicate,limit=240){
 for(let i=0;i<limit&&!predicate();i++){w.tick++;food.action(w,a,a.id,walk);food.after(w)}
 assert.ok(predicate(),'expected physical action did not complete');
}
test('hungry resident eats one actual apple, no imagined inventory or tree',()=>{
 const {w,a,f}=setup([{i:0,x:130,y:100}]);a.hunger=80;
 assert.equal(food.action(w,a,a.id,walk),true);assert.equal(w.objects.length,1);
 advance(w,a,()=>f.stats.eat===1);assert.equal(w.objects.length,0);assert.equal(a.hunger,15);assert.equal(a.food,1);assert.equal(f.trees.length,0);
 assert.equal(f.stats.plant,0);
});
test('planting needs actual apple, grove soil and water, orchard fruit is finite and takes time',()=>{
 const {w,a,f}=setup([{i:0,x:100,y:100},{i:1,x:100,y:100}]);
 advance(w,a,()=>f.stats.plant===1);const t=f.trees[0];assert.ok(t&&Math.hypot(t.x-w.life.grove.x,t.y-w.life.grove.y)<=30);
 assert.equal(w.objects.filter(o=>o.i===0).length,0);assert.equal(t.watered,null);
 w.tick+=food.GROWTH*2;food.after(w);assert.equal(t.ripe,false);
 advance(w,a,()=>f.stats.water===1);assert.equal(w.objects.filter(o=>o.i===1).length,0);
 const wet=t.watered;w.tick=wet+food.GROWTH-1;food.after(w);assert.equal(t.ripe,false);
 w.tick++;food.after(w);assert.equal(t.ripe,true);assert.equal(w.objects.length,0);
 advance(w,a,()=>f.stats.harvest===1);assert.equal(w.objects.length,1);assert.equal(w.objects[0].i,0);assert.equal(w.objects[0].foodOrigin,'tree');
 assert.equal(t.ripe,false);assert.equal(t.watered,null);assert.equal(t.harvests,1);
});
test('natural irrigation physically acquires and consumes one spring portion, no fake water',()=>{
 const {w,a,f}=setup([{i:0,x:100,y:100}]);
 advance(w,a,()=>f.stats.plant===1);const t=f.trees[0];assert.equal(w.life.spring.supply,3);
 advance(w,a,()=>f.jobs.C1?.kind==='water'&&f.jobs.C1.stage==='carry');
 assert.equal(w.life.spring.supply,2);assert.equal(t.watered,null);
 advance(w,a,()=>f.stats.water===1);assert.equal(w.life.spring.supply,2);assert.ok(t.watered>t.planted);
});
test('pie needs real apple, water, bread, heat and time; no duplication on restore',()=>{
 const {w,a,f}=setup([{i:0,x:100,y:100},{i:1,x:120,y:100},{i:21,x:140,y:100}],true);
 globalThis.GenesisVocations={score:(_w,_p,_id,k)=>k==='cooking'?6:0};
 try{
  advance(w,a,()=>f.pots.length===1);assert.equal(w.objects.length,0);assert.equal(f.stats.cook,0);
  const pot=f.pots[0];assert.equal(pot.recipe,'pie');assert.equal(pot.ingredients.length,3);
  w.life.foodSystem=food.restore(JSON.parse(JSON.stringify(f)),w.tick);
  w.tick=pot.start+food.COOK-1;food.after(w);assert.equal(w.objects.length,0);
  w.tick++;food.after(w);assert.equal(w.objects.length,1);assert.equal(w.objects[0].i,21);assert.equal(food.label(w.objects[0]),'Яблочный пирог');
  assert.equal(w.life.foodSystem.stats.cook,1);food.after(w);assert.equal(w.objects.length,1);
 }finally{delete globalThis.GenesisVocations}
});
test('no hearth means no cooking; missing bread yields cooked apple rather than fake pie',()=>{
 const {w,a,f}=setup([{i:0,x:100,y:100},{i:1,x:100,y:100}]);
 globalThis.GenesisVocations={score:(_w,_p,_id,k)=>k==='cooking'?6:0};
 try{
  food.action(w,a,a.id,walk);assert.notEqual(f.jobs.C1?.kind,'cook');assert.equal(f.pots.length,0);
  const q=setup([{i:0,x:100,y:100},{i:1,x:100,y:100}],true);
  advance(q.w,q.a,()=>q.f.pots.length===1);assert.equal(q.f.pots[0].recipe,'stew');
  q.w.tick=q.f.pots[0].start+food.COOK;food.after(q.w);
  assert.equal(q.w.objects.length,1);assert.equal(q.w.objects[0].i,0);assert.equal(food.label(q.w.objects[0]),'Тушёное яблоко');
 }finally{delete globalThis.GenesisVocations}
});
test('full gift map uses bounded food reserve, preserving all gifts and consuming only actual resources',()=>{
 const {w,a,f}=setup([{i:0,x:100,y:100},{i:1,x:100,y:100}]);
 advance(w,a,()=>f.stats.plant===1);advance(w,a,()=>f.stats.water===1);w.tick+=food.GROWTH;food.after(w);
 const t=f.trees[0];assert.equal(t.ripe,true);w.objects=Array.from({length:40},()=>({i:3,x:170,y:100}));
 for(let i=0;i<40;i++){w.tick++;food.action(w,a,a.id,walk);food.after(w)}
 assert.equal(f.stats.harvest,1);assert.equal(t.ripe,false);assert.equal(w.objects.filter(o=>o.i===3).length,40);assert.ok(w.objects.some(o=>o.i===0&&o.supplyReserve===true)||f.stats.eat>0||f.stats.plant>1);
});
test('duplicate UID repaired and conflicting restored pot rejected without deleting physical gift',()=>{
 const {w,a,f}=setup([{i:0,x:100,y:100,foodUid:10},{i:1,x:100,y:100,foodUid:10}]);
 assert.notEqual(w.objects[0].foodUid,w.objects[1].foodUid);
 f.pots=[{actor:'C1',x:100,y:100,start:w.tick-90,recipe:'stew',ingredients:[w.objects[0].foodUid,w.objects[1].foodUid]}];w.town.sites=[{kind:'hearth',x:100,y:100}];
 food.after(w);assert.equal(f.pots.length,0);assert.equal(w.objects.length,2);assert.equal(f.stats.cook,0);
});
test('without gifted apples, actual grove contact collects exactly one finite physical fruit and enables planting',()=>{
 const {w,a,f}=setup([]);const before=w.life.grove.supply;
 assert.equal(food.action(w,a,a.id,walk),true);assert.equal(f.jobs.C1.kind,'source');assert.equal(f.jobs.C1.resource,'fruit');
 assert.equal(w.objects.length,0);assert.equal(w.life.grove.supply,before);
 advance(w,a,()=>f.stats.sourceFruit===1);assert.equal(w.life.grove.supply,before-1);
 assert.equal(w.objects.length,1);assert.equal(w.objects[0].i,0);assert.equal(w.objects[0].foodOrigin,'grove');
 assert.ok(Math.hypot(a.x-w.life.grove.x,a.y-w.life.grove.y)<=7);
 assert.equal(f.sourceNext.fruit,w.tick+120);
 advance(w,a,()=>f.stats.plant===1);assert.equal(w.objects.length,0);assert.equal(f.trees.length,1);
});
test('without gifted water, cooking vocation physically collects finite spring water; no bread invented',()=>{
 const {w,a,f}=setup([{i:0,x:100,y:100}],true);const before=w.life.spring.supply;
 globalThis.GenesisVocations={score:(_w,_p,_id,k)=>k==='cooking'?6:0};
 try{
  food.action(w,a,a.id,walk);assert.equal(f.jobs.C1.kind,'source');assert.equal(f.jobs.C1.resource,'water');
  assert.equal(w.life.spring.supply,before);assert.equal(w.objects.length,1);
  advance(w,a,()=>f.stats.sourceWater===1);assert.equal(w.life.spring.supply,before-1);
  assert.equal(w.objects.filter(o=>o.i===1&&o.foodOrigin==='spring').length,1);
  assert.ok(Math.hypot(a.x-w.life.spring.x,a.y-w.life.spring.y)<=7);
  advance(w,a,()=>f.pots.length===1);assert.equal(f.pots[0].recipe,'stew');
  assert.equal(f.pots[0].ingredients.length,2);assert.equal(w.objects.length,0);
 }finally{delete globalThis.GenesisVocations}
});
test('depleted source and full physical map never create extra food; one collection job per resource',()=>{
 const {w,a,f}=setup([]);w.life.grove.supply=1;
 assert.equal(food.action(w,a,a.id,walk),false);assert.equal(w.objects.length,0);assert.equal(w.life.grove.supply,1);
 w.tick+=60;w.life.grove.supply=3;w.objects=Array.from({length:40},()=>({i:3,x:150,y:100})).concat(Array.from({length:6},()=>({i:40,x:150,y:100,supplyReserve:true,workshopRaw:true})));
 assert.equal(food.action(w,a,a.id,walk),false);assert.equal(w.objects.length,46);assert.equal(w.life.grove.supply,3);
 w.tick+=60;w.objects=[];food.action(w,a,a.id,walk);assert.equal(f.jobs.C1.kind,'source');
 const b={...a,id:'C2',x:130,y:100};w.life.population.members.push(b);
 assert.equal(food.action(w,b,b.id,walk),false);assert.equal(f.jobs.C2,undefined);
 w.life.foodSystem=food.restore(JSON.parse(JSON.stringify(f)),w.tick);assert.equal(w.life.foodSystem.jobs.C1.resource,'fruit');
 w.life.grove.supply=1;assert.equal(food.action(w,a,a.id,walk),false);assert.equal(w.objects.length,0);
 assert.equal(w.life.foodSystem.jobs.C1,undefined);assert.equal(w.life.foodSystem.stats.sourceFruit,0);
});
test('neutral novice with persistent orchard work still reserves a real apple through water collection, then cooks',()=>{
 const {w,a,f}=setup([],true);
 const old=globalThis.GenesisVocations;globalThis.GenesisVocations={score:()=>0};
 try{
  // Simulate normal rising needs and finite regenerative source replenishment; no gifted food at any time.
  for(let i=0;i<5000;i++){
   w.tick++;a.hunger=Math.min(100,a.hunger+.12);a.thirst=Math.min(100,a.thirst+.18);a.fatigue=Math.min(100,a.fatigue+.10);
   if(w.tick%46===0)w.life.spring.supply=Math.min(3,w.life.spring.supply+1);
   if(w.tick%68===0)w.life.grove.supply=Math.min(3,w.life.grove.supply+1);
   if(!food.action(w,a,a.id,walk)){
    const [need,key,src]=[[a.hunger,'hunger',w.life.grove],[a.thirst,'thirst',w.life.spring],[a.fatigue,'fatigue',w.life.camp]].sort((x,y)=>y[0]-x[0])[0];
    if(need>=48&&walk(a,src)){
     if(key==='fatigue')a[key]=Math.max(0,a[key]-55);
     else if(src.supply>1){src.supply--;a[key]=Math.max(0,a[key]-55);if(key==='hunger')a.food++;else a.water++}
    }
   }
   food.after(w);
  }
  assert.ok(f.stats.plant>=1,'at least one real orchard planted');assert.ok(f.stats.harvest>=2,'repeated orchard harvests');
  assert.ok(f.stats.sourceWater>=1,'physical cooking water actually gathered');
  assert.ok(f.stats.cook>=1,'novice actually completes cooking despite orchard work');
  assert.ok(f.log.some(e=>e.kind==='cook'&&e.recipe==='stew')||f.skills.C1.cook>0);
  assert.equal(w.objects.filter(o=>o.i===21).length,0,'no bread generated');
  console.log('neutral 5000 ticks stats',JSON.stringify(f.stats));
 }finally{if(old===undefined)delete globalThis.GenesisVocations;else globalThis.GenesisVocations=old}
});
test('reserved raw apple persists through water-source save/restore and cook transition',()=>{
 const {w,a,f}=setup([{i:0,x:130,y:100}],true);
 f.trees=[{id:1,x:218,y:120,planter:'C1',seed:99,planted:900,watered:null,mature:true,ripe:false,harvests:1}];
 const apple=w.objects[0],key=apple.foodUid;food.action(w,a,a.id,walk);
 assert.equal(f.jobs.C1.kind,'source');assert.equal(f.jobs.C1.resource,'water');assert.deepEqual(f.jobs.C1.ids,[key]);
 assert.ok(food.reserved(w,apple,'C2'));
 w.life.foodSystem=food.restore(JSON.parse(JSON.stringify(f)),w.tick);assert.deepEqual(w.life.foodSystem.jobs.C1.ids,[key]);assert.ok(food.reserved(w,apple,'C2'));
 advance(w,a,()=>w.life.foodSystem.jobs.C1?.kind==='cook');
 const j=w.life.foodSystem.jobs.C1;assert.equal(j.ids[0],key);assert.equal(j.ids.length,2);
 assert.ok(w.objects.some(o=>o.foodUid===j.ids[1]&&o.i===1&&o.foodOrigin==='spring'));assert.ok(food.reserved(w,apple,'C2'));
 advance(w,a,()=>w.life.foodSystem.stats.cook===1);
 assert.equal(w.objects.length,1);assert.equal(w.objects[0].foodPrepared,'stew');assert.notEqual(w.objects[0].foodUid,key);
});

test('urgent actor does not detour to a distant gift when usable natural stock is already closer',()=>{
 const {w,a}=setup([{i:1,x:325,y:100}]);a.x=w.life.spring.x;a.y=w.life.spring.y;a.thirst=70;
 assert.equal(food.action(w,a,a.id,walk),false);assert.equal(a.x,w.life.spring.x);assert.equal(w.objects.length,1);
 w.life.spring.supply=1;assert.equal(food.action(w,a,a.id,walk),true);assert.ok(a.x>w.life.spring.x);
});
