const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
const {load}=require(root+'/lab/replay800.cjs');
const storage=new Map(),key="genesis.800.autonomy.v2";
let stamp=10000,record='',generation=0,w,program=[];
function launch(){
 const app=load(root);
 const queue=[],alarms=new Map();
 let next=0;
 app.requestAnimationFrame=f=>{queue.push(f)};
 app.setTimeout=(f,delay)=>{alarms.set(++next,{f,at:stamp+delay});return next};
 app.clearTimeout=i=>alarms.delete(i);
 app.Date={now:()=>stamp};app.console=console;
 app.localStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)};
 app.GenesisAI={release800:()=>record,compile800:raw=>{program.push(JSON.parse(raw));return true}};
 vm.runInContext(fs.readFileSync(root+'/ui/ego-foundry.js','utf8'),app);
 const R=app.GenesisUnited,G=app.GenesisGenome,F=app.Foundry800;
 w=w||R.start700(6);
 const advance=ms=>{
  stamp+=ms;
  for(const [k,v] of Array.from(alarms.entries()))if(stamp>=v.at){alarms.delete(k);v.f()}
  let n=0;while(queue.length){queue.shift()();assert(++n<640)}
 };
 const finish=(good=true)=>{
  if(!good){F.compiled('');return}
  const plan=program[program.length-1];assert.equal(plan.edition,++generation);
  record=JSON.stringify({plan,sha:'a'.repeat(64),dex:'b'.repeat(64),source:'c'.repeat(64),size:100,saved:true});
  F.compiled(record);
  assert.equal(G.current.edition,generation);
  const report=JSON.parse(storage.get(key)).history[0];
  assert(report.applied&&report.replay.ok&&report.report.candidates===310);
  assert.equal(report.replay.days,120);assert(F.validArchive(F.archive()));
  const last=report.report.design.trials.at(-1);
  assert(last.passed&&last.points.length===4&&last.points.every(p=>!p[3]));
  console.log('SIMULATED_RECEIPT',generation,JSON.stringify(report.replay),F.status());
 };
 return {app,R,G,F,advance,finish,tick(){F.tick(w)}}
}
let env=launch(),base=JSON.stringify(w);
env.tick();env.tick();env.advance(2499);assert.equal(program.length,0);env.advance(1);
assert.equal(program.length,1);assert.equal(JSON.stringify(w),base);
env.tick();env.advance(60*1000);assert.equal(program.length,1);
env.finish();assert.deepEqual(JSON.parse(JSON.stringify(env.G.current)),program[0]);
env=launch();assert.equal(env.G.current.edition,1);
env.tick();env.advance(50000);env.tick();env.advance(500);assert.equal(program.length,1);
for(let i=0;i<3600;i++)env.R.step(w);
env.app.document.hidden=true;env.tick();env.advance(500);assert.equal(program.length,1);
env.app.document.hidden=false;env.tick();env.tick();env.advance(500);
for(let tries=0;program.length<2&&tries<2;tries++)env.advance(16000);
function nextSuccessfulProposal(n){
 for(let month=0;program.length<n&&month<4;month++){
  assert(!env.F.state.working);assert.equal(env.G.current.edition,1);
  const record=env.F.records[0];assert(!record.applied);
  for(let k=0;k<3600;k++)env.R.step(w);
  env.advance(50000);env.tick();env.advance(500);
  for(let retry=0;program.length<n&&retry<2;retry++)env.advance(16000)
 }
 assert.equal(program.length,n)
}
nextSuccessfulProposal(2);env.finish(false);
assert.equal(env.G.current.edition,1);assert.equal(JSON.parse(storage.get(key)).history[0].applied,false);
for(let tries=0;program.length<3&&tries<2;tries++)env.advance(16000);
nextSuccessfulProposal(3);env.finish();
env=launch();assert.equal(env.G.current.edition,2);
console.log('AUTO_OK reload, timing, background, rollback, retry, version 2');
