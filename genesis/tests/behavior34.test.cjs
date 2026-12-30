// Genesis 34 exercises the same simulation and provenance ledger as the WebView.
// These scenarios share a map. Only past practice or a need is different.
const {load,test,read,assert}=require('./harness.cjs');
function newGame(){
 const {run}=load(new Map(),...Array(26).fill(true));
 assert.equal(run("makeNewWorld('origin')"),true);
 run('batching=true');
 return run;
}
function kitchen(skill=null,hunger=5){
 const run=newGame();
 run(`
   s.tick=101;s.x=100;s.y=100;s.hunger=${hunger};s.thirst=s.fatigue=5;
   s.town.sites=[{kind:'hearth',x:125,y:100}];
   Object.assign(s.life.grove,{x:125,y:100});
   s.objects=[{i:0,x:100,y:100},{i:1,x:108,y:100},{i:21,x:118,y:100}];
   lifeObjectKeys(s);GenesisFood.ensureIds(s);GenesisProvenance.sync(s);
   const original=s.objects.map(o=>o.foodUid);
   const food=()=>s.life.foodSystem,actions=()=>s.life.behavior.recent;
   const advanceFood=()=>{s.tick++;GenesisFood.action(s,s,'A',(a,p)=>moveToPlan(a,p.x,p.y,5));GenesisFood.after(s)};
   const untilFood=pred=>{for(let i=0;i<100&&!pred();i++)advanceFood();return !!pred()};
   const restoreFood=()=>s.life.foodSystem=GenesisFood.restore(JSON.parse(JSON.stringify(food())),s.tick);
 `);
 if(skill)run("GenesisVocations.record(s,s.life.population,'A',"+JSON.stringify(skill)+",3)");
 return run;
}
function finishMeal(run,meal){
 assert.ok(run('untilFood(()=>food().pots.length===1)'));
 const ids=read(run,'food().pots[0].ingredients');
 assert.deepEqual(ids,read(run,meal==='pie'?'original':'original.slice(0,2)'));
 assert.equal(new Set(ids).size,ids.length);
 assert.equal(run('s.objects.some(o=>food().pots[0].ingredients.includes(o.foodUid))'),false);
 run('restoreFood();s.tick=food().pots[0].start+GenesisFood.COOK-1;GenesisFood.after(s)');
 assert.equal(run('food().stats.cook'),0);
 run('s.tick++;GenesisFood.after(s);GenesisFood.after(s);restoreFood();GenesisFood.after(s)');
 assert.equal(run('food().stats.cook'),1);
 assert.deepEqual(read(run,'s.objects.filter(o=>o.foodPrepared).map(o=>o.foodPrepared)'),[meal]);
 assert.equal(run('actions()[0].kind'),meal);
 assert.equal(run('food().pots.length'),0);
 assert.equal(run('s.objects.some(o=>original.includes(o.foodUid)&&o.foodPrepared)'),false);
}
test('same apple, water, bread and hearth, a hungry cook eats just the apple',()=>{
 const run=kitchen('cooking',80);
 run('advanceFood()');
 assert.deepEqual(read(run,'[s.hunger,food().stats.eat,food().trees.length,food().pots.length,actions()[0].kind]'),[15,1,0,0,'eat']);
 assert.deepEqual(read(run,'s.objects.map(o=>o.foodUid)'),read(run,'original.slice(1)'));
});
test('same map, gardener carries the seed and waters it in a separate action',()=>{
 const run=kitchen('gardening');
 run('advanceFood()');
 assert.equal(run('food().jobs.A.kind'),'plant');
 assert.equal(run('actions().length'),0);
 assert.ok(run('untilFood(()=>food().stats.plant===1)'));
 assert.ok(run('food().trees[0].seed===original[0]&&food().trees[0].watered===null'));
 assert.equal(run('food().jobs.A.kind'),'water');
 run('restoreFood()');
 assert.ok(run('untilFood(()=>food().stats.water===1)'));
 assert.deepEqual(read(run,'actions().map(e=>e.kind)'),['water','plant']);
 assert.deepEqual(read(run,'s.objects.map(o=>o.i)'),[21]);
 assert.equal(run('food().stats.eat+food().stats.cook'),0);
});
test('same map, experienced cook reserves physical ingredients and finishes one pie after reload',()=>{
 const run=kitchen('cooking');
 run('advanceFood()');
 assert.equal(run('food().jobs.A.recipe'),'pie');
 assert.equal(run('GenesisBehavior.intent(s,"A").kind'),'bake');
 assert.equal(run('actions().length'),0);
 assert.ok(run('s.objects.every(o=>GenesisFood.reserved(s,o,"B")&&meadowOwners(s).get(o).owner==="A")'));
 run('Object.assign(s.peer,{x:100,y:100,hunger:89,thirst:0,fatigue:0});GenesisFood.action(s,s.peer,"B",()=>{});restoreFood()');
 assert.equal(run('s.objects.length'),3);
 finishMeal(run,'pie');
 assert.equal(run('food().stats.plant+food().stats.eat'),0);
});
test('no loaf or a loaf lost on the way yields stew, with no invented ingredient',()=>{
 for(const before of [true,false]){
  const run=kitchen('cooking');
  if(!before)run('advanceFood()');
  run('s.objects.pop();advanceFood()');
  assert.equal(run('food().jobs.A.recipe'),'stew');
  assert.equal(run('GenesisBehavior.intent(s,"A").kind'),'simmer');
  finishMeal(run,'stew');
 }
});
test('a loaf actually delivered near the fire can upgrade the recipe before cooking',()=>{
 const run=kitchen('cooking');
 run('const loaf=s.objects.pop();advanceFood();');
 assert.equal(run('food().jobs.A.recipe'),'stew');
 run('s.objects.push(loaf);advanceFood()');
 assert.equal(run('food().jobs.A.recipe'),'pie');
 finishMeal(run,'pie');
});
test('no water and no natural supply means no planting and no cooked dish',()=>{
 const run=kitchen('cooking');
 run('s.objects.splice(1,1);s.life.spring.supply=0;advanceFood()');
 assert.equal(run('Object.keys(food().jobs).length+food().pots.length+food().trees.length'),0);
 assert.deepEqual(read(run,'s.objects.map(o=>o.i)'),[0,21]);
});
test('a prediction teaches nothing and a physical visit changes the next action for A only',()=>{
 const run=newGame();
 run(`const b=GenesisBehavior,book=s.objects.find(o=>o.i===5);
   b.intend(s,'A',b.predict(s,s,'A',book),book);b.contact(s,s,'A',book)`);
 assert.equal(run("b.intent(s,'A').kind"),'leaf');
 assert.equal(run("s.life.behavior.recent.length"),0);
 run("s.tick++;s.x=book.x;s.y=book.y;b.contact(s,s,'A',book)");
 assert.equal(run("b.intent(s,'A')"),null);
 assert.equal(run("b.predict(s,s,'A',book)"),'copy');
 assert.equal(run("b.predict(s,s.peer,'B',book)"),'leaf');
 run("b.contact(s,s,'A',book)");
 assert.deepEqual(read(run,'s.life.behavior.recent.map(e=>e.kind)'),['copy','leaf']);
});
test('a slip happens at most once, then handling the pan becomes more careful',()=>{
 const run=newGame();
 run(`const b=GenesisBehavior,pan=s.objects.find(o=>o.i===49);
   s.x=pan.x;s.y=pan.y;b.contact(s,s,'A',pan);
   for(let risk=.7;risk<1.4;risk+=.01){s.temperament.risk=risk;if(b.predict(s,s,'A',pan)==='clink')break}
   for(let i=0;i<3;i++){s.tick++;b.contact(s,s,'A',pan)}`);
 assert.deepEqual(read(run,'s.life.behavior.recent.map(e=>e.kind).reverse()'),['look','clink','stir','stir']);
 assert.equal(run("s.life.foodSystem.stats.cook"),0);
});
test('first solo visit, physical play, rest and arrival survive a round trip without repeating lessons',()=>{
 const run=newGame();
 run('const ball=s.objects.find(o=>o.i===7),start={x:ball.x,y:ball.y};step(true)');
 assert.equal(run("GenesisBehavior.intent(s,'A').kind"),'spoon');
 assert.equal(run("s.life.behavior.recent.length"),0);
 run('while(s.tick<359)step(true)');
 assert.equal(run('s.life.origin.joined'),null);
 for(const k of ['spoon','bounce','roll','sit','leaf','copy','look','stir'])assert.ok(run('s.life.behavior.practice.A.'+k)>0,k);
 assert.ok(run('Math.hypot(ball.x-start.x,ball.y-start.y)>20'));
 const before=read(run,'s.life.behavior');
 assert.ok(run('importWorld(exportWorld())'));
 assert.deepEqual(read(run,'s.life.behavior'),before);
 run('step(true)');
 assert.equal(run('s.life.origin.joined'),360);
});
test('a moved apple can be tossed without duplicating it or satisfying hunger',()=>{
 const run=newGame();
 run(`const apple=s.objects.find(o=>o.i===0);s.x=apple.x;s.y=apple.y;
   lifeObjectKeys(s);GenesisProvenance.sync(s);GenesisBehavior.offer(s,apple);step(true)`);
 assert.ok(run("s.life.behavior.recent[0]?.kind==='toss'&&s.hunger>20&&s.objects.includes(apple)"));
 assert.equal(run('s.life.behavior.offers.length'),0);
 assert.equal(run('s.objects.filter(o=>o.i===0).length'),1);
});
test('new state is optional for older worlds and invalid action data stays out of the journal',()=>{
 const run=newGame();
 assert.ok(run('delete s.life.behavior;importWorld(exportWorld())'));
 assert.deepEqual(read(run,'s.life.behavior'),{recent:[],practice:{},offers:[]});
 run(`const bad={actor:"A",kind:"eat",i:0,x:10,y:10,tick:5};
   const safe=GenesisBehavior.restore({practice:{A:{stir:-2,leaf:1e8}},offers:[{ref:"p1",tick:9},{ref:"p1",tick:9}],
   recent:[{...bad,kind:"html"},{...bad,actor:"D"},{...bad,tick:70},{...bad,x:-1},bad]},10)`);
 assert.deepEqual(read(run,'[safe.practice.A.stir,safe.practice.A.leaf,safe.recent.length,safe.offers.length]'),[0,1000000,1,1]);
 run("for(let i=0;i<80;i++)GenesisBehavior.result(s,'A','eat',s,0)");
 assert.equal(run('s.life.behavior.recent.length'),40);
});
