const {test,assert,load,read}=require('./harness.cjs');
const fresh=(storage=new Map())=>load(storage,...Array(26).fill(true));
const codes='s.life.discoveries.entries.map(GenesisDiscoveries.key)';
let saves;
function game(name){
 saves??=require('./village38.cjs')();
 const {run,storage}=fresh();
 assert.equal(run('importWorld('+JSON.stringify(saves[name])+')'),true);
 return {run,storage};
}
test('38 · only finished inventions unlock, ordered variants survive disassembly and deduplicate',()=>{
 const {run}=fresh();
 assert.deepEqual(read(run,codes),[]);
 run(`
  s.tick=84;
  s.life.materials.events=[{event:'cancel',kind:'mill',tick:84,actor:'A',inputType:40,outputType:41}];
  s.life.foodSystem.log=[{kind:'cook',actor:'A',recipe:'stew',tick:84}];
  GenesisDiscoveries.after(s);
 `);
 assert.deepEqual(read(run,codes),[]);
 run(`
  const piece=(i,x)=>{placeObject(s,i,x,75);lifeObjectKeys(s);return s.objects.at(-1).uid};
  const build=(kind,parts,x)=>s.life.technology.tools.push({creator:'A',tick:s.tick,kind,ids:parts.map(i=>piece(i,x)),x,y:75});
  build('cushion',[3,7],54);build('cushion',[7,3],122);build('cushion',[3,18],192);
  GenesisDiscoveries.after(s);GenesisDiscoveries.after(s);
  s.life.technology.tools=[];
 `);
 const items=read(run,codes);
 assert.deepEqual(items,['cushion/3.7','cushion/3.18']);
 assert(run('importWorld(exportWorld())'));
 assert.deepEqual(read(run,codes),items);
 assert(run("GenesisDiscoveries.place(s,'cushion/3.5',110,125)"));
 assert.equal(run("GenesisDiscoveries.place(s,'cushion/3.7',110,125)"),'');
 assert.equal(run('s.life.technology.tools.at(-1).trial.qualified'),true);
 assert.equal(run('s.life.technology.made'),0);
 assert(run('importWorld(exportWorld())'));
 assert.deepEqual(read(run,"s.life.technology.tools[0].ids.map(u=>lifeMatch(s,u).i)"),[3,7]);
 assert.deepEqual(read(run,codes),items);
});
test('38 · catalogue produces complete fixtures, composite tools, food, spears and materials with unique gift identities',()=>{
 const {run,storage}=fresh();
 run(`s.tick=374;GenesisDiscoveries.restore(s,{entries:[
  ...['mill','shape','fire','wood','panel','bread','stew','pie','spear'].map(kind=>({kind,by:['B'],tick:120,parts:[]})),
  {kind:'fixture',parts:[44,45],by:['A'],tick:130},
  {kind:'composite',parts:[3,8,30],by:['A'],tick:150},
  {kind:'fake',parts:[],by:['A'],tick:170},
  {kind:'family',parts:[],by:['A'],tick:180},
  {kind:'fixture',parts:[44,44],by:['A'],tick:190},
  {kind:'support',parts:[11,11],by:['A'],tick:9999},
  {kind:{toString:null},parts:[],by:['A'],tick:160}
 ]})`);
 assert.equal(run(codes+'.length'),11);
 const start=run('s.objects.length'),list=read(run,codes);
 for(const code of [...list,'pie'])assert.equal(run('GenesisDiscoveries.place(s,'+JSON.stringify(code)+',120,130)'),'');
 const inspect=`[s.objects.slice(${start}).map(o=>[o.i,o.uid,o.provenanceId,o.foodPrepared,o.special,s.life.provenance.items[o.provenanceId].origin.kind]),s.craftTools.length,s.life.chains.fixtures.length,s.life.chains.built,s.life.foodSystem.stats.cook,s.life.conflict.stats.spear||0]`;
 const before=read(run,inspect);
 assert.deepEqual(before.slice(1),[1,1,0,0,0]);
 assert(before[0].every(item=>item.at(-1)==='gift'));
 assert.equal(new Set(before[0].map(x=>x[2])).size,before[0].length);
 assert.equal(before[0].filter(x=>x[3]==='pie').length,2);
 assert.equal(before[0].filter(x=>x[4]==='spear').length,1);
 assert(run('persistWorld()'));
 const newer=fresh(storage).run;
 assert.deepEqual(read(newer,inspect),before);
 assert.deepEqual(read(newer,codes),list);
 assert(newer("makeNewWorld('origin')"));
 assert.deepEqual(read(newer,codes),[]);
});
test('38 · partial gift cannot leak components or change a full meadow',()=>{
 const {run}=fresh();
 run(`GenesisDiscoveries.restore(s,{entries:[{kind:'support',by:['A'],tick:0,parts:[11,11]}]});
  while(ordinaryCount(s)<39&&placeObject(s,0,50,50)){}
  lifeObjectKeys(s);GenesisProvenance.sync(s)`);
 const old=run('exportWorld()');
 assert(run("GenesisDiscoveries.place(s,'support/11.11',86,91)"));
 assert(run("GenesisDiscoveries.place(s,'support/11.11',-16,124)"));
 assert.equal(run('exportWorld()'),old);
});
test('38 · physical recipe book has two authors, teaches a nearby reader once, preserves the original discovery',()=>{
 const {run}=game('book');
 const d=read(run,"GenesisDiscoveries.find(s,'family')");
 assert.equal(d.by.length,2);assert.equal(d.skills.length,2);
 assert.equal(run('s.life.kitchen.history.some(e=>e.kind==="share"&&e.tick===s.tick)'),true);
 assert.equal(run("GenesisDiscoveries.place(s,'family',32,54)"),'');
 const student=['A','B'].find(i=>!d.by.includes(i))||'C1';
 run(`const kid='${student}',a=kid==='A'?s:kid==='B'?s.peer:s.life.population.members.find(x=>x.id===kid);
  delete s.life.kitchen.known[kid];Object.assign(a,{x:32,y:54,thirst:10,hunger:12,fatigue:6});
  GenesisDiscoveries.after(s);GenesisDiscoveries.after(s)`);
 assert.equal(run('s.life.kitchen.known[kid]===s.tick'),true);
 assert.equal(run('s.life.kitchen.history.filter(x=>x.kind==="study"&&x.tick===s.tick).length'),1);
 assert(run('importWorld(exportWorld())'));
 assert.equal(run("s.objects.filter(o=>o.special==='family').length"),2);
 assert.deepEqual(read(run,"GenesisDiscoveries.find(s,'family')"),d);
 assert.equal(run(codes+".filter(k=>k==='family').length"),1);
});
test('38 · actual completed items, earlier meals and receipts reconstruct a pre-catalogue world without spawning anything',()=>{
 const {run}=game('world');
 const archive=read(run,codes),before=run('s.objects.length');
 run('delete s.life.discoveries;delete s.life.pacts;for(const o of s.objects)delete o.special');
 assert(run('importWorld(exportWorld())'));
 const rebuilt=read(run,codes);
 assert(rebuilt.includes('stew')&&rebuilt.includes('mill')&&rebuilt.includes('bread'));
 assert(rebuilt.includes('cushion/3.7')&&rebuilt.includes('cushion/3.18'));
 assert(!rebuilt.includes('family'));
 assert(rebuilt.every(k=>archive.includes(k)));
 assert.equal(run('s.objects.length'),before);
});
test('38 · a real delivery resumes with both IDs, swaps once, records the paths and can end after a dispute',()=>{
 const {run}=game('delivery');
 const j=read(run,'s.life.pacts.job');
 assert(j.water&&j.food);
 run('batching=true;for(let n=0;n<180&&s.life.pacts.job;n++)step(true);GenesisPacts.receive(s);GenesisPacts.receive(s)');
 const v=read(run,'s.life.pacts'),trade=v.log.find(x=>x.kind==='trade');
 assert.equal(v.trades,1);assert.equal(v.links.length,1);assert.equal(v.job,null);
 assert.equal(run('s.life.population.exchange.trades'),1);
 assert.notEqual(trade.left,trade.right);
 for(const [k,recipient] of [['food',j.b],['water',j.a]]){
  const t=trade[k],item=read(run,'s.life.population.exchange.tokens.find(o=>o.id==='+JSON.stringify(t.id)+')');
  assert(t.path.length>=2);assert.equal(t.id,j[k].id);
  assert.equal(item.owner,recipient);assert.equal(item.lastTrade.from,t.owner);
  assert.equal(item.before-item.after,1);
 }
 assert(run('importWorld(exportWorld())'));assert.deepEqual(read(run,'s.life.pacts'),v);
 run(`s.tick++;const link=s.life.pacts.links[0];s.life.origin.pairs[[link.a,link.b].sort().join('.')].lastConflict=s.tick;GenesisPacts.after(s)`);
 assert.equal(run('s.life.pacts.links.length'),0);
 assert.equal(run('s.life.pacts.log[0].why'),'conflict');
});
test('38 · emergency during delivery leaves each portion once at its current location and nobody gets trade credit',()=>{
 const {run}=game('delivery');
 const positions='s.life.population.exchange.tokens.map(t=>[t.id,t.x,t.y,t.kind])',before=read(run,positions);
 run("s.life.population.members.find(c=>c.id===s.life.pacts.job.a).thirst=91;GenesisPacts.before(s);GenesisPacts.receive(s)");
 assert.equal(run('s.life.pacts.job'),null);
 assert.equal(run('s.life.pacts.trades+s.life.population.exchange.trades'),0);
 assert.deepEqual(read(run,positions),before);
 assert(run('importWorld(exportWorld())'));assert.deepEqual(read(run,positions),before);
});
test('38 · using a gifted spear consumes one copy, resumes the encounter and never awards another invention',()=>{
 const {run}=fresh();
 run(`batching=true;s.tick=599;s.socialAt=598;s.objects=[];
  for(const a of [s,s.peer])Object.assign(a,{hunger:46,thirst:10,fatigue:12,trust:-9,x:a===s?174:186,y:147});
  s.temperament.risk=1.35;s.emotions.frustration=80;s.traits.caution=.6;
  placeObject(s,0,180,147);lifeObjectKeys(s);GenesisFood.ensureIds(s);GenesisProvenance.sync(s);
  GenesisDiscoveries.restore(s,{entries:[{kind:'spear',by:['B'],tick:391,parts:[]}]})`);
 assert.equal(run("GenesisDiscoveries.place(s,'spear',175,153)"),'');
 run('for(let n=0;n<12;n++)step(true)');
 assert.equal(run('s.life.conflict.stats.equip'),1);
 assert.equal(run('s.life.conflict.stats.spear||0'),0);
 assert.equal(run("s.objects.some(o=>o.special==='spear')"),false);
 assert(run('importWorld(exportWorld())'));
 assert.equal(run('s.life.conflict.job.armed'),true);
 assert.equal(run("GenesisDiscoveries.find(s,'spear').tick"),391);
 assert.equal(run("GenesisDiscoveries.place(s,'spear',155,160)"),'');
 assert.deepEqual(read(run,codes),['spear']);
});
