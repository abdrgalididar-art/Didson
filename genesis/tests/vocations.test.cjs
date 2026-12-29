const {test}=require('node:test'),assert=require('node:assert/strict');
const V=require('../ui/vocations.js');
const fixture=()=>{
 const c={id:'C1',hunger:0,thirst:0,fatigue:0};
 const w={tick:1000,hunger:0,thirst:0,fatigue:0,peer:{hunger:0,thirst:0,fatigue:0},life:{labor:{A:{food:10,water:5,farm:3,repair:2},B:{}},foodSystem:{skills:{A:{cook:8}}}}};
 const p={members:[c],community:{accounts:{C1:{food:10,water:3}}},invention:{books:{C1:{completed:4,improved:2}}}};
 p.vocations=V.restore(null,w.tick,p.members);return {w,p,c};
};
test('old-world counters establish baseline, only new real actions earn vocation',()=>{
 const {w,p}=fixture();V.after(w,p);
 assert.equal(V.profile(p,'A').role,null);assert.equal(V.profile(p,'C1').skills.research.experience,0);
 w.tick++;w.life.labor.A.food++;w.life.foodSystem.skills.A.cook+=2;
 p.community.accounts.C1.food+=2;p.invention.books.C1.completed++;
 V.after(w,p);V.after(w,p);
 assert.equal(V.profile(p,'A').role,'cooking');
 assert.equal(V.profile(p,'A').skills.cooking.experience,2);
 assert.equal(V.profile(p,'C1').skills.hauling.experience,2);
 assert.equal(V.profile(p,'C1').skills.research.experience,1);
 p.vocations=V.restore(JSON.parse(JSON.stringify(p.vocations)),w.tick,p.members);
 V.after(w,p);assert.equal(V.profile(p,'A').skills.cooking.experience,2);
});
test('new evidence and disuse change roles; urgent needs override preference',()=>{
 const {w,p}=fixture();V.after(w,p);assert.ok(V.record(w,p,'A','crafting',8));
 assert.equal(V.profile(p,'A').role,'crafting');
 assert.ok(V.score(w,p,'A','crafting')>V.score(w,p,'A','research'));
 w.hunger=55;assert.equal(V.score(w,p,'A','crafting'),0);
 w.hunger=0;w.tick=3700;
 assert.ok(V.record(w,p,'A','gardening',6));
 assert.equal(V.profile(p,'A').role,'gardening');
 assert.equal(V.profile(p,'A').skills.crafting.experience,8);
 assert.ok(V.profile(p,'A').skills.crafting.practice<8);
});
test('roles from actual failed research trials can be recorded, no invented evidence/dead profiles',()=>{
 const {w,p}=fixture();V.after(w,p);assert.equal(V.record(w,p,'C999','research',3),false);
 assert.equal(V.record(w,p,'C1','fiction',3),false);
 assert.equal(V.record(w,p,'C1','research',0),false);
 for(let i=0;i<8;i++){w.tick++;p.invention.books.C1.completed++;V.after(w,p)}
 assert.equal(V.profile(p,'C1').role,'research');
 p.members=[];V.after(w,p);assert.equal(V.profile(p,'C1'),null);
 assert.ok(Object.keys(p.vocations.profiles).length===2);
});
test('counter resets and implausible jumps do not silently create skill; direct physical hook bounded',()=>{
 const {w,p}=fixture();V.after(w,p);w.tick++;w.life.labor.A.food=1000000;V.after(w,p);
 assert.equal(V.profile(p,'A').skills.hauling.experience,0);
 w.tick++;w.life.labor.A.food=0;V.after(w,p);
 w.tick++;w.life.labor.A.food=1;V.after(w,p);
 assert.equal(V.profile(p,'A').skills.hauling.experience,1);
 assert.ok(V.record(w,p,'B','building',1000000));
 assert.equal(V.profile(p,'B').skills.building.experience,10);
});
test('import clamps malformed profiles and scores remain bounded, no history mutation by reading',()=>{
 const {w,p}=fixture();p.vocations.profiles.A.skills.cooking={experience:0,practice:999,evaluated:999999,last:-2};p.vocations.profiles.A.role='cooking';
 p.vocations=V.restore(p.vocations,w.tick,p.members);assert.equal(V.profile(p,'A').role,null);
 assert.equal(V.profile(p,'A').skills.cooking.practice,0);
 for(let i=0;i<25;i++)V.record(w,p,'A','research',10);
 const before=JSON.stringify(p.vocations);assert.equal(V.score(w,p,'A','research'),6);assert.equal(V.profile(p,'A').motivation,100);
 assert.equal(JSON.stringify(p.vocations),before);
});
