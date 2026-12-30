const test=require('node:test'),assert=require('node:assert/strict');
const api=require('../ui/lifeplans.js');
const c=(id='C1')=>({id,born:0,x:20,y:20,health:100,hunger:10,thirst:10,fatigue:10,traits:{curiosity:1}});
function world(members=[c()],tick=432){
 const w={tick,life:{foodSystem:{skills:{}},technology:{tools:[]},workshop:{books:{}},logistics:{log:[]}}};
 const p={members,community:{accounts:{}},exchange:{accounts:{}},invention:{books:{}},apprentice:{profiles:{}},territories:{people:{},outposts:[]},culture:{books:{}},vocations:{profiles:{}},regional:{people:{}}};
 for(const a of members){w.life.foodSystem.skills[a.id]={plant:0,water:0,harvest:0,cook:0};p.vocations.profiles[a.id]={role:'gardening',skills:{gardening:{experience:10}}};}
 p.lifeplans=api.restore(null,tick,members);w.life.population=p;return {w,p};
}
const advance=(w,p,c,key,delta=1,handled=true)=>{w.tick++;const b=api.before(w,p,c);w.life.foodSystem.skills[c.id][key]+=delta;return api.record(w,p,c,'food',handled,b)};
test('existing vocation and real outcomes choose staged goal; handled without actual delta is not success',()=>{
 const a=c(),{w,p}=world([a]);
 assert.equal(api.choose(w,p,a,['food']),'food');let pl=p.lifeplans.people.C1.plan;
 assert.equal(pl.kind,'gardener');assert.equal(pl.stage,0);assert.ok(api.score(w,p,a,'food')>api.score(w,p,a,'invention'));
 const b=api.before(w,p,a);a.fatigue+=2;
 assert.equal(api.record(w,p,a,'food',true,b),false);assert.equal(pl.progress,0);assert.equal(pl.handledTicks,1);assert.ok(pl.cost>0);
 assert.ok(advance(w,p,a,'plant'));assert.equal(pl.stage,1);
 assert.ok(advance(w,p,a,'water'));assert.equal(pl.stage,2);
 assert.ok(advance(w,p,a,'harvest'));assert.equal(p.lifeplans.people.C1.plan,null);
 assert.equal(p.lifeplans.stats.completed,1);assert.equal(p.lifeplans.stats.stages,3);assert.equal(p.lifeplans.stats.recorded,3);
 assert.ok(p.lifeplans.people.C1.lessons.food.success===3);
});
test('another resident or unrelated metric cannot complete a causal stage',()=>{
 const a=c(),b=c('C2'),{w,p}=world([a,b]);api.choose(w,p,a,['food']);
 w.tick++;w.life.foodSystem.skills.C2.plant++;w.life.foodSystem.skills.C1.harvest++;api.after(w,p);
 assert.equal(p.lifeplans.people.C1.plan.progress,0);assert.equal(p.lifeplans.stats.stages,0);
 const prev=api.before(w,p,a);w.life.foodSystem.skills.C1.plant++;
 assert.equal(api.record(w,p,a,'economy',true,prev),false);
 // Real personal completion in a later observation can satisfy outcome, but not credited as causal scheduler action.
 api.after(w,p);assert.equal(p.lifeplans.people.C1.plan.stage,1);assert.equal(p.lifeplans.stats.recorded,0);assert.equal(p.lifeplans.stats.observed,1);
});
test('old-world restoration rebases actual counter without inventing achievement',()=>{
 const a=c(),{w,p}=world([a]);api.choose(w,p,a,['food']);
 const saved=JSON.parse(JSON.stringify(p.lifeplans));w.tick+=10;w.life.foodSystem.skills.C1.plant=20;
 p.lifeplans=api.restore(saved,w.tick,[a]);api.after(w,p);
 assert.equal(p.lifeplans.people.C1.plan.stage,0);assert.equal(p.lifeplans.people.C1.plan.progress,0);
 assert.ok(advance(w,p,a,'plant'));assert.equal(p.lifeplans.people.C1.plan.stage,1);
});
test('urgency disables preferences; retry and abandon from deadlines without fabricated successes',()=>{
 const a=c(),{w,p}=world([a]);api.choose(w,p,a,['food']);a.hunger=85;
 assert.equal(api.choose(w,p,a,['food']),null);assert.equal(api.score(w,p,a,'food'),0);
 let pl=p.lifeplans.people.C1.plan;
 for(let i=0;i<3;i++){w.tick=pl.limit;api.after(w,p)}
 assert.equal(p.lifeplans.stats.retries,2);assert.equal(p.lifeplans.stats.abandoned,1);assert.equal(p.lifeplans.stats.completed,0);
 assert.equal(p.lifeplans.people.C1.plan,null);assert.ok(p.lifeplans.people.C1.outcomes.gardener.abandoned===1);
});
test('repeated optional action failures are measured; retry preserves actual stage progress and reduces preference',()=>{
 const a=c(),{w,p}=world([a]);api.choose(w,p,a,['food']);const pl=p.lifeplans.people.C1.plan,initial=api.score(w,p,a,'food');
 for(let i=0;i<24;i++){w.tick+=6;const b=api.before(w,p,a);api.record(w,p,a,'food',false,b);api.after(w,p)}
 assert.equal(pl.retries,1);assert.equal(pl.progress,0);assert.equal(p.lifeplans.stats.completed,0);assert.ok(api.score(w,p,a,'food')<initial);
 assert.ok(p.lifeplans.log.some(e=>e.kind==='retry'&&e.reason==='no-progress'));
});
test('unavailable modules not selected and valid real 28 counters mapped',()=>{
 const a=c(),{w,p}=world([a]);delete p.regional;delete p.territories;delete w.life.logistics;
 assert.equal(api.choose(w,p,a,['regional','logistics']),null);
 p.regional={people:{C1:{stats:{observations:2,exchanges:3}}}};
 assert.equal(api.measure(w,p,a,'regionalVisits'),2);assert.equal(api.measure(w,p,a,'regionalLessons'),3);
});
test('death archives unfinished goal without credit and normalized state remains bounded',()=>{
 const a=c(),{w,p}=world([a]);api.choose(w,p,a,['food']);p.members=[];w.tick++;api.after(w,p);
 assert.equal(p.lifeplans.people.C1,undefined);assert.equal(p.lifeplans.archive[0].id,'C1');assert.equal(p.lifeplans.archive[0].abandoned,1);assert.equal(p.lifeplans.stats.completed,0);
 const raw=JSON.parse(JSON.stringify(p.lifeplans));raw.people.C2={plan:{kind:'gardener',started:0,stage:99,since:0}};
 const r=api.restore(raw,w.tick,[c('C2')]);assert.equal(r.people.C2.plan,null);assert.equal(Object.keys(r.people).length,1);
});
