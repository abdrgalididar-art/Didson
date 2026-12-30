const {test,load,assert,read}=require('./harness.cjs');
function game(){
 const {run}=load(new Map(),...Array(26).fill(true),{isolated:true,start:'empty',seed:3});
 run(`const R=GenesisRealms;
 s.tick=1200;
 const P=s.life.population;
 P.members=Array.from({length:6},(_,j)=>({id:'C'+(j+1),parent:j===4?'C1':'A',x:276,y:178,born:0,health:95,hunger:5,thirst:4,fatigue:7,generation:j===4?2:1,traits:{curiosity:1,caution:1.2}}));
 P.serial=6;R.enable(s);const r=s.life.realms,a=r.homes[0],b=r.homes[1],c=P.members[0],u=r.people;
 const seedStock=(i,kind,n)=>{for(let j=0;j<n;j++)r.homes[i].stock.push({n:++r.serial,kind,origin:i,by:'A'})};
 function divide(){u.C3.home=u.C4.home=1;a.leader='A';b.leader='C3';seedStock(0,'food',5);seedStock(1,'water',5)}
 const arrive=(actor,target)=>{Object.assign(actor,target);return true};
 `);
 return run;
}
test('51 · preserve reserve and embargo at actual pickup',()=>{
 for(const change of ['a.stock.splice(1)','r.until=s.tick+120','b.leader=null']){
  const z=game();z('divide();u.C1.custom=1;s.tick+=120;R.act(s,c,()=>false)');
  assert.equal(z('r.jobs.C1.type'),'trade');z(change);
  const before=read(z,'a.stock');z('s.tick++;R.act(s,c,arrive)');
  assert.deepEqual(read(z,'a.stock'),before);assert(!z('r.jobs.C1'));
 }
});
test('51 · no ghost votes or harvest without a source',()=>{
 const z=game();z("divide();Object.assign(u.C1,{score:9,acts:3});R.elect(s,0);P.members.shift();s.tick++;R.after(s)");
 assert.deepEqual(read(z,'[a.leader,a.votes,u.C2.voice]'),[null,0,null]);
 z("a.patch=0;s.life.grove.supply=0;r.jobs.C2={type:'work',src:0,dst:0,start:s.tick};R.act(s,P.members[0],arrive)");
 assert.equal(z('a.harvest'),0);
 z("a.patch=1;r.jobs.C2={type:'work',src:0,dst:0,start:s.tick};R.act(s,P.members[0],arrive)");
 assert.deepEqual(read(z,'[a.harvest,a.patch]'),[1,0]);
});
test('52–55 · independent generations use and pass on real methods',()=>{
 const z=game();z('divide();R.settlement(s);const d=r.settlement;for(let i=0;i<180;i++)R.istokDay(d)');
 assert(z('d.people.every(a=>a.n>2)&&d.stats.dead>=2&&d.stats.born>0'));
 assert(z('d.stats.asked===d.stats.lessons+d.stats.failed&&d.stats.lessons>0'));
 assert(z('d.stats.continued<=d.stats.applied&&d.stats.applied>0&&d.stats.saved>0'));
 assert(z('d.stats.trials===d.stats.rejected+d.stats.better&&d.methods.length>0'));
 assert(z('d.stats.weather>=2&&d.stats.short>0&&d.stats.adapted>0'));
 assert(z('d.people.length===d.serial-d.stats.dead'));
});
test('56 · unattended valley solo start, cap and undo',()=>{
 const {run:z}=load(new Map(),...Array(26).fill(true),{isolated:true,start:'origin',seed:3});
 z("GenesisRealms.enable(s);spanLeave('app',1)");assert.equal(z("spanReturn('app',28800001)"),24);
 z('for(let j=0;spanJob&&j<500;j++)spanChunk(16)');
 assert.equal(z('s.tick'),2880);assert(z('s.life.origin.joined>0'));
 assert(z('spanUndo()'));assert.equal(z('s.tick'),0);
});
test('57–60 · long run, exact restart, finite memory, no resurrection',()=>{
 const z=game();z('divide();R.settlement(s);const d=r.settlement;for(let i=0;i<50;i++)R.istokDay(d);R.restore(s,JSON.parse(JSON.stringify(r)));const loaded=s.life.realms.settlement');
 assert.deepEqual(read(z,'d'),read(z,'loaded'));
 z('for(let n=0;n<2000;n++){R.istokDay(d);R.istokDay(loaded)}');
 assert.deepEqual(read(z,'d'),read(z,'loaded'));
 assert(z('d.people.length<=12&&d.log.length<=18&&d.history.length<=32&&d.methods.length<=48'));
 z('loaded.people=[];s.tick+=120;R.settlement(s)');assert.equal(z('loaded.people.length'),0);
});
