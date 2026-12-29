'use strict';
// The view observes the engine. No HTML is evaluated from saved text or user input.
window.makeMindView=({el,text,all,buttons,select,metrics,agent,display,who,notify})=>{

  let pane='voice',horizon=120,selected='',historyKey='',messagesKey='',generation=0,busy=false;
  const drafts={A:'',B:''};
  const modeName={rank:'Собственный выбор',return:'Возвращение к замыслу',neural:'Предложение GGUF',time:'Поправка на время'};
  const whoName=id=>display(id)===id?'Существо '+id:display(id);
  const compact=id=>intentLabel(id).replaceAll(': ',' · ');
  function history(a){
    const list=a.intent.records,key=JSON.stringify(list);
    if(historyKey===key)return;
    historyKey=key;
    const done=list.filter(x=>x.cause==='success'),used=list.filter(x=>x.returned).length;
    const error=done.reduce((n,r)=>n+Math.abs(r.estimate-(r.tick-r.started+1)),0);
    metrics('intentTotals',[[done.length,'Выполнено'],[used,'Возвраты'],[done.length?Math.round(error/done.length):'—','Ошибка, такты']]);
    text('intentCount',list.length?'Последние '+list.length:'');
    const box=$('intentList');box.replaceChildren();
    if(!list.length)box.append(el('p','Здесь появятся прогнозы и результаты новых целей. Решения до версии 2.0 остались во вкладке «Опыт».','muted'));
    for(const r of list){
      const card=el('details'),summary=el('summary'),elapsed=r.tick-r.started+1;
      summary.append(el('b',compact(r.id)),el('small',intentCause[r.cause]+' · такт '+r.tick));
      card.append(summary);
      const lines=[modeName[r.mode]+' · такты '+r.started+'–'+r.tick,
        'Прогноз — '+intentDuration(r.estimate)+'. '+(r.cause==='success'?'Фактически — ':'До прерывания — ')+intentDuration(elapsed)+'.'];
      if(r.samples)lines.push('Оценка пути без поправки — '+intentDuration(r.raw)+'. Учтено похожих попыток — '+r.samples+'.');
      if(r.alt)lines.push('Вместо этого можно было выбрать «'+compact(r.alt)+'».');
      if(r.follow)lines.push('Дальше — «'+compact(r.follow)+'». '+(intentResolution[r.resolution]||'Решение ещё впереди')+'.');
      for(const line of lines)card.append(el('p',line,'muted'));
      box.append(card);
    }
  }
  function voice(id,a){
    const v=intentVoice(s,id),x=a.intent.now,p=a.planning.active;
    text('voiceActor',whoName(id)+' · Внутренний диалог');
    text('voiceTick','Такт '+s.tick);
    text('voiceGoal',v.title.replaceAll(': ',' · '));
    const same=p&&v.title===planLabel(p);
    $('voiceStep').hidden=!same;
    if(same)text('voiceStep','Шаг '+(p.stage+1)+' из '+planDefinition(p.id).steps.length+' · '+v.step);
    $('intentMeter').hidden=!x;
    if(x){
      const elapsed=s.tick-x.started+1;
      text('timeValue',elapsed+' / '+x.estimate+' такт.');
      $('timeFill').style.width=Math.min(100,elapsed*100/x.estimate)+'%';
      $('timeFill').classList.toggle('late',elapsed>x.estimate);
      const basis=x.samples?'Учтено прошлых попыток — '+x.samples:'Первая оценка по расстоянию и действиям';
      text('timeBasis',elapsed>x.estimate?'Прогноз превышен на '+intentDuration(elapsed-x.estimate)+'.':basis);
    }
    text('voiceWhy',v.why);text('voiceAlt',v.question);text('voiceNext',v.later.replaceAll(': ',' · '));
    history(a);
  }
  function chat(id,a){
    text('chatTitle','Диалог · '+display(id));
    const key=id+JSON.stringify(a.intent.talk);
    if(messagesKey===key)return;
    messagesKey=key;
    const box=$('conversation');box.replaceChildren();
    if(!a.intent.talk.length)box.append(el('div','Можешь спросить меня, чем я занят или что запомнил.','reply'));
    for(const m of a.intent.talk){
      const ask=el('div',m.question,'question');
      const answer=el('div',m.answer,'reply');
      answer.append(el('small',id+' · такт '+m.tick));
      box.append(ask,answer);
    }
    box.scrollTop=box.scrollHeight;
  }
  function say(q){
    if(!askCreature(s,who(),q)){notify('Введите вопрос');return}
    $('question').value='';drafts[who()]='';draw();
  }
  $('questionForm').onsubmit=e=>{e.preventDefault();say($('question').value)};
  buttons('prompt',say);
  function resetTrial(){
    generation++;busy=false;
    $('scenario').replaceChildren();$('simulate').disabled=false;text('simulate','Сравнить варианты');
  }
  function showTrial(res){
    const box=$('scenario');box.replaceChildren();
    const {tick,usual,alternate}=res;
    if(!alternate){
      box.append(el('div','За '+intentDuration(usual.end-tick)+' не было выбора между двумя целями. Дождитесь новой цели или добавьте предметы.','notice'));
      return;
    }
    const title=el('p','Копия мира на такте '+tick+'. Сравнение с момента выбора · такты '+usual.choice.tick+'–'+usual.end+'.','muted');
    const pair=el('div',null,'futures');
    for(const [b,name] of [[usual,'Свой выбор'],[alternate,'Другой путь']]){
      const path=el('div',null,'path');
      path.append(el('small',name),el('b',compact(b.choice.id)),el('small',b.outcome?intentCause[b.outcome]:'В процессе'));
      pair.append(path);
    }
    box.append(title,pair);
    const table=el('div',null,'projection');
    for(const [k,label] of [['goals','Завершено целей'],['studies','Проверено гипотез'],['received','Получено помощи'],['hunger','Голод в конце'],['thirst','Жажда в конце'],['fatigue','Усталость в конце'],['trust','Доверие в конце']]){
      const row=el('div',null,'resultRow');
      row.append(el('b',usual[k]),el('span',label),el('b',alternate[k]));table.append(row);
    }
    const diff=alternate.goals-usual.goals;
    const findings=[diff===0?'Оба пути дали одинаковое число завершённых целей.':
      'Больше целей удалось завершить '+(diff>0?'на втором пути.':'на первом пути.')];
    const [key,label]=[['hunger','голод'],['thirst','жажда'],['fatigue','усталость'],['trust','доверие']]
      .sort(([a],[b])=>Math.abs(usual[b]-alternate[b])-Math.abs(usual[a]-alternate[a]))[0];
    const gap=alternate[key]-usual[key];
    if(gap)findings.push('Во втором варианте '+label+' в конце '+(gap>0?'выше':'ниже')+' на '+Math.abs(gap)+'.');
    box.append(table,el('p',findings.join(' ')+' Реальные события могут сложиться иначе.','muted'));
  }
  $('simulate').onclick=()=>{
    if(busy)return;
    const serial=++generation,id=who(),days=horizon;
    busy=true;$('simulate').disabled=true;text('simulate','Идёт сравнение…');
    setTimeout(()=>{
      if(generation!==serial)return;
      try{
        const result=decisionTrial(id,days);
        if(!result)throw Error();
        showTrial(result);
      }catch(_){text('scenario','Не удалось сравнить варианты. Текущий мир сохранён.')}
      finally{busy=false;$('simulate').disabled=false;text('simulate','Сравнить ещё раз')}
    },40);
  };
  buttons('horizon',v=>{horizon=Number(v);select('horizon',horizon);resetTrial()});
  function render(){
    const id=who(),a=agent(id);
    if(selected!==id){
      if(selected)drafts[selected]=$('question').value;
      selected=id;$('question').value=drafts[id];
      historyKey=messagesKey='';resetTrial();
    }
    $('mind').dataset.actor=id;
    for(const node of all('[data-mind]'))textForProfile(node,node.dataset.mind);
    all('[data-pane]').forEach(n=>n.hidden=n.dataset.pane!==pane);
    select('lens',pane);
    if(pane==='voice')voice(id,a);
    if(pane==='ask')chat(id,a);
    if(pane==='trial'){
      select('horizon',horizon);
      text('trialIntro','В первой копии '+display(id)+' выберет цель самостоятельно. Во второй — следующую по оценке. Сравним, что изменится за '+(horizon===120?'день':'два дня')+' с момента выбора.');
    }
  }
  function textForProfile(node,id){
    const label=display(id)===id?id:id+' · '+display(id);
    if(node.textContent!==label)node.textContent=label;
    node.title=label;
  }
  function navigate(value){pane=value;render()}
  buttons('lens',navigate);
  $('askWhy').onclick=()=>{navigate('ask');$('mindBar').scrollIntoView({block:'start'})};
  $('tryBoth').onclick=()=>{navigate('trial');$('mindBar').scrollIntoView({block:'start'})};
  return {render,open:()=>{pane='voice'},reset:()=>{
    drafts.A=drafts.B='';selected=historyKey=messagesKey='';$('question').value='';
    if(pane==='trial')resetTrial();
  }};
};
