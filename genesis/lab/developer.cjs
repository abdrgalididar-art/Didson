// Offline, one bounded iteration. No network, credentials, user code or git writes.
// Usage: node lab/developer.cjs --world saved.json --out /tmp/ego-next [--apply]
'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const base=path.resolve(__dirname,'..'),target=path.join(base,'ui/ego-policy.js');
const R=require('../ui/united.js'),E=R.ego,K=E.kernel;
const read=p=>fs.readFileSync(p,'utf8'),write=(p,v)=>fs.writeFileSync(p,v,{flag:'wx'});
const initial=read(target);
const policy=E.built;
function observe(file){
 let w;
 if(file){
  if(fs.statSync(file).size>2097152)throw Error('Large file');
  const envelope=JSON.parse(read(file));assert.equal(envelope.format,'genesis-world-1');w=envelope.world.united;
  R.upgrade(w);assert.equal(w.v,500);
 }else{
  w=R.start(500+policy.generation);
  for(let i=0;i<10800;i++)R.step(w)
 }
 const e=w.ego;assert(e.archive.length>=4,'Wait for four measured trials in the world');
 return {archive:e.archive,proposal:e.proposal?.program,history:e.board.map(x=>x.program),seed:w.seed,day:w.day,stats:e.stats}
}
function bench(program,seeds,days=78){
 const rows=[];
 for(const seed of seeds){
  const w=R.start(seed,{auto:false,program});
  const before=E.delta(w);
  for(let i=0;i<days*120;i++)R.step(w);
  R.validateImport(w);assert.equal(w.totals.gifts,0);
  const counts=E.progress(before,w);
  rows.push({seed,counts,score:E.quality(counts)})
 }
 const total=rows.reduce((v,r)=>v.map((x,i)=>x+r.counts[i]),Array(8).fill(0));
 return {program,days,rows,total,score:E.quality(total)}
}
function gate(base,candidate){
 const [n,good,bonus,miss,dead,alive]=candidate.total,a=base.total;
 return n>0&&alive>=a[5]*.97&&miss<=a[3]&&dead<=a[4]&&good/Math.max(1,n)>=a[1]/Math.max(1,a[0])&&bonus>a[2]&&
   candidate.score>base.score&&candidate.rows.every((r,i)=>r.counts[5]>0&&r.counts[4]<=base.rows[i].counts[4])
}
function generate(program){
 if(!K.valid(program))throw Error('Illegal grammar');
 return K.source(program,policy.generation+1)
}
function run(args){
 const option=k=>args.includes(k)?args[args.indexOf(k)+1]:null;
 const output=path.resolve(option('--out')||path.join(os.tmpdir(),'genesis-ego-'+Date.now()));
 const o=observe(option('--world'));
 const origin=policy.program;
 assert(K.valid(origin));assert(initial.includes("program:'"+origin+"'"));
 const train=[11,17,29,31,911,912,913,914,915,916,917,918,919,920].map(x=>x+policy.generation*100);
 const check=Array.from({length:8},(_,i)=>801+i+policy.generation*100);
 const blind=Array.from({length:16},(_,i)=>1501+i+policy.generation*100);
 // The evaluator accepts only a small arithmetic tree, not a JS string from the model.
 const pool=[...new Set([o.proposal,...o.history,...K.breed(origin,o.archive,o.seed,34).map(x=>x.code)])].filter(c=>K.valid(c)&&c!==origin).slice(0,32);
 const old=bench(origin,train), candidates=pool.map(code=>{const measured=bench(code,train); console.log("train",code,measured.total.join(","),gate(old,measured));return measured});
 const short=candidates.filter(x=>gate(old,x)).sort((a,b)=>b.score-a.score).slice(0,5);
 const validation=bench(origin,check),rounds=[];
 // A failed idea is not shipped. Try up to four other finalists, then
 // freeze one program for a single test on independent holdout worlds.
 for(const c of short){
  const measured=bench(c.program,check);rounds.push(measured);
  if(gate(validation,measured))break
 }
 const finalist=rounds.find(x=>gate(validation,x));
 const report={parent:origin,generation:policy.generation,observed:{day:o.day,examples:o.archive.length,tries:o.stats.tried,failed:o.stats.failed},old,candidates,validation,rounds,accepted:false};
 console.log('baseline',origin,old.total.join(','),'score',old.score);
 for(const c of candidates)console.log(gate(old,c)?'+':'-',c.program,c.total.join(','),c.score);
 fs.mkdirSync(output,{recursive:true});
 const file=name=>path.join(output,name);
 for(const c of rounds)console.log("validation",c.program,c.total.join(","),gate(validation,c));
 if(finalist){
  const reference=bench(origin,blind),trial=bench(finalist.program,blind);
  report.reference=reference;report.trial=trial;
  report.accepted=gate(reference,trial);
  console.log('holdout',reference.total.join(','),trial.program,trial.total.join(','),'approved',report.accepted)
 }
 if(report.accepted){
  const moduleText=generate(finalist.program);
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'ego-proof-'));
  try{
   fs.mkdirSync(path.join(temp,'ui'));
   for(const f of ['ego','ego-synth','ego-forge','ego-born','ego-route','ego-sensor','ego-forecast','ego-kernel','united','horizons','artels','trails','commons'])
    fs.copyFileSync(path.join(base,'ui',f+'.js'),path.join(temp,'ui',f+'.js'));
   write(path.join(temp,'ui/ego-policy.js'),moduleText);
   // Execute only the trusted emitter's output and compare it with interpreted trials.
   const child=spawnSync(process.execPath,['-e',`
    const r=require('./ui/united.js'),e=r.ego;
    const rows=JSON.parse(process.argv[1]).map(seed=>{
     const w=r.start(seed,{auto:false}),z=e.delta(w);
     for(let i=0;i<78*120;i++)r.step(w);
     r.validateImport(w);return e.progress(z,w)
    });process.stdout.write(JSON.stringify(rows))
   `,JSON.stringify(blind)],{cwd:temp,timeout:180000,encoding:'utf8',env:{LANG:'C'}});
   assert.equal(child.status,0,child.stderr);assert.deepEqual(JSON.parse(child.stdout),report.trial.rows.map(x=>x.counts));
   write(file('ego-policy.js'),moduleText);write(file('previous.js'),initial);
   report.compiled=true;report.origin=o.proposal===finalist.program?'GGUF':o.history.includes(finalist.program)?'world':'synthesis';
   if(args.includes('--apply')){
    const staging=target+'.next';
    assert.equal(read(target),initial,'source changed');write(staging,moduleText);
    if(read(target)!==initial)throw Error('Source changed');
    fs.renameSync(staging,target);
   }
  }finally{fs.rmSync(temp,{recursive:true,force:true})}
 }
 write(file('report.json'),JSON.stringify(report,null,2)+'\n');
 console.log('EGO_DEVELOPER',report.accepted?'accepted':'rejected',output)
}
if(require.main===module)run(process.argv.slice(2));
module.exports={observe,bench,gate,generate};
