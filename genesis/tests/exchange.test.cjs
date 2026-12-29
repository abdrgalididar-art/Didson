const test=require('node:test'),assert=require('node:assert/strict');
const api=require('../ui/exchange.js');
const c=(id,x=20,y=20,needs={})=>({id,born:0,x,y,hunger:0,thirst:0,fatigue:0,health:100,food:0,water:0,...needs});
const make=(members,tick=432)=>{
 const w={tick,life:{grove:{x:20,y:20,supply:3},spring:{x:160,y:20,supply:3},camp:{x:90,y:90}}};
 const p={members,community:{stock:{food:[],water:[]},jobs:{}}};p.exchange=api.restore(null,tick,members);w.life.population=p;return {w,p};
};
function walk(a,b){const d=Math.hypot(a.x-b.x,a.y-b.y);if(d<=3.2){a.x=b.x;a.y=b.y;return true}a.x+=(b.x-a.x)*3.2/d;a.y+=(b.y-a.y)*3.2/d;return false}
function stored(id,owner,kind,x=90,y=90){return {id,owner,kind,x,y,state:'stored',acquired:400,gatherer:owner,before:3,after:2}}
test('real source pickup consumes exactly one surplus portion, carries same UID at walking speed and stores physically',()=>{
 const a=c('C1'),{w,p}=make([a]);p.community.stock.food.push('C1');p.community.stock.water.push('C1');
 assert.ok(api.action(w,p,a,walk));assert.equal(w.life.grove.supply,2);assert.equal(p.exchange.tokens.length,1);
 const t=p.exchange.tokens[0],id=t.id;assert.equal(t.kind,'food');assert.equal(t.state,'carried');
 assert.deepEqual([t.before,t.after],[3,2]);assert.equal(p.exchange.gathered,1);
 for(let i=0;i<100&&t.state!=='stored';i++){w.tick++;const old={...t};api.action(w,p,a,walk);assert.ok(Math.hypot(t.x-old.x,t.y-old.y)<=7.01)}
 assert.equal(t.state,'stored');assert.equal(t.id,id);assert.ok(Math.hypot(t.x-90,t.y-90)<=7);
 assert.equal(p.community.stock.food.length,1);assert.match(api.tokenLines(t)[0],/UID E1/);
});
test('scarce source, preexisting work and urgent survival do not start gathering',()=>{
 const a=c('C1'),{w,p}=make([a]);w.life.grove.supply=1;w.life.spring.supply=1;
 assert.equal(api.action(w,p,a,walk),false);assert.equal(p.exchange.tokens.length,0);
 w.life.grove.supply=3;p.community.jobs.C1={kind:'food',phase:'get'};
 assert.equal(api.action(w,p,a,walk),false);delete p.community.jobs.C1;
 a.hunger=92;assert.equal(api.action(w,p,a,walk),false);assert.equal(w.life.grove.supply,3);
});
test('one-for-one barter uses unchanged physical UID, no teleport and no benefit until actual consumption',()=>{
 const a=c('C1',60,90,{hunger:30,thirst:10}),b=c('C2',120,90,{hunger:12,thirst:32});const {w,p}=make([a,b]);
 p.exchange.tokens=[stored('E1','C1','water'),stored('E2','C2','food')];p.exchange.serial=2;
 api.after(w,p);assert.ok(p.exchange.offer);assert.equal(p.exchange.trades,0);assert.equal(p.exchange.relief,0);
 for(let i=0;i<20&&!p.exchange.trades;i++){w.tick++;api.action(w,p,a,walk);api.action(w,p,b,walk);api.after(w,p)}
 assert.equal(p.exchange.trades,1);assert.equal(p.exchange.tokens.find(t=>t.id==='E1').owner,'C2');assert.equal(p.exchange.tokens.find(t=>t.id==='E2').owner,'C1');
 assert.ok(p.exchange.tokens.every(t=>t.x===90&&t.y===90));assert.equal(p.exchange.tradeRelief,0);
 w.tick++;assert.ok(api.action(w,p,a,walk));assert.ok(api.action(w,p,b,walk));
 assert.equal(p.exchange.tokens.length,0);assert.equal(p.exchange.tradeRelief,62);assert.equal(a.hunger,0);assert.equal(b.thirst,0);
 assert.equal(api.summary(p,a).gave,1);assert.equal(api.summary(p,a).received,1);assert.equal(api.summary(p,a).tradeRelief,30);
 assert.equal(p.community.stock.food.length,0);assert.equal(p.exchange.log.filter(x=>x.kind==='trade').length,1);
});
test('unwilling, urgent or non-complementary party cannot be forced into trade',()=>{
 const a=c('C1',90,90,{hunger:32,thirst:30}),b=c('C2',90,90,{hunger:10,thirst:32});const {w,p}=make([a,b]);
 p.exchange.tokens=[stored('E1','C1','water'),stored('E2','C2','food')];api.after(w,p);
 assert.equal(p.exchange.offer,null);assert.equal(p.exchange.trades,0);
 a.thirst=10;w.tick+=12;api.after(w,p);assert.ok(p.exchange.offer);
 b.hunger=80;api.after(w,p);assert.equal(p.exchange.offer,null);assert.equal(p.exchange.trades,0);
 assert.equal(p.exchange.tokens[0].owner,'C1');assert.equal(p.exchange.tokens[1].owner,'C2');
});
test('death leaves token physically recoverable, only after an actual journey',()=>{
 const a=c('C1'),b=c('C2',55,20);const {w,p}=make([a,b]);p.exchange.tokens=[{...stored('E1','C1','food',20,20),state:'carried'}];p.exchange.serial=1;
 p.members=[b];api.after(w,p);const token=p.exchange.tokens[0];assert.equal(token.owner,null);assert.equal(token.state,'abandoned');assert.equal(token.x,20);
 assert.ok(api.action(w,p,b,walk));assert.equal(token.owner,null);
 for(let i=0;i<20&&token.owner===null;i++){w.tick++;api.action(w,p,b,walk)}
 assert.equal(token.id,'E1');assert.equal(token.owner,'C2');assert.equal(p.exchange.recovered,1);assert.equal(p.exchange.gathered,0);
});
test('restore keeps physical UID/coords and fractional actual benefit, rejects forged/no-accounting tokens',()=>{
 const a=c('C1'),b=c('C2');const {w,p}=make([a,b]);const e=p.exchange;
 e.tokens=[stored('E1','C1','food'),stored('E1','C2','water'),{...stored('E2','C2','water'),after:3},{...stored('E3','C3','water')}];
 e.relief=15.25;e.tradeRelief=9.75;e.accounts.C1.relief=15.25;
 const r=api.restore(JSON.parse(JSON.stringify(e)),w.tick,[a,b]);
 assert.equal(r.tokens.length,2);assert.equal(r.tokens[0].id,'E1');assert.equal(r.tokens[1].owner,null);assert.equal(r.tokens[1].state,'abandoned');
 assert.equal(r.relief,15.25);assert.equal(r.tradeRelief,9.75);assert.equal(r.accounts.C1.relief,15.25);
});
test('private storage remains bounded and contains no abstract contribution credits',()=>{
 const members=Array.from({length:6},(_,i)=>c('C'+(i+1)));const {w,p}=make(members);
 p.exchange.tokens=Array.from({length:24},(_,i)=>stored('E'+(i+1),'C1','food'));
 const v=api.restore(p.exchange,w.tick,members);
 assert.ok(v.tokens.length<=12);assert.equal(v.tokens.filter(t=>t.owner==='C1').length,2);
 assert.equal(v.tokens.filter(t=>t.owner===null).length,10);assert.equal(v.gathered,0);
});
