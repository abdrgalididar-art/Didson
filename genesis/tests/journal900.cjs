// Chrome talks over a private pipe to the test process. No network, game hooks,
// profiles or imported worlds. The same file:// assets are packaged for WebView.
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {spawn}=require('node:child_process');
const {setTimeout:sleep}=require('node:timers/promises');
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'genesis-journal-'));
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
async function until(expression,attempts=90){
  for(let n=0;n<attempts;n++){
    if(errors.length)throw Error(errors.join('\n'));
    if(await evaluate(expression))return;
    await sleep(60);
  }
  throw Error('Unmet condition '+expression+' '+JSON.stringify(await evaluate('({ready:document.readyState,muted:document.querySelector("audio")?.paused,mediaError:document.querySelector("audio")?.error?.message})')));
}
const metrics=(width,height)=>send('Emulation.setDeviceMetricsOverride',{width,height,mobile:true,deviceScaleFactor:2});
const center=q=>evaluate('(()=>{const r=document.querySelector('+JSON.stringify(q)+').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()');
const touch=(type,point)=>send('Input.dispatchTouchEvent',{type,touchPoints:point?[{...point,id:1}]:[]});
async function tap(point){
  await touch('touchStart',await point);await touch('touchEnd');await sleep(90);
}
async function screenshot(name){
  if(!process.env.GENESIS_SCREEN_DIR)return;
  const result=await send('Page.captureScreenshot',{format:'png',fromSurface:true});
  fs.mkdirSync(process.env.GENESIS_SCREEN_DIR,{recursive:true});
  fs.writeFileSync(path.join(process.env.GENESIS_SCREEN_DIR,'journal-'+name+'.png'),Buffer.from(result.data,'base64'));
}
async function main(){
  const {targetId}=await send('Target.createTarget',{url:'about:blank'});
  sessionId=(await send('Target.attachToTarget',{targetId,flatten:true})).sessionId;
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Emulation.setTouchEmulationEnabled',{enabled:true});
  await metrics(384,840);
  const dest=pathToFileURL(path.resolve(process.argv[2])).href;
  await send('Page.navigate',{url:dest});
  await until('document.readyState==="complete" && document.querySelector("#uDevice900") && !document.querySelector("#desk900").hidden');
  if(process.argv.includes('--contact')){
   const press=async q=>{await evaluate("document.querySelector("+JSON.stringify(q)+").scrollIntoView({block:'center'})");await sleep(185);await tap(center(q))};
   await until('!!document.querySelector("#wApple")&&paused&&s.united.tick===180');
   for(const [w,h] of [[320,640],[384,840],[1024,884]]){
    await metrics(w,h);await sleep(160);
    const dims=await evaluate('(()=>{const x=document.querySelector("#watch1200");return [x.scrollWidth,x.clientWidth]})()');
    assert(dims[0]<=dims[1]+1);await screenshot('contact'+w)
   }
   await metrics(384,840);await sleep(150);
   await press('#wBack');await until('!document.querySelector("#watch1200")');await screenshot('sign-on-map');
   await press('#uContact');await press('#wApple');
   await until('s.united.people[0].inquiry.results.join("")==="1"');
   await press('#wNext');await until('!paused&&s.united.tick>180');
   await until('document.querySelector("#wApple")&&paused&&s.united.contact1200.attempt===2',400);
   await press('#wApple');await until('document.querySelector("#wThought").textContent.includes("Кто-то меня видит")');
   await screenshot('two-answers');
   await press('[data-case="4"]');
   await until('s.united.contact1200.moved&&s.united.totals.gifts===4&&document.querySelector("#wThought").textContent.includes("семьёй")');
   await screenshot('moved');
   await press('#wApple');
   await until('s.united.people.find(x=>x.id==="U2").inquiry.results.join("")==="111"');
   for(const [n,outcome] of [[3,'1133'],[2,'22'],[1,'11'],[0,'']]){
    await press('[data-case="'+n+'"]');await until('s.united.people[0].inquiry.results.join("")==="'+outcome+'"&&paused');
    await screenshot('history-'+n);
   }
   await press('#wOld');await until('s.united.people[0].inquiry.results.join("")==="2"');
   await press('#wBack');await press('#uPause');await until('s.united.tick>180&&!paused');
   // Use the exact release modules and compare the same decisions made in
   // two copies of a world, with the network ranking withheld only once.
   const fork=path.join(profile,'research.html');
   fs.writeFileSync(fork,require('../lab/case1200.cjs').compareGoals());
   console.log('GOALS_HTML',require('node:crypto').createHash('sha256').update(fs.readFileSync(fork)).digest('hex'));
   await send('Page.navigate',{url:pathToFileURL(fork).href});
   await until('document.querySelector(".yield")?.textContent.length>0');
   for(const width of [320,384,1024]){
    await metrics(width,840);await sleep(200);
    assert(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'));
    await screenshot('goals-'+width)
   }
   await metrics(384,840);
   const expected=[['4 урока','Еда +4  ·  1 урок'],['Вода +1  ·  Силы +20','Вода +5  ·  Силы +4'],['Сырьё +8','Вода +4  ·  Сырьё +1']];
   for(let i=0;i<3;i++){
    await press('nav button:nth-child('+(i+1)+')');
    await until('document.querySelectorAll("nav button")['+i+'].ariaPressed==="true"');
    for(const k of [1,2,3,4]){
     await press('.days button:nth-child('+(k+1)+')');
     await until('document.querySelectorAll(".days button")['+k+'].ariaPressed==="true"')
    }
    assert.deepEqual(await evaluate('Array.from(document.querySelectorAll(".yield"),x=>x.textContent)'),expected[i]);
    await screenshot('decision-'+i)
   }
   await press('#play');await until('document.querySelector("#play").textContent==="Пауза"');
   await press('#play');await until('document.querySelector("#play").textContent!=="Пауза"');
   console.log('CHOICE_1202_REPLAY_OK');
   const demo=path.join(profile,'paths.html');
   fs.writeFileSync(demo,require('../lab/case1200.cjs').paths());
   console.log('PATHS_HTML',require('node:crypto').createHash('sha256').update(fs.readFileSync(demo)).digest('hex'));
   await send('Page.navigate',{url:pathToFileURL(demo).href});
   await until('document.querySelector("#choices .pick")?.textContent.length>0');
   for(const width of [320,384,1024]){
    await metrics(width,840);await sleep(200);
    assert(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'));
    await screenshot('paths-'+width)
   }
   await metrics(384,840);
   const results=()=>evaluate('Array.from(document.querySelectorAll(".measure span"),x=>x.textContent)');
   assert.deepEqual(await results(),['44 / 42','36 / 42']);
   await press('#p1');await until('document.querySelector("#p1").ariaPressed==="true"&&document.querySelector("#note").textContent.includes("Перевал")');
   await screenshot('paths-other');
   await press('nav button:nth-child(2)');assert.deepEqual(await results(),['33 / 25','34 / 16']);await screenshot('paths-both');
   await press('nav button:nth-child(3)');assert.deepEqual(await results(),['8 / 9']);await screenshot('paths-removed');
   await press('#run');await until('document.querySelector("#run").textContent==="Пауза" && +document.querySelector("#time").value>5');
   await press('#run');await until('document.querySelector("#run").textContent==="Продолжить"');
   await press('nav button:nth-child(1)');await press('#run');
   await until('document.querySelector("#run").textContent==="Повторить"',400);
   assert.deepEqual(await results(),['44 / 42','36 / 42']);
   await press('#read summary');
   await until('document.querySelector("#read").open && document.querySelectorAll(".graphrow").length===6');
   await evaluate('document.querySelector("#read").scrollIntoView()');
   for(const width of [320,384,1024]){
    await metrics(width,870);await sleep(180);
    assert(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'));
    await screenshot('learning-curve-'+width)
   }
   await metrics(384,840);
   console.log('PATHS_1203_REPLAY_OK');
   const actual=path.join(profile,'genesis1200-3.html');
   fs.writeFileSync(actual,require('../lab/play900.cjs').build());
   const sample=require('../lab/case1200.cjs').pathWorld();
   console.log('MAYAK_SAMPLE',require('node:crypto').createHash('sha256').update(sample).digest('hex'));
   await send('Page.navigate',{url:pathToFileURL(actual).href});
   await until('document.readyState==="complete" && document.querySelector("#uEgo") && !!window.EgoField');
   assert(await evaluate('paused=true;if(EgoField.enabled)EgoField.toggle();window.importWorld('+JSON.stringify(sample)+')'));
   await evaluate('paused=true');
   await until('!document.querySelector("#uAtlas").hidden && s.united.day===99');
   await screenshot('mayak-map');
   await press('#uEgo');
   await until('document.querySelector(".egRoad")?.textContent.includes("Маяк → родник")');
   assert(await evaluate('document.querySelector(".egRoad").textContent.includes("Перевал") && document.querySelector(".egRoad").textContent.includes("/ 42")'));
   for(const width of [320,384,1024]){
    await metrics(width,840);await sleep(200);
    assert(await evaluate('document.documentElement.scrollWidth<=innerWidth+1 && document.querySelector(".egRoad").scrollWidth<=document.querySelector(".egRoad").clientWidth+1'));
    await screenshot('mayak-live-'+width)
   }
   console.log('MAYAK_1203_WORLD_OK');
   assert.deepEqual(errors,[]);console.log('GENESIS_1200_DEMO_OK');return
  }
  if(process.argv.includes('--decision')){
   await until('!!document.querySelector("#demoHint")&&paused');
   const press=async q=>{await evaluate("document.querySelector("+JSON.stringify(q)+").scrollIntoView({block:'center'})");await sleep(200);await tap(center(q))};
   await until('document.querySelector(".fResult b").innerText.includes("Отклонено")');
   await screenshot('demo-rejected');
   await press('.fResult button');
   await until('document.querySelector(".fResult b").innerText.includes("Применено")');
   await screenshot('demo-repaired');
   await press('#fBack');await until('!document.querySelector("#futures1100")');
   assert(await evaluate('s.united.tick===2400&&paused'));
   await press('#uPause');await until('!paused&&s.united.tick>2400');
   await screenshot('demo-play');assert.deepEqual(errors,[]);
   console.log('GENESIS_DEMO_CHROME_OK');return
  }
  // Check two completed trips on the regular clock. Leave the simulation untouched.
  await until('s.united?.agency?.closed>=1',500);
  await screenshot('field-first');
  await until('s.united.agency.closed>=4',1800);
  const progress=await evaluate('({samples:s.united.agency.net.samples,updates:s.united.agency.net.updates,first:s.united.agency.reasons.slice(-4).map(r=>[r.id,r.packed,r.kept])})');
  assert(progress.samples>=4&&progress.updates>0);
  console.log('FIELD_DELIVERIES',JSON.stringify(progress));
  await screenshot('field-later');
  for(let i=0;i<380;i++){
    if(await evaluate("Crafts900.program().length>0"))break;
    await sleep(450)
  }
  console.log('status',await evaluate('[Foundry800.status(),Crafts900.program(),document.querySelector("#uNotice").textContent, !!s.united]'));
  assert(await evaluate('Crafts900.program().length>0'));
  if(!await evaluate('paused'))await tap(center('#uPause'));
  await screenshot('map');
  await evaluate('document.getElementById("uDevice900").scrollIntoView({block:"center"})');await sleep(180);await tap(center('#uDevice900'));
  await until('!!document.querySelector("#jBack")');
  for(const [w,h] of [[384,840],[320,640],[1024,884]]){
   await metrics(w,h);await sleep(240);
   await screenshot('invention'+w);
   let dims=await evaluate('(()=>{const f=document.getElementById("journal900");return [innerWidth,document.documentElement.scrollWidth,f.scrollWidth,f.clientWidth,f.querySelector("h1").innerText]})()');console.log(dims);assert(dims[0]+1>=dims[1]&&dims[3]>=dims[2]-1)
  }
  await metrics(384,840);await sleep(220);
  const tapq=async q=>{await evaluate("document.querySelector("+JSON.stringify(q)+").scrollIntoView({block:'center'})");await sleep(200);await tap(center(q))};
  for(const [k,n] of [[1,'design'],[2,'code'],[0,'life']]){
   await tapq('[data-page="'+k+'"]');
   await until('document.querySelector("[data-page=\\"'+k+'\\"]").getAttribute("aria-pressed")==="true"');
   await screenshot(n)
  }
  await tapq('#jGift');await until('!document.querySelector("#journal900")');
  await tap(center('#uMap'));await sleep(350);await screenshot('placed');
  console.log(await evaluate('[s.united.day, s.united.crafts900?.total,s.united.totals.gifts,document.querySelector("#uNotice").textContent]'));
  assert(await evaluate('s.united.totals.gifts>0'));
  await tapq('#uSchool1000');await until('!!document.querySelector("#aBack")');
  for(const [w,h] of [[320,680],[384,840],[1024,884]]){
   await metrics(w,h);await sleep(210);
   const dims=await evaluate('(()=>{const x=document.getElementById("academy1000");return [x.scrollWidth,x.clientWidth,x.querySelector("h1").innerText]})()');
   console.log('SCHOOL_VIEW',dims);
   assert(dims[0]<=dims[1]+1&&dims[2]==='Школа мастеров');
   await screenshot('school'+w)
  }
  await metrics(384,840);await sleep(280);
  await tapq('[data-leaf="1"]');await until('document.querySelector("#aBody").innerText.includes("Журнал школы")');
  await tapq('[data-topic="1"]');await screenshot('lineage');
  await tapq('[data-leaf="2"]');await until('document.querySelector("#aBody pre").textContent.includes("ordinary")');
  await tapq('[data-mode="1"]');await until('document.querySelector("#aBody pre").textContent.includes("shortage")');
  await screenshot('school-code');
  assert(await evaluate('Foundry800.validArchive(JSON.parse(exportJourney()).developer)'));
  await tapq('#aSave');await until('!!document.querySelector("[data-cmd=saveEgo]")');
  await screenshot('saves');
  await tapq('[data-pane="map"]');
  await tapq('#uFutures');await until('!!document.querySelector("#fBack")');
  for(const [w,h] of [[320,680],[384,840],[1024,884]]){
   await metrics(w,h);await sleep(180);
   const dims=await evaluate('(()=>{const x=document.getElementById("futures1100");return [x.scrollWidth,x.clientWidth,x.querySelector("h1").innerText,x.querySelectorAll(".fRow").length]})()');
   console.log('FUTURES_VIEW',dims);
   assert(dims[0]<=dims[1]+1&&dims[2]==='Цена решения'&&dims[3]===10);
   await screenshot('decision'+w)
  }
  await metrics(384,840);await sleep(200);
  for(let n=0;n<4;n++){
   await tapq('[data-time="'+n+'"]');
   await until('document.querySelector("#futures1100 .fResult b").innerText.includes("+'+(n+1)*30+' дн.")')
  }
  assert(await evaluate('Foundry800.validArchive(JSON.parse(exportJourney()).developer)'));
  await tapq('#fBack');await until('!document.querySelector("#futures1100")');
  await tapq('#uContact');await until('!!document.querySelector("#wBack")&&spanLocks.has("watch1200")');
  await screenshot('contact');await tapq('#wBack');
  await until('!document.querySelector("#watch1200")&&!spanLocks.has("watch1200")');
  await tapq('#uEgo');
  await until('!!document.querySelector("#egScene")');
  assert(await evaluate('window.EgoField.enabled && document.querySelector(".egLearn").scrollWidth <= document.documentElement.clientWidth'));
  await until('document.querySelector(".egLabel") && !!s.united.ego.purpose && document.querySelector(".egLearn .egLabel").textContent.includes("Цель")');
  for(const [width,height] of [[320,680],[384,840]]){
   await metrics(width,height);await sleep(200);
   assert(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'));
   await screenshot('initiative'+width)
  }
  await until('document.querySelector(".fieldLessons")?.textContent.includes("Как учатся жители")');
  assert(await evaluate('document.querySelector(".fieldLessons").textContent.includes("донёс")'));
  await screenshot('field-lessons');
  await sleep(250);await screenshot('learning');
  await tapq('[data-brain="research"]');
  await until('!window.EgoField.enabled');
  await tapq('[data-brain="research"]');
  await until('window.EgoField.enabled');
  await tapq('[data-pane="map"]');
  await tapq('#uBuild800');await sleep(350);await screenshot('browser-build');
  assert.deepEqual(errors,[]);console.log('GENESIS_1200_BROWSER_OK')
}
main().catch(async e=>{console.error(e,errors,diagnostics);await screenshot('failed').catch(()=>{});process.exitCode=1}).finally(()=>{chrome.kill('SIGTERM');chrome.once('close',()=>fs.rmSync(profile,{recursive:true,force:true,maxRetries:4}))});
