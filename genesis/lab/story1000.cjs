// Playable field notes, generated from the signed game's own scheduler and assets.
// node genesis/lab/story1000.cjs Genesis1000-School.html
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {build}=require('./play900.cjs');
const {run}=require('./field1000.cjs');
const R=require('../ui/united.js');
require('../ui/ego-academy.js');
const lineage=['A','U2','U1','U15','U41','U47'];
const label=id=>id==='A'?'А':id;
function capture(){
 const snapshots=[];
 run(81,3,(w,f)=>{
  const log=w.school1000?.log;
  if(!log||snapshots.length===5)return;
  const recipient=lineage[snapshots.length+1];
  if(!log.some(r=>r.k===1&&r.to===recipient))return;
  snapshots.push(JSON.stringify({format:'genesis-journey-1000',world:{tick:w.tick,united:w},developer:f.archive()}));
 });
 assert.equal(snapshots.length,5);
 return snapshots
}
function describe(snapshot,i){
 const data=JSON.parse(snapshot),w=data.world.united,b=w.school1000;
 R.validateImport(w);assert.equal(w.totals.gifts,0);
 const id=lineage[i+1],r=b.log.find(t=>t.k===1&&t.to===id);
 assert.deepEqual(r.line,lineage.slice(0,i+2));assert(r.day>=r.lesson&&r.day-r.lesson<10);
 assert.equal(r.day+1,[21,30,79,82,87][i]);
 assert.equal(w.homes[r.home].name,i<2?'Роща':'Маяк');
 if(i===4){
  assert.equal(w.graves.find(g=>g.id==='A').day+1,58);
  assert.equal(w.graves.find(g=>g.id==='U1').day+1,86);
  assert.equal(b.longest.line.join(','),lineage.join(','))
 }
 return {date:r.day+1,start:w.day+1,place:w.homes[r.home].name,lesson:r.lesson+1,
  from:label(r.from),to:label(id),chain:r.line.map(label),
  people:w.people.length,proofs:b.proofs,relays:b.relays,water:b.extra[1],edition:data.developer.plan.edition,
  portraits:Academy1000.person(r.from,201,221,1.48)+Academy1000.person(id,351,222,1.43),
  path:r.line.map((v,j)=>({id:label(v),pic:Academy1000.person(v,30,36,.9),living:w.people.some(a=>a.id===v)}))}
}
function make(snapshots){
 const points=snapshots.map(describe);
 const game=build();
 assert(!/(?:window|globalThis)\.localStorage/.test(game));
 // The frame has an opaque origin. Even when a browser gives two local HTML files
 // the same storage, its slots are in-memory only and never touch another game.
 const privateGame=game.replace(/\blocalStorage\b/g,'storyStorage1000').replace('<script>',()=>`<script>
 const storyStorage1000=(()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}})();
 <\/script><script>`);
 const insert=`<script>
 addEventListener('DOMContentLoaded',()=>{
   if(!window.importWorld(DAY_RECORD)){parent.postMessage('story-failed','*');return}
   clockSpeed=8;paused=false;UnitedView.frame();
   parent.postMessage('story-ready','*')
 },{once:true});
 addEventListener('message',e=>{
  if(e.source!==parent)return;
  if(e.data==='hold')spanLocks.add('story');
  if(e.data==='resume')spanLocks.delete('story');
 });
 <\/script>`;
 const app=privateGame.replace(/<\/body><\/html>\s*$/,()=>insert+'</body></html>');
 assert.equal(app.split('DAY_RECORD').length,2);
 const lit=data=>JSON.stringify(data).replaceAll('<','\\u003c');
 const page=fs.readFileSync(path.join(__dirname,'story1000.html'),'utf8');
 return page.replace('/*STORY_DATA*/',()=>`const points=${lit(points)},saves=${lit(snapshots)},game=${lit(app)};`)
}
if(require.main===module)fs.writeFileSync(process.argv[2],make(capture()));
module.exports={make,capture,lineage};
