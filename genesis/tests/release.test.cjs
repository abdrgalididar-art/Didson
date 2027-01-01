const {load,read,test,assert}=require('./harness.cjs');
const fs=require('node:fs');
const path=require('node:path');

test('Android asset bundle includes unique controls and a matching bridge for the local shell',()=>{
  const root=path.join(__dirname,'..');
  const readText=f=>fs.readFileSync(path.join(root,f),'utf8');
  const index=readText('index.html'),ui=readText('ui/shell.js'),java=readText('app/src/main/java/org/didson/genesis/MainActivity.java');
  const ids=[...index.split('<script>')[0].matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(ids.length,new Set(ids).size);
  for(const [,id] of (ui+index).matchAll(/\$\('([\w-]+)'\)/g))assert.ok(ids.includes(id),'missing '+id);
  for(const [,method] of ui.matchAll(/native\.(\w+)\(/g))assert.ok(java.includes(' '+method+'('),method);
  for(const asset of ['ui/shell.js','ui/scene.js','ui/theme.css']){
    assert.ok(index.includes(asset));assert.ok(readText(asset).length);
  }
  const manifest=readText('app/src/main/AndroidManifest.xml');
  const client=readText('app/src/main/java/org/didson/genesis/ResearchClient.java');
  assert.deepEqual([...manifest.matchAll(/<uses-permission\s+android:name="([^"]+)"/g)].map(m=>m[1]),['android.permission.INTERNET']);
  assert.ok(manifest.includes('android:usesCleartextTraffic="false"'));
  assert.ok(java.includes('setBlockNetworkLoads(true)'));
  assert.ok(java.includes('materialSearch(int ticket, int task, int variant, int mat)'));
  assert.ok(client.includes('setInstanceFollowRedirects(false)'));
  assert.ok(client.includes('https://ru.wikipedia.org/w/api.php?'));
  assert.ok(client.includes('buf.size() + size > LIMIT'));
});
test('teaching on a paused world works in Russian and Kazakh, followed by a real two-stop journey',()=>{
  const {run}=load();
  run("paused=true;seedHabitat(s);s.habitat.autoTalk=false");
  assert.equal(run("teachWord(s,'A',4,'Айна')&&teachWord(s,'A',9,'Күміс')"),true);
  assert.equal(run("askWords(s,'user','A',['айна','күміс'])"),true);
  run("for(let n=0;n<140&&s.speech.journey;n++)step(true)");
  assert.equal(run('s.speech.stats.pairs'),1);
  assert.equal(run('s.speech.stats.arrivals'),1);
  assert.equal(run('s.speech.records[0].kind'),'arrival');
  assert.equal(run('Math.hypot(s.x-155,s.y-87)<15'),true);
});
test('a speed change batches frames, preserves intermediate simulation days, and saves on demand',()=>{
  const {run,storage}=load();
  run('seedHabitat(s);let frames=0;window.onWorldFrame=()=>frames++;clockSpeed=8;for(let n=0;n<32;n++)clockPulse()');
  assert.equal(run('frames'),32);assert.equal(run('s.tick'),256);
  assert.deepEqual(read(run,'s.habitat.days.map(d=>d.tick)'),[240,120]);
  run('paused=true;clockPulse();persistWorld()');
  assert.equal(load(storage).run('s.tick'),256);
});
test('a previous save stays available after invalid and oversize imports',()=>{
  const {run,storage}=load();
  run("seedHabitat(s);s.tick=103;checkpoint();s.tick=104;draw()");
  const before=new Map(storage);
  assert.equal(run("importWorld(' '.repeat(backupLimit+1)+exportWorld())"),false);
  assert.deepEqual(storage,before);
  assert.equal(run("openPrevious()&&s.tick===103&&openPrevious()&&s.tick===104"),true);
});
