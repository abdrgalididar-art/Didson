const test=require('node:test');
const assert=require('node:assert/strict');
const {combine,compare}=require('../ui/craft.js');
const head={mass:2,hardness:8,length:1,flexibility:0,tensile:0};
const handle={mass:1,hardness:6,length:4,flexibility:0,tensile:0};
const binding={mass:.1,hardness:1,length:1,flexibility:1,tensile:20};
test('strong binding and rigid handle increase impact',()=>assert.ok(compare(combine(head,handle,binding),head).impact>0));
test('weak binding reduces stability',()=>assert.ok(combine(head,handle,{...binding,tensile:1}).stability<combine(head,handle,binding).stability));
test('flexible handle reduces impact',()=>assert.ok(combine(head,{...handle,flexibility:4},binding).impact<combine(head,handle,binding).impact));
test('invalid materials rejected',()=>assert.throws(()=>combine({...head,mass:0},handle,binding),TypeError));
test('mass conserved',()=>assert.equal(combine(head,handle,binding).mass,3.1));

const {propose,trial,notebook,record,teach,expertise}=require('../ui/craft.js');
const items=[head,handle,binding].map((physical,i)=>({id:i+1,physical,estimate:physical}));
test('proposal selects strongest measured combination',()=>assert.deepEqual(propose(items).ids,[1,2,3]));
test('unknown observations do not expose physical truth',()=>assert.equal(propose(items.map(x=>({...x,estimate:null}))).prediction,null));
test('trial excludes repeated components',()=>assert.throws(()=>trial({ids:[1,1,2]},items,1),TypeError));
test('record excludes duplicate trials',()=>{const e=trial(propose(items),items,1);assert.equal(record(record(notebook(),e),e).trials.length,1)});
test('testimony requires independent verification',()=>{const e=trial(propose(items),items,1);const b=teach(notebook(),'A',e);assert.equal(expertise(b).tested,0);assert.equal(record(b,e).claims.length,0)});
test('tested combination is not proposed again',()=>{const p=propose(items);assert.notDeepEqual(propose(items,[p]).ids,p.ids)});

test('reported discovery guides an independent experiment without becoming evidence',()=>{
  const unknown=items.map(x=>({...x,estimate:null}));
  const claim={ids:[3,2,1],tick:1,result:{impact:4,abrasion:0}};
  const book=teach(notebook(),'B',claim);
  const p=propose(unknown,book.trials,.5,book.claims);
  assert.deepEqual(p.ids,claim.ids);
  assert.equal(p.prediction,null);
  assert.equal(expertise(book).tested,0);
  const verified=record(book,trial(p,unknown,2));
  assert.equal(verified.claims.length,0);
  assert.equal(verified.trials.length,1);
});
