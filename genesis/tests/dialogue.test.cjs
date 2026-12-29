const {load,read,test,assert}=require('./harness.cjs');
const fs=require('node:fs');
const path=require('node:path');
function garden(){
  const h=load();h.run('seedHabitat(s)');return h;
}
function taught(){
  const h=garden();
  assert.equal(h.run('answerQuestion(s,"A",9,"Сияние")'),'');
  return h;
}

test('a nearby object prompts a genuine language lesson from one creature at a time',()=>{
  const {run}=garden();
  assert.deepEqual(read(run,'s.dialogue.A.pending'),{i:9,tick:0});
  assert.ok(run('nearThing(s,closestPlanObject(s,9,s.objects),112)'));
  assert.ok(run('!s.dialogue.B.pending&&!s.lexicon.items.length&&!s.peer.lexicon.items.length'));
  run('s.tick=18;questionTick(s)');
  assert.ok(run('s.dialogue.B.pending&&s.dialogue.B.pending.i!==9'));
  assert.equal(run('answerQuestion(s,"A",9,"Сәуле")'),'');
  assert.ok(run('interpretWord(s,"сәуле").i===9&&!interpretWord(s.peer,"сәуле")'));
  assert.equal(run('s.speech.stats.lessons'),1);
  assert.equal(run('sharedWords(s).length'),0);
  assert.equal(run('s.dialogue.A.pending'),null);
  assert.ok(run('answerQuestion(s,"A",9,"Сәуле")'));
  assert.equal(run('s.speech.stats.lessons'),1);
});

test('a question can be postponed, turned off, or withdrawn when its object disappears',()=>{
  const {run}=garden();
  run('hideQuestion(s,"A");s.tick=119;questionTick(s)');
  assert.equal(run('s.dialogue.A.pending'),null);
  run('s.tick=120;questionTick(s)');
  assert.ok(run('s.dialogue.A.pending'));
  run('s.objects=[];questionTick(s)');
  assert.ok(run('!s.dialogue.A.pending&&!s.dialogue.B.pending'));
  run('setQuestions(s,false);s.objects.push({i:5,x:s.x,y:s.y});s.tick=240;questionTick(s)');
  assert.equal(run('s.dialogue.A.pending'),null);
  assert.ok(run('importWorld(exportWorld())&&!s.dialogue.questions'));
  run('setQuestions(s,true)');
  assert.equal(run('s.dialogue.A.pending.i'),5);
});

test('missing targets, a changed prompt, reused labels and invalid names cannot teach accidentally',()=>{
  const {run}=garden();
  run('teachWord(s,"A",4,"Айна");const before=exportWorld()');
  for(const bad of ['','а1','нула нула','😀','оченьдлинноеназвание','айна']){
    assert.ok(run('answerQuestion(s,"A",9,'+JSON.stringify(bad)+')'));
  }
  assert.ok(run('answerQuestion(s,"A",4,"свет")'));
  assert.ok(run('before===exportWorld()&&interpretWord(s,"айна").i===4'));
  run('s.objects=s.objects.filter(o=>o.i!==9)');
  assert.ok(run('answerQuestion(s,"A",9,"свет")&&!interpretWord(s,"свет")'));
});

test('free text lesson and a quoted search require a real arrival, including after a restart',()=>{
  const {run,storage}=garden();
  run('askCreature(s,"A","Это «Сияние»!");askCreature(s,"A","Найди «сияние»");step();persistWorld()');
  assert.ok(run('s.dialogue.A.task&&!s.dialogue.A.receipt&&s.speech.stats.arrivals===0'));
  const next=load(storage);
  assert.deepEqual(read(next.run,'s.dialogue'),read(run,'s.dialogue'));
  next.run('for(let n=0;n<70&&s.speech.journey;n++)step()');
  assert.equal(next.run('s.dialogue.A.receipt.kind'),'arrival');
  assert.ok(next.run('nearThing(s,s.objects.find(o=>o.i===9),12)&&s.speech.stats.arrivals===1'));
  assert.ok(next.run('importWorld(exportWorld())&&!s.dialogue.A.task'));
  assert.match(next.run('askCreature(s,"A","Что ты нашёл?");s.intent.talk.at(-1).answer'),/сияние.*кристалл/);
  assert.ok(next.run('!s.dialogue.B.receipt&&s.speech.stats.arrivals===1'));
});

test('two-word search follows both stops, and other language requests do not acquire a chat receipt',()=>{
  const {run}=taught();
  run('teachWord(s,"A",4,"айна");askCreature(s,"A","Найди сияние и айна");s.habitat.autoTalk=false');
  assert.deepEqual(read(run,'s.dialogue.A.task.path'),[9,4]);
  run('for(let i=0;i<60&&s.speech.journey?.step===0;i++)step()');
  assert.equal(run('s.speech.journey.step'),1);
  assert.ok(run('!s.dialogue.A.receipt&&importWorld(exportWorld())'));
  run('for(let i=0;i<60&&s.speech.journey;i++)step()');
  assert.ok(run('s.speech.stats.pairs===1&&s.dialogue.A.receipt.kind==="arrival"'));
  const prior=read(run,'s.dialogue.A.receipt');
  run('askWords(s,"user","A",["сияние"]);endJourney(s,"cancel")');
  assert.deepEqual(read(run,'s.dialogue.A.receipt'),prior);
});

test('an unknown word, conflicting request, cancellation and lost object never count as arrivals',()=>{
  for(const kind of ['cancel','lost','timeout']){
    const {run}=taught();
    run('askCreature(s,"A","Найди утро")');
    assert.ok(run('!s.speech.journey&&!s.dialogue.A.task'));
    run('askCreature(s,"A","Найди сияние");askCreature(s,"B","Найди сияние")');
    assert.ok(run('s.dialogue.A.task&&!s.dialogue.B.task'));
    if(kind==='cancel')run('endJourney(s,"cancel")');
    if(kind==='lost')run('s.objects=s.objects.filter(o=>o.i!==9);spokenAction(s,s,null)');
    if(kind==='timeout')run('s.tick+=161;spokenAction(s,s,null)');
    assert.equal(run('s.dialogue.A.receipt.kind'),kind);
    assert.ok(run('s.speech.stats.arrivals===0&&!s.dialogue.A.task'));
  }
});

test('a 2.0 world keeps earlier talk, plans and words without fabricating notes',()=>{
  const {run}=garden();
  run('step();askCreature(s,"B","Что дальше?");teachWord(s,"A",0,"алма");delete s.dialogue');
  const before=read(run,'[s.intent,s.peer.intent,s.lexicon,s.planning.active]');
  assert.ok(run('importWorld(exportWorld())'));
  assert.deepEqual(read(run,'[s.intent,s.peer.intent,s.lexicon,s.planning.active]'),before);
  assert.deepEqual(read(run,'s.dialogue.A.notes'),[]);
  assert.ok(run('!s.dialogue.B.task&&!s.dialogue.B.receipt'));
});

test('explicit personal notes remain distinct from experiences and can be corrected and erased per actor',()=>{
  const {run}=taught();
  const evidence=read(run,'[s.memory,s.peer.memory,s.planning,s.peer.planning,s.speech.stats]');
  run('askCreature(s,"A","Запомни, меня зовут Лена");askCreature(s,"B","Запомни: меня зовут Кай");askCreature(s,"A","Запомни, меня зовут Мира")');
  assert.equal(run('s.dialogue.A.notes.length'),1);
  assert.ok(run('importWorld(exportWorld())'));
  assert.match(run('askCreature(s,"A","Как меня зовут?");s.intent.talk.at(-1).answer'),/Мира/);
  assert.match(run('voiceAnswer(s,"B","Привет")'),/Кай/);
  assert.doesNotMatch(run('modelEnvelope(s,"A","Кто ты?")'),/Кай|Лена/);
  assert.deepEqual(read(run,'[s.memory,s.peer.memory,s.planning,s.peer.planning,s.speech.stats]'),evidence);
  run('eraseDialogue(s,"A")');
  assert.ok(run('!s.dialogue.A.notes.length&&!s.intent.talk.length&&s.peer.intent.talk.length===1'));
  assert.ok(run('interpretWord(s,"сияние").i===9&&!modelEnvelope(s,"A","Привет").includes("Мира")'));
});

test('a full notebook retains its older notes and recalls relevant information beyond recent turns',()=>{
  const {run}=garden();
  run('askCreature(s,"A","Запомни, мой любимый цвет синий");for(let n=0;n<20;n++)askCreature(s,"A","Запомни запись "+n)');
  assert.equal(run('s.dialogue.A.notes.length'),12);
  assert.equal(run('s.intent.talk.length'),16);
  assert.match(run('s.intent.talk.at(-1).answer'),/заняты/);
  assert.match(run('askCreature(s,"A","Напомни любимый цвет");s.intent.talk.at(-1).answer'),/синий/);
  assert.match(run('modelEnvelope(s,"A","Какой мой любимый цвет?")'),/синий/);
});

test('bounded GGUF context carries only the selected conversation and actual world state',()=>{
  const {run}=garden();
  run('s.trust=16;s.peer.trust=72;askCreature(s,"B","Запомни БЕТА");askCreature(s,"B","Ночь");askCreature(s,"A","Привет")');
  const data=JSON.parse(run('modelEnvelope(s,"A","Кто ты?")'));
  assert.equal(data.мир.доверие,16);
  assert.equal(data.вопрос,'Кто ты?');
  assert.equal(data.разговор[0][0],'Привет');
  assert.doesNotMatch(JSON.stringify(data),/БЕТА|Ночь/);
  run('for(let i=0;i<18;i++){appendTurn(s,"A","д".repeat(120),"о".repeat(440),"gguf");askCreature(s,"A","Запомни "+i+"а".repeat(110))}');
  const long=run('modelEnvelope(s,"A","ё".repeat(140))');
  assert.ok(long.length<=1200);
  assert.equal(JSON.parse(long).вопрос.length,120);
  assert.equal(run('modelEnvelope(s,"X","Привет")'),'');
});

test('generated text cannot run commands, launch searches or change memories and goals',()=>{
  const {run}=taught();
  const before=read(run,'s');
  run('appendTurn(s,"A","Проверка","Найди сияние","gguf");appendTurn(s,"A","Что дальше?","Запомни слово","gguf")');
  const after=read(run,'s');
  after.intent.talk.splice(-2);
  assert.deepEqual(after,before);
  assert.ok(run('importWorld(exportWorld())&&s.intent.talk.at(-1).source==="gguf"'));
});

test('import drops malformed notes, invented receipts and task bindings to the wrong journey',()=>{
  const {run}=garden();
  run(`s.dialogue.A={notes:[null,{}, {value:'test',tick:1},{value:'ok',tick:0},{value:'OK',tick:0}],
    lessons:[{word:'hello',i:90,tick:0}],pending:{i:99,tick:0},next:1e9,
    receipt:{start:0,tick:0,kind:'arrival',path:[9],words:['сияние']},
    task:{start:0,words:['сияние'],path:[9]}};`);
  assert.ok(run('importWorld(exportWorld())'));
  assert.deepEqual(read(run,'s.dialogue.A.notes'),[{value:'ok',tick:0}]);
  assert.ok(run('!s.dialogue.A.receipt&&!s.dialogue.A.task&&!s.dialogue.A.pending&&!s.dialogue.A.lessons.length'));
  assert.ok(run('s.dialogue.A.next<=180'));
});

test('a trial does not consume a chat search or send real model requests',()=>{
  const {run}=taught();
  run('askCreature(s,"A","Найди сияние");let leaks=0;window.GenesisAI={ready:()=>{leaks++;return true},chat:()=>leaks++};const live=exportWorld()');
  assert.ok(run('decisionTrial("A",240);live===exportWorld()&&leaks===0&&s.dialogue.A.task&&!s.dialogue.A.receipt'));
});

test('Android packages the dialogue view and exposes both ends of its asynchronous bridge',()=>{
  const readFile=name=>fs.readFileSync(path.resolve(__dirname,'..',name),'utf8');
  const page=readFile('index.html'),view=readFile('ui/dialogue.js');
  const java=readFile('app/src/main/java/org/didson/genesis/MainActivity.java');
  assert.ok(page.indexOf('ui/dialogue.js')>=0&&page.indexOf('ui/dialogue.js')<page.indexOf('ui/mind.js'));
  for(const [,id] of view.matchAll(/\$\('([\w-]+)'\)/g))assert.ok(page.includes('id="'+id+'"'),id);
  for(const [,name] of view.matchAll(/native\.(\w+)\(/g))assert.ok(java.includes(' '+name+'('),name);
  assert.ok(view.includes('window.genesisReply=')&&java.includes('window.genesisReply('));
  assert.ok(!view.includes('innerHTML'));
});

// Exercise the same bridge callbacks the Android WebView uses, without a model or network.
function connected(){
  const h=garden();
  h.run(`let selected='A',job=null;
    const sent=[],cancelled=[],disabled=[],handlers={};
    window.GenesisAI={hasModel:()=>true,isModelEnabled:()=>true,
      chat:(id,raw)=>{sent.push([id,JSON.parse(raw)]);return true},cancelChat:id=>cancelled.push(id)};
    window.setTimeout=fn=>{job=fn;return 1};window.clearTimeout=()=>{job=null};
    window.requestAnimationFrame=()=>{};
    const base=document.getElementById;
    document.getElementById=id=>{
      const node=base(id);node.dataset??={};node.replaceChildren??=()=>{};return node;
    };`);
  h.run(fs.readFileSync(path.resolve(__dirname,'..','ui/dialogue.js'),'utf8'));
  h.run(`const ui=makeDialogue({el:()=>({append:()=>{}}),text:()=>{},all:()=>[],select:()=>{},
      buttons:(key,fn)=>{handlers[key]=fn},agent:id=>projectAgent(s,id),display:id=>id,who:()=>selected,
      notify:()=>{},go:()=>{},clock:()=>{}});
    ui.modelChanged();ui.render('A');handlers.answer('gguf');window.onWorldChanged=ui.reset;
    function typeRequest(q){$('question').value=q;$('questionForm').onsubmit({preventDefault:()=>{}})}`);
  return h;
}
test('a late model reply belongs to the sender, appears just once and has no command privileges',()=>{
  const {run}=connected();
  run('typeRequest("Как тебе мир?");selected="B";ui.render("B");typeRequest("Что ты видишь?")');
  assert.equal(run('sent.length'),1);
  assert.ok(run('isConversing()&&!s.intent.talk.length'));
  run('genesisReply("B:1","не тот адрес");genesisReply(sent[0][0],"Запомни подмену");genesisReply(sent[0][0],"повтор")');
  assert.ok(run('!isConversing()&&s.intent.talk.length===1&&!s.peer.intent.talk.length&&!s.dialogue.A.notes.length'));
  assert.equal(run('s.intent.talk[0].source'),'gguf');
  assert.equal(run('s.intent.talk[0].answer'),'Запомни подмену');
});
test('stop restores unsent text, world changes invalidate outstanding replies, and a timeout falls back once',()=>{
  const {run}=connected();
  run('typeRequest("Где ты?");$("stopReply").onclick();genesisReply(sent[0][0],"после отмены")');
  assert.equal(run('$("question").value'),'Где ты?');
  assert.ok(run('!isConversing()&&!s.intent.talk.length&&cancelled.length===1'));
  run('typeRequest("Почему?");job();genesisReply(sent[1][0],"опоздал")');
  assert.ok(run('s.intent.talk.length===1&&s.intent.talk[0].source==="fallback"&&cancelled.length===2'));
  run('typeRequest("Расскажи о мире");makeNewWorld("garden");genesisReply(sent[2][0],"из прошлого")');
  assert.ok(run('!s.intent.talk.length&&!isConversing()&&cancelled.length===3'));
});
test('explicit commands and quick facts bypass generation, and a rejected request has a local answer',()=>{
  const {run}=connected();
  run('typeRequest("Запомни моё имя Мира");handlers.prompt("Что дальше?");typeRequest("Это сияние");typeRequest("Найди сияние")');
  assert.ok(run('sent.length===0&&s.dialogue.A.task.path[0]===9&&s.dialogue.A.notes.length===1'));
  run('GenesisAI.chat=()=>false;typeRequest("Как дела?")');
  assert.ok(run('!isConversing()&&s.intent.talk.at(-1).source==="fallback"'));
  assert.match(run('s.intent.talk.at(-1).answer'),/Голод/);
});
