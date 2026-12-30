'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const local=fs.existsSync(__dirname+'/chains.js');
const C=local?require('./chains.js'):require('../ui/chains.js');
const T=local?require('../genesis17-materials/technology-reference.js'):require('../ui/technology.js');
const api=C.create(T);
const actor=(x=30,y=30)=>({x,y,hunger:10,thirst:10,fatigue:10});
const obj=(i,uid,x=30,y=30)=>({i,uid,x,y,provenanceId:'p'+uid});
const hearth={kind:'hearth',x:30,y:30};
const stone=obj(3,1),wood=obj(25,2);
const stoneP={material:'камень',mass:5,hardness:8,length:1,flexibility:0,tensile:1,temperature:20};
const woodP={material:'дерево',mass:1,hardness:5,length:4,flexibility:0,tensile:1,temperature:20};
const equipment={device:{kind:'support',ids:[1,2],x:30,y:30,condition:1},items:[{id:1,i:3,x:30,y:30,physical:stoneP},{id:2,i:25,x:30,y:30,physical:woodP}]};
const foodAllocator=o=>{if(!o.foodUid)o.foodUid=900+o.uid};
function breadFixture(){
 const flour=obj(41,11),water=obj(46,12),objects=[flour,water],a=actor(),state=C.restore(null,0);
 const ctx={tick:0,actorId:'A',actor:a,kind:'bread',inputs:[flour,water],objects,hearth,assignFoodUid:foodAllocator};
 return {state,ctx,objects,flour,water,a};
}
function workFixture(){
 const p44=obj(44,21),p45=obj(45,22),objects=[stone,wood,p44,p45],a=actor(),state=C.restore(null,0);
 const products={21:{uid:21,outputType:44,tick:0},22:{uid:22,outputType:45,tick:0}};
 const ctx={tick:0,actorId:'A',actor:a,kind:'fixture',inputs:[p44,p45],objects,equipment,products};
 return {state,ctx,objects,p44,p45,a,products};
}
function run(s,c,steps){let result;for(let t=1;t<=steps;t++)result=api.advance(s,{...c,tick:c.tick+t*8});return result}
test('draw actual spring water only on contact and actual new UID; finite depletion, failed spawn rollback',()=>{
 const s=C.restore(null,0),source={x:30,y:30,supply:3},a=actor(),list=[];let serial=20;
 const spawn=(i,x,y)=>{const o=obj(i,serial++,x,y);list.push(o);return o};
 const base={tick:0,actorId:'A',actor:a,source,sourceKind:'spring',spawn,objects:list};
 assert.equal(C.drawWater(s,{...base,actor:actor(200)}).status,'blocked');assert.equal(source.supply,3);
 assert.equal(C.drawWater(s,{...base,spawn:()=>null}).status,'no-space');assert.equal(source.supply,3);
 assert.equal(C.drawWater(s,{...base,spawn:()=>{list.push(obj(46,99),obj(46,100));return list[0]}}).status,'no-space');assert.equal(list.length,0);assert.equal(source.supply,3);
 const first=C.drawWater(s,base);assert.equal(first.status,'complete');assert.equal(first.output.i,46);assert.equal(source.supply,2);assert.equal(list.length,1);
 assert.equal(C.drawWater(s,base).status,'waiting');
 assert.equal(C.drawWater(s,{...base,tick:8}).status,'complete');assert.equal(source.supply,1);assert.equal(s.drawn,2);
 assert.equal(C.drawWater(s,{...base,tick:16}).status,'blocked');assert.equal(list.length,2);
});
test('bread requires distinct flour and actual water at hearth; no instant baking or duplicate consumption',()=>{
 const f=breadFixture(),{state:s,ctx:c,objects,flour,water,a}=f;
 assert.equal(api.begin(s,{...c,inputs:[flour,flour]}).status,'blocked');
 assert.equal(api.begin(s,{...c,hearth:{...hearth,x:200}}).status,'equipment');
 assert.equal(api.begin(s,{...c,blocked:new Set([water.uid])}).status,'blocked');
 assert.equal(api.begin(s,c).status,'started');assert.deepEqual([...C.reserved(s)].sort(),[11,12]);
 assert.equal(api.advance(s,{...c,tick:7}).status,'waiting');assert.equal(s.baked,0);
 assert.equal(run(s,c,4).status,'working');assert.equal(flour.i,41);assert.equal(objects.length,2);assert.equal(a.fatigue,18);
 const out=api.advance(s,{...c,tick:40});assert.equal(out.status,'complete');
 assert.equal(flour.i,21);assert.equal(flour.foodUid,911);assert.equal(flour.provenanceId,'p11');assert.equal(out.output,flour);assert.equal(out.consumed,water);
 assert.equal(objects.length,1);assert.ok(!objects.includes(water));assert.equal(s.baked,1);assert.equal(a.fatigue,20);
 assert.equal(out.event.flourUid,11);assert.equal(out.event.waterUid,12);assert.equal(out.event.foodUid,911);assert.deepEqual(out.event.inputRefs.map(x=>[x.uid,x.i,x.provenanceId]),[[11,41,'p11'],[12,46,'p12']]);
 assert.equal(api.advance(s,{...c,tick:48}).status,'idle');assert.equal(s.baked,1);
});
test('bread rollback on rejected food assignment preserves exact raw inputs; needs or missing water interrupts without output',()=>{
 const {state:s,ctx:c,flour,water,objects,a}=breadFixture();api.begin(s,c);run(s,c,4);
 a.hunger=80;assert.equal(api.advance(s,{...c,tick:40}).status,'needs');a.hunger=10;
 assert.equal(api.advance(s,{...c,tick:40,assignFoodUid:()=>{}}).status,'blocked');assert.equal(flour.i,41);assert.ok(objects.includes(water));assert.equal(s.baked,0);
 objects.splice(objects.indexOf(water),1);
 assert.equal(api.advance(s,{...c,tick:48}).status,'cancelled');assert.equal(flour.i,41);assert.equal(s.baked,0);assert.equal(C.reserved(s).size,0);
});
test('fixture requires independently proven 44+45, qualified separate support, actual contact and six timed steps',()=>{
 const {state:s,ctx:c,objects,p44,p45}=workFixture();
 assert.equal(api.begin(s,{...c,products:{}}).status,'knowledge');
 assert.equal(api.begin(s,{...c,equipment:null}).status,'equipment');
 assert.equal(api.begin(s,{...c,equipment:{...equipment,device:{...equipment.device,ids:[21,2]}}}).status,'equipment');
 assert.equal(api.begin(s,c).status,'started');
 assert.equal(run(s,c,5).status,'working');assert.equal(s.built,0);
 const result=api.advance(s,{...c,tick:48});assert.equal(result.status,'complete');assert.equal(s.built,1);
 assert.equal(objects.length,4);assert.ok(objects.includes(p44)&&objects.includes(p45));assert.equal(p44.i,44);assert.equal(p45.i,45);assert.deepEqual(result.fixture.ids,[21,22]);assert.deepEqual([...C.reserved(s)].sort(),[21,22]);
 assert.equal(api.begin(s,{...c,tick:56}).status,'blocked');
});
test('fixture efficiency requires actual persisted successful transform and contact; applies once and wears',()=>{
 const {state:s,ctx:c,a,objects}=workFixture();api.begin(s,c);run(s,c,6);
 const output=obj(42,30);objects.push(output);
 const event={event:'transform',actor:'A',tick:64,uid:30,inputType:25,outputType:42};
 const base={tick:64,actorId:'A',actor:a,output,event,events:[event],objects,cost:2};
 assert.equal(C.useFixture(s,{...base,events:[]}).benefit,0);
 assert.equal(C.useFixture(s,{...base,event:{...event,outputType:44}}).benefit,0);
 assert.equal(C.useFixture(s,{...base,actor:actor(200)}).benefit,0);
 const before=a.fatigue,result=C.useFixture(s,base);assert.equal(result.status,'complete');assert.ok(result.benefit>0&&result.benefit<=2);assert.equal(a.fatigue,before-result.benefit);assert.equal(s.used,1);assert.ok(s.fixtures[0].condition<1);
 const once=a.fatigue;assert.equal(C.useFixture(s,base).status,'duplicate');assert.equal(a.fatigue,once);assert.equal(s.used,1);
});
test('restore retains actual in-flight jobs, fixture parts, food identity and prevents duplicate use; dead/expired job releases raw parts',()=>{
 const f=workFixture();api.begin(f.state,f.ctx);run(f.state,f.ctx,3);
 let restored=C.restore(JSON.parse(JSON.stringify(f.state)),24,f.objects,['A']);
 assert.equal(restored.jobs.A.work,3);for(let t=32;t<=48;t+=8)api.advance(restored,{...f.ctx,tick:t});
 assert.equal(restored.fixtures.length,1);assert.equal(restored.built,1);
 const output=obj(44,30);f.objects.push(output);const e={event:'complete',actor:'A',tick:64,uid:30,inputType:42,outputType:44};
 const use={tick:64,actorId:'A',actor:f.a,output,event:e,events:[e],objects:f.objects,cost:2};assert.ok(C.useFixture(restored,use).benefit>0);
 let after=C.restore(JSON.parse(JSON.stringify(restored)),64,f.objects,['A']);assert.equal(after.fixtures[0].uses,1);assert.equal(C.useFixture(after,use).status,'duplicate');
 after.fixtures[0].condition=.5;
 const repair=C.repairFixture(after,{tick:100,actorId:'A',actor:f.a,fixtureId:after.fixtures[0].id,objects:f.objects});assert.equal(repair.status,'complete');
 f.objects.splice(f.objects.indexOf(f.p44),1);api.maintain(after,101,['A'],f.objects);assert.equal(after.fixtures.length,0);assert.equal(after.retired,1);
 const b=breadFixture();api.begin(b.state,b.ctx);api.maintain(b.state,10,['B'],b.objects);assert.equal(C.reserved(b.state).size,0);assert.equal(b.objects.length,2);
});
test('successful bread ledger retains consumed UID references on save without duplicating food identity',()=>{
 const b=breadFixture();api.begin(b.state,b.ctx);run(b.state,b.ctx,5);
 const saved=C.restore(JSON.parse(JSON.stringify(b.state)),40,b.objects,['A']);
 assert.equal(saved.baked,1);assert.equal(saved.events[0].flourUid,11);assert.equal(saved.events[0].waterUid,12);assert.equal(saved.events[0].foodUid,911);assert.deepEqual(saved.events[0].inputRefs.map(x=>x.provenanceId),['p11','p12']);
 assert.equal(b.objects.length,1);assert.equal(Object.keys(saved.jobs).length,0);
});
