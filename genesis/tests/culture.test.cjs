const test=require('node:test'),assert=require('node:assert/strict');
const culture=require('../ui/culture.js');
const agent=(id,x,y,parent='A',born=0)=>({id,x,y,parent,born,generation:parent==='A'?1:2,hunger:0,thirst:0,fatigue:0,health:100,goal:'explore'});
function world(members,tick=0){
 const w={tick,objects:[{i:3,x:220,y:220}],life:{grove:{x:20,y:20,supply:4},spring:{x:100,y:100,supply:4},camp:{x:160,y:160},population:null}};
 const p={members,community:{jobs:{},stock:{food:[],water:[]},log:[]}};p.culture=culture.restore(null,tick,members);w.life.population=p;return {w,p};
}
function tick(w,p,t){w.tick=t;culture.after(w,p)}
test('coin a grounded name only after two separated observations; render/repeat cannot teach',()=>{
 const a=agent('C1',20,20);const {w,p}=world([a]);
 tick(w,p,0);tick(w,p,0);tick(w,p,12);
 assert.equal(p.culture.coined,0);assert.equal(p.culture.books.C1.observations.food.n,1);
 tick(w,p,24);
 const word=p.culture.books.C1.words.food;
 assert.equal(word.source,'C1');assert.equal(word.confirmed,24);assert.equal(p.culture.coined,1);
 assert.match(word.word,/^[a-z]{6}$/);
 tick(w,p,36);assert.equal(p.culture.coined,1);
 a.x=220;a.y=220;tick(w,p,48);tick(w,p,72);
 assert.ok(p.culture.books.C1.words.o3.confirmed===72);
});
test('proximity teaching is received not known; no remote broadcast; child confirms independently',()=>{
 const a=agent('C1',20,20),b=agent('C2',340,260,'C1');const {w,p}=world([a,b]);
 tick(w,p,0);tick(w,p,24);tick(w,p,30);
 assert.equal(p.culture.books.C2.words.food,undefined);
 a.x=150;a.y=150;b.x=150;b.y=150;tick(w,p,60);
 const entry=p.culture.books.C2.words.food;assert.ok(entry);assert.equal(entry.confirmed,null);assert.equal(entry.source,'C1');assert.equal(p.culture.inherited,0);
 const oldCoin=p.culture.books.C1.words.food.word;
 a.x=300;a.y=240;b.x=20;b.y=20;tick(w,p,72);tick(w,p,96);
 assert.equal(entry.word,oldCoin);assert.equal(entry.confirmed,96);assert.equal(p.culture.inherited,1);
 assert.ok(p.culture.archive.some(e=>e.actor==='C2'&&e.source==='C1'&&e.key==='food'));
});
test('learning trip follows a real place and gives no credit before arrival; urgent needs cancel',()=>{
 const a=agent('C1',20,20),b=agent('C2',150,150,'C1');const {w,p}=world([a,b]);tick(w,p,0);tick(w,p,24);
 a.x=b.x=150;a.y=b.y=150;tick(w,p,30);
 w.tick=120;const targets=[];const walk=(c,point)=>{targets.push(point);return false};
 assert.equal(culture.action(w,p,b,walk),true);assert.equal(targets[0],w.life.grove);assert.equal(p.culture.books.C2.words.food.confirmed,null);
 b.hunger=80;assert.equal(culture.action(w,p,b,walk),false);assert.equal(p.culture.routes.C2,undefined);
});
test('tradition depends on distinct real past deposits and queues a real job, not a fake delivery',()=>{
 const a=agent('C1',20,20),b=agent('C2',300,230);const {w,p}=world([a,b]);tick(w,p,0);tick(w,p,24);
 a.x=160;a.y=160;tick(w,p,36);tick(w,p,60);
 p.community.log=[{kind:'take',actor:'C1',resource:'food',tick:59},{kind:'store',actor:'C1',resource:'food',tick:58},{kind:'store',actor:'C1',resource:'food',tick:57}];
 tick(w,p,90);assert.equal(p.culture.traditions.food,undefined);
 p.community.log.push({kind:'store',actor:'C2',resource:'food',tick:95});tick(w,p,120);
 assert.ok(p.culture.traditions.food);
 w.tick=600;const before=JSON.stringify(p.community.stock);
 assert.equal(culture.action(w,p,a,()=>{throw Error('economy should own journey')}),false);
 assert.deepEqual(p.community.jobs.C1,{kind:'food',phase:'get'});
 assert.equal(JSON.stringify(p.community.stock),before);assert.equal(p.culture.initiatives,1);
 assert.equal(culture.action(w,p,a,()=>false),false);assert.equal(p.culture.initiatives,1);
});
test('restore preserves valid confirmed vocabulary and historical archive, removes dead books and malformed credits',()=>{
 const a=agent('C1',20,20),b=agent('C2',300,240);const {w,p}=world([a,b]);tick(w,p,0);tick(w,p,24);
 const v=p.culture;v.books.C2.words.food={word:'kaka',source:'C1',heard:12,confirmed:20};v.traditions.food={tick:22,evidence:[{actor:'C1',tick:1}],initiatives:9};
 const restored=culture.restore(JSON.parse(JSON.stringify(v)),24,[b]);
 assert.equal(restored.books.C1,undefined);assert.equal(restored.books.C2.words.food.confirmed,null);
 assert.ok(restored.archive.some(x=>x.actor==='C1'));assert.equal(restored.traditions.food,undefined);
});
test('books, logs and archive remain bounded on changing population',()=>{
 let members=[agent('C1',20,20)],state=world(members);const {w,p}=state;
 for(let i=0;i<60;i++){p.members=[agent('C'+(i+1),20,20)];tick(w,p,120*i);tick(w,p,120*i+24)}
 assert.equal(Object.keys(p.culture.books).length,1);assert.ok(p.culture.archive.length<=36);assert.ok(p.culture.log.length<=72);
});
