'use strict';
const fs=require('node:fs'),path=require('node:path');
const R=require('../ui/united.js'),P=require('../ui/ego-portable.js');
function bundle(w){
 const scripts=P.lib.map(n=>fs.readFileSync(path.join(__dirname,'..','ui',n+'.js'),'utf8')).join('\n;\n');
 return P.build(w,scripts)
}
if(require.main===module){
 const [src,out]=process.argv.slice(2),w=JSON.parse(fs.readFileSync(src,'utf8')).world.united;
 R.validateImport(w);
 fs.writeFileSync(out,bundle(w),{flag:'wx'})
}
module.exports={bundle}
