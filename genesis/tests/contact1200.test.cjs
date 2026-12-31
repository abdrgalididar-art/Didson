'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const G=require('../ui/ego-genome.js'),R=require('../ui/united.js'),K=R.contact;
const move=(w,n)=>{for(let i=0;i<n;i++)R.step(w);R.validateImport(w);return w};
const gift=(w,t=w.homes[0])=>assert(R.gift(w,0,t.x,t.y));
function pair(){
 const w=R.start700(81);gift(w);move(w,120);gift(w);return w
}
function read(w){return w.people[0].inquiry.results}
test('1200 · no observations at a distance or across the river, no sign for simultaneous gifts',()=>{
 const w=R.start700(81);
 assert(!K.sees({x:356,y:9},{x:362,y:9}));
 gift(w,{x:555,y:95});move(w,60);gift(w,{x:555,y:95});assert(!w.contact1200);
 gift(w);gift(w);move(w,59);assert(!w.contact1200.host);assert.equal(w.people[0].inquiry.seen,1);
 const alt=R.start700(81);gift(alt);move(alt,961);gift(alt);assert(!alt.contact1200.host)
});
test('1200 · an identical observation yields a trip, rest or collecting food depending on conditions',()=>{
 const w=pair(),tired=structuredClone(w),poor=structuredClone(w);
 tired.people[0].energy=12;
 const units=poor.homes[0].bin[0].splice(0);poor.spent+=units.length;
 for(const m of [w,tired,poor])R.step(m);
 assert.deepEqual([w,tired,poor].map(m=>m.people[0].inquiry.aim),[3,2,1]);
 assert.deepEqual([w,tired,poor].map(m=>m.people[0].work.kind),['inquiry1200','rest','gift']);
 for(const m of [w,tired,poor])R.validateImport(m);
 const before=w.people[0].energy;move(w,59);assert(w.people[0].energy<before);
 assert(K.sees(w.people[0],w.contact1200.sign))
});
test('1200 · only a new item observed in the test window counts, one result per sign',()=>{
 const w=pair();move(w,1);
 let s=w.contact1200.sign;gift(w,s);assert.equal(s.lit,0);move(w,59);
 const old=w.loose.find(o=>o.item.n===s.after);assert(old);
 const observer=K.engine({});observer.see(w,old);assert.deepEqual(read(w),[]);
 const far=structuredClone(w);far.people[0].x=470;gift(far,s);assert.deepEqual(read(far),[]);
 gift(w,{x:300,y:91});assert.deepEqual(read(w),[]);
 gift(w,s);gift(w,s);assert.deepEqual(read(w),[1]);
 const late=move(pair(),60);move(late,late.contact1200.sign.end-late.tick);
 gift(late,s);assert.deepEqual(read(late),[3])
});
test('1200 · change the landing point, compare explanations and retract a prediction after silence',()=>{
 const w=move(pair(),60),other=structuredClone(w),silent=structuredClone(w),first=w.contact1200.sign;
 for(const v of [w,other]){
  const a=v.contact1200.sign;gift(v,v===w?a:a.old);move(v,180);
  const b=v.contact1200.sign;assert(b.lit);assert(Math.hypot(b.x-first.x,b.y-first.y)>36);
  gift(v,v===w?b:b.old)
 }
 assert.deepEqual(read(w),[1,1]);assert.deepEqual(read(other),[2,2]);
 assert.match(R.answer(w,'A','Кто здесь?'),/меня видит/);
 assert.equal(K.belief(other.people[0].inquiry),5);assert(!other.contact1200.host);
 const neighbor=w.people.find(a=>a.inquiry?.heard);assert(neighbor&&!neighbor.inquiry.results.length);
 assert.match(K.thought(neighbor),/сам/);
 move(w,1200);assert.deepEqual(read(w),[1,1,3,3]);assert(!w.contact1200.host);
 assert.equal(K.belief(w.people[0].inquiry),6);
 move(silent,1500);assert.deepEqual(read(silent),[3,3]);assert(!silent.contact1200.host)
});
test('1200 · resumable walks, sign and personal evidence, strict import checks',()=>{
 const walk=move(pair(),1),stored=JSON.parse(JSON.stringify(walk));
 move(walk,59);move(stored,59);assert.deepEqual(stored,walk);
 for(const edit of [m=>m.sign.end++,m=>m.sign.after=1e11,m=>m.sign.x=722,m=>m.host='X',m=>m.log[0].event=18,m=>m.log[0].body='untrusted']){
  const x=structuredClone(walk);edit(x.contact1200);assert.throws(()=>R.validateImport(x))
 }
 for(const value of [[4],[1,1,1,1,1,1,1],['1']]){
  const x=structuredClone(walk);x.people[0].inquiry.results=value;assert.throws(()=>R.validateImport(x))
 }
 const x=structuredClone(walk);delete x.contact1200;assert.throws(()=>R.validateImport(x))
});
test('1200 · future trials do not consume or create personal observations in the live world',()=>{
 const w=move(pair(),60),before=JSON.stringify(w),p=G.seedPlan();
 const t=G.rehearsal(R,w,p,p,30,{guard:true});
 for(let i=0;i<60;i++)t.step();t.finish();
 assert.equal(JSON.stringify(w),before);
 gift(w,w.contact1200.sign);assert.deepEqual(read(w),[1])
});
test('1200 · resident follows their family and tests the same idea by the new home before any new input',()=>{
 const w=move(R.start700(81),2400);gift(w);move(w,120);gift(w);move(w,60);
 const c=w.contact1200,a=w.people.find(t=>t.id===c.host);assert.equal(a.id,'U2');
 const original={...a.inquiry.place};gift(w,c.sign);move(w,120);gift(w,c.sign);
 assert.deepEqual(a.inquiry.results,[1,1]);assert.equal(a.home,0);
 move(w,60);assert.equal(a.home,2);assert(c.moved&&!c.sign);
 const copy=JSON.parse(JSON.stringify(w));move(w,120);move(copy,120);assert.deepEqual(copy,w);
 assert(c.sign.lit);assert.equal(c.attempt,3);assert.equal(w.totals.gifts,4);
 assert.deepEqual(a.inquiry.place,original);
 assert.deepEqual(c.sign.old,{x:w.homes[2].x,y:w.homes[2].y});
 assert(K.sees(a,c.sign)&&!K.sees(a,original));gift(w,original);
 assert.deepEqual(a.inquiry.results,[1,1]);gift(w,c.sign);assert.deepEqual(a.inquiry.results,[1,1,1])
});
test('1200 · too little time in sight is inconclusive, no fabricated negative evidence',()=>{
 const w=move(pair(),60),c=w.contact1200,a=w.people[0],k=K.engine({});
 a.x=520;
 while(c.host){w.tick++;k.tick(w)}
 assert.deepEqual(a.inquiry.results,[]);assert.equal(c.log[0].event,14);
 const untouched=move(pair(),60);untouched.contact1200.sign.watched=900;
 assert.throws(()=>R.validateImport(untouched))
});
