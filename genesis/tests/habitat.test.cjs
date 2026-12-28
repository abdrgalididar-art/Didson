const {load,read,test,assert}=require('./harness.cjs');
test('initial map is opt-in, collision-safe and will not overwrite an existing map',()=>{
  const {run}=load();
  assert.equal(run('seedHabitat(s)'),true);
  const before=read(run,'s.objects');
  assert.equal(run('seedHabitat(s)'),false);
  assert.deepEqual(read(run,'s.objects'),before);
  assert.ok(before.length>10&&before.length<=40);
  assert.ok(run('s.habitat.renew'));
  assert.equal(run('placeObject(s,-1,0,0)'),false);
  assert.equal(run('placeObject(s,3,NaN,2)'),false);
  run('s.habitat.renew=false;s.objects=[];s.tick=24;refillHabitat(s)');
  assert.equal(run('s.objects.length'),0);
  run('s.habitat.renew=true;refillHabitat(s)');
  assert.equal(run('s.objects.length'),3);
  run('for(let i=0;i<55;i++)placeObject(s,3,50,50);refillHabitat(s)');
  assert.equal(run('s.objects.length'),40);
});
test('reset and import can be undone with the previous slot, with independent personal settings',()=>{
  const {run,storage}=load();
  run("s.tick=75;s.name='Ива';s.inclination='social';s.peer.name='Кай';s.habitat.renew=false;placeObject(s,12,78,105);draw()");
  const old=run('exportWorld()');
  assert.equal(run('makeNewWorld("garden")'),true);
  assert.ok(run('s.tick===0&&hasPrevious&&s.habitat.renew'));
  const reopened=load(storage);
  assert.equal(reopened.run('openPrevious()'),true);
  assert.equal(reopened.run('s.name'),'Ива');
  assert.equal(reopened.run('s.peer.name'),'Кай');
  assert.equal(reopened.run('s.inclination'),'social');
  assert.equal(reopened.run('s.habitat.renew'),false);
  assert.equal(reopened.run('s.objects.length'),1);
  assert.equal(reopened.run('openPrevious()'),true);
  assert.equal(reopened.run('s.tick'),0);
  assert.equal(reopened.run('importWorld('+JSON.stringify(old)+')'),true);
  assert.equal(reopened.run('s.tick'),75);
  assert.equal(reopened.run('openPrevious()'),true);
  assert.equal(reopened.run('s.tick'),0);
});
test('invalid input and quota failures leave live state and prior backup untouched',()=>{
  const {run,storage}=load();
  run('s.tick=39;checkpoint();s.tick=45;draw()');
  const file=JSON.parse(run('exportWorld()'));
  const before=storage.get('genesis01'),reserve=storage.get('genesis.previous.v1');
  const invalid=structuredClone(file);invalid.world.peer.hunger=-12;
  for(const x of ['{','{}',JSON.stringify(invalid)]){
    assert.equal(run('importWorld('+JSON.stringify(x)+')'),false);
    assert.equal(storage.get('genesis01'),before);
    assert.equal(storage.get('genesis.previous.v1'),reserve);
  }
  file.world.tick=60;
  run('const put=localStorage.setItem;localStorage.setItem=(k,v)=>{if(k==="genesis01")throw Error("quota");put(k,v)}');
  assert.equal(run('importWorld('+JSON.stringify(JSON.stringify(file))+')'),false);
  assert.equal(run('s.tick'),45);
  assert.equal(storage.get('genesis01'),before);
  assert.equal(storage.get('genesis.previous.v1'),reserve);
  assert.equal(run('persistWorld()'),false);
  assert.ok(run('saveProblem.length>0'));
});
test('unreadable autosave is preserved until explicit recovery',()=>{
  const {run,storage}=load();
  run('s.tick=33;checkpoint()');storage.set('genesis01','broken');
  const recovered=load(storage);
  assert.equal(recovered.run('paused&&protectedStorage'),true);
  assert.equal(storage.get('genesis01'),'broken');
  assert.equal(recovered.run('openPrevious()'),true);
  assert.equal(recovered.run('s.tick'),33);
  assert.equal(recovered.run('protectedStorage'),false);
});
test('user priorities affect only the named agent and never override acute needs',()=>{
  const {run}=load();
  run("s.inclination='science';s.peer.inclination='mastery';s.thirst=95;s.objects=[{i:1,x:s.x,y:s.y},{i:3,x:12,y:54}];");
  assert.ok(run("userBias(s,'discover:3')>userBias(s.peer,'discover:3')"));
  run('step()');
  assert.ok(run('s.thirst<40'));
});
test('an autonomous, replenished world uses its own vocabulary on physical trips',()=>{
  const {run}=load();
  run('seedHabitat(s);window.onWorldFrame=()=>{};for(let i=0;i<3200;i++)step();persistWorld()');
  assert.ok(run('s.habitat.refills>0&&sharedWords(s).length>2'));
  assert.ok(run('s.speech.stats.arrivals>0&&s.speech.stats.pairs>0'));
  assert.ok(run('s.speech.stats.arrivals<=s.speech.stats.requests'));
  assert.equal(run('s.habitat.days.length'),24);
  assert.ok(run('s.speech.records.length<=36&&s.objects.length<=40'));
  const before=read(run,'[s.habitat,s.speech,s.lexicon,s.peer.lexicon]'),raw=run('exportWorld()');
  assert.ok(Buffer.byteLength(raw)<524288);
  assert.equal(run('importWorld('+JSON.stringify(raw)+')'),true);
  assert.deepEqual(read(run,'[s.habitat,s.speech,s.lexicon,s.peer.lexicon]'),before);
});
