const {load,test,assert,read}=require('./harness.cjs');
const full=()=>load(new Map(),...Array(11).fill(true));
const fixture=run=>run(`s.tick=3000;s.x=s.life.camp.x;s.y=s.life.camp.y;s.hunger=10;s.thirst=10;s.fatigue=10;for(const i of [3,25])placeObject(s,i,s.x,s.y,true);lifeObjectKeys(s);let parts=s.objects.slice(-2);let tr=GenesisTechnology.trial({kind:'support',ids:parts.map(o=>o.uid)},techItems(s,'A',parts),1);s.life.technology.tools.push({kind:'support',creator:'A',ids:parts.map(o=>o.uid),tick:1,x:s.x,y:s.y,trial:tr,uses:0,successes:0,last:1,condition:1,repairs:0});let tool=s.life.technology.tools.at(-1);`);
test('a real device wears with use and a resident repairs it in contact at actual effort cost',()=>{
 const {run}=full();fixture(run);assert.ok(run('techUse(s,s,"A",tool,2,5).benefit>0'));assert.ok(run('tool.condition<1'));run('tool.condition=.4;s.tick=3024');let before=run('s.fatigue');assert.equal(run('techMaintain(s,s,"A")'),true);assert.ok(run('tool.condition>.4'));assert.equal(run('s.fatigue'),before+6);assert.equal(run('s.life.technology.repaired'),1);assert.equal(run('importWorld(exportWorld())'),true);assert.equal(run('s.life.technology.tools.at(-1).repairs'),1);
});
test('idle assembly may be dismantled under crowding without deleting its physical UID, while urgent actor will not work',()=>{
 const {run}=full();fixture(run);run('while(s.objects.length<36)placeObject(s,7,80,80);let savedIds=tool.ids.slice();s.tick=3024;s.hunger=90');assert.equal(run('techMaintain(s,s,"A")'),false);run('s.hunger=10');assert.equal(run('techMaintain(s,s,"A")'),true);assert.equal(run('s.life.technology.dismantled'),1);assert.equal(run('savedIds.every(uid=>!!lifeMatch(s,uid)&&!lifeReserved(s).has(uid))'),true);assert.equal(run('s.objects.length'),36);
});
