const {test,assert,load,read}=require('./harness.cjs');
const start=(seed=3,origin='empty',storage=new Map())=>load(storage,...Array(26).fill(true),{seed,start:origin,isolated:true});
const recipe='s.life.discoveries.entries.map(GenesisDiscoveries.key)';
const give=`function offer41(i,x=100,y=90){
 if(!placeObject(s,i,x,y))throw Error('No space');
 lifeObjectKeys(s);GenesisFood.ensureIds(s);
 const o=s.objects.at(-1);GenesisProvenance.gift(s,o);GenesisBehavior.offer(s,o);
 return o;
}`;
test('41 · all 1000 stable types have physical, technical, biological and economic data',()=>{
 const {run}=start(),rows=read(run,'GenesisAtlas.list');
 assert.equal(rows.length,1000);
 assert.equal(new Set(rows.map(r=>r.label)).size,1000);
 assert.equal(new Set(rows.slice(50).map(r=>[r.mass,r.length,r.flexibility,r.hardness,r.tensile,r.nutrition,r.drink,r.growth,r.capacity].join())).size,950);
 assert.equal(rows[49].label,'Сковорода');assert.equal(rows[892].label,'Мандарин');
 assert.equal(rows.filter(r=>r.family==='fruit').length,40);
 for(const [i,r] of rows.entries()){
   assert.equal(i,r.i);assert(r.label&&r.shape&&r.group&&r.material&&r.rarity);
   for(const k of ['mass','length','hardness','flexibility','tensile','elasticity','temperature','conductivity','nutrition','drink','toxicity','growth','capacity','mobility','join','value','availability'])assert(Number.isFinite(r[k]),i+' '+k);
   assert(r.availability>0&&r.availability<=1&&r.mass>0&&r.length>0&&r.value>0&&r.hardness<=10);
 }
 assert(run('GenesisAtlas.list.every(r=>Object.isFrozen(r)&&types[r.i][0]===r.label&&GenesisAtlas.routes(r))'));
 assert.equal(run('exportWorld().includes("Варенье из барбариса")'),false);
});
test('41 · every item can be placed as a real gift, saved and restored in bounded batches',()=>{
 const {run}=start();run(give);
 const baseline=run('exportWorld()');
 for(let first=0;first<1000;first+=40){
   assert(run('importWorld('+JSON.stringify(baseline)+')'));
   run('for(let n=0;n<40;n++)offer41(n+'+first+',32+38*(n%8),34+38*Math.floor(n/8))');
   assert(!run('placeObject(s,999,44,55)'));
   const pack='s.objects.map(o=>[o.i,o.provenanceId,o.uid,o.foodUid,s.life.provenance.items[o.provenanceId]?.origin.kind])';
   const snapshot=read(run,pack);
   assert(snapshot.every(([i,id,u,f,k],n)=>i===first+n&&id&&k==='gift'&&(i<50||i<840&&u||i>=840&&f)));
   assert.equal(new Set(snapshot.map(r=>r[1])).size,40);
   assert(run('importWorld(exportWorld())'));
   assert.deepEqual(read(run,pack),snapshot);
   assert.deepEqual(read(run,recipe),[]);
 }
 assert(!run('placeObject(s,1000,92,90)'));
 const saved=run('exportWorld()');
 assert(!run('(()=>{let y=JSON.parse(exportWorld());y.world.objects[1].i=1000;return importWorld(JSON.stringify(y))})()'));
 assert.equal(run('exportWorld()'),saved);
});
test('41 · large identifiers survive verification, planning, testimony and descendant notebooks',()=>{
 const {run}=start();
 run(give+`const t1=offer41(294),t2=offer41(800);
 const longId='verify:pair:294:800:temperature';
 observeScience(s,294,s.tick);observeScience(s,800,s.tick);
 const time41=travelForecast(s,s.peer,s.objects,longId);`);
 assert.equal(run('planDefinition(longId).kind'),'verify');
 assert(run('Number.isFinite(time41.estimate)'));
 assert(run("planDefinition('hypothesis:294:800:temperature')&&planDefinition('discover:839')&&!planDefinition('discover:1000')"));
 assert(run("claimDefinition('fact:839:mass')&&!claimDefinition('fact:999:mass')"));
 assert(run('importWorld(exportWorld())'));
 assert.equal(run('s.science.facts[800].metrics.mass.value'),run('properties[800].mass'));
});
test('41 · proposal compares complementary roles beyond the first ten without inspecting unknown parts',()=>{
 const {run}=start();
 run(`const probe41=(i,id)=>({id,estimate:i===null?null:properties[i],get physical(){throw Error('Unobserved!')}});
 const testSet=[...Array.from({length:11},(_,j)=>probe41(825,j+1)),probe41(52,26),probe41(308,29),probe41(null,31)];
 const selection41=GenesisTechnology.propose(testSet,[],.5,'carrier')`);
 assert.deepEqual(read(run,'selection41.ids'),[26,29]);
 assert.equal(run('lifePhysics("field",308,19)'),true);assert.equal(run('lifePhysics("field",340,19)'),false);
 assert(run('GenesisTechnology.trial(selection41,[{id:26,physical:properties[52]},{id:29,physical:properties[308]}],0).qualified'));
 assert.equal(run('GenesisTechnology.MAX_ITEMS'),10);
});
test('41 · new high-index designs become repeatable gifts exactly once, without invention credit',()=>{
 const {run,storage}=start();
 run(give+`const ids=[offer41(52).uid,offer41(308).uid];
 const build={creator:'A',kind:'carrier',ids,x:100,y:90,tick:s.tick};
 s.life.technology.tools.push(build);GenesisDiscoveries.after(s);
 GenesisDiscoveries.after(s);s.life.technology.tools.length=0;`);
 assert.deepEqual(read(run,recipe),['carrier/52.308']);
 assert.equal(run("GenesisDiscoveries.place(s,'carrier/52.308',120,121)"),'');
 assert.equal(run('s.life.technology.made'),0);
 assert(run('persistWorld()'));
 const other=start(3,'empty',storage).run;
 assert.deepEqual(read(other,recipe),['carrier/52.308']);
 assert.deepEqual(read(other,'s.life.technology.tools[0].ids.map(uid=>lifeMatch(s,uid).i)'),[52,308]);
});
test('41 · food and juice have different effects at contact, and neither the jar nor juice plants a tree',()=>{
 for(const i of [893,894,999]){
   const {run}=start(),field=i===894?'thirst':'hunger';
   run(give+'Object.assign(s,{hunger:2,thirst:2,fatigue:2,'+field+':98,x:181,y:134});offer41('+i+',181,134)');
   assert(run("GenesisFood.action(s,s,'A',()=>{})"));
   assert.equal(run('s.'+field),98-run('GenesisAtlas.relief('+i+')'));
   assert.equal(run('s.objects.length'),0);assert.equal(run('s.life.foodSystem.trees.length'),0);
   assert(run('importWorld(exportWorld())'));
   assert.equal(run('s.life.foodSystem.log[0].type'),i);
 }
});
test('41 · an unassisted community harvests a new fruit and invents with foraged materials, with provenance intact',()=>{
 const {run}=start(11,'origin');
 run(`batching=true;let sample41,harvest41;
 for(let t=0;t<11000&&!harvest41;t++){
   step(true);
   const f=s.life.foodSystem;
   if(!sample41&&f.trees.some(t=>t.fruit&&t.watered!==null&&!t.ripe))sample41=exportWorld();
   if(f.trees.some(t=>t.fruit&&t.harvests>0))harvest41=exportWorld();
 }`);
 assert(run('!!harvest41&&!!sample41'));
 const fruit=run('s.life.foodSystem.trees.find(t=>t.fruit).fruit');
 const grown=read(run,'s.objects.find(o=>o.i==='+fruit+')');
 assert(grown?.foodUid);
 assert.equal(run("s.life.provenance.items['"+grown.provenanceId+"'].origin.source"),'tree');
 assert(run("s.life.discoveries.entries.some(e=>e.parts.some(i=>i>=50))"));
 assert(run("s.life.behavior.recent.some(e=>e.i==="+fruit+"&&e.kind==='harvest')"));
 assert(run("s.life.pacts.trades>0"));
 const result=read(run,recipe);
 assert(run('importWorld(harvest41)'));assert.deepEqual(read(run,recipe),result);
 assert(run('importWorld(sample41)'));
 assert.equal(run('s.life.foodSystem.trees.find(t=>t.fruit).fruit'),fruit);
 assert(!run('s.life.foodSystem.trees.find(t=>t.fruit).ripe'));
});

test('41 · construction consuming a component cancels a suspended comparison even if a twin remains',()=>{
 const {run}=start();
 run(give+`const straw=offer41(810),stone=offer41(3),twin=offer41(3);
 const child={id:'C18',born:1,hunger:82}, pop={members:[child]};
 s.tick=26952;pop.invention=GenesisInvention.restore(null,s.tick,pop.members);
 pop.invention.jobs.C18={mode:'compare',stage:0,started:s.tick,ids:[straw.uid,stone.uid],types:[810,3],dimension:'mass',prediction:false,first:null};
 GenesisInvention.after(s,pop)`);
 assert(run('!!pop.invention.jobs.C18'));
 run('s.tick=26996;s.objects.splice(s.objects.indexOf(stone),1);GenesisInvention.after(s,pop);GenesisInvention.after(s,pop)');
 assert(!run('pop.invention.jobs.C18'));assert(run('s.objects.includes(straw)&&s.objects.includes(twin)'));
 assert.deepEqual(read(run,'[pop.invention.cancelled,pop.invention.completed,pop.invention.archive.length]'),[1,0,0]);
});
