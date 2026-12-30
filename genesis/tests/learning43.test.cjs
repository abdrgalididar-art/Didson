const {load,read,assert,test}=require('./harness.cjs');
function world(){
const run=load(new Map(),...Array(26).fill(true),{seed:26,start:'empty',isolated:true}).run;
run(`batching=true;
function put(i,x=40,y=54){
 if(!placeObject(s,i,x,y))throw Error('occupied');
 lifeObjectKeys(s);const o=s.objects.at(-1);
 GenesisProvenance.gift(s,o);s.life.seen.A.push(o.uid);s.experience[o.i]=2;
 return o;
}
function take43(i=3,id='A'){
 const cargo=put(i),stations=logisticsStations(s);
 const a=techActor(s,id);Object.assign(a,{hunger:0,thirst:0,fatigue:0,x:40,y:54});
 const r=GenesisLogistics.begin(s.life.logistics,{tick:s.tick,actorId:id,actor:a,cargo,destinationId:'camp',objects:s.objects,stations,mass:properties[i].mass});
 if(r.status!=='started')throw Error('blocked');
 GenesisFieldwork.start(s,a,id,r.job,stations[0]);
 return s.life.fieldwork.tasks[id];
}
function finish43(n=460,id='A'){
 for(let i=0;i<n&&s.life.logistics.jobs[id];i++){s.tick++;logisticsAction(s,techActor(s,id),id);GenesisFieldwork.after(s)}
 return !s.life.logistics.jobs[id];
}
function heavy43(){for(let n=0;n<2;n++){take43();finish43()}}
function sample(kind,parts){
 const rows=parts.map((i,n)=>({i,id:n+1,physical:techMaterial({i})}));
 const r=GenesisTechnology.trial({kind,ids:rows.map(o=>o.id)},rows,s.tick);
 GenesisLearning.craft(s,'A',kind,rows,r);
 return r.qualified;
}`);
 return run;
}

const save='[s.life.learning,s.life.fieldwork,s.life.discoveries]';
function reload(run){
 const before=read(run,save);
 assert(run('importWorld(exportWorld())'));
 assert.deepEqual(read(run,save),before);
}
test('43 · two actual losses change the next choice on the same plot, with an untreated control',()=>{
 const run=world();
 run(`heavy43();put(11,40,119);put(66,42,119);take43(43);finish43();
   put(210,40,74);put(98,42,74);take43(43);finish43()`);
 assert.equal(run('GenesisLearning.habit(s,"A").style'),'near');
 assert.equal(run('GenesisLearning.habit(s,"B").style'),'explore');
 reload(run);
 // Use the same new cargo and free pile. Only the two recent samples differ.
 run('s.objects=[];s.life.logistics.stores={};put(3);put(3);put(210,40,88)');
 const control=world();
 assert(control('importWorld('+JSON.stringify(run('exportWorld()'))+')'));
 control('s.life.learning.people.A.road=[];take43()');
 run('take43()');
 const decision=read(run,'s.life.fieldwork.tasks.A');
 assert.equal(decision.idea.style,'near');assert.equal(decision.idea.losses,2);
 assert.notDeepEqual(decision.parts,decision.idea.instead);
 assert.deepEqual(read(control,'s.life.fieldwork.tasks.A.parts'),decision.idea.instead);
 assert(run('finish43()'));
 assert.equal(run('s.life.learning.stats.adjusted'),1);
 reload(run);
});
test('43 · a useful route may be tried again after a rejected detour, then resets the streak',()=>{
 const run=world();
 run('heavy43();put(11,40,119);put(66,42,119);take43(43);finish43()');
 const missed=read(run,'s.life.learning.history[0]');
 assert(missed.plain<missed.cost+missed.extra);
 reload(run);
 run('for(const o of s.objects)if([11,66].includes(o.i)){o.x=40;o.y=54}take43(43);finish43()');
 assert(run('s.life.learning.history[0].earlier.tick==='+missed.tick));
 assert.equal(run('s.life.learning.stats.returnedOK'),1);
 assert.equal(run('GenesisLearning.habit(s,"A").losses'),0);
 assert.equal(run('s.life.fieldwork.people.A.refused.length'),0);
 reload(run);
});
test('43 · teaching alone grants neither a new design nor personal experience',()=>{
 const run=world();
 run('heavy43();put(11);put(210);take43();finish43()');
 run('Object.assign(s.peer,{x:s.x,y:s.y});s.tick+=6-s.tick%6;GenesisFieldwork.after(s)');
 const v=read(run,'s.life.learning');
 assert.equal(v.lessons[0].state,'waiting');
 assert(!v.people.B);
 assert.equal(run('s.life.fieldwork.people.B.known[0].used'),false);
 assert.equal(run('s.life.discoveries.entries.length'),1);
 reload(run);
 assert.equal(run('s.life.learning.stats.proved'),0);
});
test('43 · order-independent similarity requires physical proximity and a compatible function',()=>{
 const run=world();
 assert(run('GenesisLearning.affinity([11,210],[282,11])>=.72'));
 assert(run('GenesisLearning.affinity([11,210],[526,526])<.72'));
 run('heavy43();put(11);put(210);take43();finish43()');
 assert.equal(run('GenesisLearning.link(s,"A",s.life.fieldwork.people.A,GenesisFieldwork.evaluate([11,282]),[11,282]).basis'),'analogy');
 assert.equal(run('GenesisLearning.link(s,"A",s.life.fieldwork.people.A,GenesisFieldwork.evaluate([11,526]),[11,526])'),null);
});
test('43 · a pupil tries a new pair before two heavy deliveries, validates it and keeps the mentor’s authorship',()=>{
 const run=world();
 run(`heavy43();put(11);put(210);take43();finish43();
   Object.assign(s.peer,{x:s.x,y:s.y});s.tick+=6-s.tick%6;GenesisFieldwork.after(s);
   s.life.fieldwork.rigs[0].uses=12;s.tick+=6;GenesisFieldwork.after(s);
   s.objects=s.objects.filter(o=>![11,210].includes(o.i));put(11);put(282);`);
 const control=world();
 assert(control('importWorld('+JSON.stringify(run('exportWorld()'))+')'));
 control('s.life.fieldwork.people.B.known=[];take43(3,"B")');
 assert(!control('s.life.fieldwork.tasks.B'));
 run('take43(3,"B");finish43(15,"B")');
 assert.equal(run('s.life.fieldwork.tasks.B.idea.basis'),'analogy');
 assert.equal(run('s.life.learning.lessons[0].state'),'trying');
 assert.equal(run('s.life.discoveries.entries.length'),1);
 reload(run);
 assert(run('finish43(420,"B")'));
 assert.equal(run('s.life.learning.stats.viaTeacher'),1);
 assert.equal(run('s.life.learning.lessons[0].state'),'adapted');
 assert.equal(run('s.life.fieldwork.stats.student'),0);
 assert.deepEqual(read(run,'s.life.discoveries.entries.map(e=>e.by[0])'),['B','A']);
 assert.equal(run('s.life.fieldwork.people.B.known.find(x=>x.key==="runner/11.210").used'),false);
 assert.equal(run('GenesisDiscoveries.place(s,"runner/11.282",110,115)'),'');
 assert.equal(run('s.life.learning.stats.viaTeacher'),1);
 reload(run);
});
test('43 · a missing part cancels a lesson without awarding experience, even after reloading',()=>{
 const run=world();
 run(`heavy43();put(11);put(210);take43();finish43();
  Object.assign(s.peer,{x:s.x,y:s.y});s.tick+=6-s.tick%6;GenesisFieldwork.after(s);
  s.life.fieldwork.rigs[0].uses=12;s.tick+=6;GenesisFieldwork.after(s);put(11);put(210);
  take43(3,'B');const uid=s.life.fieldwork.tasks.B.ids[0];s.objects=s.objects.filter(o=>o.uid!==uid);GenesisFieldwork.after(s)`);
 assert.equal(run('s.life.learning.lessons[0].state'),'cancelled');
 assert(!run('s.life.learning.people.B'));
 assert.equal(run('s.life.learning.stats.tested'),1);
 reload(run);
});
test('43 · a recent lesson can affect voluntary interest, not hunger, childhood or occupied time',()=>{
 const run=world();
 run(`s.tick=720;const pupil={id:'C1',born:0,hunger:0,thirst:0,fatigue:1};
 s.life.fieldwork.people.C1={hard:0,known:[{key:'runner/11.210',from:'B',tick:720,used:false}]};
 GenesisLearning.teach(s,'B','C1','runner/11.210')`);
 assert(run('GenesisLearning.interest(s,pupil)>0'));
 for(const edit of ['{born:680}','{hunger:60}','{thirst:78}','{fatigue:60}'])assert.equal(run('GenesisLearning.interest(s,{...pupil,...'+edit+'})'),0);
 run('s.tick+=3624');assert.equal(run('GenesisLearning.interest(s,pupil)'),0);
});
test('43 · a workshop reconsiders its material choice only with repeated relevant evidence',()=>{
 const run=world();
 run('s.tick=120;s.life.technology.next=0;put(3);put(50);put(146)');
 assert.equal(run('techPlan(s,s,"A").kind'),'insulate');
 assert(run('sample("cushion",[66,146])'));run('s.tick+=12');
 assert.equal(run('techPlan(s,s,"A").kind'),'insulate');
 assert(run('sample("cushion",[98,146])'));run('s.tick+=12');
 assert.equal(run('GenesisLearning.shopScore(s,"B","cushion",[50,146])'),undefined);
 const p=read(run,'s.life.technology.job=techPlan(s,s,"A")');
 assert.equal(p.kind,'cushion');assert.equal(p.alternate.kind,'insulate');
 reload(run);
 run(`Object.assign(s,{hunger:0,thirst:0,fatigue:0});
 for(let n=0;n<400&&s.life.technology.job;n++){s.tick++;techAction(s,s,'A')}
 GenesisDiscoveries.after(s)`);
 assert.equal(run('s.life.learning.stats.shopChanged'),1);
 assert.equal(run('s.life.learning.stats.shopOK'),1);
 assert.equal(run('s.life.learning.history[0].previous'),'insulate');
 reload(run);
});
test('43 · malformed diaries and nonexistent advice cannot award a device, ability or memory',()=>{
 const run=world();
 assert(run(`(()=>{const d=JSON.parse(exportWorld()),l=d.world.life.learning;
 l.people.A={road:[{tick:0,parts:[3,3],plain:900,extra:0,cost:1,mass:1,distance:2,tested:2}],shop:[{kind:'oops',parts:[0,1]}]};
 l.history=[{id:'A',tick:0,idea:{source:'runner/3.3'},domain:'road',parts:[3,3]},null];
 l.lessons=[{from:'A',id:'B',tick:0,last:0,key:'runner/3.3',state:'used'}];
 l.stats.viaTeacher=-5;
 return importWorld(JSON.stringify(d))})()`));
 assert.deepEqual(read(run,'s.life.learning.people.A'),{road:[],shop:[]});
 assert.equal(run('s.life.learning.lessons.length+s.life.learning.history.length+s.life.discoveries.entries.length+s.life.learning.stats.viaTeacher'),0);
});

