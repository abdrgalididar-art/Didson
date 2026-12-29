const {test}=require('node:test'),assert=require('node:assert/strict');
const E=require('../ui/workshopevolution.js'),T=require('../ui/technology.js');
const material=(hardness=8)=>({mass:1,hardness,length:3,flexibility:0,tensile:1,material:'дерево',temperature:20});
const item=(id,i,physical=material())=>({id,uid:id,i,x:100,y:100,physical});
function fixture(){
 const s=E.restore(null,0,[],['A','B']),actor={x:100,y:100,hunger:0,thirst:0,fatigue:0};
 const a=item(1,25),b=item(2,3),input=item(3,42),device={kind:'support',ids:[1,2],x:100,y:100,condition:1};
 const equipment={device,items:[a,b]},ctx={tick:0,actorId:'A',actor,input,kind:'wood',equipment,transform:(o,i)=>{o.i=i;return true}};
 return {s,actor,a,b,input,device,equipment,ctx,api:E.create(T)};
}
function run(f,steps){let r;for(let i=1;i<=steps;i++)r=f.api.advance(f.s,{...f.ctx,tick:f.ctx.tick+i*E.STEP});return r}
test('actual qualified tool transforms exact input UID after timed work and pays wear',()=>{
 const f=fixture();assert.equal(f.api.begin(f.s,f.ctx).status,'started');
 assert.deepEqual([...E.reserved(f.s)],[3]);assert.deepEqual([...E.equipmentReserved(f.s)].sort(),[1,2]);
 assert.equal(f.api.advance(f.s,f.ctx).status,'waiting');
 assert.equal(f.device.condition,1);assert.equal(f.actor.fatigue,0);
 assert.equal(run(f,3).status,'working');assert.equal(f.input.i,42);
 const r=f.api.advance(f.s,{...f.ctx,tick:4*E.STEP});assert.equal(r.status,'complete');
 assert.equal(f.input.i,44);assert.equal(f.input.uid,3);assert.equal(f.input.x,100);
 assert.equal(f.s.completed,1);assert.ok(f.device.condition<1&&f.actor.fatigue===8);
 assert.equal(f.s.products[3].outputType,44);assert.ok(r.quality>=E.recipes.wood.quality);
});
test('second generation needs a proven workshop output in actual qualified equipment',()=>{
 const f=fixture();f.api.begin(f.s,f.ctx);assert.equal(run(f,4).status,'complete');
 const advanced=item(4,43),wood=item(3,44,E.properties[44]),other=item(5,25,material(5));
 const device={kind:'support',ids:[3,5],x:100,y:100,condition:1},equipment={device,items:[wood,other]};
 const ctx={...f.ctx,tick:120,input:advanced,kind:'panel',equipment};
 const fake=E.restore(null,120,[],['A','B']);assert.equal(f.api.begin(fake,ctx).status,'knowledge');
 assert.equal(f.api.begin(f.s,ctx).status,'started');
 f.ctx=ctx;assert.equal(run(f,6).status,'complete');assert.equal(advanced.i,45);
 assert.equal(f.s.products[4].upstream,3);assert.equal(f.s.counts.wood,1);assert.equal(f.s.counts.panel,1);
 const old=T.trial({kind:'support',ids:[3,5]},[item(3,42,{...E.properties[44],hardness:5,length:3}),other],0);
 const improved=T.trial({kind:'support',ids:[3,5]},[wood,other],0);
 assert.ok(improved.measurement>old.measurement,'next-generation properties influence actual civil qualification');
});
test('poor qualified equipment can fail after actual work; no fake output',()=>{
 const f=fixture();f.a.physical=material(4);f.b.physical=material(4);f.device.condition=.55;
 assert.equal(f.api.begin(f.s,f.ctx).status,'started');
 const r=run(f,4);assert.equal(r.status,'failed');assert.equal(f.input.i,42);
 assert.equal(f.s.completed,0);assert.equal(f.s.failed,1);assert.equal(f.actor.fatigue,8);assert.ok(f.device.condition<.55);
});
test('no remote work, urgent work, duplicate reservation or phantom transform',()=>{
 const f=fixture();assert.equal(f.api.begin(f.s,f.ctx).status,'started');
 const b={...f.ctx,actorId:'B',input:item(9,42)};assert.equal(f.api.begin(f.s,b).status,'equipment');
 f.actor.x=200;assert.equal(f.api.advance(f.s,{...f.ctx,tick:12}).status,'contact');
 f.actor.x=100;f.actor.hunger=90;assert.equal(f.api.advance(f.s,{...f.ctx,tick:12}).status,'needs');
 f.actor.hunger=0;run(f,3);
 const r=f.api.advance(f.s,{...f.ctx,tick:48,transform:()=>true});assert.equal(r.status,'blocked');
 assert.equal(f.input.i,42);assert.equal(f.s.completed,0);
});
test('restore keeps actual valid jobs and outputs, death/expiry cancels, forged products discarded',()=>{
 const f=fixture();f.api.begin(f.s,f.ctx);f.api.advance(f.s,{...f.ctx,tick:12});
 const restored=E.restore(JSON.parse(JSON.stringify(f.s)),12,[f.a,f.b,f.input],['A','B']);
 assert.equal(restored.jobs.A.work,1);assert.equal(restored.jobs.A.last,12);
 f.api.maintain(restored,20,['B'],[f.a,f.b,f.input]);assert.equal(restored.jobs.A,undefined);assert.equal(restored.cancelled,1);
 const bogus={products:{3:{uid:3,actor:'A',tick:0,kind:'wood',inputType:42,outputType:44,quality:.9,equipmentIds:[1,2]}}};
 assert.equal(Object.keys(E.restore(bogus,20,[f.a,f.b,f.input],['A']).products).length,0);
});
