const {load,test,assert,read}=require('./harness.cjs');
const game=(seed=42,start='empty')=>load(new Map(),...Array(26).fill(true),{seed,start,isolated:true}).run;
function scene(){
 const run=game();
 run(`const P=s.life.population,C=GenesisCharacter,L=GenesisLifePlans;
 s.tick=1200;
 const c={id:'C1',parent:'A',born:0,health:100,traits:{curiosity:1,caution:1},x:66,y:77,hunger:0,thirst:0,fatigue:0};
 P.members=[c];C.sync(s);P.lifeplans=L.restore(null,s.tick,P.members);
 P.community.stock.food=[{},{}];P.community.stock.water=[{},{}];
 const r=s.life.characters.people.C1;
 for(const k of C.fields)r.likes[k]=45;
 r.risk=50;r.value='mastery';r.goal.field='gardening';
 const free=['economy','invention','apprentice'];
 function decide(){L.choose(s,P,c,free);return P.lifeplans.people.C1.plan?.kind}
 function rank(a,b,x=1){return C.choose(s,c.id,[{k:a,score:x},{k:b,score:0}])}
 `);
 return run;
}
test('44 · same resident, settlement and opportunities. Only the aspiration changes',()=>{
 const a=scene(),b=scene();
 const input='[c,s.tick,s.life.population.community.stock,s.life.population.vocations,s.life.population.invention,s.objects]';
 assert.deepEqual(read(a,input),read(b,input));
 assert.equal(a("r.goal.field='hauling';decide()"),'supplies');
 assert.equal(b("r.goal.field='research';decide()"),'researcher');
 assert.equal(a('r.choices[0].base'),b('r.choices[0].base'));
 assert.equal(a('s.life.characters.stats.changed')+b('s.life.characters.stats.changed'),1);
 assert.equal(a('decide();r.choices.length'),1);
 assert.equal(b('r.choices[0].motive'),'ambition');
 assert.deepEqual(read(a,input),read(b,input));
});
test('44 · risk, interests, values and age each change a choice with other inputs fixed',()=>{
 const run=scene();
 assert.equal(run("r.risk=10;rank('supplies','researcher')"),'supplies');
 assert.equal(run("r.risk=90;rank('supplies','researcher')"),'researcher');
 assert.equal(run("r.risk=50;r.likes.research=100;rank('supplies','researcher')"),'researcher');
 assert.equal(run("r.likes.research=45;r.value='care';rank('researcher','supplies')"),'supplies');
 assert.equal(run("r.value='mastery';rank('supplies','keeper')"),'supplies');
 assert.equal(run("c.born=0;s.tick=6400;rank('supplies','keeper')"),'keeper');
 assert.equal(run("r.choices[0].motive"),'age');
 assert.equal(run("s.tick=2300;c.born=0;r.practice.hauling={tick:1600,days:1};r.value='kinship';rank('supplies','researcher',.5)"),'researcher');
 assert.equal(run("s.tick=3800;rank('supplies','researcher',.5)"),'supplies');
});
test('44 · survival, childhood, health and missing work are not overridden by an ambition',()=>{
 const run=scene();
 run("r.goal.field='research';c.hunger=90");
 assert.equal(run('decide()'),undefined);
 assert.equal(run('c.hunger=0;c.born=1190;decide()'),undefined);
 assert.equal(run('c.born=0;c.health=54;decide()'),undefined);
 assert.equal(run('c.health=99;L.choose(s,P,c,[])'),null);
 assert.equal(run('r.choices.length'),0);
 assert.equal(run("s.tick+=120;L.choose(s,P,c,['economy']);r.choices[0].plan"),'supplies');
});
test('44 · an interrupted plan does not create fear. Effort without progress does, recovery and time remove it',()=>{
 const run=scene();
 run("const pl={kind:'supplies',handledTicks:0};C.result(s,'C1',pl,'retry','timeout');pl.handledTicks=12");
 for(const reason of ['unavailable','needs','life-ended'])run("C.result(s,'C1',pl,'abandon','"+reason+"')");
 assert.equal(run("C.concern(r,'hauling',s.tick)"),0);
 assert.equal(run("rank('supplies','researcher')"),'supplies');
 assert.equal(run("C.result(s,'C1',pl,'retry','timeout');rank('supplies','researcher')"),'researcher');
 assert.equal(run('r.choices[0].motive'),'fear');
 assert.equal(run("C.concern(s.life.characters.people.A,'hauling',s.tick)"),0);
 assert.equal(run("C.concern(r,'hauling',s.tick+900)"),0);
 assert.equal(run("C.result(s,'C1',pl,'complete');rank('supplies','researcher')"),'supplies');
 assert.equal(run('r.events[0].kind'),'recovered');
});
test('44 · three different days, then a witnessed lesson. Duplicates and remote work do not finish a life goal',()=>{
 const run=game();
 run(`const P=s.life.population,v=s.life.characters,r=v.people.A;
 r.goal.field='research';s.peer.x=340;s.x=30;s.peer.y=s.y=130;
 const work=t=>{s.tick=t;GenesisVocations.record(s,P,'A','research')};
 work(1);work(2);work(2);work(117);work(120);work(223)`);
 assert.equal(run('r.goal.days'),2);
 assert.equal(run('work(240);r.goal.phase'),'share');
 assert.equal(run('work(360);r.shared'),0);
 assert.equal(run("s.peer.x=31;s.peer.hunger=85;work(400);r.shared"),0);
 assert.equal(run("s.peer.hunger=0;work(417);r.shared"),1);
 assert.notEqual(run('r.goal.field'),'research');
 assert.equal(run('r.goal.days'),0);
 assert.equal(run('r.events[0].to'),'B');
 assert.equal(run('v.people.B.practice.research'),undefined);
 assert.equal(run('P.apprentice.log[0].teacher'),'A');
 assert.equal(run("s.life.discoveries.entries.length"),0);
});
test('44 · a new favourite can emerge through work, with a long lull in the old pursuit',()=>{
 const run=scene();
 run("for(let t of [1300,1420,1540]){s.tick=t;C.practice(s,'C1','crafting')}");
 assert.equal(run('r.goal.field'),'gardening');
 assert.equal(run("s.tick=3100;C.practice(s,'C1','crafting');r.goal.field"),'crafting');
 assert.equal(run('r.goal.days'),1);
 assert.equal(run('r.events[1].from'),'gardening');
});
test('44 · founders change estimates after a failed prototype without changing the learned knowledge of others',()=>{
 const run=game();
 run("const C=GenesisCharacter,v=s.life.characters;v.people.A.risk=30;v.people.B.risk=80;v.people.A.value=v.people.B.value='care'");
 assert(run("C.exploration(s,'A',.5)<C.exploration(s,'B',.5)"));
 const before=run("C.detour(s,'A',70,90)"),peer=run("C.detour(s,'B',70,90)");
 run("C.outcome(s,'A','hauling',false)");
 assert(run("C.detour(s,'A',70,90)")<before);
 assert.equal(run("C.detour(s,'B',70,90)"),peer);
 assert.equal(run('s.life.learning.stats.tested'),0);
});
test('44 · migration, exact arrival, no forged goals or history and a bounded living roster',()=>{
 const run=game(42,'origin');
 assert.deepEqual(read(run,'Object.keys(s.life.characters.people)'),['A']);
 run('batching=true;for(let t=0;t<359;t++)step(true)');
 assert(!run('s.life.characters.people.B'));
 run('step(true)');
 assert.equal(run('s.life.characters.people.B.since'),360);
 const clean=run('exportWorld()');
 const old=JSON.parse(clean);delete old.world.life.characters;
 assert(run('importWorld('+JSON.stringify(JSON.stringify(old))+')'));
 assert.equal(run("s.life.characters.people.A.goal.days+s.life.characters.stats.changed"),0);
 const bad=JSON.parse(clean),v=bad.world.life.characters,r=v.people.A;
 r.risk=10001;r.value='__proto__';r.goal={field:'crafting',since:0,days:3,phase:'share',last:999};
 r.choices=[{plan:'__proto__',tick:10,base:'trader',motive:'risk'}];
 r.events=[{tick:12,kind:'taught',field:'research',to:'A'}];
 r.worry={hauling:{level:7,tick:1010}};v.people.C999=r;
 assert(run('importWorld('+JSON.stringify(JSON.stringify(bad))+')'));
 const a=read(run,'s.life.characters.people.A');
 assert(a.risk>=0&&a.risk<=100);assert.equal(a.goal.phase,'practice');
 assert.equal(a.events.length+a.choices.length,0);assert.deepEqual(a.worry,{});
 assert(!run('s.life.characters.people.C999'));
 const expected=read(run,'s.life.characters');
 assert(run('importWorld(exportWorld())'));
 assert.deepEqual(read(run,'s.life.characters'),expected);
});
test('44 · clean-up preserves other memories and removes a departed resident',()=>{
 const run=scene();
 run("for(let i=0;i<50;i++){s.tick++;C.outcome(s,'C1','hauling',false);rank('supplies','researcher')}");
 assert.equal(run("r.worry.hauling.level"),3);
 assert.equal(run("r.events.length"),12);
 assert.equal(run("r.choices.length"),6);
 const a=read(run,'s.life.characters.people.A');
 run("P.members=[];C.sync(s)");
 assert(!run('s.life.characters.people.C1'));
 assert.deepEqual(read(run,'s.life.characters.people.A'),a);
});
test('44 · when teaching is the aim a master can choose the less experienced neighbour at the same meeting',()=>{
 function meeting(phase){
  const run=scene();
  run(`s.x=30;s.y=55;s.peer.x=200;s.peer.y=55;c.x=300;c.y=55;c.parent=null;
   const v=s.life.characters.people;
   for(const q of Object.values(v)){q.likes.crafting=45;q.goal.field='gardening';q.value='mastery'}
   v.A.goal.field='crafting';
   GenesisVocations.record(s,P,'B','crafting',3);
   s.tick+=120;GenesisVocations.record(s,P,'A','crafting',4);
   s.tick+=120;GenesisVocations.record(s,P,'A','crafting');
   s.tick+=120;GenesisVocations.record(s,P,'A','crafting');
   s.tick+=20;s.peer.x=31;c.x=32;`);
  assert.equal(run('v.A.goal.phase'),'share');
  if(!phase)run("v.A.goal.field='research'");
  run("GenesisVocations.record(s,P,'A','crafting')");
  return read(run,'[P.apprentice.log[0].learner,v.A.shared]');
 }
 assert.deepEqual(meeting(false),['B',0]);
 assert.deepEqual(meeting(true),['C1',1]);
});
