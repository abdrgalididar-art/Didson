const test=require('node:test'),assert=require('node:assert/strict');
const api=require('../ui/provenance.js');
function world(objects=[],tick=10){
 const w={tick,x:20,y:20,peer:{x:20,y:20},objects,craftTools:[],life:{camp:{x:20,y:20},grove:{x:20,y:20},spring:{x:20,y:20},production:{stock:{3:1}},population:{civic:{buildings:[]},members:[]}}};
 w.life.provenance=api.restore(null,tick,objects);return w;
}
const item=(i,uid,x=20,y=20)=>({i,...(uid===undefined?{}:{uid}),x,y});
const get=(w,o)=>w.life.provenance.items[o.provenanceId];
test('legacy unknown, even raw markers; gift has explicit origin and stable ID without invented UID',()=>{
 const old={...item(3,17),workshopRaw:true},food=item(0);
 const w=world([old,food]);assert.equal(get(w,old).origin.kind,'unknown');assert.equal(get(w,food).uid,null);
 assert.match(api.lines(w,old)[0],/неизвестно/);
 w.tick++;const gift=item(0);w.objects.push(gift);assert.ok(api.gift(w,gift));
 assert.equal(get(w,gift).origin.kind,'gift');assert.equal(get(w,gift).uid,null);assert.equal(gift.uid,undefined);
 assert.equal(api.gift(w,gift),false);assert.equal(api.gift(w,old),false);
 gift.foodUid=32;api.sync(w);assert.equal(get(w,gift).foodUid,32);assert.equal(get(w,gift).origin.kind,'gift');
});
test('natural regenerative and finite origin need explicit accounting, sample is truthful without quantity',()=>{
 const w=world();const a=item(3,1);w.objects.push(a);
 assert.equal(api.natural(w,a,'A','spring','regenerative'),false);
 assert.equal(api.natural(w,a,'A','spring','regenerative',{before:2,after:0}),false);
 assert.ok(api.natural(w,a,'A','spring','regenerative',{before:2,after:1}));
 assert.deepEqual(get(w,a).origin,{kind:'natural',tick:10,source:'spring',mode:'regenerative',actor:'A',before:2,after:1});
 assert.match(api.lines(w,a)[0],/возобновляемый запас/);
 const b=item(25,2);w.objects.push(b);assert.ok(api.natural(w,b,'A','grove','sample'));assert.match(api.lines(w,b)[0],/природный образец/);
 const c=item(18,3);w.objects.push(c);assert.ok(api.natural(w,c,'A','deposit','finite',{before:1,after:0}));
 assert.match(api.lines(w,c)[0],/конечный запас/);
});
test('transfer retains UID and origin, only from real arrived object; duplicate event ignored',()=>{
 const w=world();const a=item(3,91,90,90);w.objects.push(a);api.gift(w,a);const pid=a.provenanceId;
 assert.equal(api.transfer(w,a,'A','workshop'),false);
 w.tick++;a.x=a.y=20;assert.ok(api.transfer(w,a,'A','workshop'));assert.equal(api.transfer(w,a,'A','workshop'),false);
 assert.equal(a.provenanceId,pid);assert.equal(a.uid,91);assert.equal(get(w,a).origin.kind,'gift');assert.equal(get(w,a).events.length,1);
 assert.equal(api.transfer(w,{...a},'A','camp'),false);
});
test('composite retains actual constituents; no virtual object creation or consumption',()=>{
 const a=item(3,1),b=item(25,2),c=item(30,3),w=world([a,b,c]);api.gift(w,a);
 const tool={ids:[1,2,3],creator:'A',tick:w.tick};assert.equal(api.assemble(w,tool),false);
 w.craftTools.push(tool);assert.ok(api.assemble(w,tool));assert.equal(api.assemble(w,tool),false);
 assert.equal(w.objects.length,3);assert.equal(get(w,a).state,'present');assert.match(api.productLines(w,tool)[0],/детали сохранены/);
 assert.match(api.productLines(w,tool)[1],/Подарок/);
});
test('building consumes actual matching materials once, but absence alone never implies consumption',()=>{
 const a=item(25,1),b=item(30,2),c=item(3,3),w=world([a,b,c]);
 const site={kind:'store',tick:w.tick};w.life.population.civic.buildings.push(site);
 assert.equal(api.build(w,site,[a,b],'A'),false);
 assert.equal(api.consume(w,a,'A','building'),true);assert.equal(api.consume(w,a,'A','building'),false);
 w.objects=w.objects.filter(o=>o!==a&&o!==b);
 assert.ok(api.build(w,site,[a,b],'A'));assert.equal(api.build(w,site,[a,b],'A'),false);
 assert.equal(get(w,a).state,'consumed');assert.equal(get(w,b).state,'consumed');
 assert.match(api.productLines(w,site)[0],/израсходованы/);
 w.objects=[];api.sync(w);assert.equal(get(w,c).state,'absent');assert.equal(get(w,c).events.length,0);
});
test('cooked product links removed physical food ingredients; never manufactures from unknown old cooking job',()=>{
 const a={...item(0),foodUid:1},b={...item(1),foodUid:2},c={...item(21),foodUid:3};const w=world([a,b,c]);api.gift(w,a);
 const output={...item(21),foodUid:4,foodPrepared:'pie'};w.objects.push(output);
 assert.equal(api.produce(w,output,[a,b,c],'A','pie'),false);
 for(const x of [a,b,c])assert.ok(api.consume(w,x,'A','material'));w.objects=[output];w.tick++;
 assert.ok(api.produce(w,output,[1,2,3],'A','pie'));
 assert.equal(get(w,output).origin.kind,'manufactured');assert.match(api.productLines(w,output)[0],/ингредиенты израсходованы/);
 assert.ok(api.lines(w,output).some(x=>x.includes('Подарок')));
 assert.equal(api.produce(w,output,[1,2,3],'A','pie'),false);
});
test('normalization preserves valid lineage and duplicate/forged identities become unknown',()=>{
 const a=item(3,9),w=world([a]);api.gift(w,a);
 const old=JSON.parse(JSON.stringify(w.life.provenance)),copy={...a},duplicate={...a},bad=item(18,10);
 old.items.p999={type:3,observed:10,state:'present',origin:{kind:'natural',mode:'finite',source:'deposit',actor:'A',tick:10},events:[]};
 const v=api.restore(old,11,[copy,duplicate,bad]);assert.equal(v.items[copy.provenanceId].origin.kind,'gift');
 assert.notEqual(copy.provenanceId,duplicate.provenanceId);assert.equal(v.items[duplicate.provenanceId].origin.kind,'unknown');
 assert.equal(v.items.p999.origin.kind,'unknown');
});
test('history bounded with hundreds of physical events and active identities retained',()=>{
 const w=world();for(let n=1;n<=400;n++){
  w.tick++;const o=item(3,n);w.objects=[o];api.gift(w,o);api.transfer(w,o,'A','camp');api.consume(w,o,'A','material');w.objects=[];api.sync(w);
 }
 assert.ok(Object.keys(w.life.provenance.items).length<=128);assert.ok(w.life.provenance.log.length<=96);
 const o=item(3,500);w.tick++;w.objects=[o];api.gift(w,o);api.sync(w);
 assert.equal(get(w,o).state,'present');assert.equal(get(w,o).origin.kind,'gift');
});
test('two-part functional technology is a real product and remains linked through serialization',()=>{
 const a=item(3,1),b=item(25,2),w=world([a,b]);api.gift(w,a);
 const tool={kind:'support',ids:[1,2],creator:'A',tick:w.tick,x:20,y:20};w.life.technology={tools:[tool]};
 assert.ok(api.assemble(w,tool));assert.match(api.productLines(w,tool)[0],/Опора/);
 const v=api.restore(JSON.parse(JSON.stringify(w.life.provenance)),w.tick,w.objects);w.life.provenance=v;
 assert.match(api.productLines(w,tool)[1],/Подарок/);assert.equal(w.objects.length,2);
 const conflict={kind:'carrier',ids:[1,2],creator:'A',tick:w.tick};w.life.technology.tools.push(conflict);assert.equal(api.assemble(w,conflict),false);
});
test('harvest requires actual tree and spent fruit state and links physical seed when known',()=>{
 const seed={...item(0),foodUid:51},w=world([seed]);api.gift(w,seed);assert.ok(api.consume(w,seed,'A','material'));w.objects=[];
 const tree={id:8,seed:51,x:20,y:20,mature:true,ripe:true,watered:0,harvests:0};
 w.life.foodSystem={trees:[tree]};w.tick=200;
 const apple={...item(0),foodUid:52,foodOrigin:'tree'};w.objects.push(apple);assert.equal(api.harvest(w,apple,'A',tree),false);
 tree.ripe=false;tree.watered=null;tree.harvests=1;
 assert.ok(api.harvest(w,apple,'A',tree));assert.match(api.lines(w,apple)[0],/дерево №8 · сбор №1 · семя p1/);
 const phantom={...item(0),foodUid:53};w.objects.push(phantom);assert.equal(api.harvest(w,phantom,'A',tree),false);
 w.life.provenance=api.restore(JSON.parse(JSON.stringify(w.life.provenance)),200,w.objects);
 assert.equal(api.harvest(w,phantom,'A',tree),false);
 assert.match(api.lines(w,apple)[0],/семя p1/);
});
test('cooked ingredient record cannot be used twice for different products',()=>{
 const a={...item(0),foodUid:1},b={...item(1),foodUid:2};const w=world([a,b]);for(const x of [a,b])api.consume(w,x,'A','material');w.objects=[];
 const o={...item(0),foodUid:3,foodPrepared:'stew'};w.objects.push(o);assert.ok(api.produce(w,o,[a,b],'A','stew'));
 w.tick++;const next={...item(0),foodUid:4,foodPrepared:'stew'};w.objects.push(next);assert.equal(api.produce(w,next,[a,b],'A','stew'),false);
});
test('two-part fastener is a real functional civil product with retained origin',()=>{
 const a=item(25,11),b=item(30,12),w=world([a,b]);api.gift(w,a);
 const tool={kind:'fastener',ids:[11,12],creator:'A',tick:w.tick,x:20,y:20};w.life.technology={tools:[tool]};
 assert.ok(api.assemble(w,tool));assert.match(api.productLines(w,tool)[0],/Крепление/);
 w.life.provenance=api.restore(JSON.parse(JSON.stringify(w.life.provenance)),w.tick,w.objects);
 assert.match(api.productLines(w,tool)[1],/Подарок/);assert.equal(w.objects.length,2);
});
