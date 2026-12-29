const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const repo=path.resolve(__dirname,'../ui/ecology.js'),ecology=require(fs.existsSync(repo)?repo:'./ecology.js');
function world(tick=0){
 const w={tick,objects:[{i:0,x:150,y:100,foodUid:1},{i:1,x:100,y:100,foodUid:2}],life:{spring:{x:20,y:140,supply:2,next:tick},grove:{x:310,y:140,supply:2,next:tick},foodSystem:{trees:[]}}};w.life.ecology=ecology.restore(null,tick);return w;
}
function tree(w,watered=w.tick){const t={id:1,x:310,y:150,planted:0,watered,ripe:false};w.life.foodSystem.trees=[t];return t}
test('season dates deterministic and source intervals physically vary without deleting stock',()=>{
 const w=world();assert.equal(ecology.season(0).id,'spring');assert.equal(ecology.season(1440).id,'summer');assert.equal(ecology.season(2880).id,'autumn');assert.equal(ecology.season(4320).id,'winter');assert.equal(ecology.season(5760).id,'spring');
 const a=ecology.interval(w,'spring');w.tick=1440;const b=ecology.interval(w,'spring');assert.ok(b>a);
 w.life.spring.next=w.tick+100;w.life.grove.next=w.tick+100;const before=JSON.stringify(w.objects);
 ecology.after(w);ecology.renew(w);assert.equal(w.life.spring.supply,2);assert.equal(w.life.grove.supply,2);assert.equal(JSON.stringify(w.objects),before);
 assert.deepEqual(w.life.ecology.log[0],{tick:1440,from:'spring',to:'summer'});
});
test('renewal adds one finite portion only if due, no physical gifts, compounding or instant catch-up',()=>{
 const w=world(4320),objects=JSON.stringify(w.objects);w.life.spring.supply=1;w.life.grove.supply=0;
 ecology.renew(w);assert.equal(w.life.spring.supply,2);assert.equal(w.life.grove.supply,1);
 assert.ok(w.life.spring.next<=w.tick+46);assert.ok(w.life.grove.next<=w.tick+68);assert.equal(w.life.ecology.stats.spring,1);
 ecology.renew(w);assert.equal(w.life.spring.supply,2);assert.equal(w.life.grove.supply,1);
 w.tick+=5000;ecology.renew(w);assert.equal(w.life.spring.supply,3);assert.equal(w.life.grove.supply,2);
 assert.equal(JSON.stringify(w.objects),objects);assert.equal(w.life.ecology.stats.spring,2);
});
test('watered soil grows differently by season and proximity, without watering no growth or fruit',()=>{
 const warm=world(0),cold=world(4320),a=tree(warm),b=tree(cold);
 assert.ok(ecology.conditions(warm,a).rate>ecology.conditions(cold,b).rate);
 const near={...a,x:20,y:150};assert.ok(ecology.conditions(warm,near).moisture>ecology.conditions(warm,a).moisture);
 for(let i=0;i<120;i++){warm.tick++;cold.tick++;ecology.growth(warm,a);ecology.growth(cold,b)}
 assert.ok(warm.life.ecology.growth[1].progress>cold.life.ecology.growth[1].progress);
 for(let n=0;n<250&&!ecology.growth(cold,b);n++)cold.tick++;
 assert.equal(ecology.growth(cold,b),true,'winter positive floor yields eventual ripe fruit');
 const d=world(1000),dry=tree(d,null);d.tick+=9999;assert.equal(ecology.growth(d,dry),false);assert.deepEqual(d.life.ecology.growth,{});
 assert.equal(d.objects.length,2);
});
test('duplicate calls cannot accelerate growth, saved partial cycle resumes exactly and harvested record prunes',()=>{
 const w=world(1400),t=tree(w);for(let i=0;i<60;i++){w.tick++;ecology.growth(w,t)}
 const progress=w.life.ecology.growth[1].progress;for(let i=0;i<20;i++)ecology.growth(w,t);assert.equal(w.life.ecology.growth[1].progress,progress);
 const raw=JSON.parse(JSON.stringify(w.life.ecology));const v=JSON.parse(JSON.stringify(w));
 v.life.ecology=ecology.restore(raw,v.tick);assert.equal(v.life.ecology.growth[1].progress,progress);
 for(let i=0;i<240;i++){w.tick++;v.tick++;const a=ecology.growth(w,t),b=ecology.growth(v,v.life.foodSystem.trees[0]);assert.equal(a,b)}
 assert.equal(w.life.ecology.stats.cycles,1);assert.equal(v.life.ecology.stats.cycles,1);
 t.watered=null;ecology.after(w);assert.deepEqual(w.life.ecology.growth,{});
});
test('old-world tree migration preserves elapsed watering progress; invalid imported growth does not accelerate',()=>{
 const w=world(1000),t=tree(w,700);assert.equal(ecology.growth(w,t),true);
 const v=world(1000),newTree=tree(v,990);v.life.ecology=ecology.restore({since:1000,growth:{1:{watered:1100,last:1100,progress:99999}}},1000);
 assert.equal(ecology.growth(v,newTree),false);assert.equal(v.life.ecology.growth[1].progress,10);
});
test('long pressure cycle keeps bounded reserves and no invented physical inventory',()=>{
 const w=world(),initial=JSON.stringify(w.objects);let taken=0;
 for(let i=0;i<1440*8;i++){w.tick++;ecology.renew(w);ecology.after(w);
  for(const k of ['spring','grove']){if(w.life[k].supply>1&&w.tick%20===0){w.life[k].supply--;taken++}assert.ok(w.life[k].supply>=1&&w.life[k].supply<=3)}
 }
 assert.ok(taken>100);assert.equal(w.life.ecology.stats.transitions,8);assert.equal(JSON.stringify(w.objects),initial);assert.ok(w.life.ecology.log.length<=24);
});
