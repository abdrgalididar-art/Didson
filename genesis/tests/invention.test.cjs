'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {create}=require('../ui/invention.js');
const measures={3:{mass:5,hardness:8,temperature:18,material:'камень'},25:{mass:1,hardness:5,temperature:20,material:'дерево'},30:{mass:.3,hardness:2,temperature:20,material:'волокно'},28:{mass:1,hardness:7,temperature:22,material:'стекло'}};
function fixture(){
 const reserved=new Set(),contacts=[];
 const api=create({available:w=>w.objects,reserved:()=>reserved,measure:o=>{contacts.push(o.uid);return measures[o.i]},combine:items=>({stability:items[1].i===25?.9:.3})});
 const c={id:'C1',born:0,x:0,y:0,hunger:10,thirst:10,fatigue:10,observations:0,traits:{curiosity:1.2,caution:.8}};
 const w={tick:380,objects:[{uid:1,i:3,x:10,y:0},{uid:2,i:25,x:20,y:0},{uid:3,i:30,x:20,y:0},{uid:4,i:28,x:20,y:0}]};
 const p={members:[c],invention:api.restore(null,w.tick,[c])};
 const walk=(a,o)=>{const d=Math.hypot(a.x-o.x,a.y-o.y);if(d<=7)return true;a.x+=Math.min(3,d)*(o.x-a.x)/d;a.y+=Math.min(3,d)*(o.y-a.y)/d;return false};
 return {api,w,p,c,walk,reserved,contacts};
}
function ticks(f,n){for(let i=0;i<n;i++){f.w.tick++;f.api.action(f.w,f.p,f.c,f.walk);f.api.after(f.w,f.p)}}
test('a hypothesis does not read actual physical values before contact, and compares actual measurements after travel',()=>{
 const f=fixture();f.w.tick=379;
 assert.equal(f.api.action(f.w,f.p,f.c,f.walk),true);
 const j=f.p.invention.jobs.C1;assert.ok(j);assert.equal(j.mode,'compare');assert.deepEqual(f.contacts,[]);
 assert.equal(f.p.invention.completed,0);
 ticks(f,40);
 assert.ok(f.p.invention.completed>=1);const e=f.p.invention.archive[0];
 assert.equal(e.actual,e.values[1]>e.values[0]);assert.equal(e.correct,e.prediction===e.actual);
 assert.ok(f.contacts.length>=2);assert.equal(f.c.observations,1);assert.equal(f.w.objects.length,4);
});
test('reserved cargo and interrupted experiments yield without claims or object mutation',()=>{
 const f=fixture();f.w.tick=379;f.api.action(f.w,f.p,f.c,f.walk);
 const first=f.p.invention.jobs.C1.ids[0],before=JSON.stringify(f.w.objects);
 f.reserved.add(first);assert.equal(f.api.action(f.w,f.p,f.c,f.walk),false);
 assert.equal(f.p.invention.cancelled,1);assert.equal(f.p.invention.completed,0);assert.equal(JSON.stringify(f.w.objects),before);
});
test('needs or an existing supply job preempt research',()=>{
 const f=fixture();f.w.tick=379;f.c.hunger=70;
 assert.equal(f.api.action(f.w,f.p,f.c,f.walk),false);assert.equal(f.p.invention.jobs.C1,undefined);
 f.c.hunger=10;f.p.community={jobs:{C1:{kind:'food',phase:'bring'}}};
 assert.equal(f.api.action(f.w,f.p,f.c,f.walk),false);
});
test('measured prototype improves over an independently tested baseline and keeps failures, without consuming components',()=>{
 const f=fixture(),m=f.p.invention,b=m.books.C1;f.c.x=20;
 m.jobs.C1={mode:'prototype',started:f.w.tick,ids:[2,4,3],types:[25,28,30],prediction:.9};
 assert.equal(f.api.action(f.w,f.p,f.c,f.walk),true);assert.equal(m.archive[0].stability,.3);assert.equal(m.archive[0].correct,false);
 f.w.tick++;m.jobs.C1={mode:'prototype',started:f.w.tick,ids:[4,2,3],types:[28,25,30],prediction:.7};
 assert.equal(f.api.action(f.w,f.p,f.c,f.walk),true);assert.equal(m.archive[0].stability,.9);assert.equal(m.improved,1);assert.equal(b.bestStability,.9);
 assert.equal(f.w.objects.length,4);assert.equal(m.completed,2);assert.equal(m.incorrect,1);
});
test('save/reload preserves evidence and an in-flight test; invalid evidence and deceased jobs are dropped',()=>{
 const f=fixture();f.w.tick=379;f.api.action(f.w,f.p,f.c,f.walk);ticks(f,40);
 const m=f.p.invention,actual=m.archive[0];assert.ok(actual);
 m.archive.push({...actual,actual:!actual.actual});
 m.jobs.C1={mode:'compare',started:f.w.tick,ids:[1,2],types:[3,25],dimension:'mass',prediction:true,stage:1,first:measures[3]};
 const saved=f.api.restore(JSON.parse(JSON.stringify(m)),f.w.tick,[f.c]);
 assert.equal(saved.archive.length,m.archive.length-1);assert.equal(saved.jobs.C1.first.mass,5);assert.equal(saved.books.C1.trials.length,m.books.C1.trials.length);
 f.p.invention=saved;f.p.members=[];f.api.after(f.w,f.p);assert.equal(saved.jobs.C1,undefined);assert.equal(saved.books.C1,undefined);assert.ok(saved.archive.length);
});
test('independent autonomous runs collect bounded trials from the actual objects',()=>{
 const f=fixture();for(let i=0;i<20000;i++){f.c.fatigue=Math.min(10,f.c.fatigue);ticks(f,1)}
 assert.ok(f.p.invention.completed>=10);
 assert.ok(f.p.invention.correct>0&&f.p.invention.incorrect>0);
 assert.ok(f.p.invention.archive.length<=64&&f.p.invention.books.C1.trials.length<=32);
 assert.equal(f.w.objects.length,4);
});
