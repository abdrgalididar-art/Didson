// Contract test for a locally generated offline demo and its actual import/export code.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {load}=require('../tests/harness.cjs');
function verify(file,raw){
 const html=fs.readFileSync(file,'utf8');
 assert(!/\blocalStorage\b/.test(html));
 const blocks=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
 const fragment=blocks.at(-1),state=JSON.parse(raw);
 const [r,old]=state.developer.history;
 const [v,t]=r.report.design.trials;
 assert.equal(JSON.parse(fragment.match(/^const record=(.+);$/m)[1]),raw);
 assert(t.passed&&t.points.length===4&&t.repairOf===1&&v.cause>0&&!old.applied);
 const ui=name=>fs.readFileSync(path.resolve(__dirname,'../ui/'+name+'.js'),'utf8');
 const {run}=load(new Map(),...Array(26).fill(true),{start:'origin',seed:1,isolated:true});
 run('document.documentElement.dataset.browser="1100";'+ui('ego-foundry'));
 run(ui('ego-futures'));
 const mock=[
  'const nodesDemo={},eventsDemo={},marksDemo={};',
  'function elementDemo(id){return nodesDemo[id]??={id,textContent:"",focus(){},setAttribute(){},remove(){},after(){},querySelector:elementDemo,addEventListener:(x,fn)=>eventsDemo[x]=fn}}',
  'document.createElement=elementDemo;document.getElementById=elementDemo;',
  'document.body={append(){},classList:{add(){},remove(){}}};globalThis.UnitedView={frame(){}};',
  'function pressDemo(data){eventsDemo.click({target:{closest(){return {dataset:data}}}})}',
  'document.querySelector=key=>({click(){if(!key.includes("data-attempt"))throw Error("unknown");pressDemo({attempt:"0"})}});',
  'globalThis.addEventListener=(key,f)=>marksDemo[key]=f;'
 ].join('\n');
 run(mock);run(fragment);run('marksDemo.DOMContentLoaded()');
 assert.equal(run('paused'),true);assert.equal(run('s.united.tick'),2400);
 assert.equal(run('exportJourney()')===raw,true);
 const details=()=>run('nodesDemo["#fDetail"].innerHTML');
 assert(details().includes('Что исправил EGO')&&details().includes('Отклонено'));
 run('pressDemo({attempt:"1"})');
 assert(details().includes('Применено')&&details().includes('Исправление ·'));
 for(let i=0;i<4;i++){
  run('pressDemo({time:"'+i+'"})');
  const [a,b,uses,cause]=t.points[i];
  assert(details().includes('+'+30*(i+1)+' дн.')&&details().includes('сработало '+uses+' раз'));
  assert.equal(cause,0);assert(b[0]>=a[0]&&b[3]<=a[3]&&b[4]<=a[4]&&b[5]-a[5]<=100&&b[6]-a[6]<=100);
  console.log('PASS',30*(i+1),'people',a[0],b[0],'water',a[1],b[1],'food',a[2],b[2],'uses',uses)
 }
 run('eventsDemo.change({target:{id:"fHistory",value:"1"}})');
 assert(details().includes('Отклонено'));
 assert(run('Futures1100.close()'));assert(!run('Futures1100.close()'));
 for(const edit of [x=>x.device[0]=55,x=>x.points[1][1][0]=57,x=>x.points.pop(),x=>x.points[0][0][5]=10001,x=>x.repairOf=7,x=>x.points[2][3]=9]){
  const c=structuredClone(state);edit(c.developer.history[0].report.design.trials[1]);
  assert(!run('importWorld('+JSON.stringify(JSON.stringify(c))+')'));assert.equal(run('exportJourney()')===raw,true)
 }
 console.log('DEMO_IMPORT_OK, 6 bad reports blocked and both attempts rendered')
}
if(require.main===module)verify(process.argv[2],fs.readFileSync(process.argv[3],'utf8'));
module.exports={verify};
