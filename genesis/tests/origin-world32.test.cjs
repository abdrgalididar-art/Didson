const {load,test,assert,read}=require('./harness.cjs');
const full=()=>load(new Map(),...Array(26).fill(true));
test('32.0 starts one real founder, preserves the previous world and joins a second only after actual solo experience',()=>{
 const {run}=full();run('window.onWorldFrame=()=>{};batching=true;for(let i=0;i<30;i++)step(true)');
 const previous=run('s.tick');
 assert.equal(run("makeNewWorld('origin')"),true);
 assert.ok(run("originSolo(s)&&s.objects.some(o=>types[o.i][0]==='Стул')&&s.objects.some(o=>types[o.i][0]==='Ложка')&&s.objects.some(o=>types[o.i][0]==='Сковорода')"));
 assert.equal(run('previousTick'),previous);
 const placeholder=run('JSON.stringify(s.peer)');
 run('for(let i=0;i<359;i++)step(true)');
 assert.equal(run('JSON.stringify(s.peer)'),placeholder);
 assert.equal(run('s.life.population.members.length'),0);assert.equal(run('s.signals.length'),0);
 assert.ok(run('s.life.origin.solo.contacts>0&&s.life.origin.solo.distinct.length>=3&&Object.keys(s.learning).length>0&&s.skills["Наблюдение предметов"]!==undefined'));
 const progress=run('s.life.origin.solo.contacts');assert.equal(run('importWorld(exportWorld())'),true);assert.equal(run('s.life.origin.solo.contacts'),progress);
 run('step(true)');assert.equal(run('s.life.origin.joined'),360);
 run('for(let i=0;i<6000;i++)step(true)');
 const q=read(run,'({tick:s.tick,stats:s.life.origin.stats,groups:s.life.origin.groups,peer:Object.keys(s.peer.experience).length,people:s.life.population.members.length,tools:s.life.technology.made,food:s.life.foodSystem.stats,words:sharedWords(s).length})');
 console.log('32.0 autonomous origin',JSON.stringify(q));
 assert.ok(q.peer>0&&q.stats.encounters>0&&q.stats.contacts>0&&q.stats.formed>0&&q.tools>0,JSON.stringify(q));
 assert.equal(run('importWorld(exportWorld())'),true);assert.equal(run('s.life.origin.joined'),360);
});
test('32.0 new mode cannot introduce a ghost peer, old saves preserve the original two-founder mode',()=>{
 const {run}=full();assert.equal(run('!!s.life.origin'),false);const old=run('exportWorld()');assert.equal(run("makeNewWorld('origin')"),true);assert.equal(run('openPrevious()'),true);assert.equal(run('!!s.life.origin'),false);
 assert.equal(run('importWorld('+JSON.stringify(old)+')'),true);assert.equal(run('!!s.life.origin'),false);
});
