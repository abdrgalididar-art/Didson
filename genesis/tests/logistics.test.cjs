'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const L=fs.existsSync(__dirname+'/logistics.js')?require('./logistics.js'):require('../ui/logistics.js');
const actor=(x=10,y=10)=>({x,y,hunger:10,thirst:10,fatigue:10});
const object=(uid,x,y,i=3,mass=2)=>({uid,x,y,i,mass});
const station=(id,x,y,capacity=3,kind='outpost')=>({id,x,y,capacity,kind,active:true});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function fixture(){
 const cargo=object(9,42,10),other=object(10,42,20),objects=[cargo,other],stations=[station('camp',10,10,4,'camp'),station('O1',200,10,3)];
 const state=L.restore(null,0,objects,['A','B'],stations),a=actor();
 const ctx={tick:0,actorId:'A',actor:a,cargo,objects,stations,destinationId:'O1'};
 return {state,a,cargo,other,objects,stations,ctx};
}
function drive(f,start=1,end=300,{expectComplete=true}={}){
 let completed=false,last;
 for(let tick=start;tick<=end;tick++){
   const aBefore={...f.a},cargoBefore={...f.cargo};
   last=L.advance(f.state,{...f.ctx,tick});
   assert.ok(distance(aBefore,f.a)<=L.SPEED+1e-7,'actor teleport');
   assert.ok(distance(cargoBefore,f.cargo)<=L.SPEED+1e-7,'cargo teleport');
   if(last.status==='complete'){completed=true;break}
 }
 if(expectComplete)assert.ok(completed,JSON.stringify(last));
 return last;
}
test('physical route binds actual UID, walks to cargo then same-delta carries, counts only on station arrival',()=>{
 const f=fixture();assert.equal(L.begin(f.state,f.ctx).status,'started');
 assert.ok(L.reserved(f.state).has(9));assert.equal(f.state.delivered,0);
 assert.equal(L.advance(f.state,{...f.ctx,tick:0}).status,'waiting');
 const picked=L.advance(f.state,{...f.ctx,tick:1});assert.equal(picked.status,'pickup');assert.equal(f.cargo.x,42);
 const before={...f.cargo};assert.equal(L.advance(f.state,{...f.ctx,tick:1}).status,'waiting');assert.deepEqual(f.cargo,before);
 const result=drive(f,2,300);
 assert.equal(result.event.uid,9);assert.equal(result.event.station,'O1');assert.ok(result.event.distance>140&&result.event.effort>0&&result.event.duration>40);
 assert.ok(distance(f.cargo,f.stations[1])<=L.STORE_REACH);assert.equal(f.state.delivered,1);
 assert.deepEqual(L.storedIds(f.state,'O1'),[9]);assert.equal(f.objects.length,2);assert.ok(f.objects.includes(f.cargo));assert.ok(f.a.fatigue>10);
 assert.equal(L.reserved(f.state).size,0);assert.equal(L.advance(f.state,{...f.ctx,tick:301}).status,'idle');
});
test('plan rejects reserved and stored objects, reserves finite destination capacity and prevents double jobs',()=>{
 const f=fixture();f.stations[1].capacity=1;
 const p=L.plan(f.state,{...f.ctx,stationId:'O1',blocked:new Set([9])});assert.equal(p.uid,10);
 assert.equal(L.begin(f.state,f.ctx).status,'started');
 assert.equal(L.begin(f.state,{...f.ctx,actorId:'B',actor:actor(),cargo:f.other}).status,'blocked');
 assert.equal(L.begin(f.state,{...f.ctx,actorId:'B',actor:actor(),destinationId:'camp'}).status,'blocked');
 assert.equal(L.plan(f.state,{...f.ctx,actorId:'B',actor:actor(),stationId:'O1'}),null);
});
test('needs suspend real load; a separated carrier must rejoin same physical cargo, no teleport on resumption',()=>{
 const f=fixture();L.begin(f.state,f.ctx);
 for(let tick=1;tick<=25;tick++)L.advance(f.state,{...f.ctx,tick});
 const cargoBefore={...f.cargo};
 f.a.hunger=70;f.a.x=12;f.a.y=30;
 assert.equal(L.advance(f.state,{...f.ctx,tick:26}).status,'needs');assert.deepEqual(f.cargo,cargoBefore);
 f.a.hunger=10;
 assert.equal(L.advance(f.state,{...f.ctx,tick:27}).status,'pickup');assert.deepEqual(f.cargo,cargoBefore);
 const result=drive(f,28,300);assert.equal(result.event.uid,9);assert.equal(f.state.delivered,1);
});
test('cancelled or deactivated outpost releases reservation but cannot teleport or erase existing cargo',()=>{
 const f=fixture();L.begin(f.state,f.ctx);
 drive(f,1,30,{expectComplete:false});const before={...f.cargo};
 f.stations[1].condition=.2;
 assert.equal(L.advance(f.state,{...f.ctx,tick:31}).status,'cancelled');
 assert.deepEqual(f.cargo,before);assert.equal(f.state.delivered,0);assert.equal(f.state.cancelled,1);assert.equal(L.reserved(f.state).size,0);assert.equal(f.objects.length,2);
});
test('stored UID is a reference, not duplicate inventory; physical retrieval requires explicit source and releases at contact',()=>{
 const f=fixture();L.begin(f.state,f.ctx);drive(f);
 const sourceBefore=f.state.stores.O1.slice();
 const b=actor(40,20),base={...f.ctx,tick:400,actorId:'B',actor:b,destinationId:'camp'};
 assert.equal(L.begin(f.state,base).status,'blocked');
 assert.equal(L.begin(f.state,{...base,sourceId:'O1'}).status,'started');
 assert.deepEqual(f.state.stores.O1,sourceBefore);
 let completed=false;
 for(let tick=401;tick<850;tick++){
   const r=L.advance(f.state,{...base,tick});
   if(r.status==='complete'){completed=true;break}
 }
 assert.ok(completed);assert.deepEqual(L.storedIds(f.state,'O1'),[]);assert.deepEqual(L.storedIds(f.state,'camp'),[9]);
 assert.equal(f.objects.length,2);assert.equal(f.state.delivered,2);
 assert.ok(L.releaseStored(f.state,9));assert.equal(f.objects.length,2);assert.deepEqual(L.storedIds(f.state,'camp'),[]);
});
test('save/reload reconstructs route from actual cargo, clamps forged movement, and rejects missing/duplicate physical UID',()=>{
 const f=fixture();L.begin(f.state,f.ctx);drive(f,1,30,{expectComplete:false});
 const previous={...f.cargo},old=JSON.parse(JSON.stringify(f.state));old.jobs.A.carried=999999;old.jobs.A.walked=999999;
 f.state=L.restore(old,30,f.objects,['A','B'],f.stations);
 assert.equal(f.state.jobs.A.phase,'pickup');assert.ok(f.state.jobs.A.carried<=30*L.SPEED);assert.deepEqual(f.cargo,previous);
 drive(f,31,300);assert.equal(f.state.delivered,1);
 const bad=L.restore(old,30,[...f.objects,object(9,100,100)],['A'],f.stations);assert.equal(Object.keys(bad.jobs).length,0);
});
test('maintenance reconciles moved objects, capacity, actor death, and bounded routes/logs',()=>{
 const f=fixture();L.begin(f.state,f.ctx);drive(f);
 f.cargo.x=100;L.maintain(f.state,400,f.objects,['A','B'],f.stations);assert.deepEqual(L.storedIds(f.state,'O1'),[]);assert.equal(f.state.released,1);
 assert.equal(L.begin(f.state,{...f.ctx,tick:401,destinationId:'camp'}).status,'started');
 L.maintain(f.state,410,f.objects,['B'],f.stations);assert.equal(Object.keys(f.state.jobs).length,0);assert.equal(f.state.cancelled,1);
 const path=L.route({x:0,y:0},{x:360,y:280});assert.ok(path.length<=L.MAX_WAYPOINTS);assert.deepEqual(path.at(-1),{x:360,y:280});assert.ok(f.state.log.length<=L.MAX_LOG);
});
