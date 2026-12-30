const {load,read,test,assert}=require('./harness.cjs');
test('full map: only physical supply reserve, legacy unused tool releases the exact existing parts, import remains valid',()=>{
 const {run}=load(new Map(),...Array(25).fill(true));
 run('s.objects=[];for(let i=0;i<40;i++)placeObject(s,3,100+i%10,100+Math.floor(i/10));for(let i=0;i<6;i++)placeObject(s,25,110+i,110,true);lifeObjectKeys(s);s.life.technology.tools=[];s.life.technology.job=null');
 assert.equal(run('s.objects.length'),46);
 assert.equal(run('supplySpawn(s,40,100,100)'),true);
 assert.equal(run('supplySpawn(s,46,100,100)'),true);
 assert.equal(run('supplySpawn(s,3,100,100)'),false);
 assert.equal(run('s.objects.filter(o=>o.supplyReserve).length'),2);
 run('lifeObjectKeys(s);s.tick=5000;s.x=100;s.y=100;s.hunger=s.thirst=s.fatigue=0;let ids=s.objects.slice(0,3).map(o=>o.uid);s.craftTools=[{ids,uses:0,tick:0,x:100,y:100,creator:"A"}];');
 assert.equal(run('importWorld(exportWorld())'),true);
 assert.equal(run('s.objects.length'),48);
 // No free wood or stone: make all ordinary material parts assigned to legacy assemblies.
 run('s.craftTools=[];for(let i=0;i<45;i+=3)s.craftTools.push({ids:s.objects.slice(i,i+3).map(o=>o.uid),uses:0,tick:0,x:100,y:100,creator:"A"});s.objects[45].i=3;');
 const prior=read(run,'s.objects.map(o=>o.uid)');
 assert.equal(run('legacyDismantle(s,s,"A")'),true);
 assert.deepEqual(read(run,'s.objects.map(o=>o.uid)'),prior);
 assert.equal(run('s.life.technology.legacyDismantled'),1);
 assert.equal(run('s.life.technology.legacyRepurposed.length'),1);
});
