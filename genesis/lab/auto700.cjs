// Run after route700.cjs, supplying its demonstration world. Mock only the host build receipt.
// For the actual Android file, signature, system file picker and child install see phone/live.py.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const R=require(root+'/ui/united.js'),Y=require(root+'/ui/ego-shipyard.js'),{load}=require(root+'/tests/harness.cjs');
assert.equal(R.ferry.policy.revision,2,'Check for the 700.0 release');
const test=fs.readFileSync(process.argv[2],'utf8');
const original=JSON.parse(test).world.united;
const old=R.start600(18),raw=JSON.stringify({format:'genesis-world-1',world:{tick:old.tick,united:old}});
const game=m=>load(m,...Array(26).fill(true),{start:'origin',seed:6}).run;
const m=new Map(),live=game(m);
assert(live('importWorld('+JSON.stringify(test)+')'));assert.equal(live('exportWorld()'),test);
assert.equal(game(m)('exportWorld()'),test);
live('GenesisUnited.step(s.united)');
const q=JSON.parse(live('JSON.stringify(s.united.ferry.ship)'));
assert.deepEqual([q.a,q.b,q.k,q.revision,q.load[0].n],[0,3,1,2,2357]);
console.log('IMPORT_ROUTE_OK',q.load[0].n);
const master=new Map([['genesis01',JSON.stringify(JSON.parse(raw).world)]]);
const back=game(master);
assert.equal(back('exportWorld()'),raw);
back('GenesisUnited.ferry.enable(s.united);persistWorld()');
const sw=back('exportWorld()'),p=JSON.parse(sw);delete p.world.united.ferry;
assert.equal(JSON.stringify(p),raw);
const restored=game(master);assert.equal(restored('exportWorld()'),sw);
assert.equal(restored('runUnitedSpan(10)'),10);assert(restored('spanUndo()'));assert.equal(restored('exportWorld()'),sw);
console.log('OPT_IN_OK');
const world=JSON.parse(test).world.united,storage=new Map();
let receipt='',builds=[];
function runDock(child=false){
 const queue=[],ids={},elem=()=>({style:{},setAttribute(){},querySelector(){return elem()},scrollIntoView(){}});
 const ctx=vm.createContext({requestAnimationFrame:f=>queue.push(f),document:{hidden:false,getElementById:k=>ids[k]??=elem()},
  localStorage:{setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k)||null}});
 if(!child)ctx.GenesisAI={lastBranch:()=>receipt,buildBranch:(revision,t)=>{
  builds.push({revision,tape:JSON.parse(t)});return true}};
 for(const key of ['ego-dispatch','ego-shipyard','ego-lineage','ego-dock']){
  const text=child&&key==='ego-dispatch'?Y.source(builds[0]):fs.readFileSync(root+'/ui/'+key+'.js','utf8');
  vm.runInContext(text,ctx)
 }
 const dock=ctx.GenesisDock;
 function flush(){while(queue.length)queue.shift()()}
 dock.mount(ctx.document,world);
 return {ctx,dock,flush,ids}
}
const key='genesis700.experiments.v1',state=()=>JSON.parse(storage.get(key));
let h=runDock();
h.ids.automatic.onclick();assert(state().automatic);
const before=world.day;
world.day=before+29;h.dock.tick(world);h.flush();assert.equal(state().counter,0);
world.day++;h.ctx.document.hidden=true;h.dock.tick(world);h.flush();assert.equal(state().counter,0);
h.ctx.document.hidden=false;h.dock.tick(world);h.dock.tick(world);h.flush();assert.equal(state().counter,1);
assert.equal(builds.length,1);assert.equal(builds[0].revision,3);assert.equal(state().trials[0].accepted,true);
const expected=Y.evolve(R.ferry.policy,Y.profile(original),7001).report;
assert.deepEqual(builds[0],expected.next);
receipt=JSON.stringify({...builds[0],size:210008,sha:'a'.repeat(64)});h.ctx.genesisBuilt(receipt);
h=runDock();assert.equal(h.ids.apk.hidden,false);assert(h.ids.apk.textContent.includes('№3'));
world.day+=30;h.dock.tick(world);h.flush();
assert.equal(state().counter,2);assert.equal(state().trials[0].accepted,false);assert.equal(state().trials[0].previous.revision,3);assert.equal(builds.length,1);
h.ids.automatic.onclick();world.day+=35;h.dock.tick(world);h.flush();assert.equal(state().counter,2);
const seed=runDock(true);assert.equal(seed.ids.badge.textContent,'В игре №3');assert.equal(seed.ids.small.textContent,'ВЕТКА И ОСНОВНАЯ ИГРА');assert.equal(seed.ids.apk.hidden,true);
console.log('AUTO_CYCLE_OK',state().trials.map(t=>[t.seed,t.accepted,t.validation.map(v=>v.miss)]),'local receipt simulated');

