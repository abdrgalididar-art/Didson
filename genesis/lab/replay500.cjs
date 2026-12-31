// Reconstruct the original 500.0 pretraining environment. Emergency access
// to the stores was added after training and is active in the released game.
// Source and current worlds are read-only. The temporary tree is disposable.
'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'genesis500-'));
const ui=path.resolve(__dirname,'../ui'),local=path.join(tmp,'ui');
const out=path.resolve(process.argv[2]||'initial-500-'+Date.now());
try{
 fs.cpSync(ui,local,{recursive:true});
 fs.mkdirSync(path.join(tmp,'lab'));
 fs.copyFileSync(path.join(__dirname,'architect.cjs'),path.join(tmp,'lab/architect.cjs'));
 const forge=path.join(local,'ego-forge.js'),source=fs.readFileSync(forge,'utf8');
 const start=source.indexOf(' // Households can open a sealed compartment at supper.');
 const end=source.indexOf(' const added=Math.max(0,Math.min(n,have(0),have(1))-before);',start);
 assert(start>0&&end>start);
 fs.writeFileSync(forge,source.slice(0,start)+source.slice(end));
 const initial="(function(root){'use strict';const api={generation:0,net:null,code:null};root.GenesisBorn=api;module.exports=api})(globalThis);";
 fs.writeFileSync(path.join(local,'ego-born.js'),initial);
 const child=spawnSync(process.execPath,['lab/architect.cjs','--replay-first','--out',out],{cwd:tmp,stdio:'inherit'});
 assert.equal(child.status,0);
 const read=(dir,file)=>fs.readFileSync(path.join(dir,file),'utf8');
 assert.equal(read(out,'ego-born.js'),read(ui,'ego-born.js'),'First-generation module mismatch');
 const report=JSON.parse(read(out,'architect-report.json'));
 assert(report.accepted&&report.programs===240);
 console.log('GENESIS_500_REPRODUCED',report.admitted,report.test.diff)
}finally{fs.rmSync(tmp,{recursive:true,force:true})}
