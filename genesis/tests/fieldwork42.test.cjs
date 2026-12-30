const {load,read,assert,test}=require('./harness.cjs');
const fresh=(seed=42,start='empty',store=new Map())=>load(store,...Array(26).fill(true),{seed,start,isolated:true}).run;
const state='s.life.fieldwork';
const shelf='s.life.discoveries.entries.map(GenesisDiscoveries.key)';
const config=`batching=true;
function drop42(i,x=40,y=54){
 if(!placeObject(s,i,x,y))throw Error('occupied');
 lifeObjectKeys(s);const o=s.objects.at(-1);
 GenesisProvenance.gift(s,o);
 s.life.seen.A.push(o.uid);s.experience[o.i]=2;
 return o;
}
function journey42(i=3,withAid=true){
 const cargo=drop42(i),stations=logisticsStations(s);
 Object.assign(s,{hunger:0,thirst:0,fatigue:0,x:40,y:54});
 const result=GenesisLogistics.begin(s.life.logistics,{tick:s.tick,actorId:'A',actor:s,cargo,destinationId:'camp',objects:s.objects,stations,mass:properties[i].mass});
 if(result.status!=='started')throw Error('no delivery');
 if(withAid)GenesisFieldwork.start(s,s,'A',result.job,stations[0]);
 return cargo.uid;
}
function go42(n=440){
 for(let k=0;k<n&&s.life.logistics.jobs.A;k++){
   s.tick++;logisticsAction(s,s,'A');GenesisFieldwork.after(s);
 }
 return !s.life.logistics.jobs.A;
}
function heavy42(){for(let n=0;n<2;n++){journey42();if(!go42())throw Error('not delivered')}}
`;
function world(){
 const run=fresh();run(config);return run;
}
test('42 · a real matched control measures paid effort and cannot invent from time alone',()=>{
 const run=world();
 run('drop42(11);drop42(66);journey42();go42()');
 assert.deepEqual(read(run,shelf),[]);
 assert.equal(run('s.life.fieldwork.people.A.hard'),1);
 run('journey42();go42()');
 assert.equal(run('s.life.fieldwork.stats.need'),1);
 assert.deepEqual(read(run,shelf),[]);
 const original=run('exportWorld()');
 const control=world();assert(control('importWorld('+JSON.stringify(original)+')'));
 assert(control('journey42(3,false);go42()'));
 run('const load42=journey42()');
 assert.equal(run('s.life.fieldwork.tasks.A.ids.length'),2);
 assert(run('s.life.fieldwork.tasks.A.ids.every(k=>lifeReserved(s).has(k))'));
 assert(run('go42()'));
 const r=read(run,'s.life.fieldwork.log.find(e=>e.kind==="accepted")');
 assert(r&&r.tested<r.distance&&r.tested>=18);
 assert(Math.abs(control('s.fatigue')-r.plain)<1e-8);
 assert(Math.abs(run('s.fatigue')-r.cost-r.extra)<1e-8);
 assert(r.cost+r.extra<r.plain*.94);
 assert.equal(run('GenesisLogistics.storedIds(s.life.logistics,"camp").filter(x=>x===load42).length'),1);
 assert.deepEqual(read(run,shelf),['rollers/11.66']);
});
test('42 · mechanism depends on traits, rejects an unsuitable pair and adapts to payload',()=>{
 const run=world();
 for(const [pair,expected] of [[[11,210],'runner'],[[11,526],'sling'],[[51,57],'rollers']]){
   assert.equal(run('GenesisFieldwork.evaluate('+JSON.stringify(pair)+').kind'),expected);
 }
 assert.equal(run('GenesisFieldwork.evaluate([999,51])'),null);
 assert(run('GenesisFieldwork.evaluate([3,3]).factor(.8)>1'));
 assert(run('GenesisFieldwork.evaluate([11,526]).factor(.8)>GenesisFieldwork.evaluate([11,526]).factor(5)'));
});
test('42 · two heavy parts lose, the next attempt chooses other material and leaves the failed pair out of gifts',()=>{
 const run=world();
 run('heavy42();drop42(3);drop42(3);journey42(43);go42()');
 assert.equal(run('s.life.fieldwork.stats.rejected'),1);
 assert.deepEqual(read(run,shelf),[]);
 assert.equal(run('s.life.fieldwork.people.A.refused[0].key'),'runner/3.3');
 assert(run('importWorld(exportWorld())'));
 run('drop42(526);drop42(11);journey42(43)');
 assert(run('s.life.fieldwork.tasks.A&&!s.life.fieldwork.tasks.A.parts.every(x=>x===3)'));
 assert(run('go42()'));
 assert(!read(run,shelf).includes('runner/3.3'));
});
test('42 · an expensive detour can outweigh a useful mechanism',()=>{
 const run=world();
 run('heavy42();drop42(11,40,119);drop42(66,42,119);journey42(43);go42()');
 const e=read(run,'s.life.fieldwork.log.find(e=>e.kind==="rejected")');
 assert(e&&e.cost<e.plain&&e.extra+e.cost>e.plain);
 assert.deepEqual(read(run,shelf),[]);
});
test('42 · a failed detour is remembered, yet the same mechanism can succeed when parts are closer',()=>{
 const run=world();
 run('heavy42();drop42(11,40,119);drop42(66,42,119);journey42(43);go42()');
 assert.equal(run('s.life.fieldwork.stats.rejected'),1);
 assert(run('s.life.fieldwork.people.A.refused[0].margin>0'));
 assert(run('importWorld(exportWorld())'));
 const start=run('exportWorld()');
 run('journey42(43)');
 assert(!run('s.life.fieldwork.tasks.A'));
 assert(run('importWorld('+JSON.stringify(start)+')'));
 run('for(const o of s.objects)if(o.i===11||o.i===66){o.x=40;o.y=54}journey42(43)');
 assert(run('s.life.fieldwork.tasks.A'));
 assert(run('go42()'));
 assert.equal(run('s.life.fieldwork.stats.accepted'),1);
 assert.deepEqual(read(run,shelf),['rollers/11.66']);
});
test('42 · restoration in mid-journey keeps exact parts and charges no second assembly',()=>{
 const run=world();run('heavy42();drop42(11);drop42(526);journey42();go42(17)');
 const snapshot=read(run,state);
 assert(snapshot.tasks.A.tested>0);
 assert(run('importWorld(exportWorld())'));
 assert.deepEqual(read(run,state),snapshot);
 assert(run('go42()'));
 assert.deepEqual(read(run,shelf),['sling/11.526']);
 assert.equal(run('s.life.fieldwork.stats.build'),1);
 assert.equal(run('s.life.fieldwork.stats.accepted'),1);
 const kept=read(run,state);
 assert(run('importWorld(exportWorld())'));
 assert.deepEqual(read(run,state),kept);
});
test('42 · a vanished component cancels the exact trial and never takes its twin',()=>{
 const run=world();
 run('heavy42();const part=drop42(11);drop42(66);journey42();go42(12);const twin=drop42(11);s.objects.splice(s.objects.indexOf(part),1);GenesisFieldwork.after(s);go42()');
 assert(run('s.objects.includes(twin)&&!lifeReserved(s).has(twin.uid)'));
 assert.equal(run('s.life.fieldwork.stats.lost'),1);
 assert.deepEqual(read(run,shelf),[]);
 assert.equal(run('s.life.fieldwork.stats.accepted'),0);
});
test('42 · a real gift has two new physical parts and preserves inventor and independent knowledge on restart',()=>{
 const run=world();run('heavy42();drop42(11);drop42(210);journey42();go42()');
 const before=read(run,'[s.life.discoveries,s.life.fieldwork.people,s.life.fieldwork.stats,s.life.logistics.delivered]');
 assert.equal(run('GenesisDiscoveries.place(s,"runner/11.210",112,178)'),'');
 assert(run('importWorld(exportWorld())'));
 assert.deepEqual(read(run,'[s.life.discoveries,s.life.fieldwork.people,s.life.fieldwork.stats,s.life.logistics.delivered]'),before);
 assert.equal(run('new Set(s.life.fieldwork.rigs.flatMap(r=>r.ids)).size'),4);
 assert(run('s.life.fieldwork.rigs[1].ids.every(uid=>s.life.provenance.items[lifeMatch(s,uid).provenanceId].origin.kind==="gift")'));
});
test('42 · corrupted or duplicated tool identities are dropped and a staged journal row never grants an invention',()=>{
 const run=world();
 run('heavy42();drop42(11);drop42(66);journey42();go42(12)');
 assert(run(`(()=>{const raw=JSON.parse(exportWorld()),v=raw.world.life.fieldwork,t=v.tasks.A;
  t.ids[0]=t.ids[1];v.log.unshift({kind:'accepted',tick:0,id:'A',parts:[11,66]});
  v.rigs=Array(300).fill(t);v.people.A.known=[{from:'A',tick:1,key:'rollers/11.66'}];
  return importWorld(JSON.stringify(raw))})()`));
 assert.equal(run('s.life.fieldwork.people.A.known.length+s.life.fieldwork.rigs.length+Object.keys(s.life.fieldwork.tasks).length'),0);
 assert.deepEqual(read(run,shelf),[]);
});
test('42 · unassisted life from one founder to failed and successful tests, contact, and an independent pupil delivery',()=>{
 const run=fresh(42,'origin');
 run('batching=true;for(let i=0;i<36000&&!s.life.fieldwork.stats.student;i++)step(true)');
 const rows=read(run,'s.life.fieldwork.log'),result=rows.find(e=>e.kind==='student');
 assert(result);
 const same=e=>e.parts?.join('.')===result.parts.join('.');
 const lesson=rows.find(e=>same(e)&&e.kind==='lesson'&&e.to===result.id&&e.id===result.from);
 const original=rows.find(e=>same(e)&&e.kind==='accepted'&&e.id===result.from);
 assert(lesson&&original&&original.tick<lesson.tick&&lesson.tick<result.tick);
 assert.notEqual(result.uid,original.uid);
 assert(rows.some(e=>e.kind==='rejected'));
 assert(result.cost+result.extra<=.94*result.plain);
 const memory=read(run,state);assert(run('importWorld(exportWorld())'));assert.deepEqual(read(run,state),memory);
});

test('42 · a tool being used to assemble a bench stays unavailable to other jobs',()=>{
 const run=world();
 run(`const occupied42=[drop42(3).uid,drop42(33).uid];
 const candidate42={kind:'support',ids:occupied42,condition:1,trial:{measurement:.9}};
 s.life.technology.tools.push(candidate42);
 s.life.chains.jobs.A={kind:'fixture',ids:[71,72],tool:{kind:'support',ids:occupied42.slice()}}`);
 assert.equal(run("materialTool(s,['support'])"),undefined);
 assert.equal(run("workshopTool(s,{equipment:['support']})"),undefined);
 assert.equal(run("chainTool(s,[73,74])"),undefined);
 assert(run("chainTool(s,[71,72],occupied42)===candidate42"));
 run("delete s.life.chains.jobs.A");
 assert(run("materialTool(s,['support'])===candidate42&&workshopTool(s,{equipment:['support']})===candidate42&&chainTool(s,[73,74])===candidate42"));
});
