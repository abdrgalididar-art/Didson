const {test,load,assert}=require('./harness.cjs');
function example(){
 const {run}=load(new Map(),...Array(26).fill(true),{isolated:true,start:'empty',seed:42});
 run(`const F=GenesisFieldwork, v=s.life.fieldwork;
 const parts=[11,66], key=F.evaluate(parts).key;
 s.objects=parts.map((i,n)=>({i,x:40,y:54,uid:n+1}));
 const rig={key,parts,ids:[1,2],uses:1,last:100};
 v.rigs=[rig];const entry={key,used:false,from:'B',tick:80};
 v.people.A={known:[entry],refused:[]};
 const pupil={x:40,y:54,hunger:5,thirst:4,fatigue:4};
 const dest={x:220,y:54},load45={x:40,y:54};
 const rank=()=>F.practice(s,pupil,'A',load45,dest,5);`);
 return run;
}
test('45 · a useful lesson can change the choice of two real cargos without taking either',()=>{
 const run=example();
 run(`const options=[{...load45,i:3,uid:3},{x:194,y:54,i:3,uid:4}];
 const choose45=apply=>GenesisLogistics.plan(s.life.logistics,{tick:144,actorId:'A',actor:pupil,objects:options,
  stations:[{...dest,id:'camp',capacity:4}],mass:5,priority:(o,d)=>apply?F.practice(s,pupil,'A',o,d,5):0}).uid;
 options[0].y+=5;`);
 const before=run('JSON.stringify([v,s.life.logistics,s.objects])');
 assert(run('rank()>0&&rank()<=72'));
 assert.equal(run('choose45(false)'),4);
 assert.equal(run('choose45(true)'),3);
 assert.equal(before,run('JSON.stringify([v,s.life.logistics,s.objects])'));
});
test('45 · no bonus for short roads, urgent needs, excessive detours or missing parts',()=>{
 const run=example();
 assert.equal(run('dest.x=60;rank()'),0);
 assert.equal(run('dest.x=220;pupil.thirst=34;rank()'),0);
 assert.equal(run('pupil.thirst=0;s.objects[0].y=225;rank()'),0);
 assert.equal(run('s.objects[0].y=54;s.objects.pop();rank()'),0);
});
test('45 · spent, personal, unavailable and previously rejected devices receive no preference',()=>{
 const run=example();
 assert.equal(run('entry.used=true;rank()'),0);
 assert.equal(run("entry.used=false;entry.from='A';rank()"),0);
 assert.equal(run("entry.from='B';v.rigs=[];rank()"),0);
 assert.equal(run('v.rigs=[rig];v.people.A.refused=[{key,mass:5,margin:0}];rank()'),0);
});
function dispatch(change=''){
 const run=example();
 run(`s.tick=144; Object.assign(s,pupil); Object.assign(s.peer,pupil);
 s.objects.push({...load45,uid:3,i:3});
 v.people.B={hard:2,strain:0,known:[{key,used:true,from:'B',tick:100}],refused:[]};
 delete v.people.A;
 s.life.discoveries.entries.push({kind:F.evaluate(parts).kind,by:['B'],parts,tick:100});
 const job={uid:3,started:s.tick,picked:null,mass:5,destinationId:'camp'};
 ${change}
 F.start(s,s,'A',job,dest)`);
 return run;
}
test('45 · a nearby mentor can teach at dispatch but the student still owes a field trial',()=>{
 const run=dispatch();
 assert.equal(run('v.stats.lesson'),1);
 assert.equal(run('v.stats.student'),0);
 assert.equal(run('v.people.A.known[0].used'),false);
 assert.equal(run('v.tasks.A.idea.basis'),'lesson');
 assert.equal(run('v.tasks.A.idea.from'),'B');
 assert.equal(run('s.life.learning.lessons[0].state'),'trying');
 assert.equal(run('v.rigs.length'),0);
 assert.equal(run('s.objects.length'),3);
});
test('45 · no remote demonstration, second-hand teaching, double booking or fictitious savings',()=>{
 for(const change of ['s.peer.x+=17','v.people.B.known[0].used=false','v.rigs=[]','dest.x=50','v.tasks.B={key}','s.fatigue=41']){
  const run=dispatch(change);
  assert.equal(run('v.stats.lesson'),0,change);
  assert.equal(run('v.stats.student'),0,change);
 }
});
