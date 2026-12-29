const {load,test,assert,read}=require('./harness.cjs');
const fs=require('node:fs');
const path=require('node:path');
const garden=(storage=new Map())=>load(storage,true,true,true,true,true);
function workshop(){
  const ctx=garden();
  ctx.run(`s.tick=720;s.objects=[];s.life.active=null;s.town.active=null;
    s.x=s.peer.x=s.life.camp.x;s.y=s.peer.y=s.life.camp.y;
    for(const i of [3,25,30,3,25,30])placeObject(s,i,s.x,s.y);
    lifeObjectKeys(s);lifeObserve(s);
    for(const i of [3,25,30])s.experience[i]=1;
    craftOpportunity(s,s,'A')`);
  assert.equal(ctx.run('s.craftTools.length'),1);
  return ctx;
}
test('version code, Android export, three UI labels and CI release metadata agree',()=>{
  const f=p=>fs.readFileSync(path.resolve(__dirname,'..',p),'utf8');
  const gradle=f('app/build.gradle'),name=gradle.match(/versionName '([^']+)'/)[1],code=gradle.match(/versionCode (\d+)/)[1];
  const index=f('index.html'),ci=f('../.github/workflows/genesis.yml');
  for(const label of ['<title>EGO Genesis '+name+'</title>','class="build">'+name+'</small>','class="version">EGO Genesis · '+name+' ·'])assert.ok(index.includes(label));
  assert.ok(f('app/src/main/java/org/didson/genesis/MainActivity.java').includes('"genesis-world-" + BuildConfig.VERSION_NAME + ".json"'));
  assert.ok(ci.includes("versionCode='"+code+"' versionName='"+name+"'"));
  assert.ok(ci.includes('path: EGO-Genesis-'+name+'.apk'));
});
test('research and crafting respect tools, transported material and civic reservations',()=>{
  const {run}=workshop();
  run(`const ids=s.objects.filter(o=>!s.craftTools[0].ids.includes(o.uid)).map(o=>o.uid);
       s.life.production.jobs.B={i:3,stage:'bring',uid:ids[0],start:s.tick};
       s.life.population.civic.active={kind:'store',ids:ids.slice(1),start:s.tick,votes:[],contributors:[],work:0}`);
  assert.equal(run('lifeSelect(s)'),false);
  assert.equal(run('craftUse(s,s,"A")'),false);
  assert.equal(run('craftOpportunity(s,s,"A")'),false);
  assert.ok(run('importWorld(exportWorld())&&s.life.population.civic.active&&s.life.production.jobs.B'));
  run('s.life.production.jobs.B=null;s.life.population.civic.active=null;lifeSelect(s)');
  assert.ok(run('ids.includes(s.life.active.left)&&ids.includes(s.life.active.right)'));
});
test('a reported assembly receives independent evidence only on actual use',()=>{
  const {run}=workshop();
  run('craftExchange(s)');
  assert.equal(run('s.peer.craft.claims.length'),1);
  assert.equal(run('s.peer.craft.trials.length'),0);
  assert.ok(run('craftUse(s,s.peer,"B")'));
  assert.ok(run('s.peer.craft.claims.length===0&&s.peer.craft.trials.length===1'));
  assert.ok(run('craftUse(s,s.peer,"B")&&s.craftUses[0].target!==s.craftUses[1].target'));
  assert.equal(run('craftUse(s,s.peer,"B")'),false);
  run('s.craftUses=[]');
  assert.ok(run('importWorld(exportWorld())&&s.craftTools[0].uses===2&&s.craftTools[0].successes===2'));
});
test('a 10.0 split tool is retrieved without spawning or teleporting a component',()=>{
  const {run}=workshop();
  run(`const toolId=s.craftTools[0].ids[0];const part=lifeMatch(s,toolId);part.x=32;part.y=173;
       s.craftTools[0].condition=.59;s.craftTools[0].physical.impact=1e8;
       s.life.production.jobs.B={i:part.i,stage:'bring',uid:part.uid,start:s.tick};`);
  assert.ok(run('importWorld(exportWorld())&&s.life.production.jobs.B===null'));
  assert.ok(run('s.craftTools[0].condition===.59&&s.craftTools[0].physical.impact<100&&lifeMatch(s,toolId).x===32'));
  assert.ok(run(`(()=>{
    for(let i=0;i<150&&loosePart(s,'A');i++){
      const before={...lifeMatch(s,toolId)};s.tick++;productionAction(s,s,'A');
      if(townRange(before,lifeMatch(s,toolId))>10.01)return false;
    }
    return !loosePart(s,'A')&&s.objects.length===6&&s.craftTools[0].condition===.59;
  })()`));
});
test('an invalid civic job cannot consume unrelated objects or count phantom workers',()=>{
  const {run}=workshop();
  run(`s.life.population.civic.active={kind:'store',ids:s.objects.slice(3,5).map(o=>o.uid),start:600,
       votes:'A',contributors:42,work:8}`);
  assert.ok(run('importWorld(exportWorld())&&!s.life.population.civic.active&&s.objects.length===6'));
  run(`s.life.population.civic.active={kind:'store',ids:s.objects.slice(4,6).map(o=>o.uid),start:600,
       votes:['A','C987'],contributors:['A','C987'],work:8}`);
  assert.ok(run('importWorld(exportWorld())&&s.life.population.civic.active.work===0'));
  run('s.objects[4].i=3;GenesisCivilization.tick(s,s.life.population)');
  assert.ok(run('!s.life.population.civic.active&&s.objects.length===6&&!s.life.population.civic.built'));
});
test('interrupted travel, pause and local checkpoint survive immediate restart after import',()=>{
  const {run,storage}=garden();
  run('paused=true;s.tick=36;s.x=s.life.spring.x;s.y=s.life.spring.y;productionAction(s,s,"A")');
  const job=read(run,'s.life.production.jobs.A');
  assert.ok(job?.uid);
  assert.ok(run('importWorld(exportWorld())'));
  const after=garden(storage).run;
  assert.ok(after('paused&&s.tick===36&&hasPrevious&&!spanJob'));
  assert.deepEqual(read(after,'s.life.production.jobs.A'),job);
  assert.ok(after('!importWorld("{")&&s.tick===36&&paused'));
});
test('full workshop reuses a loose sample without consuming slots or taking gifts out of existence',()=>{
  const {run}=workshop();
  run(`s.objects.length=4;s.objects[3].x=52;s.objects[3].y=52;
    while(s.objects.length<36)placeObject(s,5,50,70);
    lifeObjectKeys(s);lifeObserve(s);
    s.life.seen.A.push(s.objects[3].uid);`);
  assert.ok(run('productionAction(s,s,"A")&&s.life.production.jobs.A.uid===s.objects[3].uid'));
  assert.ok(run('s.objects.length===36&&s.life.production.stock[3]===2'));
});
test('all systems run for a month of simulated time with an overlapping exit and one return',()=>{
  const {run}=garden();
  run('batching=true;for(let n=0;n<720;n++)step(true);batching=false;spanLeave("android",1000);spanLeave("page",1001)');
  assert.equal(run('spanReturn("page",1000+30*spanWindow)'),0);
  assert.equal(run('spanReturn("android",1000+30*spanWindow)'),24);
  assert.ok(run('(()=>{while(spanJob)if(!spanChunk(32))return false;return true})()'));
  assert.equal(run('spanReturn("android",1000+31*spanWindow)'),0);
  assert.ok(run('s.tick===3600&&s.life.population.births>0&&s.life.production.delivered>0&&s.life.population.community.stored>0'));
  assert.ok(run('importWorld(exportWorld())&&s.tick===3600&&s.chronicle.records[0].capped'));
});
