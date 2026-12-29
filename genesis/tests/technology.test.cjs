'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const t=require('../ui/technology.js');
const item=(id,material,mass,hardness,length=1,flexibility=0,tensile=1,temperature=20)=>{
 const physical={material,mass,hardness,length,flexibility,tensile,temperature};
 return {id,physical,estimate:physical};
};
const stone=item(1,'камень',5,8),board=item(2,'дерево',1,5,4),rope=item(3,'волокно',.3,2,1,3,20),sponge=item(4,'пена',.1,1),feather=item(5,'органика',.1,1),metal=item(6,'металл',3,8),glass=item(7,'стекло',1,7),paper=item(8,'бумага',.1,1);
const items=[stone,board,rope,sponge,feather,metal,glass,paper];
const measured=(kind,ids)=>t.trial({kind,ids,prediction:null},items,10);
test('existing-world materials support multiple successful civil affordance classes',()=>{
 for(const [kind,ids] of [['support',[1,2]],['cushion',[2,4]],['cushion',[2,5]],['insulate',[2,8]],['carrier',[2,3]]]){
    const result=measured(kind,ids);assert.ok(result.qualified,JSON.stringify(result));assert.ok(result.gain>0);assert.ok(result.measurement>result.baseline);
 }
});
test('structurally unsuitable components are rejected rather than manufactured',()=>{
 for(const [kind,ids] of [['support',[4,5]],['cushion',[6,7]],['insulate',[6,7]],['carrier',[1,5]]])
   assert.equal(measured(kind,ids).qualified,false,kind);
});
test('actual use remeasures component properties, rejects missing/nonsensical or overloaded context',()=>{
 const device=measured('carrier',[2,3]);assert.ok(device.qualified);
 const use=t.use(device,items,{load:1,need:17},20);assert.equal(use.qualified,true);assert.ok(use.benefit>0&&use.benefit<=8&&use.benefit<=use.context.need);
 assert.equal(t.use(device,items,{load:999,need:17},20).benefit,0);
 assert.equal(t.use(device,items,{load:1,need:0},20).benefit,0);
 assert.equal(t.use(device,items,{},20).qualified,false);
 assert.throws(()=>t.use(device,[board],{load:1,need:17},20),TypeError);
 const altered=[...items.filter(i=>i.id!==3),{...rope,physical:{...rope.physical,tensile:0}}];
 assert.equal(t.use(device,altered,{load:1,need:17},20).benefit,0);
});
test('thermal device has no benefit in neutral temperature or when no load is present',()=>{
 const device=measured('insulate',[2,8]);
 assert.ok(t.use(device,items,{load:1,need:20,temperature:-5},20).benefit>0);
 assert.equal(t.use(device,items,{load:1,need:20,temperature:20},20).benefit,0);
 assert.equal(t.use(device,items,{load:0,need:20,temperature:-5},20).benefit,0);
});
test('search uses observations only, is deterministic, capped, and avoids tested class-combinations',()=>{
 const unknown=items.map(o=>({id:o.id,estimate:null,get physical(){throw Error('oracle accessed')}}));
 const a=t.propose(unknown,[],.5,'support'),b=t.propose(unknown,[],.5,'support');
 assert.deepEqual(a,b);assert.equal(a.prediction,null);assert.ok(a.ids.length>=2);
 const c=t.propose(unknown,[a],.5,'support');
 assert.notEqual(t.signature(c.kind,c.ids),t.signature(a.kind,a.ids));
 const known=t.propose(items,[],.5,'carrier');assert.ok(t.trial(known,items,10).qualified);
 const tooMany=Array.from({length:10000},(_,i)=>({...stone,id:i+1}));
 const result=t.propose(tooMany,[],.5);assert.ok(result.ids.every(x=>x<=t.MAX_ITEMS));
});
test('2–3 component uniqueness and data validation are enforced',()=>{
 assert.throws(()=>measured('support',[1,1]),TypeError);assert.throws(()=>measured('support',[1]),TypeError);
 assert.throws(()=>measured('support',[1,9]),TypeError);assert.throws(()=>t.trial({kind:'unknown',ids:[1,2]},items,10),TypeError);
 assert.ok(measured('support',[1,2,6]).qualified);
 assert.throws(()=>t.material({...stone.physical,mass:-1}),TypeError);
});
test('bounded save restoration preserves measured evidence, rejects fabricated gain and benefit, and avoids duplicates',()=>{
 const device=measured('carrier',[2,3]),use=t.use(device,items,{load:1,need:20},20);
 const book=t.record(t.record([],device),use);
 assert.equal(t.restore(JSON.parse(JSON.stringify(book)),20).length,2);
 assert.equal(t.restore([use,{...use,benefit:8}],20).length,1);
 assert.equal(t.restore([{...device,gain:.99}],20).length,0);
 assert.equal(t.restore([device],9).length,0);
 assert.equal(t.restore([device,device],20).length,1);
 const history=Array.from({length:1000},(_,i)=>({...device,tick:i+1}));
 assert.ok(t.restore(history,2000).length<=t.MAX_HISTORY);
});

test('civil fastener admits different connector materials and rejects unsuitable pairs',()=>{
 const ropeBoard=measured('fastener',[2,3]);assert.ok(ropeBoard.qualified);
 const resin=item(9,'смола',.2,3,1,0,20),alternate=t.trial({kind:'fastener',ids:[1,9]},[...items,resin],10);
 assert.equal(alternate.qualified,true);
 assert.equal(measured('fastener',[1,2]).qualified,false);
 assert.equal(measured('fastener',[4,5]).qualified,false);
});
test('civil fastener requires distinct real target parts, remeasures combined load, rejects overlap and overload',()=>{
 const device=measured('fastener',[2,3]);
 const u=t.use(device,items,{load:999,need:20,targetIds:[4,5]},20);
 assert.ok(u.qualified&&u.benefit>0);assert.equal(u.context.load,.2);assert.deepEqual(u.context.targetIds,[4,5]);
 assert.equal(t.use(device,items,{load:1,need:20,targetIds:[2,5]},20).benefit,0);
 assert.equal(t.use(device,items,{load:1,need:20,targetIds:[4,99]},20).qualified,false);
 assert.equal(t.use(device,items,{need:20,targetIds:[4,4]},20).qualified,false);
 assert.equal(t.use(device,items,{need:20,targetIds:[1,6]},20).qualified,false);
 assert.equal(t.use(device,items,{need:0,targetIds:[4,5]},20).benefit,0);
 const saved=t.restore([u],20);assert.deepEqual(saved[0].context.targetIds,[4,5]);
 assert.equal(t.restore([{...u,context:{...u.context,targetIds:[2,5]}}],20).length,0);
});
