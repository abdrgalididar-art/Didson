// Read-only projections for the meadow and its shared recipe journal.
window.GenesisSupper=(()=>{
 'use strict';
 const stages=['read','show','gather','stir','share'];
 const label=['Рецепт','Проба','Запасы','У очага','Обед'];
 const resident=(w,id)=>id==='A'?w:id==='B'?w.peer:w.life.population.members.find(c=>c.id===id);
 const fire=w=>w.town.sites.find(t=>t.kind==='hearth');
 const near=(a,b)=>a&&b&&Math.hypot(a.x-b.x,a.y-b.y)<=7;
 function pause(w,id){
  const a=resident(w,id);
  if(!a)return 'ушёл';
  const v=w.life;
  if(Math.max(a.hunger,a.thirst,a.fatigue)>=(id.startsWith('C')?48:62))
   return a.thirst>=Math.max(a.hunger,a.fatigue)?'ищет воду':a.fatigue>=a.hunger?'отдыхает':'ищет еду';
  if(v.foodSystem.jobs[id]||v.haul[id]||v.technology?.job?.actor===id||v.production?.jobs[id]||
     v.chains?.jobs[id]||v.logistics?.jobs[id]||w.aid.active||w.town.active?.[id]?.placed===null)
    return 'завершает другое дело';
  return null;
 }
 function status(w,j,id){
  const wait=pause(w,id),a=resident(w,id),reader=id===j.reader;
  if(wait)return [wait,'wait'];
  const f=fire(w);
  if(j.phase==='read'){
   if(window.GenesisKitchen.gathering?.(w,j))return ['идёт к тайнику','wave'];
   if(reader&&!j.read)return ['изучает книгу','leaf'];
   if(!reader&&!j.placed)return ['несёт сковороду','look'];
   return [near(a,f)?'ждёт напарника':'идёт к очагу',reader?'leaf':'look'];
  }
  if(j.phase==='show')return reader?['показывает приём','leaf']:['повторяет движение','stir'];
  if(j.phase==='gather'){
   const item=w.objects.find(o=>o.foodUid&&o.foodUid===(reader?j.apple:j.water));
   const thing=reader?'яблоко':'воду';
   const word=near(item,f)?(near(a,f)?'ждёт у очага':'идёт к очагу'):(near(a,item)?'несёт ':'ищет ')+thing;
   return [word,reader?'apple':'water'];
  }
  return reader?['следит за огнём','steam']:['помешивает яблоко','stir'];
 }
 function focus(w){
  const k=w.life?.kitchen;
  if(!k)return null;
  const j=k.job,h=k.history[0];
  if(j){
   const a=status(w,j,j.reader),b=status(w,j,j.cook);
   const title={read:j.book?'Рецепт из книги':'Знакомый рецепт',show:'Пробуют вдвоём',gather:'Собирают продукты',stir:'Яблоко на двоих'}[j.phase];
   return {dish:true,pending:true,kind:j.phase,tick:j.since,reader:j.reader,cook:j.cook,pictures:[a[1],b[1]],
    title,detail:j.reader+' '+a[0]+' · '+j.cook+' '+b[0]};
  }
  if(!h||w.tick-h.tick>18||!['share','teach'].includes(h.kind))return null;
  const meal=h.kind==='share';
  return {...h,dish:true,pictures:meal?['half','half']:['stir','stir'],
    title:meal?'Обед на двоих':'Новый ученик',
    detail:meal?h.reader+' и '+h.cook+' разделили яблоко поровну':h.cook+' повторил приём за '+h.reader};
 }
 function caption(w){
  const b=$('focusMoment'),e=focus(w),k=w.life.kitchen;
  const card=$('sharedMeal'),group=(w.life.origin||w.life.community)?.groups.length;
  card.hidden=!(k&&(group||k.history.length));
  if(!card.hidden){
   const text=k.job?k.job.reader+' и '+k.job.cook+' · '+label[stages.indexOf(k.job.phase)]:k.first?'Яблоко на двоих · история рецепта':hint(w);
   if($('mealDetail').textContent!==text)$('mealDetail').textContent=text;
  }
  if(!$('supperSheet').hidden&&!$('veil').hidden)report(w);
  if(!e){delete b.dataset.supper;return false}
  delete b.dataset.meeting;b.dataset.supper=e.kind;
  b.dataset.phase=e.kind==='share'?'feast':'kitchen';
  const change=(name,value)=>{if($(name).textContent!==value)$(name).textContent=value};
  change('focusAction',e.title);change('focusReason',e.detail);change('focusIcon',e.kind==='share'?'✦':e.reader+'·'+e.cook);
  b.setAttribute('aria-label',e.title+'. '+e.detail+'. Открыть общую кухню');
  return true;
 }
 function hint(w){
  const v=w.life,k=v.kitchen;
  if(!(v.origin||v.community)?.groups.length)return 'Пока нет пары из одной группы';
  if(!fire(w))return 'Для готовки нужен очаг';
  const busy=lifeReserved(w),free=i=>w.objects.some(o=>o.i===i&&o.uid&&!busy.has(o.uid));
  if(!k.meals&&!free(5))return 'Нужна свободная книга';
  if(!free(49))return 'Нужна свободная сковорода';
  if(k.meals&&!w.objects.some(o=>o.i===0&&!o.foodPrepared&&!GenesisFood.reserved(w,o)))return 'Для следующего обеда нужно яблоко';
  if(k.meals&&v.foodSystem.trees.length<2&&!v.behavior?.offers.some(o=>w.tick-o.tick<100))return 'Берегут плоды для сада. Можно оставить яблоко у очага.';
  if(!v.population.members.length&&w.tick-(v.origin||v.community).joined<1030&&
     (!v.stock.water.length||!v.stock.food.length)&&!k.meals)return 'Собирают запас еды и воды';
  return 'Жители сами выберут время для обеда';
 }
 function describe(h){
  const a=h.reader,b=h.cook;
  return ({read:h.memory?a+' вспомнил рецепт. '+b+' берёт сковороду':a+' ищет рецепт в книге. '+b+' отвечает за сковороду',
   show:a+' показал движение. '+b+' пробует его у очага',gather:a+' отправился за яблоком, '+b+' за водой',
   stir:'Яблоко и вода у огня. '+b+' помешивает',share:a+' и '+b+' разделили готовое блюдо',
   study:b+' прочитал семейную книгу и запомнил рецепт',
   teach:a+' научил '+b+' готовить яблоко на двоих',apart:'Напарники разошлись. Еда осталась на поляне',
   missing:'Чего-то не хватило. Жители отложили готовку',later:'У жителей появились другие дела. Попробуют позже'})[h.kind];
 }
 let last='',world=null;
 function report(w){
  const k=w.life.kitchen,j=k.job,h=k.history[0],f=fire(w),box=$('supperSheet');
  const atFire=key=>!!(j?.[key]&&near(w.objects.find(o=>o.foodUid===j[key]),f));
  const stage=stages.indexOf(j?.phase||(!k.meals?'':'share'));
  const detail=j?focus(w).detail:hint(w),who=Object.keys(k.known).join(', ');
  const signature=[h?.tick,j?.phase,detail,atFire('apple'),atFire('water'),who].join('/');
  if(last===signature&&world===w)return;
  last=signature;world=w;box.replaceChildren();
  function add(tag,text,cls='',parent=box){
   const n=document.createElement(tag);n.className=cls;n.textContent=text;parent.append(n);return n;
  }
  const header=add('div','','recipeHero');
  const art=add('canvas','','',header);art.width=650;art.height=166;art.setAttribute('aria-hidden','true');
  const g=art.getContext('2d');g.scale(2,2);g.textAlign='center';g.textBaseline='middle';g.fillStyle='#e7cb91';g.font='bold 16px sans-serif';
  for(const [t,x] of [['+',69],['+',129],['→',201]])g.fillText(t,x,40);
  for(const [i,x,z] of [[5,34,1.55],[0,100,1.42],[1,160,1.5],['stew',257,2.25]])window.glade.item(g,i,x,40,z);
  add('b','Яблоко на двоих','',header);
  add('p',j?detail:k.first?'Один готовит, второй следит за огнём. Готовое яблоко делят поровну.':'Один находит рецепт в книге, другой пробует его на сковороде. Нужны очаг и двое из одной группы.','',header);
  const progress=add('div','','recipeProgress',header);
  for(let i=0;i<5;i++)add('span',label[i],i===stage?'atStep':i<stage?'done':'',progress);
  if(j){
   const group=add('div','','recipeRoles');
   for(const [id,key,thing] of [[j.reader,'apple','Яблоко'],[j.cook,'water','Вода']]){
    const row=add('div','','',group);
    add('small',id===j.reader?'Рецепт':'Сковорода','',row);
    add('b',id+' · '+status(w,j,id)[0],'',row);
    add('p',thing+(atFire(key)?' у очага':j[key]?' в пути':key==='apple'?' ещё не доставлено':' ещё не доставлена'),'',row);
   }
  }else add('p',detail,'recipeHint');
  if(who)add('p','Рецепт помнят '+who+'. Для следующего обеда книгу можно отложить.','recipeKnow');
  if(k.history.length){
   add('h3','Как это было');
   const rows=k.history.slice(0,8);
   if(k.first&&!rows.some(e=>e.tick===k.first.tick))rows.push(k.first);
   for(const e of rows){
    const row=add('div','','recipeLine');
    add('small','День '+(1+Math.floor(e.tick/120)),'',row);
    add('span',describe(e),['share','teach'].includes(e.kind)?'bright':'',row);
   }
  }
 }
 return {focus,caption,status,report};
})();
