const {test,load,assert,read}=require('./harness.cjs');
function scene(){
 const {run}=load(new Map(),...Array(26).fill(true),{isolated:true,start:'empty',seed:6});
 run(`const R=GenesisRealms;s.tick=1200;
 s.life.population.members=[1,2].map(i=>({id:'C'+i,parent:'A',born:1}));
 R.enable(s);const r=s.life.realms;r.people.C2.home=1;
 R.settlement(s);const d=r.settlement,a=d.people[0];
 d.stock[2]=2;Object.assign(a,{design:1,teacher:2,used:true});`);
 return run;
}
test('61 · an inconclusive outing costs material but cannot confirm a gain',()=>{
 const z=scene();assert(z('R.prototype(d,a,0)'));assert(!z('R.prototype(d,a,0)'));
 assert.equal(z('d.stock[2]'),1);assert.equal(z('R.fieldTest(d,a,0,2)'),2);
 assert(z('a.pending&&a.design===1&&d.stats.upgrades===0'));
 z('R.restore(s,JSON.parse(JSON.stringify(r)))');
 assert.deepEqual(read(z,'s.life.realms.settlement'),read(z,'d'));
 z('R.fieldTest(d,a,0,20)');
 assert(z('a.design===49&&!a.pending&&d.stats.fromLesson===1&&d.stats.gained===1'));
 z('R.prototype(d,a,1);R.fieldTest(d,a,1,20)');
 assert(z('d.stats.second===1&&d.proofs.length===2&&!R.nextPlan(a.design,2)'));
 z('R.restore(s,JSON.parse(JSON.stringify(r)))');
 assert.deepEqual(read(z,'s.life.realms.settlement'),read(z,'d'));
});
test('61 · redundant component rejected, mentor and design retained',()=>{
 const z=scene();z('a.design=4;R.prototype(d,a,0);R.fieldTest(d,a,0,30)');
 assert(z('d.stats.unsuitable===1&&a.teacher===2&&a.design===4&&!a.pending&&d.advances.length===0'));
});
test('61 · invalid masks and impossible trials do not survive restore',()=>{
 const z=scene();z('a.design=337;a.pending={part:3,day:1};d.advances=[1,337,49,49];R.restore(s,JSON.parse(JSON.stringify(r)));const x=s.life.realms.settlement');
 assert.deepEqual(read(z,'[x.people[0].design,x.people[0].pending,x.advances]'),[0,null,[49]]);
});
test('61 · real harvesting, transmission, conservation and finite trial ledger',()=>{
 const z=scene();z('a.design=0;a.used=false;a.teacher=0;for(let i=0;i<400;i++)R.istokDay(d)');
 assert(z('d.stats.upgrades>0&&d.stats.passed>0&&d.stats.pupilUse>0'));
 assert(z('d.stats.prototypes===d.stats.unsuitable+d.stats.upgrades+d.stats.abandoned+d.people.filter(x=>x.pending).length'));
 assert(z('d.proofs.length<=12&&d.advances.length<=480&&d.stats.gained===d.stats.upgrades'));
});
