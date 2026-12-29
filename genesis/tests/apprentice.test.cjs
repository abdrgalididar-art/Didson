const {test}=require('node:test'),assert=require('node:assert/strict');
const A=require('../ui/apprentice.js'),V=require('../ui/vocations.js');
const person=(id,x,parent)=>({id,x,y:0,hunger:0,thirst:0,fatigue:0,health:100,born:0,parent,generation:1});
function fixture(){
 const c=person('C1',8,'A'),d=person('C2',80,'B');
 const w={tick:1000,x:0,y:0,hunger:0,thirst:0,fatigue:0,peer:person('B',200),town:{sites:[{kind:'hearth',x:0,y:0}]}};
 const p={members:[c,d],community:{jobs:{}},invention:{jobs:{}}};
 p.vocations=V.restore(null,w.tick,p.members);p.apprentice=A.restore(null,w.tick,p.members);
 return {w,p,c,d};
}
test('a real demonstrated work event teaches one nearby apprentice without inventing work',()=>{
 const {w,p,c,d}=fixture();
 assert.equal(A.demonstrate(w,p,'A','cooking'),false);
 V.record(w,p,'A','cooking',2);assert.equal(A.demonstrate(w,p,'A','cooking'),false); // already observed via integrated physical-work hook
 assert.equal(A.demonstrate(w,p,'A','cooking'),false);
 assert.equal(A.profile(p,c.id).skills.cooking.lessons,1);
 assert.equal(A.profile(p,c.id).skills.cooking.family,1);
 assert.equal(A.profile(p,c.id).skills.cooking.fromGenerations,1);
 assert.equal(A.profile(p,d.id).skills.cooking.lessons,0);
 assert.equal(V.profile(p,c.id).skills.cooking.experience,0);
 assert.equal(V.profile(p,c.id).role,null);
 assert.ok(A.score(w,p,c.id,'cooking')>0);
});
test('proximity, urgent needs and actual completed evidence are required',()=>{
 const {w,p,c,d}=fixture();c.hunger=60;V.record(w,p,'A','hauling',4);
 assert.equal(A.demonstrate(w,p,'A','hauling'),false);
 w.tick++;c.hunger=0;d.x=150;
 assert.equal(A.demonstrate(w,p,'A','hauling'),false); // Last completed work was yesterday.
 V.record(w,p,'A','hauling');assert.equal(A.profile(p,c.id).skills.hauling.lessons,1);assert.equal(A.demonstrate(w,p,'A','hauling'),false);
 c.thirst=50;assert.equal(A.score(w,p,c.id,'hauling'),0);
 assert.equal(A.action(w,p,c,()=>{throw Error('urgent apprentice moved')}),false);
});
test('an apprentice may follow a known master but no lesson is granted for mere arrival',()=>{
 const {w,p,c}=fixture();c.x=70;w.tick=1008;
 V.record(w,p,'A','gardening',6);assert.equal(A.demonstrate(w,p,'A','gardening'),false);
 c.born=0;let moves=0;assert.equal(A.action(w,p,c,(a,m)=>{moves++;a.x=m.x;return true}),true);
 assert.equal(moves,1);assert.equal(A.profile(p,c.id).skills.gardening.lessons,0);
 w.tick++;V.record(w,p,'A','gardening');assert.equal(A.demonstrate(w,p,'A','gardening'),false);
 assert.equal(A.profile(p,c.id).skills.gardening.lessons,1);assert.equal(A.profile(p,c.id).plan,null);
 assert.equal(V.profile(p,c.id).skills.gardening.experience,0);
});
test('lesson changes work bias, actual work alone changes vocation; old learning decays',()=>{
 const {w,p,c}=fixture();V.record(w,p,'A','research',10);A.demonstrate(w,p,'A','research');
 const before=A.score(w,p,c.id,'research');assert.ok(before>A.score(w,p,c.id,'building'));
 V.record(w,p,c.id,'building',4);assert.equal(V.profile(p,c.id).role,'building');
 w.tick+=2400;A.after(w,p);assert.ok(A.score(w,p,c.id,'research')<before);
 V.record(w,p,c.id,'research',8);assert.equal(V.profile(p,c.id).role,'research');
});
test('restore retains lessons and source history, prevents replay, clears dead mentors/plans',()=>{
 const {w,p,c,d}=fixture();c.x=8;c.parent='C2';d.x=10;d.generation=0;
 V.record(w,p,d.id,'cooking',4);A.demonstrate(w,p,d.id,'cooking');
 p.apprentice.profiles[c.id].plan={mentor:d.id,skill:'cooking',start:w.tick};
 p.apprentice=A.restore(JSON.parse(JSON.stringify(p.apprentice)),w.tick,p.members);
 assert.equal(A.demonstrate(w,p,d.id,'cooking'),false);
 p.members=[c];A.after(w,p);assert.equal(A.profile(p,d.id),null);assert.equal(A.profile(p,c.id).plan,null);
 assert.equal(A.profile(p,c.id).skills.cooking.mentor,d.id);
 assert.equal(A.profile(p,c.id).skills.cooking.lessons,1);
});
test('migration starts empty; malformed evidence and unbounded saves are clamped',()=>{
 const {w,p,c}=fixture();assert.equal(A.profile(p,c.id).skills.hauling.lessons,0);
 const raw={profiles:{C1:{skills:{hauling:{lessons:1,retained:999,last:w.tick+1,mentor:'evil',family:99}},plan:{mentor:'C999',start:w.tick,skill:'hauling'}}},log:new Array(100).fill({learner:'C1',teacher:'A',skill:'hauling',tick:100})};
 p.apprentice=A.restore(raw,w.tick,p.members);
 assert.ok(A.profile(p,c.id).skills.hauling.practice<=1);
 assert.equal(A.profile(p,c.id).skills.hauling.mentor,null);assert.equal(A.profile(p,c.id).plan,null);
 assert.equal(p.apprentice.log.length,48);
});
