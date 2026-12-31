// Chrome talks over a private pipe to the test process. No network, game hooks,
// profiles or imported worlds. The same file:// assets are packaged for WebView.
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {spawn}=require('node:child_process');
const {setTimeout:sleep}=require('node:timers/promises');
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'genesis-touch-'));
const chrome=spawn(process.env.CHROME_BIN||'google-chrome',[
  '--headless','--disable-background-networking','--no-first-run','--disable-dev-shm-usage','--disable-gpu',
  '--user-data-dir='+profile,'--remote-debugging-pipe','about:blank'
],{stdio:['ignore','ignore','pipe','pipe','pipe']});
let id=0,sessionId,buffer='',diagnostics='';
const calls=new Map(),errors=[];
chrome.stderr.on('data',s=>{diagnostics=(diagnostics+s).slice(-600)});
chrome.stdio[4].setEncoding('utf8');
chrome.stdio[4].on('data',data=>{
  const records=(buffer+data).split('\0');buffer=records.pop();
  for(const record of records){
    if(!record)continue;
    const msg=JSON.parse(record);
    if(msg.method==='Runtime.exceptionThrown')errors.push(msg.params.exceptionDetails.exception?.description||msg.params.exceptionDetails.text);
    const done=calls.get(msg.id);
    if(done){calls.delete(msg.id);done(msg)}
  }
});
function send(method,params={},session=sessionId){
  return new Promise((resolve,reject)=>{
    const key=++id,timeout=setTimeout(()=>{calls.delete(key);reject(Error('Chrome timeout '+method+' '+diagnostics))},method==='Target.createTarget'?45000:15000);
    calls.set(key,r=>{clearTimeout(timeout);if(r.error)reject(Error(method+' '+r.error.message));else resolve(r.result)});
    chrome.stdio[3].write(JSON.stringify({id:key,method,params,sessionId:session})+'\0');
  });
}
async function evaluate(expression){
  const reply=await send('Runtime.evaluate',{expression,returnByValue:true});
  if(reply.exceptionDetails)throw Error(reply.exceptionDetails.exception?.description||reply.exceptionDetails.text);
  return reply.result.value;
}
async function until(expression){
  for(let n=0;n<90;n++){
    if(errors.length)throw Error(errors.join('\n'));
    if(await evaluate(expression))return;
    await sleep(60);
  }
  throw Error('Unmet condition '+expression+' '+JSON.stringify(await evaluate('({ready:document.readyState,muted:document.querySelector("audio")?.paused,mediaError:document.querySelector("audio")?.error?.message})')));
}
const metrics=(width,height)=>send('Emulation.setDeviceMetricsOverride',{width,height,mobile:true,deviceScaleFactor:2});
const center=q=>evaluate('(()=>{const r=document.querySelector('+JSON.stringify(q)+').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()');
const tile=(x,y)=>evaluate('(()=>{const r=document.querySelector("#world").getBoundingClientRect();return {x:r.x+r.width*'+x+'/360,y:r.y+r.height*'+y+'/280}})()');
const touch=(type,point)=>send('Input.dispatchTouchEvent',{type,touchPoints:point?[{...point,id:1}]:[]});
async function tap(point){
  await touch('touchStart',await point);await touch('touchEnd');await sleep(90);
}
async function drag(from,to,cancel=false){
  const a=await from,b=await to;
  await touch('touchStart',a);
  for(let t=1;t<=6;t++)await touch('touchMove',{x:a.x+(b.x-a.x)*t/6,y:a.y+(b.y-a.y)*t/6});
  await until('!document.querySelector("#giftGhost").hidden');
  await touch(cancel?'touchCancel':'touchEnd');await sleep(100);
  await until('document.querySelector("#giftGhost").hidden');
}
const objects=()=>evaluate('JSON.parse(window.exportWorld()).world.objects');
async function screenshot(name){
  if(!process.env.GENESIS_SCREEN_DIR)return;
  const result=await send('Page.captureScreenshot',{format:'png',fromSurface:true});
  fs.mkdirSync(process.env.GENESIS_SCREEN_DIR,{recursive:true});
  fs.writeFileSync(path.join(process.env.GENESIS_SCREEN_DIR,name+'.png'),Buffer.from(result.data,'base64'));
}
async function main(){
  const {targetId}=await send('Target.createTarget',{url:'about:blank'});
  sessionId=(await send('Target.attachToTarget',{targetId,flatten:true})).sessionId;
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Emulation.setTouchEmulationEnabled',{enabled:true});
  await metrics(384,840);
  await send('Page.navigate',{url:pathToFileURL(path.resolve(__dirname,'../index.html')).href});
  await until('document.readyState==="complete" && typeof window.onWorldFrame==="function" && document.querySelector("#time")?.textContent');
  await evaluate("window.seenTouches=[];for(const k of ['pointerdown','pointerup','pointercancel','click'])document.addEventListener(k,e=>{window.seenTouches.push([e.type,e.target.id||e.target.dataset?.gift,e.clientX,e.clientY]);window.seenTouches=window.seenTouches.slice(-9)},true)");
  const audio='document.querySelector("#meadowMusic")';
  assert.ok(await evaluate(audio+'.paused && '+audio+'.loop && '+audio+'.currentTime===0'));
  for(const [width,height] of [[320,640],[360,640],[384,840]]){
    await metrics(width,height);await sleep(120);
    const view=await evaluate('(()=>{const rect=q=>document.querySelector(q).getBoundingClientRect();return [innerWidth,document.documentElement.scrollWidth,rect("#world").top,rect("#quickGifts").bottom,rect("nav").top,[...document.querySelectorAll("#quickGifts button")].every(n=>n.scrollWidth<=n.clientWidth+1)]})()');
    console.log('Glade',width,view);
    assert.ok(view[0]===width&&view[1]<=width+1&&view[2]>0&&view[3]<view[4]&&view[5],'map, tray or label overflow on '+width);
  }
  await sleep(2000);await screenshot('first-view');
  await tap(center('#pause'));
  await until('!document.querySelector("#single").hidden');
  await until('!'+audio+'.paused && '+audio+'.currentTime>0 && '+audio+'.duration>40');
  await tap(center('#musicSwitch'));await until(audio+'.paused');
  const before=await objects();
  await drag(center('[data-gift="48"]'),tile(304,123));
  const given=await objects(),spoon=given.at(-1);
  const near=(o,x,y)=>Math.abs(o.x-x)<2&&Math.abs(o.y-y)<2;
  assert.ok(given.length===before.length+1&&spoon.i===48&&near(spoon,304,123)&&spoon.provenanceId,'tray drag creates one gift');
  assert.ok(await evaluate('document.querySelector("#giftCancel").hidden'),'trailing click after drop');
  await drag(tile(304,123),tile(64,70));
  const moved=await objects();
  assert.ok(moved.length===given.length&&moved.at(-1).provenanceId===spoon.provenanceId&&near(moved.at(-1),64,70),'move existing spoon');
  assert.ok(await evaluate('document.querySelector("#veil").hidden'),'drag opened inspection');
  await drag(tile(64,70),tile(230,224),true);
  await drag(center('[data-gift="5"]'),{x:40,y:45});
  assert.deepEqual(await objects(),moved,'cancelled drags must not write');
  await tap(tile(64,70));await until('!!document.querySelector("#moveItem")');
  await tap(center('#moveItem'));await tap(tile(244,218));
  const repositioned=await objects();
  assert.ok(repositioned.length===given.length&&near(repositioned.at(-1),244,218),'two-tap movement');
  await tap(center('[data-gift="0"]'));await screenshot('select-place');
  await tap(tile(51,173));
  const added=await objects();
  assert.ok(added.length===given.length+1&&added.at(-1).i===0&&near(added.at(-1),51,173),'tap tray then map');
  await send('Page.reload',{ignoreCache:true});await sleep(450);
  await until('document.readyState==="complete"&&!!window.onWorldFrame&&document.querySelector("#musicSwitch")?.getAttribute("aria-pressed")==="false"');
  await tap(center('[data-gift="5"]'));
  assert.ok(await evaluate(audio+'.paused'),'muted restart');
  const restored=await objects();
  assert.equal(restored.length,added.length);
  assert.ok(restored.filter(o=>o.provenanceId===spoon.provenanceId&&near(o,244,218)).length===1,'one saved move');
  await tap(center('#musicSwitch'));await until('!'+audio+'.paused && '+audio+'.currentTime>0');
  await evaluate('const soundEl=document.querySelector("#panClink");soundEl.preload="auto";soundEl.load()');
  await until('document.querySelector("#panClink").readyState>=2 && document.querySelector("#panClink").duration>0');
  // Independent fresh start in the same file:// WebView. Test intent, the
  // subsequent completed action and its history through the public controls.
  assert.ok(await evaluate(`(()=>{
    if(!window.makeNewWorld('origin'))return false;
    document.querySelector('[data-speed="1"]').click();
    window.clockPulse();
    const row=document.querySelector('#focusMoment');
    if(row.dataset.phase!=='intent')return false;
    for(let i=0;i<55&&!row.textContent.includes('Подбросил мяч');i++)window.clockPulse();
    document.querySelector('#pause').click();
    return row.dataset.phase==='result'&&row.textContent.includes('Подбросил мяч');
  })()`),'intent followed by a completed bounce');
  await sleep(130);await screenshot('ball');
  await tap(center('#focusMoment'));
  await until('document.querySelectorAll("#observedSheet .momentRow").length>=2&&!document.querySelector("#observedSheet").hidden');
  await screenshot('actions');
  await tap(center('#close'));
  const introduction=await evaluate(`(()=>{
    const get=()=>JSON.parse(window.exportWorld()).world;
    document.querySelector('[data-speed="8"]').click();
    for(let n=0;n<50&&get().life.origin.joined===null;n++)window.clockPulse();
    document.querySelector('[data-speed="1"]').click();
    for(let n=0;n<70&&get().life.meeting.phase!=='show';n++)window.clockPulse();
    document.querySelector('#pause').click();
    const w=get();
    return [w.life.meeting.phase,document.querySelector('#focusMoment').dataset.meeting,w.tick,w.x,w.y,w.peer.x,w.peer.y];
  })()`);
  assert.deepEqual(introduction.slice(0,2),['show','show']);
  await sleep(130);
  await screenshot('introduction');
  const answer=await evaluate(`(()=>{
    const get=()=>JSON.parse(window.exportWorld()).world;
    for(let n=0;n<24&&!get().life.meeting.first;n++)document.querySelector('#single').click();
    const w=get(),e=w.life.meeting.first;
    return [e?.kind,document.querySelector('#focusMoment').dataset.meeting,w.life.meeting.recent.length,w.life.origin.stats.lessons];
  })()`);
  console.log('GENESIS_MEETING',introduction,answer);
  assert.ok(['greet','imitate','retreat','dispute'].includes(answer[0])&&answer[0]===answer[1]&&answer[2]===1);
  assert.equal(answer[3],answer[0]==='imitate'?1:0);
  await sleep(140);
  await screenshot('response');
  await tap(center('#focusMoment'));
  await until('document.querySelector("#observedSheet .meetingCard small")?.textContent.includes("Первая встреча")');
  await screenshot('meeting-log');
  await tap(center('#close'));
  await send('Page.reload',{ignoreCache:true});await sleep(450);
  await until('document.readyState==="complete"&&!!window.onWorldFrame');
  assert.ok(await evaluate("JSON.parse(window.exportWorld()).world.life.meeting.first.kind==="+JSON.stringify(answer[0])),'persistent first encounter');
  // Import a real mid-recipe save through the same path as a user. Hold
  // the clock still while touch targets and the three phone widths are checked.
  const kitchen=require('./harness.cjs').load(new Map(),...Array(26).fill(true));
  const simmer=kitchen.run(`(()=>{
    makeNewWorld('origin');batching=true;
    for(let n=0;n<3500&&s.life.kitchen.job?.phase!=='stir';n++)step(true);
    return exportWorld()
  })()`);
  assert.equal(JSON.parse(simmer).world.life.kitchen.job.phase,'stir');
  assert.ok(await evaluate(`(()=>{
    if(document.querySelector('#single').hidden)document.querySelector('#pause').click();
    return window.importWorld(${JSON.stringify(simmer)})
  })()`));
  await until('document.querySelector("#focusMoment").dataset.supper==="stir"&&!document.querySelector("#sharedMeal").hidden');
  await sleep(130);await screenshot('cooking');
  await tap(center('#focusMoment'));
  await until('!document.querySelector("#supperSheet").hidden&&document.querySelectorAll(".recipeRoles b").length===2');
  for(const [width,height] of [[320,640],[360,740],[384,840]]){
    await metrics(width,height);await sleep(130);
    const fits=await evaluate(`(()=>{
      const el=document.querySelector('#supperSheet');
      return el.scrollWidth<=el.clientWidth+1&&el.textContent.includes('Яблоко на двоих')&&
       el.querySelector('.recipeProgress .atStep').textContent==='У очага'&&
       new Set(Array.from(el.querySelectorAll('.recipeProgress span'),n=>n.offsetTop)).size===1&&
       el.querySelectorAll('.recipeRoles p').length===2&&Array.from(el.querySelectorAll('.recipeRoles p')).every(n=>n.innerText.includes('у очага'));
    })()`);
    assert.ok(fits,'recipe layout or delivery receipt at '+width);
    if(width!==360)await screenshot('recipe-'+width);
  }
  await tap(center('#close'));
  await send('Page.reload',{ignoreCache:true});await sleep(450);
  await until('document.readyState==="complete"&&!!window.onWorldFrame&&document.querySelector("#focusMoment")?.dataset.supper==="stir"');
  const served=await evaluate(`(()=>{
    const get=()=>JSON.parse(window.exportWorld()).world;
    if(document.querySelector('#single').hidden)document.querySelector('#pause').click();
    for(let n=0;n<500&&!get().life.kitchen.meals;n++)document.querySelector('#single').click();
    const k=get().life.kitchen;
    return [k.meals,k.first?.kind,document.querySelector('#focusMoment').dataset.supper];
  })()`);
  assert.deepEqual(served,[1,'share','share']);
  await sleep(130);await screenshot('shared');
  await evaluate("document.querySelector('#sharedMeal').scrollIntoView({block:'center'})");
  await sleep(300);await tap(center('#sharedMeal'));
  await until('!document.querySelector("#supperSheet").hidden&&document.querySelector("#supperSheet").textContent.includes("разделили готовое блюдо")');
  await screenshot('shared-story');
  console.log('GENESIS_KITCHEN_OK 320 360 384, real deliveries, resume, one meal',served);
  // Hand the browser the exact scene from the rule tests, before any outcome.
  const dispute=require('./harness.cjs').load(new Map(),...Array(26).fill(true));
  const armed=dispute.run(`batching=true;s.tick=599;s.socialAt=598;s.objects=[];
for(const a of [s,s.peer])Object.assign(a,{hunger:46,thirst:10,fatigue:12,trust:-9,x:a===s?174:186,y:147});
s.temperament.risk=1.35;s.emotions.frustration=80;s.traits.caution=.6;
placeObject(s,0,180,147);placeObject(s,25,175,153);lifeObjectKeys(s);GenesisFood.ensureIds(s);GenesisProvenance.sync(s);
    for(let n=0;n<12;n++)step(true);
    exportWorld()`);
  assert.equal(JSON.parse(armed).world.life.conflict.job.phase,'duel');
  assert.ok(await evaluate("window.importWorld("+JSON.stringify(armed)+")"));
  await until('document.querySelector("#focusMoment").dataset.conflict==="duel"');
  await evaluate("window.scrollTo(0,0)");
  await sleep(240);await screenshot('conflict');
  await tap(center('#focusMoment'));
  await until('!document.querySelector("#conflictSheet").hidden&&document.querySelectorAll(".parleyPair b").length===2');
  for(const [width,height] of [[320,640],[360,740],[384,840]]){
    await metrics(width,height);await sleep(140);
    assert.ok(await evaluate(`(()=>{
      const el=document.querySelector('#conflictSheet');
      return el.scrollWidth<=el.clientWidth+1&&el.textContent.includes('Схватка')&&
        el.textContent.includes('сделал копьё')&&!el.querySelector('button,input');
    })()`),'conflict layout at '+width);
    if(width===320)await screenshot('duel-320');
  }
  await tap(center('#close'));
  const captive=await evaluate(`(()=>{
    if(document.querySelector('#single').hidden)document.querySelector('#pause').click();
    const get=()=>JSON.parse(window.exportWorld()).world.life.conflict;
    for(let n=0;n<10&&!get().hold;n++)document.querySelector('#single').click();
    return [get().hold?.guest,get().stats.spear,get().stats.capture,document.querySelector('#focusMoment').dataset.conflict];
  })()`);
  assert.deepEqual(captive,['B',1,1,'capture']);
  await evaluate("document.querySelector('#conflictCard').scrollIntoView({block:'center'})");
  await sleep(250);await tap(center('#conflictCard'));
  await until('!document.querySelector("#conflictSheet").hidden&&document.querySelector("#conflictSheet").textContent.includes("Плен временный")');
  await screenshot('custody');
  console.log('GENESIS_CONFLICT_OK 320 360 384, restored duel, one spear, one capture',captive);
  await tap(center('#close'));
  {
  const village=require('./village38.cjs')();
  assert.ok(await evaluate("window.importWorld("+JSON.stringify(village.world)+")"));
  await until("!document.querySelector('#tradeCard').hidden");
  await evaluate("document.querySelector('#tradeCard').scrollIntoView({block:'center'})");
  await sleep(240);await tap(center('#tradeCard'));
  await until("!document.querySelector('#tradeSheet').hidden&&!!document.querySelector('.tradeMap')");
  assert.ok(await evaluate("document.querySelector('#tradeSheet').textContent.includes('заключили союз')"));
  await screenshot('trade-384');
  await tap(center('#close'));
  await evaluate("window.scrollTo(0,0);document.querySelector('#addObject').scrollIntoView({block:'center'})");
  await sleep(230);await tap(center('#addObject'));
  await until("!document.querySelector('#objectSheet').hidden");
  await tap(center('#foundTab'));
  await until("document.querySelector('#controls').hidden&&!!document.querySelector('[data-design=family]')");
  const before=JSON.parse(village.world).world;
  const length=before.life.discoveries.entries.length;
  assert.equal(await evaluate("document.querySelectorAll('#designList [data-design]').length"),length);
  for(const [width,height] of [[320,640],[360,740],[384,840]]){
    await metrics(width,height);await sleep(140);
    const rows=await evaluate(`(()=>{
      const box=document.querySelector('#objectSheet');
      return [box.scrollWidth,box.clientWidth,Array.from(box.querySelectorAll('.designRow,.categories button')).every(n=>n.scrollWidth<=n.clientWidth+1)]
    })()`);
    await screenshot('gifts-'+width);
    assert.ok(rows[0]<=rows[1]+1&&rows[2],'gift catalogue overflow at '+width+' '+JSON.stringify(rows));
  }
  await evaluate("document.querySelector('[data-design=stew]').scrollIntoView({block:'center'})");await sleep(220);
  await tap(center('[data-design=stew]'));
  await until("document.querySelector('#veil').hidden&&document.querySelector('#giftPrompt').textContent.includes('Тушёное яблоко')");
  await evaluate("document.querySelector('#world').scrollIntoView({block:'center'})");await sleep(260);
  await tap(tile(40,62));await sleep(180);
  const after=await evaluate("JSON.parse(window.exportWorld()).world");
  assert.equal(after.objects.length,before.objects.length+1);
  const meal=after.objects.at(-1);
  assert.equal(meal.foodPrepared,'stew');assert.equal(after.life.provenance.items[meal.provenanceId].origin.kind,'gift');
  assert.equal(after.tick,before.tick);
  assert.deepEqual(after.life.discoveries,before.life.discoveries);
  await send('Page.reload',{ignoreCache:true});await sleep(490);
  await until('document.readyState==="complete"&&!!window.onWorldFrame');
  assert.equal(await evaluate("JSON.parse(window.exportWorld()).world.life.discoveries.entries.length"),length);
  console.log('GENESIS_GIFTS_OK 320 360 384, catalogue, family book, delivery, placed meal, restart',length);
  }
  {
    const archive=require('./village39.cjs')();
    const target=JSON.parse(archive.world).world;
    assert.ok(await evaluate(`(()=>{
      if(document.querySelector('#single').hidden)document.querySelector('#pause').click();
      return window.importWorld(${JSON.stringify(archive.world)})
    })()`));
    await until("!document.querySelector('#memoryCard').hidden");
    await evaluate("document.querySelector('#memoryCard').scrollIntoView({block:'center'})");
    await sleep(220);await tap(center('#memoryCard'));
    await until("!!document.querySelector('#socialMap')&&!!document.querySelector('.atlasAlliance')");
    const page=q=>center('#memoryTabs button[data-page='+q+']');
    const fits=()=>evaluate(`(()=>{
      const n=document.querySelector('#memorySheet');
      return n.scrollWidth<=n.clientWidth+1&&Array.from(n.querySelectorAll('button')).every(b=>b.scrollWidth<=b.clientWidth+1)
    })()`);
    for(const [width,height] of [[320,640],[360,740],[384,840]]){
      await metrics(width,height);await sleep(130);
      await tap(page('map'));await until("!!document.querySelector('#socialMap')");
      if(width!==360)await screenshot('atlas-'+width);
      assert.ok(await fits(),'community atlas overflow '+width);
      await tap(page('learn'));
      await until("!!document.querySelector('.nextMaster')");
      assert.ok(await evaluate("document.querySelector('.storyHero').innerText.includes('B → C1 → C6')"));
      if(width!==360)await screenshot('mentors-'+width);
      assert.ok(await fits(),'mentors overflow '+width);
      await tap(page('history'));
      await until("document.querySelectorAll('.historyLine').length>10");
      if(width!==360)await screenshot('community-'+width);
      assert.ok(await fits(),'community history overflow '+width);
    }
    await tap(page('map'));
    await evaluate("document.querySelector('.atlasGroup').scrollIntoView({block:'center'})");await sleep(190);
    await tap(center('.atlasGroup'));
    await until("!!document.querySelector('.groupRecord')");
    assert.ok(await evaluate("document.querySelector('.groupRecord').innerText.includes('Первый состав')"));
    await tap(page('history'));
    const change=key=>evaluate(`(()=>{const t=document.querySelector('.memoryFilters select:last-child');t.value='${key}';t.dispatchEvent(new Event('change'));return document.querySelector('.historyLine')?.dataset.event})()`);
    assert.equal(await change('move'),'move');await screenshot('moves-384');
    assert.equal(await change('find'),'discovery');await screenshot('inventions-384');
    assert.equal(await evaluate("document.querySelectorAll('.historyGift').length"),target.life.discoveries.entries.length);
    assert.deepEqual(await evaluate("JSON.parse(window.exportWorld()).world.life.legacy"),target.life.legacy);
    await tap(center('.historyGift'));await until("document.querySelector('#veil').hidden&&document.querySelector('#giftPrompt').textContent.includes('панель')");
    await evaluate("document.querySelector('#world').scrollIntoView({block:'center'})");await sleep(200);
    await tap(tile(38,69));
    const copy=await evaluate("JSON.parse(window.exportWorld()).world");
    assert.equal(copy.objects.length,target.objects.length+1);assert.equal(copy.objects.at(-1).i,45);
    assert.equal(copy.life.provenance.items[copy.objects.at(-1).provenanceId].origin.kind,'gift');
    assert.equal(copy.tick,target.tick);
    assert.deepEqual(copy.life.legacy,target.life.legacy);
    await send('Page.reload',{ignoreCache:true});await sleep(480);
    await until("document.readyState==='complete'&&!!window.onWorldFrame");
    assert.deepEqual(await evaluate("JSON.parse(window.exportWorld()).world.life.legacy"),target.life.legacy);
    console.log('GENESIS_MEMORY_OK 320 360 384, succession, alliance, group, moves, discovery gift, reload');
  }
  {
    await evaluate("if(document.querySelector('#single').hidden)document.querySelector('#pause').click()");
    await until("!document.querySelector('#single').hidden");
    const start=await evaluate('window.exportWorld()');
    await tap(center('[data-tab=history]'));await until("!document.querySelector('#history').hidden");
    await tap(center('#yearEntry'));
    await until("!document.querySelector('#yearSheet').hidden&&!!document.querySelector('#yearChart circle')");
    const fit=()=>evaluate(`(()=>{
      const box=document.querySelector('#yearSheet');
      return box.scrollWidth<=box.clientWidth+1&&[...box.querySelectorAll('button')].every(n=>n.scrollWidth<=n.clientWidth+1);
    })()`);
    for(const [width,height] of [[320,640],[360,740],[384,840]]){
      await metrics(width,height);await sleep(130);
      for(const n of [100,30,10]){
        const sel='[data-window="'+n+'"]';await tap(center(sel));
        assert.equal(await evaluate("document.querySelector('"+sel+"').getAttribute('aria-pressed')"),'true');
        assert.ok(await fit(),'journal overflow '+width);
      }
      for(const mode of ['stock','people','work']){
        await evaluate("(()=>{const x=document.querySelector('#yearMetric');x.value='"+mode+"';x.dispatchEvent(new Event('change'))})()");
        assert.ok(await fit(),'chart overflow '+mode+' '+width);
        const key=await evaluate("document.querySelector('#yearStamp').innerText");
        await tap(center('#yearChart'));
        assert.notEqual(await evaluate("document.querySelector('#yearStamp').innerText"),key);
        if(width!==360&&mode==='stock')await screenshot('journal-'+width);
      }
    }
    await evaluate("document.querySelector('#yearPast').scrollIntoView({block:'center'})");await sleep(230);
    await tap(center('#yearPast'));await until("document.querySelector('#yearPast').getAttribute('aria-pressed')==='true'&&!!document.querySelector('.dayDecision')");
    assert.ok(await fit());await screenshot('delays-384');
    await tap(center('#close'));await until("document.querySelector('#veil').hidden");
    assert.equal(await evaluate('window.exportWorld()'),start);
    await send('Page.reload',{ignoreCache:true});await sleep(510);
    await until("document.readyState==='complete'&&!!window.onWorldFrame");
    assert.deepEqual(await evaluate('JSON.parse(window.exportWorld()).world.life.continuity'),JSON.parse(start).world.life.continuity);
    console.log('GENESIS_LONGEVITY_OK 320 360 384, 10/30/100 days, stock, population, production, pauses, restart');
  }
  {
    await evaluate("if(document.querySelector('#single').hidden)document.querySelector('#pause').click()");
    await until("!document.querySelector('#single').hidden");
    const state=await evaluate("window.exportWorld()");
    await tap(center('[data-tab=home]'));
    await evaluate("document.querySelector('#addObject').scrollIntoView({block:'center'})");
    await sleep(260);await tap(center('#addObject'));
    await until("!document.querySelector('#objectSheet').hidden");
    await tap(center('#atlasOpen'));await until("!document.querySelector('#atlasSheet').hidden");
    const change=async(id,value)=>{
      await evaluate("(()=>{const v=document.querySelector('#"+id+"');v.value="+JSON.stringify(value)+";v.dispatchEvent(new Event(v.tagName==='INPUT'?'input':'change'))})()");
      await sleep(80);
    };
    const fit=()=>evaluate(`(()=>{
      const box=document.querySelector('#atlasSheet');
      return box.scrollWidth<=box.clientWidth+1&&[...box.querySelectorAll('button')].every(n=>n.scrollWidth<=n.clientWidth+1);
    })()`);
    for(const [width,height] of [[320,640],[360,740],[384,840]]){
      await metrics(width,height);await sleep(160);
      assert.equal(await evaluate("document.querySelectorAll('#atlasRows button').length"),12);
      assert.ok(await fit(),'atlas size '+width);await screenshot('atlas-'+width);
      await tap(center('#atlasNext'));
      assert.equal(await evaluate("document.querySelector('#atlasPage').innerText"),'2 / 84');
      await tap(center('#atlasPrev'));
      await change('atlasFamily','fruit');await change('atlasUse','plant');await change('atlasSearch','МАНДАРИН');
      assert.equal(await evaluate("document.querySelectorAll('#atlasRows button').length"),1);
      await tap(center('[data-sample="892"]'));
      await until("!document.querySelector('#atlasDetails').hidden");
      assert.ok(await fit(),'detail size '+width);
      assert.ok(await evaluate("document.querySelector('#atlasDetails').innerText.includes('Питательность')"));
      await screenshot('mandarin-'+width);
      await tap(center('#atlasBack'));await until("!document.querySelector('#atlasIndex').hidden");
      assert.equal(await evaluate("document.querySelector('#atlasSearch').value"),'МАНДАРИН');
      await tap(center('#atlasClear'));
    }
    await change('atlasSearch','неизвестнаявещь');
    assert.equal(await evaluate("document.querySelectorAll('#atlasRows button').length"),0);
    await change('atlasSearch','варенье барбариса');
    await tap(center('[data-sample="999"]'));await until("!document.querySelector('#atlasDetails').hidden");
    await tap(center('#atlasGive'));
    await until("document.querySelector('#veil').hidden&&!document.querySelector('#giftCancel').hidden");
    assert.equal(await evaluate("window.exportWorld()"),state);
    await evaluate("document.querySelector('#world').scrollIntoView({block:'center'})");await sleep(250);
    await tap(tile(38,69));
    const after=await objects();
    assert.equal(after.length,JSON.parse(state).world.objects.length+1);
    assert.equal(after.at(-1).i,999);
    assert.ok(after.at(-1).provenanceId&&after.at(-1).foodUid);
    await send('Page.reload',{ignoreCache:true});await sleep(510);
    await until("document.readyState==='complete'&&!!window.onWorldFrame");
    const kept=(await objects()).find(o=>o.provenanceId===after.at(-1).provenanceId);
    assert.equal(kept?.i,999);
    console.log('GENESIS_ATLAS_OK 320 360 384 · search, pagination, orchard, selection, gift 999, restart');
  }
  {
    const sample=require('./delivery42.cjs')();
    const w=JSON.parse(sample).world,study=w.life.fieldwork;
    await evaluate("if(document.querySelector('#single').hidden)document.querySelector('#pause').click()");
    await until("!document.querySelector('#single').hidden");
    assert.ok(await evaluate("window.importWorld("+JSON.stringify(sample)+")"));
    await tap(center('[data-tab=history]'));await until("!document.querySelector('#history').hidden");
    await evaluate("document.querySelector('#experimentEntry').scrollIntoView({block:'center'})");await sleep(245);
    await tap(center('#experimentEntry'));
    await until("!document.querySelector('#experimentSheet').hidden && !!document.querySelector('#roadGive')");
    const fit=()=>evaluate(`(()=>{
      const box=document.querySelector('#experimentSheet');
      return box.scrollWidth<=box.clientWidth+1&&[...box.querySelectorAll('button')].every(n=>n.scrollWidth<=n.clientWidth+1)
    })()`);
    assert.equal(await evaluate("document.querySelectorAll('.roadBar').length"),2);
    assert.ok(await evaluate("document.querySelector('.roadNote').textContent.includes('показал')"));
    for(const [width,height] of [[320,640],[360,740],[384,840]]){
      await metrics(width,height);await sleep(150);
      assert.ok(await fit(),'delivery report overflow '+width);
      await screenshot('journey-'+width);
    }
    await evaluate("document.querySelector('.roadLine.rejected').scrollIntoView({block:'center'})");await sleep(245);
    await tap(center('.roadLine.rejected'));
    await until("!!document.querySelector('.roadStory.bad')&&!document.querySelector('#roadGive')");
    assert.ok(await fit());await screenshot('declined-384');
    await evaluate("document.querySelector('.roadLine.student').scrollIntoView({block:'center'})");await sleep(245);
    await tap(center('.roadLine.student'));await until("!!document.querySelector('#roadGive')");
    assert.deepEqual(await evaluate('JSON.parse(window.exportWorld()).world.life.fieldwork'),study);
    await evaluate("document.querySelector('#roadGive').scrollIntoView({block:'center'})");await sleep(180);
    await tap(center('#roadGive'));
    await until("document.querySelector('#veil').hidden&&!document.querySelector('#giftCancel').hidden&&!document.querySelector('#home').hidden");
    await evaluate("document.querySelector('#world').scrollIntoView({block:'center'})");await sleep(260);
    await tap(tile(42,82));
    await until("document.querySelector('#giftCancel').hidden");
    let copy=await evaluate('JSON.parse(window.exportWorld()).world');
    assert.equal(copy.tick,w.tick);assert.equal(copy.objects.length,w.objects.length+2);
    assert.equal(copy.life.fieldwork.rigs.length,study.rigs.length+1);
    assert.deepEqual(copy.life.fieldwork.stats,study.stats);
    assert.deepEqual(copy.life.discoveries,w.life.discoveries);
    await screenshot('equipment-384');
    await send('Page.reload',{ignoreCache:true});await sleep(520);
    await until("document.readyState==='complete'&&!!window.onWorldFrame");
    assert.deepEqual(await evaluate('JSON.parse(window.exportWorld()).world.life.fieldwork'),copy.life.fieldwork);
    console.log('GENESIS_FIELDWORK_OK 320 360 384 · trial, refusal, lesson, delivery, gift, restore');
  }
  {
    const sample=require('./insight43.cjs')();
    const w=JSON.parse(sample).world,insight=w.life.learning.history[0];
    assert.equal(insight.idea.basis,'analogy');
    assert.notEqual(insight.idea.from,insight.id);
    assert.ok(insight.earlier.cost+insight.earlier.extra>insight.earlier.plain*.94);
    assert.ok(insight.cost+insight.extra<=insight.plain*.94);
    const d=w.life.discoveries.entries.find(x=>x.parts.join()===insight.parts.join()&&x.tick===insight.tick);
    assert.ok(d&&d.by[0]===insight.id);
    if(await evaluate("document.querySelector('#single').hidden"))await tap(center('#pause'));
    await until("!document.querySelector('#single').hidden");
    assert.ok(await evaluate("window.importWorld("+JSON.stringify(sample)+")"));
    await tap(center('[data-tab=history]'));await until("!document.querySelector('#history').hidden");
    const focus=async select=>{
      await evaluate("document.querySelector("+JSON.stringify(select)+").scrollIntoView({block:'center'})");
      await sleep(250);await tap(center(select));
    };
    await focus('#thoughtEntry');
    await until("!document.querySelector('#thoughtSheet').hidden&&!!document.querySelector('#lessonGive')");
    const fits=()=>evaluate(`(()=>{
      const page=document.querySelector('#thoughtSheet');
      return page.scrollWidth<=page.clientWidth+1&&[...page.querySelectorAll('button')].every(n=>n.scrollWidth<=n.clientWidth+1)
    })()`);
    const story=await evaluate("document.querySelector('.learnStory').innerText");
    assert.ok(story.includes('Замена материала')&&story.includes('Совет от '+insight.idea.from)&&story.includes('не окупилось'));
    for(const [width,height] of [[320,640],[360,740],[384,840]]){
      await metrics(width,height);await sleep(190);assert.ok(await fits(),'thought layout '+width);
      await screenshot('learning-'+width);
    }
    await focus('#thoughtLessons');await until("!!document.querySelector('.learnLesson')");
    assert.ok(await fits());
    assert.ok((await evaluate("document.querySelector('#thoughtSheet').textContent")).includes('нашёл полезную замену'));
    await screenshot('lessons-384');
    await focus('.practiceToggle');
    await until("document.querySelector('.practiceToggle').getAttribute('aria-pressed')==='true'");
    assert.ok(await evaluate("!!document.querySelector('.learnLesson .practiceTrip')"));
    for(const width of [320,360,384]){
      await metrics(width,width===384?840:740);await sleep(200);
      assert.ok(await fits(),'practice layout '+width);
      await evaluate("document.querySelector('#sheet').scrollTop=0");await sleep(175);
      await screenshot('practice-'+width);
    }
    await focus('#thoughtDecisions');await until("!!document.querySelector('.learnRow')");
    await focus('.learnRow[data-basis=test]');
    assert.ok(await fits());
    await focus('.learnRow[data-basis=analogy]');await until("!!document.querySelector('#lessonGive')");
    assert.deepEqual(await evaluate('JSON.parse(window.exportWorld()).world.life.learning'),w.life.learning);
    await focus('#lessonGive');
    await until("document.querySelector('#veil').hidden&&!document.querySelector('#giftCancel').hidden&&!document.querySelector('#home').hidden");
    await evaluate("document.querySelector('#world').scrollIntoView({block:'center'})");await sleep(260);
    await tap(tile(45,85));await until("document.querySelector('#giftCancel').hidden");
    const saved=await evaluate('JSON.parse(window.exportWorld()).world');
    assert.equal(saved.tick,w.tick);assert.equal(saved.objects.length,w.objects.length+2);
    assert.deepEqual(saved.life.learning,w.life.learning);assert.deepEqual(saved.life.discoveries,w.life.discoveries);
    assert.equal(saved.life.fieldwork.rigs.length,w.life.fieldwork.rigs.length+1);
    await send('Page.reload',{ignoreCache:true});await sleep(520);
    await until("document.readyState==='complete'&&!!window.onWorldFrame");
    assert.deepEqual(await evaluate('JSON.parse(window.exportWorld()).world.life.learning'),w.life.learning);
    console.log('GENESIS_LEARNING_OK 320 360 384 · mentor, substitution, retest, gift, restore');
  }
  {
    const sample=require('./portraits44.cjs')(),w=JSON.parse(sample).world,v=w.life.characters;
    assert(v.people.C2.events.some(e=>e.kind==='shared'&&e.to==='C3'));
    assert.equal(v.people.C4.choices[0].base,'trader');
    assert.equal(v.people.C4.choices[0].plan,'researcher');
    if(await evaluate("document.querySelector('#single').hidden"))await tap(center('#pause'));
    await until("!document.querySelector('#single').hidden");
    assert.ok(await evaluate("window.importWorld("+JSON.stringify(sample)+")"));
    await tap(center('[data-tab=history]'));await until("!document.querySelector('#history').hidden");
    const focus=async selector=>{
     await evaluate("document.querySelector("+JSON.stringify(selector)+").scrollIntoView({block:'center'})");
     await sleep(215);await tap(center(selector));
    };
    await focus('#characterEntry');
    await until("!document.querySelector('#characterSheet').hidden&&!!document.querySelector('#soulPick1')");
    const roster=()=>evaluate("[...document.querySelectorAll('.soulCard')].map(n=>n.dataset.resident)");
    assert.deepEqual(await roster(),['C2','C4']);
    assert.ok((await evaluate("document.querySelector('.soulNote').textContent")).includes('Перевесила личная цель'));
    const fit=()=>evaluate("['#characterSheet','.soulCard','.soulWish','.soulMood','.soulIntro','.soulNote'].every(q=>[...document.querySelectorAll(q)].every(n=>n.scrollWidth<=n.clientWidth+1))");
    for(const [width,height] of [[320,640],[360,740],[384,840]]){
      await metrics(width,height);await sleep(180);
      assert.ok(await fit(),'character overflow at '+width);
      await screenshot('characters-'+width);
    }
    const pick=async (i,id)=>{
      await evaluate("(()=>{const q=document.querySelector('#soulPick"+i+"');q.value='"+id+"';q.dispatchEvent(new Event('change',{bubbles:true}))})()");
    };
    await pick(0,'C4');assert.deepEqual(await roster(),['C4','C2']);
    await pick(0,'A');assert.deepEqual(await roster(),['A','C2']);
    assert.ok(await fit());
    await tap(center('#close'));await until("document.querySelector('#veil').hidden");
    await tap(center('[data-tab=mind]'));await until("!document.querySelector('#mind').hidden");
    await tap(center('[data-lens=voice]'));await focus('#characterMind');
    await until("!document.querySelector('#characterSheet').hidden");
    assert(['A','B'].includes((await roster())[0]));
    const after=await evaluate('JSON.parse(window.exportWorld()).world');
    assert.equal(after.tick,w.tick);assert.deepEqual(after.life.characters,v);
    assert.deepEqual(after.life.discoveries,w.life.discoveries);
    await tap(center('#close'));
    await send('Page.reload',{ignoreCache:true});await sleep(540);
    await until("document.readyState==='complete'&&!!window.onWorldFrame");
    assert.deepEqual(await evaluate('JSON.parse(window.exportWorld()).world.life.characters'),v);
    console.log('GENESIS_CHARACTERS_OK 320 360 384 · comparison, swap, choice, teacher, restart');
  }
  {
    const r=require('./mentor46.cjs')();
    r('advance46(140)');
    const sample=r('exportWorld()');
    if(await evaluate("document.querySelector('#single').hidden"))await tap(center('#pause'));
    await until("!document.querySelector('#single').hidden");
    assert.ok(await evaluate("window.importWorld("+JSON.stringify(sample)+")"));
    await tap(center('[data-tab=history]'));await until("!document.querySelector('#history').hidden");
    for(const q of ['#thoughtEntry','#thoughtMentors']){
     await evaluate("document.querySelector('"+q+"').scrollIntoView({block:'center'})");
     await sleep(220);await tap(center(q));
    }
    await until("!!document.querySelector('.mentorCard .practiceTrip')");
    for(const [w,h] of [[320,640],[360,740],[384,840]]){
      await metrics(w,h);await sleep(200);
      assert.ok(await evaluate("['#thoughtSheet','.mentorCard','.mentorPair','.mentorTab'].every(q=>[...document.querySelectorAll(q)].every(e=>e.scrollWidth<=e.clientWidth+1))"));
      await screenshot('mentors-'+w);
    }
    assert.deepEqual(await evaluate('JSON.parse(window.exportWorld()).world.life.learning'),JSON.parse(sample).world.life.learning);
    console.log('GENESIS_MENTORS_OK');
  }
  {
    await tap(center('#close'));await until("document.querySelector('#veil').hidden");
    const sample=require('./valley50.cjs')();
    const before=JSON.parse(sample).world.life.realms;
    assert.ok(await evaluate("window.importWorld("+JSON.stringify(sample)+")"));
    await tap(center('[data-tab=history]'));await until("!document.querySelector('#history').hidden");
    const visit=async q=>{
      await evaluate("document.querySelector("+JSON.stringify(q)+").scrollIntoView({block:'center'})");
      await sleep(245);await tap(center(q));await sleep(160);
    };
    await visit('#valleyEntry');await until("!!document.querySelector('.vlMap')");
    for(const [w,h] of [[320,640],[360,740],[384,840]]){
      await metrics(w,h);await sleep(240);
      for(const n of [0,1,2,3,4,5]){
        await visit('[data-valley="'+n+'"]');
        assert.ok(await evaluate("document.querySelector('[data-valley=\\\""+n+"\\\"]').getAttribute('aria-pressed')==='true'"));
        assert.ok(await evaluate("['#valleySheet','.vlHero','.vlLine','.vlTabs','.vlAction'].every(q=>[...document.querySelectorAll(q)].every(e=>e.scrollWidth<=e.clientWidth+1))"),'valley overflow '+w+' tab '+n);
        if(w===384||!n)await screenshot('valley-'+w+'-'+n);
        if(n===5&&w===384){
          assert.ok(await evaluate("document.querySelector('#valleySheet').textContent.includes('Как меняют инструменты')"));
          await evaluate("[...document.querySelectorAll('#valleySheet article')].find(e=>e.textContent.includes('Как меняют инструменты')).scrollIntoView({block:'start'})");
          await sleep(300);await screenshot('genesis-workshop');
        }
      }
    }
    assert.deepEqual(await evaluate('JSON.parse(window.exportWorld()).world.life.realms'),before);
    await tap(center('#close'));await until("document.querySelector('#veil').hidden");
    await tap(center('[data-tab=home]'));await sleep(350);
    await screenshot('valley-map');
    await send('Page.reload',{ignoreCache:true});await sleep(600);
    await until("document.readyState==='complete'&&!!window.onWorldFrame");
    assert.deepEqual(await evaluate('JSON.parse(window.exportWorld()).world.life.realms'),before);
    console.log('GENESIS_VALLEY_OK');
  }
  {
    const R=require('../ui/united.js'),w=R.start(6,{previous:true});
    while(w.tick<20149)R.step(w);
    R.upgrade(w);const data=JSON.stringify({format:'genesis-world-1',world:{tick:w.tick,united:w}});
    assert.ok(await evaluate("paused=true;window.importWorld("+JSON.stringify(data)+")"));
    await until("document.body.classList.contains('united80')&&document.querySelector('#uStats').textContent.length>0");
    for(const [width,height] of [[320,640],[360,740],[384,840]]){
      await metrics(width,height);await sleep(170);
      assert.ok(await evaluate("document.documentElement.scrollWidth<=innerWidth+1"));
      if(width===384)await screenshot('united-map');
    }
    await tap(center('[data-scope=trails]'));
    await until("!document.querySelector('#uPaths').hidden&&document.querySelector('#uPaths .trProof').innerText.includes('7580')");
    for(const [width,height] of [[320,640],[360,740],[384,840]]){
      await metrics(width,height);await sleep(160);
      assert(await evaluate("document.documentElement.scrollWidth<=innerWidth+1"));
      assert.equal(await evaluate("document.querySelectorAll('#uPaths [data-trail]').length"),8);
      if(width===384)await screenshot('trails-map');
    }
    const trTap=async q=>{
     await evaluate("document.querySelector("+JSON.stringify(q)+").scrollIntoView({block:'center',behavior:'instant'})");
     await sleep(150);await tap(center(q))
    };
    const pinSpot=p=>evaluate('(()=>{const b=document.querySelector("#uMap").getBoundingClientRect();return {x:b.x+b.width*'+p.x+'/360,y:b.y+b.height*'+p.y+'/280}})()');
    await tap(pinSpot(w.trails.spots[0]));await until("document.querySelector('#uPaths .trSelected').textContent.includes('Малинник')");
    await tap(pinSpot(w.trails.spots[1]));await until("document.querySelector('#uPaths .trSelected').textContent.includes('Тихий ключ')");
    await evaluate("document.querySelector('#uPaths .trProof').scrollIntoView({block:'center',behavior:'instant'})");
    await sleep(150);await screenshot('trails-witness');
    await trTap('#uPaths .trProof [data-track="U42"]');
    await until("!document.querySelector('#uList').hidden&&document.querySelector('#uProfile').textContent.includes('U42')");
    await trTap('#uStory [data-trail="1"]');
    await until("!document.querySelector('#uAtlas').hidden&&!document.querySelector('#uPaths').hidden");
    await tap(center('[data-scope=lab]'));await until("document.querySelector('[data-experiment=routes]')!=null");
    await tap(center('[data-experiment=routes]'));
    await until("document.querySelectorAll('.cxRow').length===36");
    assert.deepEqual(await evaluate("Array.from(document.querySelectorAll('.cxRow')[3].children,x=>x.textContent)"),['Пропущено пайков','0','28']);
    await screenshot('trails-compare');assert.equal(await evaluate('window.exportWorld()'),data);
    console.log('GENESIS_TRAILS_OK discovery, relay, personal map, paired worlds');
    await tap(center('[data-pane=map]'));
    await tap(center('[data-scope=food]'));await until("document.querySelector('[data-scope=food]').getAttribute('aria-pressed')==='true'");
    await tap(center('[data-scope=lab]'));await until("document.querySelector('[data-experiment=works]')!=null");
    await tap(center('[data-experiment=works]'));await until("document.querySelectorAll('.cxRow').length===36");
    await screenshot('communities-compare');
    assert.equal(await evaluate('window.exportWorld()'),data);
    await tap(center('[data-pane=homes]'));await until("document.querySelectorAll('.cxTown').length===4");
    await tap(center('[data-village="2"]'));await until("document.querySelectorAll('.cxTown').length===1");
    await screenshot('communities-settlement');
    await tap(center('[data-pane=history]'));await until("!!document.querySelector('#uInfo svg')");
    await tap(center('[data-pane=map]'));await tap(center('[data-scope=map]'));
    console.log('GENESIS_COMMONS_OK reserves, comparison, 4 homes, seasonal records and snapshot isolation');
    await trTap('#uFocus');await until("!document.querySelector('#uList').hidden");
    await trTap('#uQuestion button');await until("document.querySelector('#uAnswer').textContent.length>0");
    await tap(center('[data-pane=craft]'));await sleep(160);await screenshot('united-work');
    for(const p of ['homes','history','map'])await tap(center('[data-pane='+p+']'));
    assert.equal(await evaluate('window.exportWorld()'),data);
    await tap(center('#uGift'));await tap(center('[data-item="0"]'));await tap(center('#uMap'));
    await until('JSON.parse(exportWorld()).world.united.totals.gifts===1');
    await tap(center('#openData'));await until("document.querySelector('[data-cmd=away]')!=null");
    const before=await evaluate('exportWorld()');
    await send('Page.reload',{ignoreCache:true});await sleep(600);
    await until("document.readyState==='complete'&&document.body.classList.contains('united80')");
    assert.equal(await evaluate('exportWorld()'),before);
    // This test owns a private, temporary Chrome profile. Simulate the native bridge on first launch.
    await send('Page.addScriptToEvaluateOnNewDocument',{source:'localStorage.removeItem("genesis01");localStorage.removeItem("genesis.previous.v1");window.GenesisAI={ready:()=>false,hasModel:()=>false,isModelEnabled:()=>false}'});
    await send('Page.reload',{ignoreCache:true});await sleep(500);
    await until("document.readyState==='complete'&&document.body.classList.contains('united80')");
    assert.equal(await evaluate('JSON.parse(exportWorld()).world.united.people.length'),1);
    await tap(center('#uPause'));await until("paused===true");
    await screenshot('united-first');
    // One running 80.0 world with a loaded courier. Preserve the original before conversion.
    const fixture=JSON.stringify(require('./fixtures/united80.json').world);
    const {identifier}=await send('Page.addScriptToEvaluateOnNewDocument',{source:'localStorage.setItem("genesis01",'+JSON.stringify(fixture)+');window.GenesisAI={ready:()=>false,hasModel:()=>false,isModelEnabled:()=>false}'});
    await send('Page.reload',{ignoreCache:true});await sleep(500);
    await until("document.readyState==='complete'&&document.body.classList.contains('united80')");
    assert.equal(await evaluate("JSON.parse(exportWorld()).world.united.v"),600);
    const original80=await evaluate("localStorage.getItem('genesis.before100')");
    assert.equal(original80,fixture);
    await send('Page.removeScriptToEvaluateOnNewDocument',{identifier});
    console.log('GENESIS_80_UPGRADE_OK');
    const prior=JSON.stringify(require('./fixtures/united100.json').world);
    // Seed the full storage state for this separate file:// launch, as for 200 below.
    const init100=await send('Page.addScriptToEvaluateOnNewDocument',{source:
      'localStorage.setItem("genesis.before100",'+JSON.stringify(original80)+');'+
      'localStorage.setItem("genesis01",'+JSON.stringify(prior)+');'});
    await send('Page.reload',{ignoreCache:true});await sleep(500);
    await until("document.readyState==='complete'&&document.body.classList.contains('united80')");
    assert.equal(await evaluate("JSON.parse(exportWorld()).world.united.v"),600);
    assert.equal(await evaluate("localStorage.getItem('genesis.before120')"),prior);
    assert.equal(await evaluate("localStorage.getItem('genesis.before100')"),fixture);
    await send('Page.removeScriptToEvaluateOnNewDocument',{identifier:init100.identifier});
    await tap(center('#openData'));await until("!!document.querySelector('[data-cmd=restore100]')");
    console.log('GENESIS_100_UPGRADE_OK');
    // No hook into the live simulation. Load a real 120.0 save on a clean start.
    const raw120=JSON.stringify(require('./fixtures/united120.json').world);
    const init120=await send('Page.addScriptToEvaluateOnNewDocument',{source:'localStorage.setItem("genesis01",'+JSON.stringify(raw120)+');'});
    await send('Page.reload',{ignoreCache:true});await sleep(550);
    await until("document.readyState==='complete'&&document.body.classList.contains('united80')");
    assert.equal(await evaluate("JSON.parse(exportWorld()).world.united.v"),600);
    assert.equal(await evaluate("localStorage.getItem('genesis.before200')"),raw120);
    await send('Page.removeScriptToEvaluateOnNewDocument',{identifier:init120.identifier});
    await tap(center('#openData'));await until("!!document.querySelector('[data-cmd=restore120]')");
    console.log('GENESIS_120_UPGRADE_OK');
    const gen=R.start(6,{classic200:true});while(gen.tick<26057)R.step(gen);
    R.upgrade(gen);const packed=JSON.stringify({format:'genesis-world-1',world:{tick:gen.tick,united:gen}});
    assert.ok(await evaluate("paused=true;window.importWorld("+JSON.stringify(packed)+")"));
    await until("!document.querySelector('#uAtlas').hidden");
    await trTap('#uBanks [data-bank="1"]');
    await until("document.querySelector('#uBanks [data-bank=\"1\"]').getAttribute('aria-pressed')==='true'");
    assert.ok(await evaluate("document.querySelector('#uFocus').textContent.includes('Утёс')||/Перевал|Заря|Маяк/.test(document.querySelector('#uFocus').textContent)"));
    const widthFits=async()=>assert.ok(await evaluate("document.documentElement.scrollWidth<=innerWidth+1&& !document.querySelector('#union80').innerText.includes('undefined')"));
    for(const [width,height] of [[320,640],[360,740],[384,840]]){
      await metrics(width,height);await sleep(110);await widthFits();
      if(width===384)await screenshot('east-map');
    }
    await trTap('[data-scope=trails]');await until("!!document.querySelector('#uPaths .trSelected')");
    const pin=gen.trails.spots.find(p=>p.at>=4&&p.founder);
    await tap(pinSpot({...pin,x:pin.x-360}));
    assert.ok((await evaluate("document.querySelector('#uPaths .trSelected').innerText")).includes(pin.name));
    await trTap('#uBanks [data-era=ford]');
    await until("document.querySelectorAll('.hzPlanks .done').length===10");
    await screenshot('east-bridge');
    for(const tab of ['jobs','shop','ally']){
      await trTap('#uInfo [data-era='+tab+']');
      await until("document.querySelector('#uInfo [data-era="+tab+"]').getAttribute('aria-pressed')==='true'");
      for(const [width,height] of [[320,640],[360,740],[384,840]]){
        await metrics(width,height);await sleep(100);await widthFits();
        if(width===384)await screenshot('east-'+tab);
      }
      if(tab==='jobs'){
        assert.equal(await evaluate("document.querySelectorAll('#uInfo .hzHome').length"),56);
        await trTap('#uInfo [data-skill="0"]');
        assert.equal(await evaluate("document.querySelectorAll('#uInfo .hzHome').length"),gen.people.filter(a=>a.trade.role===0).length)
      }
      if(tab==='shop'){
        assert.ok((await evaluate("document.querySelector('#uInfo .hzHero').innerText")).includes('№49'));
        await trTap('#uInfo [data-workshop="3"]');
        assert.equal(await evaluate("document.querySelectorAll('#uInfo h2').length"),2)
      }
    }
    await trTap('[data-pane=map]');await trTap('[data-scope=lab]');await trTap('[data-experiment=devices]');
    await until("document.querySelectorAll('.cxRow').length===36");
    assert.deepEqual(await evaluate("Array.from(document.querySelectorAll('.cxRow')[3].children,x=>x.textContent)"),['Пропущено пайков','6','83']);
    assert.equal(await evaluate('window.exportWorld()'),packed);
    await trTap('[data-pane=map]');await trTap('#uGift');await trTap('[data-item="12"]');
    await evaluate("window.scrollTo(0,0)");await sleep(100);await tap(center('#uMap'));
    await until("JSON.parse(exportWorld()).world.united.loose.some(x=>x.item.special==='book'&&x.x>360)");
    console.log('GENESIS_200_OK two banks, physical gifts, professionals, bridge, designs, pacts, 40-day comparison');
    // Test a first Android-style launch from the published 200.0 trajectory.
    const old200=JSON.stringify(require('./fixtures/united200.json').world);
    // Fresh file:// document. Supply the complete pre-upgrade storage image
    // including the earlier restore point, independently of browser cache eviction.
    const before200=await evaluate("localStorage.getItem('genesis.before200')");
    assert.ok(before200===raw120,'The 120.0 restore point survived activity in the 200.0 scenario');
    const init200=await send('Page.addScriptToEvaluateOnNewDocument',{source:
      'localStorage.setItem("genesis.before200",'+JSON.stringify(before200)+');'+
      'localStorage.setItem("genesis01",'+JSON.stringify(old200)+');'});
    await send('Page.reload',{ignoreCache:true});await sleep(600);
    await until("document.readyState==='complete'&&document.body.classList.contains('united80')");
    assert.equal(await evaluate("JSON.parse(exportWorld()).world.united.v"),600);
    assert.equal(await evaluate("localStorage.getItem('genesis.before300')"),old200);
    assert.equal(await evaluate("localStorage.getItem('genesis.before200')"),raw120);
    await send('Page.removeScriptToEvaluateOnNewDocument',{identifier:init200.identifier});
    await tap(center('#openData'));await until("!!document.querySelector('[data-cmd=restore200]')");
    console.log('GENESIS_200_UPGRADE_OK');
    const current300=R.start(6,{classic300:true});while(current300.tick<28989)R.step(current300);
    R.upgrade(current300);const raw300=JSON.stringify({format:'genesis-world-1',world:{tick:current300.tick,united:current300}});
    assert.ok(await evaluate("paused=true;window.importWorld("+JSON.stringify(raw300)+")"));
    await until("!document.querySelector('#uAtlas').hidden&&document.querySelector('#uCrew').innerText.includes('Артели')");
    await widthFits();await screenshot('artel-map');
    await trTap('#uCrew');
    await until("document.querySelector('#uInfo .arProof')?.innerText.includes('№434')");
    const groupShot=async id=>{
      for(const [width,height] of [[320,640],[360,740],[384,840]]){
        await metrics(width,height);await sleep(120);await widthFits();
        if(width===384)await screenshot('artel-'+id)
      }
    };
    await groupShot('water');
    await trTap('[data-tank="7"]');await until("document.querySelector('.arLake').innerText.includes('МАЯК')");
    await trTap('[data-tank="0"]');await until("document.querySelector('.arLake').innerText.includes('РОЩА')");
    await trTap('.arNav [data-board=crew]');await until("!!document.querySelector('.arPair [data-track]')");
    await groupShot('pairs');
    await trTap('.arPair [data-track]');await until("!document.querySelector('#uList').hidden&&!!document.querySelector('#uStory [data-board=crew]')");
    await trTap('#uStory [data-board=crew]');await trTap('.arNav [data-board=aid]');
    await until("document.querySelector('.arProof')?.innerText.includes('U128')&&document.querySelector('.arProof').innerText.includes('U135')");
    await groupShot('supply');
    await trTap('.arNav [data-board=research]');await until("document.querySelector('.arProof')?.innerText.includes('58 → 59')");
    await groupShot('research');await trTap('.arNav [data-board=water]');
    await trTap('[data-trial=irrigation]');
    await until("document.querySelectorAll('.cxRow').length===36");
    assert.deepEqual(await evaluate("Array.from(document.querySelectorAll('.cxRow')[35].children,x=>x.textContent)"),['Собрано от полива','93','6']);
    assert.equal(await evaluate('window.exportWorld()'),raw300);
    await trTap('[data-pane=map]');
    await evaluate("window.scrollTo(0,0)");await sleep(120);
    await tap(pinSpot({x:65,y:68}));await until("!document.querySelector('#uInfo').hidden&&!!document.querySelector('#uInfo .arLake')");
    assert.equal(await evaluate('window.exportWorld()'),raw300);
    console.log('GENESIS_300_OK eight tanks, numbered reserves, working pairs, meal receipts, refits and side-by-side irrigation');
    // Migrate an exact 300 schema without any 400 state. The engine tests
    // separately verify byte-for-byte native restoration of this backup.
    const prior300=R.start(32,{isolated:true,classic300:true});while(prior300.tick<2640)R.step(prior300);
    delete prior300.ego;prior300.v=300;
    const snapshot300=JSON.stringify({tick:prior300.tick,united:prior300});
    const boot400=await send('Page.addScriptToEvaluateOnNewDocument',{source:'localStorage.setItem("genesis01",'+JSON.stringify(snapshot300)+');'});
    await send('Page.reload',{ignoreCache:true});await sleep(650);
    await until("document.readyState==='complete'&&document.body.classList.contains('united80')");
    assert.equal(await evaluate("localStorage.getItem('genesis.before400')"),snapshot300);
    await send('Page.removeScriptToEvaluateOnNewDocument',{identifier:boot400.identifier});
    await tap(center('#openData'));await until("!!document.querySelector('[data-cmd=restore300]')");
    const saved400=JSON.stringify(require('./fixtures/united400.json').world);
    const boot401=await send('Page.addScriptToEvaluateOnNewDocument',{source:
      'localStorage.setItem("genesis.before400",'+JSON.stringify(snapshot300)+');'+
      'localStorage.setItem("genesis01",'+JSON.stringify(saved400)+');'});
    await send('Page.reload',{ignoreCache:true});await sleep(650);
    await until("document.readyState==='complete'&&document.body.classList.contains('united80')");
    assert.equal(await evaluate("localStorage.getItem('genesis.before401')"),saved400);
    assert.equal(await evaluate("localStorage.getItem('genesis.before400')"),snapshot300);
    await send('Page.removeScriptToEvaluateOnNewDocument',{identifier:boot401.identifier});
    await tap(center('#openData'));await until("!!document.querySelector('[data-cmd=restore400]')");
    const exp=R.start(6);while(exp.tick<23280)R.step(exp);
    R.upgrade(exp);const raw400=JSON.stringify({format:'genesis-world-1',world:{tick:exp.tick,united:exp}});
    assert.ok(await evaluate("paused=true;window.importWorld("+JSON.stringify(raw400)+")"));
    await until("!document.querySelector('#uAtlas').hidden&&document.querySelector('#uEgo')?.textContent.includes('Разум EGO')");
    await widthFits();await screenshot('ego-map');await trTap('#uEgo');
    await until("!!document.querySelector('.egCase .egCompare')");
    await groupShot('ego-trials');
    await trTap('.egNav [data-ego=route]');await until("!!document.querySelector('.rtHead')");
    await groupShot('ego-route');
    await trTap('[data-brain=fork]');await until("!!document.querySelector('.rtProof')");
    const proof=R.ego.compareRoutes(exp);
    assert.deepEqual(await evaluate("Array.from(document.querySelectorAll('.rtProof .rtRow')[1].querySelectorAll('b'),e=>Number(e.textContent))"),proof.rows.map(r=>r.tried));
    assert.equal(await evaluate('window.exportWorld()'),raw400);
    await groupShot('ego-forks');await trTap('[data-brain=closeFork]');
    await until("!document.querySelector('.rtProof')");
    console.log('GENESIS_401_OK migration, signals, branch parity, non-destructive 10-day trial');
    for(const [k,sel] of [['mind','.egNet'],['world','.egPlot'],['dev','.egCode']]){
      await trTap('.egNav [data-ego='+k+']');
      await until('!!document.querySelector('+JSON.stringify(sel)+')');
      await groupShot('ego-'+k);
    }
    assert.equal(await evaluate('window.exportWorld()'),raw400);
    await trTap('[data-brain=auto]');
    assert.equal(await evaluate('JSON.parse(exportWorld()).world.united.ego.auto'),false);
    await trTap('[data-brain=auto]');
    assert.equal(await evaluate('window.exportWorld()'),raw400);
    await trTap('[data-pane=map]');
    await trTap('#uDemo');
    await until("document.querySelector('#egoSample')?.dataset.ready==='yes'");
    const inside=q=>"document.querySelector('#egoSample').shadowRoot.querySelector("+JSON.stringify(q)+")";
    assert.equal(await evaluate(inside('#day')+".textContent"),'День 59');
    await screenshot('experience');
    await evaluate(inside('#ten')+".click()");
    await until(inside('#day')+".textContent==='День 69'");
    assert.equal(await evaluate(inside('#title')+".textContent"),'Жёлоб двух потоков');
    assert.equal(await evaluate(inside('#start')+".textContent"),'36');
    assert.equal(await evaluate(inside('#end')+".textContent"),'38');
    assert.equal(await evaluate(inside('#left')+".textContent"),'1');
    assert.equal(await evaluate(inside('#right')+".textContent"),'0');
    assert.equal(await evaluate(inside('#was')+".hidden"),false);
    await screenshot('experience-result');
    await evaluate(inside('#chair')+".click()");
    await until(inside('#experiment')+".dataset.result==='changed'");
    assert.ok(await evaluate(inside('#experiment')+".textContent.includes('U12')"));
    await evaluate(inside('#experiment')+".scrollIntoView({block:'center'})");
    await sleep(150);await screenshot('experience-chair');
    await evaluate(inside('#weights')+".click()");
    await until(inside('#experiment')+".textContent.includes('Начальные веса')");
    assert.equal(await evaluate(inside('#experiment')+".dataset.result"),'changed');
    assert.equal(await evaluate(inside('#day')+".textContent"),'День 69');
    console.log('GENESIS_PAIR_OK single chair and initial-weight comparisons');
    await evaluate(inside('#exit')+".click()");
    assert.equal(await evaluate("window.exportWorld()"),raw400);
    assert.equal(await evaluate("spanLocks.has('ego-sample')"),false);
    console.log('GENESIS_DEMO_OK 52121 independent simulation, changed project, return to untouched world');
    // Run the village on an isolated world, then check Android stand-alone export.
    await trTap('#uBuild700');
    await until("document.querySelector('#dock700')?.dataset.ready==='yes'");
    const dk=q=>"document.querySelector('#dock700').shadowRoot.querySelector("+JSON.stringify(q)+")";
    assert.equal(await evaluate(dk('#badge')+".innerText"),'В игре №2');
    await screenshot('ego-dev700');
    await evaluate(dk('#java')+'.click()');
    assert.ok(await evaluate(dk('#code')+".textContent.includes('int score')"));
    await evaluate(dk('#diff')+'.click()');await sleep(170);
    await screenshot('ego-source700');
    await evaluate(dk('#back')+'.click()');
    assert.equal(await evaluate('window.exportWorld()'),raw400);
    assert.equal(await evaluate("spanLocks.has('dock700')"),false);
    console.log('GENESIS_DOCK_700_OK code and intact world');
    await trTap('#uVillage');
    await until("document.querySelector('#village600')?.dataset.ready==='yes'");
    const vc=q=>"document.querySelector('#village600').shadowRoot.querySelector("+JSON.stringify(q)+")";
    const vcClick=async q=>evaluate(vc(q)+".click()");
    const freshVillage=await evaluate("window.buildWorkshop()");
    assert.ok(freshVillage.includes("GenesisVillage.mount(document"));
    await vcClick('#demo');
    await until(vc('#day')+".textContent==='День 44'&&!"+vc('#ten')+".disabled");
    await screenshot('village-sample');
    await vcClick('#ten');
    await until(vc('#day')+".textContent==='День 54'&&!"+vc('#ten')+".disabled");
    assert.ok(await evaluate(vc('#plate')+".textContent.includes('№2')"));
    await vcClick('[data-tab="2"]');
    assert.equal(await evaluate(vc('#panel')+".querySelectorAll('.gauge').length"),5);
    assert.ok(await evaluate("!/(NaN|undefined)/.test("+vc('#panel')+".textContent)"));
    await evaluate(vc('#panel')+".scrollIntoView({block:'start'})");await sleep(200);
    await screenshot('village-policy');
    await vcClick('#ten');
    await until(vc('#day')+".textContent==='День 64'&&!"+vc('#ten')+".disabled");
    assert.ok(await evaluate(vc('#news')+".textContent.includes('Автоматически')"));
    assert.equal(await evaluate(vc('#panel')+".querySelectorAll('.gauge').length"),3);
    assert.ok(await evaluate(vc('#news')+".textContent.includes('Порции')"));
    await evaluate(vc('#news')+".scrollIntoView({block:'center'})");await sleep(200);
    await screenshot('village-return');
    await vcClick('#exit');
    assert.equal(await evaluate('window.exportWorld()'),raw400);
    console.log('GENESIS_600_OK live workshop, experiment, automatic adoption and rollback');
    await trTap('#uForge');
    await until("!!document.querySelector('.fgModule')");
    assert.equal(await evaluate("document.querySelectorAll('.fgModule').length"),exp.ego.forge.code.length);
    await groupShot('forge');
    await trTap('[data-rule="0"]');
    await until("!!document.querySelector('.fgDetail')");
    await trTap('[data-forge=compare]');
    await until("!!document.querySelector('.fgProof')");
    const pair=R.forge.trial(exp);
    assert.deepEqual(await evaluate("Array.from(document.querySelectorAll('.fgProof .fgLine')[2].querySelectorAll('b'),e=>Number(e.textContent))"),[pair.a.miss,pair.b.miss]);
    await groupShot('forge-pair');
    await trTap('[data-fgpage=code]');await trTap('[data-forge=source]');
    await until("!!document.querySelector('.fgSource')");
    await groupShot('forge-source');await trTap('[data-fgpage=log]');
    await until("!!document.querySelector('.fgVerdict')");await groupShot('forge-history');
    assert.equal(await evaluate('window.exportWorld()'),raw400);
    await trTap('[data-pane=map]');
    await evaluate("document.querySelector('#uMap').scrollIntoView({block:'center',behavior:'instant'})");
    await tap(pinSpot(R.forge.pos(exp.homes[0])));
    await until("!!document.querySelector('.fgModule')");
    assert.equal(await evaluate('window.exportWorld()'),raw400);
    console.log('GENESIS_500_OK neural module, generated controls, live map, paired trial, untouched world');
    // Protocol-only Android stub. No model files in CI.
    await evaluate("GenesisAI.ready=()=>true;GenesisAI.hasModel=()=>true;GenesisAI.isModelEnabled=()=>true;GenesisAI.think=(id,input)=>{window.testEgo={id,job:JSON.parse(input)};return true}");
    await trTap('.egNav [data-ego=mind]');await trTap('[data-brain=ask]');
    await until("window.testEgo?.job?.kind==='PLAN'");
    assert.equal(await evaluate("window.egoResult('other','A','words')"),false);
    assert.equal(await evaluate("window.egoResult(testEgo.id,'C','words')"),true);
    assert.equal(await evaluate("JSON.parse(exportWorld()).world.united.ego.advice.code"),2);
    await trTap('.egNav [data-ego=dev]');await trTap('[data-brain=code]');
    await until("window.testEgo?.job?.kind==='CODE'");
    assert.equal(await evaluate("window.egoResult(testEgo.id,'eval()','words')"),false);
    assert.equal(await evaluate("JSON.parse(exportWorld()).world.united.ego.proposal"),null);
    console.log('GENESIS_400_OK migration, EGO traces, observer, resident memory, protected grammar and controller bridge');
    console.log('GENESIS_UNITED_OK');
    const library=require('../ui/ego-portable.js');
    const runtime=library.lib.map(n=>fs.readFileSync(path.join(__dirname,'..','ui',n+'.js'),'utf8')).join('\n;\n');
    const portable=await evaluate('window.buildWorkshop()');
    const copy=JSON.parse(await evaluate('window.exportWorld()')).world.united;
    const spot=path.join(profile,'workshop.html');
    const html=portable.replace(library.marker,()=>runtime);
    assert.equal(html,require('../lab/portable.cjs').bundle(copy));
    fs.writeFileSync(spot,html);
    await send('Page.navigate',{url:pathToFileURL(spot).href});
    await until("document.body?.dataset.ready==='yes'");
    for(const [width,height] of [[320,640],[384,840],[1024,780]]){
      await metrics(width,height);await sleep(120);
      assert.ok(await evaluate("document.documentElement.scrollWidth<=innerWidth+1&&!/(NaN|undefined)/.test(document.body.innerText)"));
      if(width===384)await screenshot('portable');
    }
    await trTap('#ten');for(let t=0;t<1200;t++)R.step(copy);
    await until("document.querySelector('#day')?.innerText==='День "+(copy.day+1)+"'");
    assert.equal(await evaluate("Number(document.querySelector('#pop').textContent)"),copy.people.length);
    assert.equal(await evaluate("document.querySelector('#source').textContent"),library.compile(copy.ego.forge.code,R.forge.S));
    await screenshot('portable-wide');
    console.log('GENESIS_PORTABLE_OK independent HTML, 320/384/1024, generated source and real steps');
    const V=require('../ui/ego-village.js'),cityFile=path.join(profile,'village600.html');
    const villageHTML=freshVillage.replace(library.marker,()=>runtime);
    assert.equal(villageHTML,V.build(exp,runtime));
    fs.writeFileSync(cityFile,villageHTML);
    await send('Page.navigate',{url:pathToFileURL(cityFile).href});
    await until("document.body?.dataset.ready==='yes'&&!!document.querySelector('#scene')");
    for(const [width,height] of [[320,640],[384,840],[1024,780]]){
     await metrics(width,height);await sleep(170);
     for(let k=0;k<4;k++){
      await evaluate("document.querySelector('[data-tab=\""+k+"\"]').click()");
      assert.ok(await evaluate("document.documentElement.scrollWidth<=innerWidth+1&&!/(NaN|undefined)/.test(document.body.innerText)"));
     }
     if(width===384)await screenshot('village-export');
    }
    await trTap('#gift');await trTap('[data-item="4"]');await tap(center('#scene'));
    assert.ok(await evaluate("document.querySelector('#hint').textContent.includes('Сковорода')"));
    await trTap('#ten');await until("!document.querySelector('#ten').disabled&&document.querySelector('#day').innerText==='День "+(exp.day+11)+"'");
    console.log('GENESIS_600_EXPORT_OK 320,384,1024, drop a pan and continue');
    const preview=path.join(profile,'shipyard.html');
    fs.writeFileSync(preview,require('../lab/preview700.cjs').preview());
    await send('Page.navigate',{url:pathToFileURL(preview).href});
    await until("document.body?.dataset.ready==='yes'&&!!document.querySelector('#evolve')");
    for(const [width,height] of [[320,640],[384,840],[1024,780]]){
     await metrics(width,height);await sleep(200);
     assert.ok(await evaluate("document.documentElement.scrollWidth<=innerWidth+1"),'Shipyard overflow at '+width);
     // The displayed JS source contains the CommonJS guard typeof module !== 'undefined'.
     assert.equal(await evaluate("document.body.innerText.replaceAll(\"typeof module!=='undefined'\",'').match(/.{0,30}(?:NaN|undefined).{0,30}/)?.[0]||''"),'');
     if(width===384)await screenshot('ego-html700');
    }
    await trTap('#before');await trTap('#after');await trTap('#swap');
    await trTap('#evolve');
    await until("!document.querySelector('#evolve').disabled&&document.querySelectorAll('[data-report]').length===3");
    assert.ok(await evaluate("document.querySelector('#message').textContent.includes('переписал')"));
    await trTap('#diff');await trTap('#java');
    assert.ok(await evaluate("document.querySelector('#code').innerText.includes('REVISION = 3')"));
    console.log('GENESIS_700_OK Node and mobile Chrome, new Java and JS source after local training');
    const foundry=path.join(profile,'foundry.html');
    fs.writeFileSync(foundry,require('../lab/preview800.cjs').preview());
    await send('Page.navigate',{url:pathToFileURL(foundry).href});
    await until("document.body?.dataset.ready==='yes'&&!!document.querySelector('#run')");
    for(const [width,height] of [[320,640],[1024,780],[384,840]]){
     await metrics(width,height);await sleep(200);
     assert.ok(await evaluate("document.documentElement.scrollWidth<=innerWidth+1"),'Foundry overflow at '+width)
    }
    await trTap('#run');
    await until("document.querySelector('#phase')?.textContent.includes('Код №1')");
    assert.ok(await evaluate("document.querySelector('#outcome').textContent.includes('310')"));
    await trTap('[data-i="1"]');
    assert.ok(await evaluate("document.querySelector('#sourceName').textContent.includes('horizons')&&document.querySelector('#code').textContent.includes('function score')"));
    assert.ok(await evaluate("document.documentElement.scrollWidth<=innerWidth+1"));
    console.log('GENESIS_800_OK Training and function selection at phone size');

  }
  assert.deepEqual(errors,[]);
  console.log('GENESIS_TOUCH_OK 320 360 384 · audio, cancel, drag, tap, identity, restart');
}
main().catch(async e=>{
  console.error(e);
  if(sessionId){
    console.error('Last test touches',await evaluate('window.seenTouches').catch(()=>[]));
    await screenshot('failed-view').catch(()=>{});
  }
  process.exitCode=1;
}).finally(()=>{
  chrome.kill('SIGTERM');
  chrome.once('close',()=>fs.rmSync(profile,{recursive:true,force:true,maxRetries:4}));
});

