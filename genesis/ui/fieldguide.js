// View-only atlas. Choosing a type hands control to normal meadow placement.
window.GenesisGuide=(()=>{
 'use strict';
 const A=window.GenesisAtlas,T=window.GenesisTechnology;
 const node=(tag,text,cls)=>{
   const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;
 };
 const fmt=n=>String(n).replace('.',','),pc=n=>Math.round(100*n)+'%';
 const fold=s=>s.toLowerCase().replaceAll('ё','е').trim();
 const unique=xs=>[...new Set(xs)];
 
 const roles={food:'Еда',water:'Напитки',plant:'Посадка',rest:'Отдых',...T.labels};
 function potential(r){
  if(r.group!=='explore')return [r.group,...r.growth?['plant']:[]];
  if([40,41,46].includes(r.i))return [];
  return T.hints(r);
 }
 function message(r){
   if(r.group==='food')return r.growth?'Житель может съесть плод или посадить его в роще. Новому дереву нужна вода.':'Одна порция утоляет голод. Семян для посадки здесь нет.';
   if(r.group==='water')return r.family==='juice'?'Утоляет жажду. Для полива и готовки жители ищут обычную воду.':'Утоляет жажду.';
   if(r.group==='rest')return 'Здесь житель может отдохнуть.';
   if(r.i===46)return 'Жители используют эту воду для выпечки хлеба.';
   if(r.i===40)return 'Жители могут перемолоть зерно в муку.';
   if(r.i===41)return 'У очага можно испечь хлеб из муки и воды.';
   return 'Возможные применения зависят от других деталей. Жители проверяют сочетания в мастерской.';
 }
 function icon(r){
   const c=node('canvas');c.width=c.height=120;c.setAttribute('aria-hidden','true');
   const g=c.getContext('2d');
   if(!window.glade.item(g,r.i,60,60,3.65)){
     g.font='74px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#f8d094';g.fillText(r.icon,60,60);
   }
   return c;
 }
 function traits(r){
   const el=node('div',undefined,'atlasTraits');
   const special=r.group==='food'?[['Питательность',r.nutrition],['Рост',r.growth?r.growth+' ед.':'нет']]:
    r.group==='water'?[['Утоляет жажду',r.drink]]:[];
   const fields=[...special,['Масса',fmt(r.mass)],['Размер',fmt(r.length)],['Твёрдость',fmt(r.hardness)],
    ['Прочность',fmt(r.tensile)],['Гибкость',fmt(r.flexibility)],['Упругость',pc(r.elasticity)],
    ['Температура',r.temperature+' °C'],['Теплопроводность',pc(r.conductivity)],['Токсичность',pc(r.toxicity)],
    ['Вместимость',fmt(r.capacity)],['Подвижность',pc(r.mobility)],['Соединение',pc(r.join)],
    ['Ценность',fmt(r.value)],['Доступность',pc(r.availability)]];
   for(const [key,value]of fields){
     const row=node('div');row.append(node('small',key),node('b',value));el.append(row);
   }
   return el;
 }
 const title=r=>A.cuts[r.family]+' · '+r.rarity;
 function inspect(box,o){
   if(o.special||o.foodPrepared)return;
   const r=A.at(o.i);if(!r)return;
   const d=node('details',undefined,'atlasInfo');
   d.append(node('summary','Свойства предмета'),node('p',message(r)),traits(r));box.append(d);
 }
 function attach(open,choose){
   const search=$('atlasSearch'),family=$('atlasFamily'),use=$('atlasUse'),list=$('atlasRows');
   const main=$('atlasIndex'),detail=$('atlasDetails'),panel=$('atlasSheet');
   const pageSize=12;
   let index,page=0,focus=null,previous=0;
   const norm=r=>unique([r.label,r.material,r.shape,A.cuts[r.family],r.rarity,A.routes(r),...potential(r).map(k=>roles[k])]).join(' ');
   const options=(select,opts)=>{for(const [k,title]of Object.entries(opts)){const a=node('option',title);a.value=k;select.append(a)}};
   options(family,{classic:A.cuts.classic,...A.cuts});options(use,roles);
   function back(){
     if(panel.hidden||detail.hidden)return false;
     detail.hidden=true;main.hidden=false;$('sheet').scrollTop=previous;
     focus?.focus({preventScroll:true});return true;
   }
   function show(r,b){
     focus=b;previous=$('sheet').scrollTop;
     main.hidden=true;detail.hidden=false;detail.replaceChildren();
     const home=node('button','‹  К списку','atlasBack');home.id='atlasBack';home.onclick=back;
     const hero=node('div',undefined,'atlasHero'),name=node('div');
     name.append(node('small',title(r)),node('h3',r.label),node('p',A.routes(r)));
     hero.append(icon(r),name);
     const gift=node('button','Подарить на поляне','atlasGive');gift.id='atlasGive';gift.onclick=()=>choose(r.i);
     const items=node('div',undefined,'atlasUses');
     for(const k of potential(r))items.append(node('span',roles[k]));
     const explanation=node('p',message(r),'atlasDescription');
     const seen=['A','B'].filter(id=>(id==='A'?s:s.peer)?.experience?.[r.i]>0);
     const record=s.life.discoveries.entries.filter(x=>x.parts.includes(r.i)).length;
     const facts=node('div',undefined,'atlasEvidence');
     if(seen.length)facts.append(node('p','Уже изучали  ·  '+seen.join(', ')));
     if(record)facts.append(node('p','Изобретений с этой деталью  ·  '+record));
     detail.append(home,hero,gift,items,explanation,facts,traits(r),node('p','Значения в игровых единицах. Ценность и доступность описывают предмет в мире Genesis.','atlasFine'));
     $('sheet').scrollTop=0;home.focus({preventScroll:true});
   }
   function render(reset=true){
     if(reset)page=0;
     const words=fold(search.value).split(/\s+/).filter(Boolean);
     const results=index.filter(x=>(!family.value||x.r.family===family.value)&&(!use.value||x.actions.includes(use.value))&&
       words.every(w=>x.q.includes(w)));
     const count=results.length,pages=Math.ceil(count/pageSize);
     page=Math.max(0,Math.min(pages-1,page));
     $('atlasTotal').textContent=count?'Найдено  '+count.toLocaleString('ru-RU'):'Нет совпадений';
     $('atlasPage').textContent=pages?(page+1)+' / '+pages:'';
     $('atlasPrev').disabled=page===0;$('atlasNext').disabled=page+1>=pages;
     $('atlasClear').hidden=!search.value&&!use.value&&!family.value;
     list.replaceChildren();
     for(const {r} of results.slice(page*pageSize,(page+1)*pageSize)){
       const b=node('button',undefined,'atlasTile'),desc=node('span');b.dataset.sample=r.i;
       b.onclick=()=>show(r,b);
       desc.append(node('b',r.label),node('small',A.cuts[r.family]));
       b.append(icon(r),desc);list.append(b);
     }
     if(!count)list.append(node('p','Попробуй другое слово или сбрось фильтры.','atlasNo'));
   }
   function reset(){
     search.value=family.value=use.value='';render();
   }
   $('atlasClear').onclick=reset;
   search.oninput=()=>render();family.onchange=use.onchange=()=>render();
   $('atlasPrev').onclick=()=>{page--;render(false)};
   $('atlasNext').onclick=()=>{page++;render(false)};
   $('atlasOpen').onclick=()=>{
     main.hidden=false;detail.hidden=true;
     if(!index){
       const top=[840,51,781,308,593,224,864,465,650,750,886,999];
       const order=new Set([...top,...A.list.map(r=>r.i)]);
       index=Array.from(order,i=>{const r=A.at(i);return {r,q:fold(norm(r)),actions:potential(r)}});
       reset();
     }else render(false);
     open('atlas','Каталог предметов');
   };
   return {back};
 }
 return {attach,inspect};
})();
