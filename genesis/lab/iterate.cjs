// One development round in a disposable checkout. --apply promotes only
// files that passed the evaluator. It never commits, signs or installs anything.
'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{spawnSync}=require('node:child_process');
const args=process.argv.slice(2),get=k=>args.includes(k)?args[args.indexOf(k)+1]:null;
const out=path.resolve(get('--out')||path.join(os.tmpdir(),'genesis-'+Date.now())),world=get('--world');
const root=path.resolve(__dirname,'..');
if(fs.existsSync(out))throw Error('Choose an empty output path');
fs.mkdirSync(out,{recursive:true});
const files=['ego-policy.js','ego-forecast.js','ego-sensor.js','ego-born.js'],before=files.map(n=>fs.readFileSync(path.join(root,'ui',n)));
function execute(task,params){
 const p=spawnSync(process.execPath,[path.join(__dirname,task+'.cjs'),...params],{timeout:900000,stdio:'inherit'});
 if(p.status!==0)throw Error(task+' did not pass');
}
try{
 const flags=['--out',out,...(args.includes('--apply')?['--apply']:[])];
 execute('developer',[...flags,...(world?['--world',path.resolve(world)]:[])]);
 execute('forecast',flags);
 execute('sensor',flags);
 execute('architect',[...flags,...(world?['--world',path.resolve(world)]:[])]);
 const reports=['report.json','forecast-report.json','sensor-report.json','architect-report.json'].map(n=>JSON.parse(fs.readFileSync(path.join(out,n))));
 fs.writeFileSync(path.join(out,'round.json'),JSON.stringify({modules:files.map((name,i)=>({name,accepted:reports[i].accepted})),applied:args.includes('--apply')},null,2)+'\n');
 for(const f of files)fs.copyFileSync(path.join(root,'ui',f),path.join(out,'active-'+f));
}catch(e){
 if(args.includes('--apply'))files.forEach((n,i)=>fs.writeFileSync(path.join(root,'ui',n),before[i]));
 throw e
}
