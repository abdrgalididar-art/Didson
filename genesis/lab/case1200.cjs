// Recreate the same resident at a fork. Four branches and a later migration in the same seeded world.
// No network, Android credentials, personal saves or edits to agent memory.
'use strict';
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const G=require('../ui/ego-genome.js'),R=require('../ui/united.js'),{build}=require('./play900.cjs');
const files=['sign','response','place','silence','move'];
function capture(){
 const res=[];
 for(const mode of [0,1,2,3,4]){
  G.install(null);G.observed.forEach(x=>x.length=0);G.counts.fill(0);
  const w=R.start700(81),home=w.homes[0];
  const advance=n=>{for(let i=0;i<n;i++)R.step(w);R.validateImport(w)};
  if(mode===4)advance(2400);
  const leave=loc=>{assert(R.gift(w,0,loc.x,loc.y))};
  leave(home);advance(120);leave(home);advance(60);
  assert(w.contact1200.sign.lit);
  const a=w.people.find(t=>t.id===w.contact1200.host);
  assert(a);
  if(mode){
   for(let k=0;k<2;k++){
    const s=w.contact1200.sign;assert(s.lit);
    leave(mode===2?s.old:s);
    if(!k){for(let i=0;i<15&&!w.contact1200.sign?.lit;i++)advance(60)}
   }
   if(mode===4){
    assert.equal(a.home,0);
    for(let i=0;i<24&&!w.contact1200.sign?.lit;i++)advance(60);
    assert.equal(a.home,2);assert.equal(a.id,'U2');assert.equal(w.totals.gifts,4);
    assert(w.contact1200.moved&&w.contact1200.sign?.lit&&w.contact1200.log.some(x=>x.event===12));
    assert(R.contact.sees(a,w.contact1200.sign));
    assert.equal(w.contact1200.sign.old.x,w.homes[2].x)
   }
   if(mode===3)for(let i=0;i<32&&w.contact1200.host;i++)advance(60)
  }
  assert.deepEqual(a.inquiry.results,[[],[1,1],[2,2],[1,1,3,3],[1,1]][mode]);
  assert.equal(R.contact.belief(a.inquiry),[1,3,5,6,3][mode]);
  R.validateImport(w);
  const developer={v:1,plan:G.seedPlan(),counter:0,enabled:false,baseline:false,day:0,net:null,deviceNet:null,history:[],samples:{observed:G.observed,counts:G.counts}};
  res.push(JSON.stringify({format:'genesis-journey-1000',world:{tick:w.tick,united:w},developer}))
 }
 return res
}
function make(raw){
 const game=build();assert(!/(?:window|globalThis)\.localStorage/.test(game));
 const mem='<script>const demoStorage1200=(()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}})();<\/script>';
 const start=[
  '<script>','addEventListener("DOMContentLoaded",()=>{',
  'const records='+JSON.stringify(raw).replaceAll('<','\\u003c')+';',
  'window.demo1200={current:0,labels:["Знак","Ответ","Место","Тишина","Переезд"],load(i){',
  'if(!Number.isInteger(i)||i<0||i>=records.length)return;',
  'if(!window.importWorld(records[i]))throw Error("Ошибка загрузки истории");',
  'this.current=i;clockSpeed=8;paused=true;UnitedView.frame();document.getElementById("uContact").click();',
  '}};demo1200.load(0);','},{once:true});<\/script>'
 ].join('\n');
 const html=game.replace(/\blocalStorage\b/g,'demoStorage1200').replace('<script>',()=>mem+'<script>').replace(/<\/body><\/html>\s*$/,()=>start+'</body></html>');
 assert(!html.includes('localStorage')&&html.includes('demo1200.load(0)'));
 for(const s of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(s[1]);
 return html
}
if(require.main===module){
 const raw=capture(),dir=process.argv[3];
 fs.mkdirSync(dir,{recursive:true});
 raw.forEach((data,k)=>fs.writeFileSync(path.join(dir,files[k]+'.json'),data));
 fs.writeFileSync(process.argv[2],make(raw));
 if(process.argv.includes('--choices'))fs.writeFileSync(path.join(dir,'EGO-Choice.html'),require('./choice1202.cjs').build());
 console.log('CONTACT_REPLAY_OK',raw.map(s=>JSON.parse(s).world.tick))
}
module.exports={capture,make,files};
// The paired research example runs separately from the contact demo.
module.exports.compareGoals=()=>require('./choice1202.cjs').build();
module.exports.paths=()=>{
 const html=require('./paths1203.cjs').build();
 assert(!html.includes('/*TRAFFIC*/'));
 return html
};
// Synthetic world from the actual live controller for a mobile import check.
module.exports.pathWorld=()=>{
 const {load}=require('../tests/harness.cjs');
 const {run}=load(new Map(),...Array(26).fill(true),{start:'origin',seed:81,isolated:true});
 const source=n=>fs.readFileSync(path.join(__dirname,'..','ui',n+'.js'),'utf8');
 run('document.documentElement.dataset.browser="1200";'+source('ego-foundry'));
 run('globalThis.clearTimeout=()=>{}');run(source('ego-field'));
 // Reconstruct the previously shipped Mayak-100.json in this isolated fixture only.
 // The old release had no foraging network. The *importer* runs the complete trial build.
 run('globalThis.EgoForaging=undefined');
 assert(run('enterUnited(false,933742)'));
 run('if(EgoField.enabled) EgoField.toggle();clockSpeed=8;paused=false');
 const raw=run('for(let t=0;t<1494;t++)clockPulse();paused=true;GenesisUnited.validateImport(s.united);exportJourney()');
 const w=JSON.parse(raw).world.united,v=w.ego.discovery.roads[0];
 assert.equal(w.tick,11952);assert(v.p.changed&&v.p.target===42&&v.p.i===7&&v.gain[0]===4);
 assert.equal(require('node:crypto').createHash('sha256').update(raw).digest('hex'),
  '1159d0e56541d4075cf0c7647f4b246e4d7d9017c6c606f5400bc0cc675b78e6');
 // Also check that the new controller starts on resume and retains the networks on reload.
 const restored=load(new Map(),...Array(26).fill(true),{start:'origin',seed:81,isolated:true}).run;
 restored('document.documentElement.dataset.browser="1200";'+source('ego-foundry'));
 restored('globalThis.clearTimeout=()=>{}');restored(source('ego-field'));
 assert(restored('importWorld('+JSON.stringify(raw)+')'));
 assert.equal(restored('exportJourney()')===raw,true);
 restored('if(EgoField.enabled) EgoField.toggle();clockSpeed=8;paused=false;for(let t=0;t<45;t++)clockPulse();paused=true');
 assert(restored('s.united.agency.closed>0 && s.united.agency.net.updates>0'));
 const updated=restored('GenesisUnited.validateImport(s.united);exportJourney()');
 assert(restored('importWorld('+JSON.stringify(updated)+')'));
 assert.equal(restored('exportJourney()')===updated,true);
 return raw
};
