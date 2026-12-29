const {test}=require('node:test'),assert=require('node:assert/strict');
const S=require('../ui/society.js');
const fixture=()=>{
 const members=[{id:'C1',born:0,x:0,y:0,hunger:60,thirst:10,fatigue:10,health:100},
  {id:'C2',born:0,x:0,y:0,hunger:70,thirst:10,fatigue:10,health:100}];
 const w={tick:1000,life:{camp:{x:0,y:0}}};
 const p={members,community:{stock:{food:['A'],water:[]},accounts:{C1:{food:10,water:0,received:1},C2:{food:0,water:0,received:3}},log:[]}};
 p.social=S.restore(null,w.tick,members);return {w,p,a:members[0],b:members[1]};
};
test('last portion contested in-person, repeated attempts bounded, emergencies do not wait',()=>{
 const {w,p,a,b}=fixture();
 assert.equal(S.canWithdraw(w,p,a,'food'),false);
 assert.equal(S.canWithdraw(w,p,a,'food'),false);
 assert.equal(p.social.contests,1);
 assert.equal(S.canWithdraw(w,p,b,'food'),true);
 a.hunger=80;b.hunger=95;assert.equal(S.canWithdraw(w,p,a,'food'),true);
 a.hunger=60;b.x=200;assert.equal(S.canWithdraw(w,p,a,'food'),true);
});
test('actual fund ledger updates directed relations once; no migrated historical trust',()=>{
 const {w,p}=fixture();p.community.log=[{kind:'take',tick:900,actor:'C1',source:'C2',resource:'food'}];
 S.after(w,p);assert.equal(p.social.exchanges,0);
 w.tick++;p.community.log.unshift({kind:'take',tick:w.tick,actor:'C1',source:'C2',resource:'food'});
 S.after(w,p);S.after(w,p);assert.equal(p.social.exchanges,1);assert.equal(p.social.relations['C1.C2'].trust,8);
 p.social=S.restore(JSON.parse(JSON.stringify(p.social)),w.tick,p.members);
 S.after(w,p);assert.equal(p.social.exchanges,1);
 w.tick++;p.community.log.unshift({kind:'teach',tick:w.tick,actor:'C1',source:'C2',resource:'water'});
 S.after(w,p);assert.equal(p.social.relations['C1.C2'].trust,13);
});
test('actual local meeting after contest elects a majority rule that changes withdrawal priority',()=>{
 const {w,p,a,b}=fixture();assert.equal(S.canWithdraw(w,p,a,'food'),false);
 a.hunger=20;b.hunger=20;p.community.accounts.C2.food=12;
 w.tick=1020;S.after(w,p);assert.equal(p.social.agreements,1);assert.equal(p.social.rule.kind,'contribution');
 a.hunger=58;b.hunger=57;p.community.accounts.C1.food=0;
 assert.equal(S.canWithdraw(w,p,a,'food'),false);assert.equal(S.canWithdraw(w,p,b,'food'),true);
 assert.ok(S.priority(w,p,b,'food')>S.priority(w,p,b,'water'));
});
test('invalid/dead relation data discarded and bound maintained',()=>{
 const {w,p}=fixture();p.social.relations={'C1.C2':{trust:2000,help:5},'C2.C999':{trust:1},'__proto__.C1':{trust:1}};
 p.social=S.restore(p.social,w.tick,p.members);
 assert.equal(p.social.relations['C1.C2'].trust,100);assert.equal(Object.keys(p.social.relations).length,1);
 p.members.pop();S.after(w,p);assert.equal(Object.keys(p.social.relations).length,0);
});
