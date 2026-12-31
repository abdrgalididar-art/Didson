// One reproducible world with its actual decision log. No network, account,
// keyed storage or build receipt is carried over from another player.
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const {run}=require('./field1100.cjs'),{build}=require('./play900.cjs');
function capture(){
 let snapshot;
 const result=run(4988,1,(w,f)=>{
  if(w.tick===2400)snapshot=JSON.stringify({format:'genesis-journey-1000',world:{tick:w.tick,united:w},developer:f.archive()})
 });
 assert.equal(result[0][3],1);
 const data=JSON.parse(snapshot),[current,failed]=data.developer.history;
 assert(current.applied&&!failed.applied);
 assert(failed.report.design.trials.some(t=>t.days===120&&!t.passed));
 const [first,patch]=current.report.design.trials;
 assert(!first.passed&&patch.passed&&patch.repairOf===1);
 assert.equal(data.world.united.totals.gifts,0);
 return snapshot
}
function make(raw){
 const game=build();
 assert(!/(?:window|globalThis)\.localStorage/.test(game));
 const storage='<script>const demoStorage1100=(()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}})();<\/script>';
 const start=[
  '<script>',
  'addEventListener("DOMContentLoaded",()=>{',
  'const record='+JSON.stringify(raw).replaceAll('<','\\u003c')+';',
  'if(!window.importWorld(record))throw Error("Ошибка восстановления опыта");',
  'clockSpeed=8;paused=true;UnitedView.frame();Futures1100.open();',
  'document.querySelector("#futures1100 [data-attempt=\\"0\\"]").click();',
  'const p=document.createElement("p");p.id="demoHint";',
  'p.textContent="Мир № 4988 на паузе. Нажми «Что исправил EGO», затем «К карте» и ▶. Этот пример хранится в памяти вкладки. Чтобы продолжить позже, сохрани мир и EGO.";document.getElementById("fStatus").after(p);',
  '},{once:true});<\/script>'
 ].join('\n');
 const html=game.replace(/\blocalStorage\b/g,'demoStorage1100').replace('<script>',()=>storage+'<script>').replace(/<\/body><\/html>\s*$/,()=>start+'</body></html>');
 assert(!html.includes('localStorage')&&html.includes('demoHint'));
 for(const s of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(s[1]);
 return html
}
if(require.main===module){
 const raw=capture();
 fs.writeFileSync(process.argv[3],raw);
 fs.writeFileSync(process.argv[2],make(raw));
 console.log('DEMO_OK',Buffer.byteLength(raw))
}
module.exports={capture,make};
