const {load,test,assert}=require('./harness.cjs');
function fixture(){
  const {run}=load(new Map(),true,true);
  run(`s.tick=72;s.x=100;s.y=100;s.hunger=0;s.thirst=0;s.fatigue=0;
      s.objects=[];placeObject(s,3,100,100);placeObject(s,19,100,100);placeObject(s,26,100,100);placeObject(s,3,105,100);lifeObjectKeys(s);
      s.craftTools=[{ids:s.objects.slice(0,3).map(o=>o.uid),creator:'A',tick:1,x:100,y:100,condition:.5,repairs:0,physical:{mass:5,stability:1,impact:10,abrasion:4}}]`);
  return run;
}
test('repair preserves objects, spends energy, and persists condition',()=>{
  const run=fixture();assert.equal(run('craftRepair(s,s,"A")'),true);
  assert.ok(run('s.craftTools[0].condition>.5&&s.craftTools[0].repairs===1&&s.fatigue===5&&s.objects.length===4'));
  assert.equal(run('importWorld(exportWorld())'),true);
  assert.ok(run('s.craftTools[0].condition>.5&&s.craftTools[0].repairs===1'));
});
test('repeat physical use wears tool after cooldown, never on same tick',()=>{
  const run=fixture(); assert.equal(run('craftUse(s,s,"A")'),true);
  assert.equal(run('craftUse(s,s,"A")'),false);
  assert.equal(run('s.tick+=72;craftUse(s,s,"A")'),true);
  assert.ok(run('s.craftTools[0].condition<.5&&s.craftUses.length===2'));
});
