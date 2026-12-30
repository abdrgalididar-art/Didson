// A dated, read-only comparison. Changing the selection never calls the planner.
window.GenesisPortraits=(()=>{
'use strict';
const C=window.GenesisCharacter;
const D=t=>'День '+(1+Math.floor(t/120));
const field={hauling:'Перевозки',research:'Исследования',cooking:'Кулинария',gardening:'Садоводство',crafting:'Ремесло',building:'Строительство'};
const plans={supplies:'Общие запасы',provider:'Снабжение',baker:'Выпечка хлеба',pioneer:'Новый форпост',gardener:'Посадка сада',orchard:'Уход за садом',cook:'Готовка',trader:'Обмен',workshop:'Ремесло',engineer:'Обработка сырья',researcher:'Исследования',keeper:'Обмен знаниями',regional:'Поездки к соседям',explorer:'Разведка земель'};
const vocation={hauling:'Доставлять грузы',research:'Проверять догадки',cooking:'Готовить еду',gardening:'Выращивать плоды',crafting:'Создавать вещи',building:'Строить вместе'};
const teaching={hauling:'Показать, как нести груз',research:'Научить проверять догадки',cooking:'Научить готовить',gardening:'Научить растить сад',crafting:'Научить ремеслу',building:'Научить строить'};
const principles={discovery:'Ценит открытия',care:'Заботится о других',mastery:'Оттачивает навык',kinship:'Ищет общения'};
const age={child:'Детство',young:'Юность',adult:'Зрелость',elder:'Старший возраст',founder:'Основатель'};
const cause={interest:'Выбор изменился из-за личного интереса.',value:'Перевесили личные ценности.',ambition:'Перевесила личная цель.',risk:'Решило отношение к риску.',age:'На выбор сильнее всего повлиял возраст.',fear:'Сказалась недавняя неудача.'};
const doc=(tag,cls,text)=>{
 const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;
};
function describe(e){
 const k=field[e.field].toLowerCase();
 if(e.kind==='shifted')return 'Смена цели. '+field[e.from]+' → '+k+'.';
 if(e.kind==='mastered')return 'Три дня практики. Теперь можно передать опыт.';
 if(e.kind==='shared')return 'Цель достигнута. Ученик '+e.to+' увидел приём. Началось новое дело.';
 if(e.kind==='taught')return 'Показал приём жителю '+e.to+'.';
 if(e.kind==='setback')return 'После неудачи действует осторожнее.';
 if(e.kind==='recovered')return 'Удачная попытка вернула уверенность.';
 return 'Ещё один день практики.';
}
function portrait(id,r){
 const studio=doc('div','soulPortrait'),sun=r.risk>=53;
 const warm=sun?'#ffcf8b':'#89e7c3',shade=sun?'#d48359':'#43a99a';
 const seed=id==='A'?0:id==='B'?1:Number(id.slice(1));
 // Only local constants and a numeric palette index enter this illustration.
 const sky=sun?'#584052':'#174550',hills=sun?'#956059':'#23636a',wood=sun?'#673b42':'#18424a';
 const light=sun?'<circle cx="114" cy="26" r="13" fill="#ffd584"/><path d="M103 27h22" stroke="#ffecb4" stroke-width="2"/>':
 '<path d="M35 12a12 12 0 1 0 13 15A13 13 0 0 1 35 12" fill="#fff3c0"/>';
 const crown=['M78 36Q59 36 62 23Q77 22 78 36Q78 15 92 16Q92 30 78 36','M78 36Q63 24 72 15Q80 20 78 36Q86 19 98 26Q92 36 78 36','M78 34Q55 30 61 19Q77 18 78 34Q81 14 99 20Q97 31 78 34'][seed%3];
 const eyes=sun?'M70 52v4M86 52v4':'M70 54v4M85 54v4';
 const smile=r.risk>=45?'M75 61q4 4 8 0':'M76 62h5';
 studio.innerHTML='<svg viewBox="0 0 156 89" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'+
 '<rect width="156" height="89" fill="'+sky+'"/>'+light+
 '<path d="m14 26 2-4 1 4 4 1-4 1-1 4-2-4-3-1zM127 11h2v2h-2zM49 15h2v2h-2zM101 34h3v2h-3zM60 8h2v2h-2z" fill="#fff1ba"/>'+
 '<path d="M0 44Q20 37 39 51T94 50Q134 31 156 42V89H0" fill="'+hills+'"/>'+
 '<path d="M0 61Q22 53 62 63T156 49V89H0M7 58l10-22 10 22h-6l9 10H6l7-10M125 57l10-20 11 20h-6l8 10h-26l8-10" fill="'+wood+'"/>'+
 '<path d="M0 73Q52 59 92 70T156 65V89H0" fill="#102d34"/>'+
 '<ellipse cx="78" cy="78" rx="32" ry="5" fill="#061a228c"/>'+
 '<g fill="'+shade+'"><ellipse cx="67" cy="73" rx="8" ry="6"/><ellipse cx="90" cy="73" rx="8" ry="6"/><path d="'+crown+'"/></g>'+
 '<path d="M53 59Q54 30 78 31Q103 31 104 59Q106 74 78 74Q50 74 53 59" fill="'+shade+'"/>'+
 '<path d="M54 55Q56 30 78 31Q100 31 102 55Q103 69 78 69Q52 69 54 55" fill="'+warm+'"/>'+
 '<path d="M61 44q4-7 12-8" stroke="#ffffff90" stroke-width="3" fill="none" stroke-linecap="round"/>'+
 '<path d="'+eyes+'" stroke="#1a3032" stroke-width="4" stroke-linecap="round"/>'+
 '<path d="'+smile+'" stroke="#1a3032" stroke-width="1.6" stroke-linecap="round" fill="none"/>'+
 '<ellipse cx="62" cy="60" rx="4" ry="2" fill="#f38b76" opacity=".7"/><ellipse cx="94" cy="60" rx="4" ry="2" fill="#f38b76" opacity=".7"/>'+
 '<path d="M18 84l-5-6m5 6 3-11m0 9 6-5m110 6 3-11m-3 10-7-5" stroke="'+warm+'" stroke-width="2" stroke-linecap="round" opacity=".7"/>'+
 '<g fill="#ffe597"><circle cx="22" cy="73" r="2.7"/><circle cx="140" cy="72" r="2.4"/><circle cx="115" cy="67" r="1.6"/></g></svg>';
 return studio;
}
function bestPair(people,first){
 const ids=Object.keys(people);
 if(ids.length===1)return ids;
 const pairs=[];
 for(const a of ids)for(const b of ids){
  if(a===b||first&&a!==first)continue;
  const x=people[a],y=people[b],i=x.choices[0],j=y.choices[0];
  const score=(i&&j&&i.base===j.base&&i.plan!==j.plan?20:0)+
   (i&&j&&i.plan!==j.plan?6:0)+(x.goal.phase!==y.goal.phase?3:0)+
   (x.goal.field!==y.goal.field?2:0)+(x.value!==y.value?1:0)+Math.abs(x.risk-y.risk)/100;
  pairs.push({ids:[a,b],score});
 }
 return pairs.sort((a,b)=>b.score-a.score)[0].ids;
}
function attach(open){
 function show(first){
  const v=s.life.characters;if(!v)return;
  const people=JSON.parse(JSON.stringify(v.people)),t=s.tick,ids=Object.keys(people);
  const selected=bestPair(people,first&&people[first]?first:null);
  const names={},ages={};
  for(const id of ids){
   const name=id==='A'?s.name:id==='B'?s.peer.name:null;
   names[id]=name&&name!==id?id+' · '+name:id;
   ages[id]=age[C.age(s,id)];
  }
  const box=$('characterSheet');
  function draw(){
   const intro=doc('div','soulIntro');
   intro.append(doc('span','',D(t)),doc('span','',ids.length===1?'Первый житель':'Сравнение жителей'));
   const grid=doc('div','soulGrid'+(ids.length===1?' single':''));
   box.replaceChildren(intro,grid);
   for(const [i,id] of selected.entries()){
    const r=people[id],g=r.goal,choice=r.choices[0],card=doc('article','soulCard');
    card.dataset.resident=id;card.dataset.tone=r.risk>=53?'sun':'moon';
    const head=doc('div','soulHead');
    const select=doc('select');select.id='soulPick'+i;select.setAttribute('aria-label',i?'Второй житель':'Первый житель');
    for(const key of ids){const o=doc('option','',names[key]);o.value=key;select.append(o)}
    select.value=id;select.disabled=ids.length===1;
    select.onchange=()=>{
     const next=select.value,j=selected.indexOf(next);
     if(j!==-1)selected[j]=id;
     selected[i]=next;draw();$('soulPick'+i).focus({preventScroll:true});
    };
    head.append(select,doc('small','',ages[id]));
    const risk=r.risk<44?'Осторожен':r.risk>=56?'Готов рискнуть':'Взвешивает риск';
    const mood=doc('div','soulMood');
    mood.append(doc('strong','',risk),doc('span','',principles[r.value]));
    const wish=doc('div','soulWish');
    const badge=g.phase==='share'?'Передать опыт':g.days===0?'Первые пробы':'Набирает опыт';
    wish.append(doc('small','','Личная цель'),doc('b','',g.phase==='share'?teaching[g.field]:vocation[g.field]),doc('span','',badge));
    const next=doc('div','soulWish action');
    next.append(doc('small','',choice?'Выбор · '+D(choice.tick).toLowerCase():'Интерес'));
    next.append(doc('b','',choice?plans[choice.plan]:field[Object.keys(r.likes).sort((a,b)=>r.likes[b]-r.likes[a])[0]]));
    const fear=C.fields.find(k=>C.concern(r,k,t)>0);
    if(fear)next.append(doc('span','','Настороженность · '+field[fear].toLowerCase()));
    card.append(portrait(id,r),head,mood,wish,next);grid.append(card);
   }
   const [a,b]=selected,x=people[a].choices[0],y=people[b]?.choices[0];
   const detail=doc('div','soulNote');
   if(x&&y&&x.base===y.base&&x.plan!==y.plan){
    detail.append(doc('b','','Что изменил характер'));
    const changed=x.plan!==x.base?a:b,why=people[changed].choices[0];
    detail.append(doc('p','','Без учёта характера у обоих лидировал план «'+plans[x.base]+'». '+
      changed+' выбрал «'+plans[why.plan]+'». '+cause[why.motive]));
   }else{
    const id=selected.find(k=>people[k].choices[0]?.base!==people[k].choices[0]?.plan);
    if(id){
     const e=people[id].choices[0];
     detail.append(doc('b','',id+' · Почему изменился выбор'),doc('p','','Без учёта характера лидировал план «'+plans[e.base]+'». '+id+' выбрал «'+plans[e.plan]+'». '+cause[e.motive]));
    }else{
     detail.append(doc('b','','Как растёт интерес'),doc('p','','Три дня практики открывают новую цель — передать опыт при встрече. Долгий перерыв и другое любимое занятие могут изменить цель.'));
    }
   }
   box.append(detail,doc('h3','soulPast','Поступки'));
   const list=selected.flatMap(id=>people[id].events.map(e=>({...e,id}))).sort((a,b)=>b.tick-a.tick).slice(0,12);
   if(!list.length)box.append(doc('p','muted','Здесь появятся первые пробы, перемены цели и уроки.'));
   for(const e of list){
    const row=doc('div','soulEvent');
    row.append(doc('b','',e.id),doc('span','',describe(e)));
    row.lastChild.append(doc('small','',D(e.tick)+' · '+field[e.field]));box.append(row);
   }
   box.append(doc('small','soulFoot','Показан момент открытия. Чтобы увидеть новые поступки, откройте раздел снова.'));
  }
  draw();open('character','Характеры');
 }
 $('characterEntry').onclick=()=>show();
 $('characterLive').onclick=()=>show();
 return (w,id)=>{
  const r=w.life.characters?.people[id];
  $('characterMind').hidden=!r;
  if(!r)return;
  $('characterMind').querySelector('span').textContent='Характер · '+(r.goal.phase==='share'?teaching:vocation)[r.goal.field];
  $('characterMind').onclick=()=>show(id);
 };
}
return {attach};
})();
