'use strict';
window.makeDialogue=({el,text,all,buttons,select,agent,display,who,notify,go,clock})=>{
  const native=window.GenesisAI;
  const sources={gguf:'GGUF',fallback:'Мир · GGUF не ответила',lesson:'Урок',memory:'Запись',search:'Поиск'};
  const drafts={A:'',B:''},names={A:null,B:null};
  let active='',mode='world',questionKey='',listKey='',memoryKey='',pending=null,serial=0,ready=false;
  function save(){persistWorld();draw()}
  function home(){
    const btn=$('openChat');
    // The oldest unanswered question goes first. A recently completed walk has priority.
    const latest=projectPeople.filter(k=>s.dialogue[k].receipt&&s.tick-s.dialogue[k].receipt.tick<52)
      .sort((a,b)=>s.dialogue[b].receipt.tick-s.dialogue[a].receipt.tick)[0];
    const invited=projectPeople.filter(k=>s.dialogue[k].pending)
      .sort((a,b)=>s.dialogue[a].pending.tick-s.dialogue[b].pending.tick)[0];
    const id=latest||invited||pending?.actor;
    btn.hidden=!id;if(!id)return;
    const c=s.dialogue[id];btn.dataset.actor=id;
    text('contactIcon',latest?(c.receipt.kind==='arrival'?'✓':'↺'):invited?types[c.pending.i][1]:'…');
    text('contactFrom',display(id)+(latest?' · Итог поиска':invited?' спрашивает':' · GGUF'));
    text('contactTitle',latest?receiptText(c.receipt):invited?questionText(s,id):'Готовлю ответ…');
  }
  function modeText(){
    $('chatSetup').hidden=ready||!native;$('chatModes').hidden=!ready;
    if(!ready)mode='world';
    select('answer',mode);
    text('chatModeInfo',mode==='gguf'?'Ответит модель на телефоне. Она видит мои записи и недавние реплики, может ошибаться. Кнопки используют данные мира.':
      'Отвечаю по событиям мира. Умею запоминать твои слова и искать предметы.');
  }
  function modelChanged(){
    try{ready=!!(native&&typeof native.chat==='function'&&native.hasModel()&&native.isModelEnabled())}
    catch(_){ready=false}
    modeText();
  }
  buttons('answer',value=>{mode=value;modeText()});
  $('chatSetup').onclick=()=>{go('data');$('modelHeading').scrollIntoView({block:'start'})};
  function invitation(id,c){
    const p=c.pending,key=id+(p?':'+p.i+':'+p.tick:'');
    $('invitation').hidden=!p;
    if(questionKey!==key){
      questionKey=key;
      const stored=names[id];
      $('lessonName').value=p&&stored?.key===key?stored.value:'';
      text('inviteHint','');$('inviteHint').hidden=true;
      $('nameForm').dataset.item=p?String(p.i):'';
    }
    if(!p)return;
    text('askObject',types[p.i][1]);text('askLabel',display(id)+' · '+types[p.i][0]);
    text('askText',questionText(s,id));
  }
  $('lessonName').oninput=()=>{
    names[who()]={key:questionKey,value:$('lessonName').value};
    $('inviteHint').hidden=true;
  };
  $('nameForm').onsubmit=e=>{
    e.preventDefault();const id=who();
    const msg=answerQuestion(s,id,Number($('nameForm').dataset.item),$('lessonName').value);
    if(msg){text('inviteHint',msg);$('inviteHint').hidden=false;return}
    names[id]=null;$('lessonName').value='';$('lessonName').blur();save();
  };
  $('askLater').onclick=()=>{names[who()]=null;hideQuestion(s,who());save()};
  function showNotes(id,notes){
    const key=id+JSON.stringify(notes);
    if(key===memoryKey)return;
    memoryKey=key;
    text('noteCount','Память диалога · '+notes.length+' из '+noteLimit);
    const box=$('noteList');box.replaceChildren();
    for(const n of notes){
      const line=el('div',null,'line'),del=el('button','Удалить','minor');
      line.append(el('span',n.value),del);box.append(line);
      del.onclick=()=>{
        if(id!==who()||!confirm('Удалить эту запись из памяти '+display(id)+'? Она может остаться в переписке и прошлых копиях.'))return;
        if(pending?.actor===id)cancel();
        s.dialogue[id].notes=s.dialogue[id].notes.filter(m=>m!==n);save();
      };
    }
  }
  $('clearDialogue').onclick=()=>{
    const id=who();
    if(!confirm('Очистить переписку и записи '+display(id)+' в этом мире? Словарь, история поиска и ранее созданные копии сохранятся.'))return;
    if(pending?.actor===id)cancel();
    $('question').value=drafts[id]='';eraseDialogue(s,id);save();notify('Диалог и записи очищены');
  };
  $('writeNote').onclick=()=>{
    const field=$('question');
    if(!/^запомни/i.test(field.value))field.value=('Запомни '+field.value).slice(0,120);
    field.focus();
  };
  $('readNotes').onclick=()=>send('Напомни',true);
  function render(id){
    if(id!==active){
      if(active)drafts[active]=$('question').value;
      active=id;$('question').value=drafts[id];$('chatNotes').open=false;
      listKey=memoryKey=questionKey='';
    }
    const a=agent(id),c=s.dialogue[id],wait=pending?.actor===id;
    text('chatTitle','Диалог · '+display(id));
    invitation(id,c);showNotes(id,c.notes);
    $('thinking').hidden=!wait;
    if(wait)text('replyWait','GGUF · Готовлю ответ…');
    for(const x of all('#prompts button, #sendQuestion, #readNotes, #writeNote, #findWord'))x.disabled=wait;
    $('question').disabled=wait;
    $('chatTrip').hidden=!c.task;
    if(c.task){
      text('chatTripText','Ищу «'+c.task.words.join(' → ')+'»'+(paused?' · На паузе':''));
      text('toTrip',paused?'Продолжить':'На карту');
    }
    const recent=c.receipt&&(!a.intent.talk.length||a.intent.talk[a.intent.talk.length-1].tick<=c.receipt.tick);
    $('chatReceipt').hidden=!recent;
    if(c.receipt)text('chatReceipt',receiptText(c.receipt)+' · Такт '+c.receipt.tick);
    const taught=taughtWord(s,id);
    $('actionsChat').hidden=!taught||!!c.task||!!c.receipt||!!c.pending;
    if(taught){
      text('findWord','Найди «'+taught.word+'»');
      $('findWord').dataset.word=taught.word;
    }
    const key=id+JSON.stringify(a.intent.talk)+(wait?pending.id:'');
    if(listKey===key)return;
    listKey=key;
    const box=$('conversation');box.replaceChildren();
    if(!a.intent.talk.length&&!wait&&!c.pending)box.append(el('div','Спроси меня о цели или напиши «Запомни, меня зовут …».','reply'));
    for(const m of a.intent.talk){
      const answer=el('div',m.answer,'reply');
      answer.append(el('small',id+' · '+(sources[m.source]||'Мир')+' · такт '+m.tick));
      box.append(el('div',m.question,'question'),answer);
    }
    if(wait)box.append(el('div',pending.q,'question'));
    box.scrollTop=box.scrollHeight;
  }
  function cancel(){
    const t=pending;if(!t)return;
    clearTimeout(t.timer);pending=null;
    try{native.cancelChat(t.id)}catch(_){}
    if(t.world===s){
      if(t.actor===active)$('question').value=t.q;
      drafts[t.actor]=t.q;
    }
  }
  $('stopReply').onclick=()=>{cancel();draw()};
  $('toTrip').onclick=()=>{if(paused){paused=false;clock()}go('home')};
  window.isConversing=()=>!!pending;
  window.genesisReply=(id,raw)=>{
    const t=pending;
    if(!t||id!==t.id||t.world!==s)return;
    clearTimeout(t.timer);pending=null;
    const answer=ready?cleanLine(raw,440):'';
    appendTurn(s,t.actor,t.q,answer||t.fallback,answer?'gguf':'fallback');
    save();
  };
  function send(input,direct=false){
    const actor=who(),q=cleanLine(input);
    if(!q){notify('Напиши сообщение');return}
    if(pending?.actor===actor){notify('Дождись ответа или останови его');return}
    if(!direct&&mode==='gguf'&&pending){notify('Модель отвечает '+display(pending.actor)+'. Можно выбрать «Мир».');return}
    if(!direct){$('question').value='';drafts[actor]=''}
    requestAnimationFrame(()=>{
      if(who()===actor&&!$('questionForm').closest('[hidden]')){
        const bottom=$('questionForm').getBoundingClientRect().bottom;
        const room=document.querySelector('nav').getBoundingClientRect().top-8;
        if(bottom>room)window.scrollBy(0,bottom-room);
      }
    });
    if(conversationCommand(s,actor,q)){save();return}
    const fallback=voiceAnswer(s,actor,q)||'Расскажи подробнее. Можно спросить о моей цели, памяти и словах.';
    if(direct||mode!=='gguf'){
      appendTurn(s,actor,q,fallback);save();return;
    }
    const id=actor+':'+(++serial);
    const t=pending={world:s,actor,q,id,fallback};
    t.timer=setTimeout(()=>{
      if(pending!==t)return;
      try{native.cancelChat(id)}catch(_){}
      window.genesisReply(id,'');
    },90000);
    try{
      if(!native.chat(id,modelEnvelope(s,actor,q)))window.genesisReply(id,'');
    }catch(_){window.genesisReply(id,'')}
    draw();
  }
  $('questionForm').onsubmit=e=>{e.preventDefault();send($('question').value)};
  $('findWord').onclick=()=>send('Найди '+$('findWord').dataset.word,true);
  buttons('prompt',q=>send(q,true));
  return {render,home,modelChanged,disable:()=>{cancel();mode='world'},reset:()=>{
    cancel();mode='world';modeText();active=questionKey=listKey=memoryKey='';
    $('question').value=drafts.A=drafts.B='';$('lessonName').value='';names.A=names.B=null;
    $('noteList').replaceChildren();$('conversation').replaceChildren();$('chatNotes').open=false;
  }};
};
