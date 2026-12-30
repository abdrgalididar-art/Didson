const {test}=require('node:test'),assert=require('node:assert/strict');
const O=require('../ui/origin.js');
const world=()=>({tick:0,x:100,y:100,trust:0,peer:{x:105,y:100,trust:0},life:{origin:O.start(0),population:{members:[],social:{log:[],relations:{}}}}});
function advance(w,n){for(let i=0;i<n;i++){w.tick++;O.after(w)}}
test('solo phase ignores existing placeholder peer and restores only valid solo observations',()=>{
 const w=world();advance(w,100);assert.equal(w.life.origin.stats.encounters,0);assert.equal(w.life.origin.groups.length,0);
 w.life.origin.solo={contacts:4,distinct:[3,3,8],last:{tick:100,type:8,kind:'touch'}};
 const old=JSON.parse(JSON.stringify(w.life.origin));old.groups=[{id:'G1',members:['A','B'],formed:0,last:100}];old.stats.formed=1;
 const r=O.restore(old,w.tick);assert.equal(r.joined,null);assert.deepEqual(r.solo.distinct,[3,8]);assert.equal(r.stats.formed,0);assert.equal(r.groups.length,0);
 assert.equal(O.restore(null,100),null);
});
test('actual repeated proximity requires evidence before a group forms',()=>{
 const w=world();assert.equal(O.join(w),true);advance(w,12);
 assert.equal(w.life.origin.stats.encounters,1);assert.equal(w.life.origin.groups.length,0);
 w.peer.x=200;advance(w,5);w.peer.x=105;advance(w,12);
 assert.equal(w.life.origin.stats.encounters,2);assert.equal(w.life.origin.groups.length,0,'mere proximity is not friendship');
 w.tick++;w.aid={history:[{tick:w.tick,result:'served',before:80,after:15}]};O.after(w);
 assert.equal(w.life.origin.groups.length,1);assert.deepEqual(w.life.origin.groups[0].members,['A','B']);
 assert.equal(w.life.origin.stats.help,1);O.after(w);assert.equal(w.life.origin.stats.help,1);
});
test('persistent groups can dissolve from physical separation, not a scripted timer alone',()=>{
 const w=world();O.join(w);w.trust=w.peer.trust=20;advance(w,60);
 assert.equal(w.life.origin.groups.length,1);
 advance(w,600);assert.equal(w.life.origin.groups.length,1);
 w.peer.x=250;advance(w,480);assert.equal(w.life.origin.groups.length,1);
 advance(w,1);assert.equal(w.life.origin.groups.length,0);assert.equal(w.life.origin.stats.dissolved,1);
});
test('descendant groups can form only after actual local contact and trade, and dead members are removed',()=>{
 const w=world();O.join(w);w.peer.x=300;
 const p=w.life.population;p.members=[{id:'C1',x:20,y:20,health:100},{id:'C2',x:25,y:20,health:100}];advance(w,60);
 assert.equal(w.life.origin.groups.length,0);
 w.tick++;p.exchange={log:[{kind:'trade',tick:w.tick,actor:'C1',peer:'C2'}]};O.after(w);
 assert.equal(w.life.origin.stats.exchange,1);assert.deepEqual(w.life.origin.groups[0].members,['C1','C2']);
 p.members.pop();advance(w,1);assert.equal(w.life.origin.groups.length,0);
});
test('restore preserves mode/valid groups and has bounded, non-replayed evidence',()=>{
 const w=world();O.join(w);w.trust=w.peer.trust=20;advance(w,60);const raw=JSON.parse(JSON.stringify(w.life.origin));
 w.life.origin=O.restore(raw,w.tick);assert.deepEqual(w.life.origin.groups,raw.groups);
 assert.equal(O.after(w),false);assert.equal(w.life.origin.stats.formed,1);
 assert.ok(Object.keys(w.life.origin.pairs).length<=28);const snapshot=JSON.stringify(w.life.origin);O.status(w);assert.equal(JSON.stringify(w.life.origin),snapshot);
});
