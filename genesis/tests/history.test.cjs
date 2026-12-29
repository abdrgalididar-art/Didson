const test=require('node:test'),assert=require('node:assert/strict');
const api=require('../ui/history.js');
const c=(id,born=0,generation=1,parent='A')=>({id,born,generation,parent,health:100,food:0,water:0});
function world(members,tick=0){
 const w={tick,life:{production:{made:0},technology:{tools:[]},foodSystem:{skills:{},stats:{harvest:0,cook:0},log:[]}}};
 const p={members,births:0,deaths:0,history:[],civic:{buildings:[]},community:{stored:0,received:0,accounts:{}},exchange:{trades:0,gathered:0,tradeRelief:0,accounts:{},log:[]},
 invention:{completed:0,improved:0,books:{},archive:[]},culture:{coined:0,taught:0,confirmed:0,inherited:0,books:{},archive:[],traditions:{}},
 vocations:{changes:0,profiles:{},log:[]},apprentice:{lessons:0,family:0,generations:0,profiles:{},log:[]},social:{agreements:0},adaptation:{stats:{surveys:0},covered:[]}};
 p.history22=api.restore(null,tick,members);w.life.population=p;return {w,p};
}
function tick(w,p,t){w.tick=t;api.before(w,p);api.after(w,p)}
test('migration records a dated baseline of actual old world, no invented history',()=>{
 const a=c('C44',500,8,'C7'),{w,p}=world([a],6000);p.births=44;p.deaths=43;p.community.stored=160;
 p.culture.archive=[{actor:'C44',source:'C7',key:'food',word:'kalu',tick:5990,generation:8}];p.culture.confirmed=100;
 tick(w,p,6000);const s=api.summary(w,p);
 assert.equal(s.since,6000);assert.equal(s.baseline.births,44);assert.equal(s.current.sharedStored,160);assert.equal(s.deltas.births,0);assert.equal(p.history22.events.length,0);
 assert.equal(api.resident(p,'C44').birthTracked,false);assert.equal(api.resident(p,'C44').parent,'C7');assert.equal(p.history22.generations['8'].observed,1);
});
test('real births/deaths retain final skill evidence before modules delete their living profiles',()=>{
 const {w,p}=world([],0);tick(w,p,0);
 w.tick=30;const a=c('C1',30,1,'A');p.members.push(a);p.births++;assert.ok(api.birth(w,p,a));api.after(w,p);
 w.tick=60;p.vocations.profiles.C1={role:'crafting',skills:{crafting:{experience:12}}};p.invention.books.C1={completed:5};p.community.accounts.C1={food:4,water:2,received:1};p.culture.books.C1={words:{food:{confirmed:60}}};
 p.apprentice.profiles.C1={skills:{crafting:{lessons:4,family:2,fromGenerations:3}}};p.exchange.accounts.C1={gave:2,tradeRelief:32.5};a.health=0;
 assert.ok(api.death(w,p,a));assert.equal(api.death(w,p,a),false);p.members=[];p.deaths++;delete p.vocations.profiles.C1;delete p.apprentice.profiles.C1;api.after(w,p);
 const r=api.resident(p,'C1');assert.equal(r.died,60);assert.equal(r.skills.crafting,12);assert.equal(r.studies,5);assert.equal(r.contribution,6);assert.equal(r.words,1);assert.equal(r.apprenticeLessons,4);assert.equal(r.familyLessons,2);assert.equal(r.generationLessons,3);assert.equal(r.tradeRelief,32.5);
 assert.equal(p.history22.generations['1'].births,1);assert.equal(p.history22.generations['1'].deaths,1);assert.equal(p.history22.generations['1'].masterDeaths,1);
 assert.ok(p.history22.masters.some(x=>x.id==='C1'&&x.experience===12&&x.died===60));
});
test('captured real word, apprentice lesson, trial, technology and trade survive cap of source ledgers without duplication',()=>{
 const a=c('C1'),{w,p}=world([a],10);tick(w,p,10);
 w.tick=12;p.apprentice.log=[{learner:'C1',teacher:'A',skill:'building',tick:12,family:true,across:true}];p.apprentice.lessons=1;p.apprentice.family=1;p.apprentice.generations=1;
 p.culture.archive=[{actor:'C1',source:'A',key:'water',word:'kalu',tick:12,generation:1}];p.culture.confirmed=1;
 p.invention.archive=[{actor:'C1',tick:12,mode:'compare',types:[3,25],dimension:'mass',correct:false}];p.invention.completed=1;
 w.life.technology.tools=[{creator:'C1',tick:12,kind:'support',ids:[2,3]}];
 p.exchange.log=[{kind:'trade',actor:'C1',peer:'C2',tick:12,token:'E1',otherToken:'E2'}];p.exchange.trades=1;
 api.after(w,p);api.after(w,p);
 assert.equal(p.history22.events.filter(x=>x.kind==='lesson').length,1);assert.equal(p.history22.knowledge.length,4);assert.ok(p.history22.events.some(x=>x.kind==='trade'));
 p.apprentice.log=[];p.invention.archive=[];p.culture.archive=[];p.exchange.log=[];w.life.technology.tools=[];tick(w,p,30);
 assert.equal(p.history22.knowledge.length,4);assert.equal(p.history22.first.lesson.tick,12);assert.equal(api.summary(w,p).deltas.apprenticeLessons,1);
});
test('worlds independently compared only on measured values and activity after own baseline',()=>{
 const a=world([],0),b=world([],0);tick(a.w,a.p,0);tick(b.w,b.p,0);
 a.p.community.stored=9;b.p.community.stored=18;tick(a.w,a.p,120);tick(b.w,b.p,240);
 const cmp=api.compare(api.summary(a.w,a.p),api.summary(b.w,b.p)).find(x=>x.key==='sharedStored');
 assert.equal(cmp.left,9);assert.equal(cmp.right,18);assert.equal(cmp.difference,9);assert.equal(cmp.leftPer1000,cmp.rightPer1000);
 b.p.community.stored=0;tick(b.w,b.p,270);
 assert.equal(api.summary(b.w,b.p).deltas.sharedStored,18);assert.ok(api.summary(b.w,b.p).resets>0);
});
test('fallback never invents death when missing resident, accepts only actual death log',()=>{
 const a=c('C1'),{w,p}=world([a],10);tick(w,p,10);p.members=[];tick(w,p,11);
 assert.equal(api.resident(p,'C1').died,null);assert.equal(p.history22.dead.length,0);
 const b=c('C2',12,1,'A');w.tick=12;p.members=[b];api.birth(w,p,b);api.after(w,p);
 w.tick=13;p.members=[];p.history=[{id:'C2',kind:'death',tick:13}];api.after(w,p);assert.equal(api.resident(p,'C2').died,13);
});
test('long lineage, generations and trajectory compression stay bounded while older rollup retains totals',()=>{
 const {w,p}=world([],0);tick(w,p,0);
 for(let i=1;i<=160;i++){
  w.tick=i*1200;const a=c('C'+i,w.tick,i,i===1?'A':'C'+(i-1));p.members=[a];p.births++;api.birth(w,p,a);api.after(w,p);
  w.tick++;a.health=0;p.deaths++;api.death(w,p,a);p.members=[];api.after(w,p);
 }
 const h=p.history22;assert.ok(h.dead.length<=api.LIMIT.dead);assert.ok(Object.keys(h.lineage).length<=api.LIMIT.lineage);
 assert.ok(Object.keys(h.generations).length<=api.LIMIT.generations);assert.ok(h.eras.length<=api.LIMIT.eras);assert.ok(h.samples.length<=api.LIMIT.samples);
 const deaths=h.older.deaths+Object.values(h.generations).reduce((n,g)=>n+g.deaths,0);assert.equal(deaths,160);assert.ok(h.past.periods>0);
 assert.equal(h.first.birth.actor,'C1');assert.equal(h.first.death.actor,'C1');
 const restored=api.restore(JSON.parse(JSON.stringify(h)),w.tick,[]);
 assert.equal(restored.older.deaths,h.older.deaths);assert.equal(restored.past.periods,h.past.periods);assert.equal(restored.first.birth.actor,'C1');
});
test('restore rejects fabricated invalid lineage and future events, keeps bounded real evidence',()=>{
 const a=c('C1'),{w,p}=world([a],10);tick(w,p,10);
 const h=JSON.parse(JSON.stringify(p.history22));h.lineage.C2={id:'C2',parent:'C2',born:0,generation:2,firstSeen:0,lastSeen:0};h.events.push({kind:'birth',actor:'C2',tick:20,parent:'A'});
 const r=api.restore(h,10,[a]);assert.equal(r.lineage.C2,undefined);assert.ok(!r.events.some(x=>x.tick>10));
});
