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
test('46.1–2 · help earns votes, repeated scarcity can remove the incumbent',()=>{
 const run=game();
 run('Object.assign(u.C1,{score:9,acts:3});Object.assign(u.C2,{score:5,acts:2});R.elect(s,0)');
 assert.equal(run('a.leader'),'C1');
 run('for(let i=0;i<6;i++){s.tick+=120;R.after(s)}');
 assert.equal(run('a.leader'),'C2');assert(run('r.stats.changes>0'));
});
test('46.3–6 · departure requires arrival, keeps a family and a private unit, children inherit once',()=>{
 const run=game();
 run('a.short=3;seedStock(0,"food",1);u.C1.property=a.stock.pop();s.tick+=120;R.act(s,c,()=>false)');
 assert.equal(run('u.C1.home'),0);
 run('R.act(s,c,arrive)');
 assert.equal(run('u.C1.home'),1);assert.equal(run('u.C1.property.n'),1);
 assert.equal(run('P.members[4].parent'),'C1');
 run('P.members.shift();R.after(s);R.after(s)');
 assert.equal(run('u.C5.property.n'),1);assert.equal(run('r.stats.inherit'),1);
});
test('47 · shortage reverses route, occupied couriers cannot double-book and cancellation conserves identity',()=>{
 const run=game();run('divide();s.tick+=120');
 assert.equal(run('R.route(s,"C1").kind'),'food');assert.equal(run('R.route(s,"C4").kind'),'water');
 run('R.act(s,c,arrive)');
 assert.equal(run('a.stock.length'),4);assert(!run('R.route(s,"C1")'));
 run('R.cancel(s,"C1","проверка");R.cancel(s,"C1","повтор")');
 assert.equal(run('a.stock.filter(x=>x.n===1).length'),1);
 run('R.act(s,c,arrive);R.act(s,c,arrive)');
 assert.equal(run('r.stats.trades'),1);assert.equal(run('b.stock[5].origin'),0);
 run('seedStock(1,"food",4)');assert(!run('R.route(s,"C1")'));
});
test('48 · practice is learned in proximity and may be refused after shortage',()=>{
 const run=game();run('u.C1.acts=2;R.learn(s,"C1");R.learn(s,"C2")');
 assert.equal(run('u.C2.from'),'C1');
 run('a.rule=1;u.C3.custom=1;a.short=2;s.tick+=360;R.learn(s,"C2")');
 assert.equal(run('u.C2.custom'),0);assert.equal(run('r.stats.dissent'),1);
});
test('49 · local island needs both consents, connection and next receipt. A repeat cannot mint goods',()=>{
 const run=game();run('divide();seedStock(2,"water",4);r.port.open=true');
 for(const condition of ['false,true','true,false'])assert(!run('R.receipt(s,1,'+condition+')'));
 run('r.port.remote=false');assert(!run('R.receipt(s,1,true,true)'));
 run('r.port.remote=true');assert(run('R.receipt(s,1,true,true)'));
 const before=read(run,'r.homes');assert(!run('R.receipt(s,1,true,true)'));assert(!run('R.receipt(s,3,true,true)'));
 assert.deepEqual(read(run,'r.homes'),before);
 assert.equal(run('a.stock.at(-1).origin'),2);
});
test('50 · old world stays unchanged until explicit activation, new mode survives restart',()=>{
 const {run}=load(new Map(),...Array(26).fill(true),{isolated:true,start:'origin',seed:42});
 assert(!run('s.life.realms'));assert(run("makeNewWorld('realms')"));
 run('batching=true;for(let i=0;i<1800;i++)step(true)');
 const before=read(run,'s.life.realms');assert(run('importWorld(exportWorld())'));assert.deepEqual(read(run,'s.life.realms'),before);
});
test('50 · restore a loaded caravan without duplicating cargo, then settle once',()=>{
 const r=game();
 r('divide();s.tick+=120;R.act(s,c,arrive);R.restore(s,JSON.parse(JSON.stringify(r)))');
 assert.equal(r('s.life.realms.jobs.C1.cargo.n'),1);
 assert.equal(r('s.life.realms.homes[0].stock.length'),4);
 r('R.act(s,c,arrive)');
 assert.equal(r('s.life.realms.homes[1].stock.filter(x=>x.n===1).length'),1);
 assert.equal(r('s.life.realms.stats.trades'),1);
});
test('49 · visitors retain identity and skill after changing homes, pause prevents exchange',()=>{
 const r=game();
 r('divide();r.port.open=true;for(let n=0;n<24;n++){R.portTurn(s);if(a.stock.length<7)seedStock(0,"food",2);if(R.stock(a,"water")>=3)a.stock.splice(a.stock.findIndex(x=>x.kind==="water"),1)}');
 assert(r('r.stats.visits>0&&r.stats.arrivals>0'));
 const envoys=read(r,'r.port.envoys');
 r('R.restore(s,JSON.parse(JSON.stringify(r)))');
 assert.deepEqual(read(r,'s.life.realms.port.envoys'),envoys);
 const before=r('s.life.realms.port.last');
 r('s.life.realms.port.remote=false;R.portTurn(s)');
 assert.equal(r('s.life.realms.port.last'),before);
});
