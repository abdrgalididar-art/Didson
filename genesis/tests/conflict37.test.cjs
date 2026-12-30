const {test,load,read,assert}=require('./harness.cjs');
const full=()=>load(new Map(),...Array(26).fill(true));
const scene=`batching=true;s.tick=599;s.socialAt=598;s.objects=[];
for(const a of [s,s.peer])Object.assign(a,{hunger:46,thirst:10,fatigue:12,trust:-9,x:a===s?174:186,y:147});
s.temperament.risk=1.35;s.emotions.frustration=80;s.traits.caution=.6;
placeObject(s,0,180,147);placeObject(s,25,175,153);lifeObjectKeys(s);GenesisFood.ensureIds(s);GenesisProvenance.sync(s);`;
const game=(edit='')=>{const {run}=full();run(scene+edit);return run};
const C='s.life.conflict',last=C+'.history[0]';
const step=(run,n=1)=>run('for(let i=0;i<'+n+';i++)step(true)');
function reload(run){
 const view='[s.tick,s.life.conflict,s.objects.map(o=>o.i),s.life.community.groups,s.life.community.stats,s.trust,s.peer.trust]';
 const a=read(run,view);assert.ok(run('importWorld(exportWorld())'));assert.deepEqual(read(run,view),a);run('batching=true');
}
test('a solitary world and two portions do not manufacture a rivalry',()=>{
 const {run}=full();run("makeNewWorld('origin');batching=true");step(run,355);
 assert.ok(run('!s.life.conflict.job&&!s.life.conflict.history.length&&!s.life.origin.joined'));
 const two=game('placeObject(s,0,183,155);GenesisFood.ensureIds(s);');step(two);
 assert.ok(two('!s.life.conflict.job&&!s.life.conflict.history.length'));
 const apart=game('s.peer.x=292');step(apart);assert.equal(apart(C+'.job'),null);
});
test('trust splits exactly one physical apple, relieves both residents, and produces one receipt',()=>{
 const run=game('s.trust=s.peer.trust=24');
 step(run,5);assert.equal(run(C+'.job.phase'),'offer');
 assert.ok(run("meadowOwners(s).has(s.objects[0])&&GenesisFood.reserved(s,s.objects[0])"));
 reload(run);step(run);
 assert.equal(run(last+'.kind'),'share');
 assert.deepEqual(read(run,'s.objects.map(o=>o.i)'),[25]);
 assert.ok(run('s.hunger>14&&s.hunger<15&&s.hunger===s.peer.hunger&&s.trust===33'));
 assert.equal(run('s.life.provenance.log.filter(e=>e.kind==="consume").length'),1);
 assert.equal(run('s.life.community.stats.help'),1);reload(run);step(run);
 assert.equal(run('s.life.community.stats.help'),1);
});
test('the spring loses exactly one portion and is never overdrawn',()=>{
 const run=game(`s.objects=[];s.life.spring={x:180,y:147,supply:1,next:645};
 for(const a of [s,s.peer])Object.assign(a,{thirst:45,hunger:5,trust:18});`);
 step(run,6);assert.equal(run(last+'.kind'),'share');assert.equal(run(last+'.k'),'water');
 assert.ok(run('s.thirst<16&&s.peer.thirst<16&&s.life.spring.supply===0'));reload(run);
});
test('wood is claimed, consumed once, and the loser does not join the captor on reload',()=>{
 const run=game();
 for(const [n,stage] of [[1,'notice'],[4,'arm'],[4,'face'],[3,'duel']]){
  step(run,n);assert.equal(run(C+'.job.phase'),stage);
  if(stage==='arm'){
   assert.ok(run("meadowOwners(s).has(s.objects[1])&&lifeReserved(s).has(s.objects[1].uid)"));
   assert.ok(run('meadowMove(s,s.objects[1],101,120)'));
  }
  reload(run);
 }
 step(run,5);
 assert.deepEqual(read(run,C+'.history.map(e=>e.kind)'),['capture','spear']);
 assert.equal(run(C+'.hold.guest'),'B');
 assert.equal(run('s.life.community.stats.conflicts'),1);
 assert.equal(run('s.life.provenance.log.filter(x=>x.kind==="consume").length'),1);
 assert.equal(run('s.objects.some(o=>o.i===25)'),false);
 assert.ok(run("s.trust<-20&&s.peer.trust<-20&&GenesisConflict.apart(s,'B')&&GenesisConflict.avoids(s,'A','B')"));
 reload(run);step(run,3);assert.equal(run(C+'.stats.spear'),1);
 assert.equal(run('s.life.community.groups.length'),0);
});
test('losing the wood, a second apple or urgent needs can each stop the fight',()=>{
 const bare=game('s.objects.pop()');step(bare,5);
 assert.equal(bare(last+'.kind'),'quarrel');assert.ok(bare("GenesisConflict.avoids(s,'A','B')"));
 const before=game();step(before,5);before('placeObject(s,0,189,145);GenesisFood.ensureIds(s)');step(before);
 assert.equal(before(last+'.kind'),'calm');assert.equal(before('s.objects.length'),3);
 const after=game();step(after,9);after('placeObject(s,0,189,145);GenesisFood.ensureIds(s)');step(after,3);
 assert.equal(after(last+'.kind'),'calm');assert.equal(after('s.objects.filter(o=>o.i===0).length'),2);
 const urgent=game();step(urgent,6);urgent('s.thirst=86');step(urgent);
 assert.equal(urgent(last+'.kind'),'interrupted');assert.ok(urgent('!s.life.conflict.job&&!s.life.conflict.hold'));
});
test('experience, fatigue and nearby support can each overturn the weapon advantage',()=>{
 for(const [edit,why] of [['s.fatigue=57','tired'],['s.life.conflict.experience.B=4','practice']]){
  const run=game(edit);step(run,17);
  assert.equal(run(last+'.winner'),'B');assert.equal(run(last+'.why'),why);
 }
 const run=game();step(run,16);
 run(`s.tick++;
 s.life.population.members.push({id:'C1',born:10,x:s.peer.x+1,y:s.peer.y,hunger:10,fatigue:10,thirst:10,health:99});
 s.life.community.groups=[{id:'G1',members:['B','C1']}];
 GenesisConflict.after(s)`);
 assert.equal(run(last+'.winner'),'B');assert.equal(run(last+'.why'),'support');assert.equal(run(last+'.backers'),1);
});
test('temporary custody ends by escape, mercy or time, never by an automatic alliance',()=>{
 for(const [edit,kind,why] of [["s.tick+=9;s.peer.x=315",'escape','separate'],
  ["s.tick+=27;s.hunger=62",'release','mercy'],["s.tick+=90",'release','timeout']]){
  const run=game();step(run,17);run(edit+';GenesisConflict.after(s);GenesisOrigin.after(s)');
  assert.equal(run(C+'.hold'),null);assert.equal(run(last+'.kind'),kind);assert.equal(run(last+'.why'),why);
  assert.ok(run("GenesisConflict.avoids(s,'A','B')&&!s.life.community.groups.length"));
  reload(run);
 }
});
test('after release, proximity and the old friendship are insufficient without a new act of help',()=>{
 const run=game();step(run,17);
 run(`s.tick+=90;GenesisConflict.after(s);s.tick+=239;s.hunger=s.peer.hunger=10;s.trust=s.peer.trust=24;
 Object.assign(s.life.community.pairs['A.B'],{encounters:3,contacts:36});
 GenesisConflict.before(s);GenesisOrigin.after(s)`);
 assert.equal(run(C+'.memory["A.B"].freed'),'B');
 assert.equal(run('s.life.community.groups.length'),0);
 run(`s.tick++;s.aid.history.unshift({tick:s.tick,caller:'B',result:'served',before:55,after:0});
 GenesisOrigin.after(s);s.tick+=2;GenesisConflict.before(s);GenesisOrigin.after(s)`);
 assert.equal(run(last+'.kind'),'join');assert.ok(run("!GenesisConflict.avoids(s,'A','B')"));
 assert.deepEqual(read(run,'s.life.community.groups[0].members'),['A','B']);reload(run);
});
test('a recent argument can trigger a later encounter even away from a resource',()=>{
 const run=game("s.objects=[];s.life.community.pairs['A.B']={lastConflict:540,help:0,contacts:1,encounters:1,conflicts:1}");
 run('s.tick++;GenesisConflict.before(s)');
 assert.equal(run(C+'.job.cause'),'memory');
});
test('future receipts, a missing weapon, nonexistent participants and expired custody are rejected',()=>{
 const run=game();step(run,12);
 assert.ok(run(`(()=>{
   const v=s.life.conflict;
   const bad=GenesisConflict.restore(s,{...v,history:[{...v.history[0],tick:s.tick+1}]});
   return !bad.job&&!bad.history.length&&!GenesisConflict.restore(s,{...v,job:{...v.job,b:'C99'}}).job
 })()`));
 step(run,5);
 assert.ok(run("!GenesisConflict.restore(s,{...s.life.conflict,history:[]}).hold"));
 run("s.tick+=90");assert.equal(run("GenesisConflict.restore(s,s.life.conflict).hold"),null);
});

test('an earlier dispute can be remembered once after the pair has separated and met again',()=>{
 const run=game('s.objects.pop()');step(run,5);
 assert.equal(run(last+'.kind'),'quarrel');reload(run);
 run("s.objects=[];s.tick=786;s.hunger=s.peer.hunger=7;Object.assign(s.life.community.pairs['A.B'],{lastNear:785,dwell:3});GenesisConflict.before(s)");
 assert.equal(run(C+'.job.cause'),'memory');
 run("s.tick+=4;GenesisConflict.after(s);GenesisOrigin.after(s)");
 assert.equal(run(C+'.stats.quarrel'),2);
 run("s.tick=981;Object.assign(s.life.community.pairs['A.B'],{lastNear:980,dwell:3});GenesisConflict.before(s)");
 assert.equal(run(C+'.job'),null);
});
test('trusted partners can accept an alliance and the group survives a reload',()=>{
 const run=game("s.trust=s.peer.trust=17");
 step(run,4);
 run("Object.assign(s.life.community.pairs['A.B'],{help:1,contacts:14,encounters:2})");
 step(run);assert.equal(run(last+'.kind'),'alliance');assert.deepEqual(read(run,'s.life.community.groups[0].members'),['A','B']);
 reload(run);
});
test('a free wooden object at the spring is sufficient, an object being used by others is not',()=>{
 const run=game("s.objects=[];Object.assign(s.life.spring,{x:181,y:145,supply:1,next:645});for(const a of [s,s.peer])Object.assign(a,{thirst:42,hunger:9})");
 step(run);
 assert.ok(run("placeObject(s,25,190,151)&&true"));
 run("lifeObjectKeys(s);GenesisProvenance.gift(s,s.objects.at(-1));GenesisBehavior.offer(s,s.objects.at(-1))");
 step(run,19);
 assert.equal(run(C+'.stats.spear'),1);assert.equal(run(last+'.k'),'water');
 assert.equal(run(last+'.kind'),'capture');
 const occupied=game();step(occupied,4);
 occupied("s.craftTools=[{ids:[s.objects[1].uid]}];s.tick++;GenesisConflict.after(s)");
 assert.equal(occupied(last+'.kind'),'quarrel');assert.equal(occupied('s.objects[1].i'),25);
});
