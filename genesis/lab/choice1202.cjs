// Re-create three decisions entirely from world seeds. No save file,
// request or user account is used to generate the two live branches.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
function capture(seed,day){
 const R=require('../ui/united.js'),P=require('../ui/ego-purpose.js'),B=require('../ui/ego-experience.js');
 require('../ui/ego-research.js');
 const Q=globalThis.EgoResearch,world=R.start700(seed);
 B.ensure(world.ego);P.enable(world);
 while(world.tick<(day-1)*120-1){
  if(world.tick%8===0){
   const q=Q.question(world);
   if(q)Q.resolve(world,q,null,R.ego.measure,'disabled')
  }
  R.step(world)
 }
 R.validateImport(world);
 return {key:seed+'-'+day,world}
}
function build(){
 const read=f=>fs.readFileSync(path.resolve(__dirname,'..',f),'utf8');
 const index=read('index.html'),names=[...index.matchAll(/<script src="(ui\/[\w-]+\.js)"><\/script>/g)].map(m=>m[1]);
 const engines=names.slice(names.indexOf('ui/commons.js'),names.indexOf('ui/united.js')+1);
 assert(engines.includes('ui/ego-purpose.js'));engines.push('ui/ego-field.js');
 const code=engines.map(f=>{
  const body=read(f).replace(/\blocalStorage\b/g,'isolatedExampleStore');
  assert(!/<\/script/i.test(body));
  return '<script>\n'+body+'\n</script>'
 }).join('\n');
 const cases=[[7423937,34],[7420872,39],[7421485,66]].map(x=>capture(...x));
 const payload=JSON.stringify(cases).replaceAll('<','\\u003c');
 const html=read('lab/choice1202.html').replace('<!--ENGINE-->',()=>code).replace('/*SAMPLES*/null',()=>payload);
 assert(!html.includes('localStorage')&&!html.includes('/*SAMPLES*/')&&html.includes('EgoPurpose=api'));
 for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(m[1]);
 return html
}
if(require.main===module)fs.writeFileSync(process.argv[2],build());
module.exports={build};
