// EGO Genesis 41. Values are game units. Index order is part of genesis-world-1.
// 0..49 retain their old physics. 50..839 combine compatible form and material
// profiles. 840..999 are forty crops in four usable states. No catalogue is saved.
(function(root){
'use strict';
const list=[],natural={grove:[],spring:[]},orchard=[],round=x=>Math.round(x*1000)/1000;
const cuts={wood:'Древесина',rock:'Камень',metal:'Металлы',kiln:'Керамика и стекло',cord:'Волокна',cloth:'Ткани',flex:'Гибкие материалы',weave:'Плетение',fruit:'Плоды',dry:'Сушка',juice:'Соки',jam:'Варенье',classic:'Знакомые вещи'};
const restrict=x=>Math.max(0,Math.min(1,x));
const rarity=a=>a<.24?'редкий':a<.5?'нечастый':'обычный';
const pigment={wood:'#d79c60',rock:'#a5bac9',metal:'#9dcbdd',kiln:'#df936b',cord:'#f3c768',cloth:'#63d9bd',flex:'#c6a1ed',weave:'#dbab62',classic:'#8acbbb'};
function add(record){
 const r={nutrition:0,drink:0,growth:0,toxicity:0,capacity:0,join:0,elasticity:0,mobility:0,...record,i:list.length};
 r.rarity??=rarity(r.availability);
 r.value=round((1+r.mass*.13+r.tensile*.023+r.capacity*.06+r.nutrition*.018+r.drink*.01)/(.22+r.availability));
 r.color??=pigment[r.family];
 list.push(Object.freeze(r));
 if(r.source)natural[r.source].push(r.i);
 if(r.growth&&r.family==='fruit')orchard.push(r.i);
}
// Each cut specifies stock mass, span, flex and tensile multipliers, free volume,
// mobility and mounting surface. Material rows give density, hardness, flex,
// strength, elasticity, conductivity, availability and colour. Form affects play.
function series(family,material,icon,rows,forms,wild){
 for(const [name,density,hardness,flex,strength,elasticity,conductivity,frequency,color,toxicity=0] of rows){
  for(const [shape,profile,weight,length,bend,load,capacity,mobility,join] of forms){
   const source=wild&&shape===forms[0][0]?wild:null;
   add({label:shape+' из '+name,icon,group:'explore',material:name.endsWith('стекла')?'стекло':['кожи','пробки'].includes(name)?'органика':material,family,shape,profile,substance:name,color,source,
    magnetic:['железа','стали'].includes(name),temperature:material==='металл'?16:material==='камень'?15:material==='стекло'?18:20,
    mass:round(density*weight),hardness,length,flexibility:round(flex*bend),tensile:round(strength*load),
    elasticity,conductivity,toxicity,capacity,mobility,join,
    availability:round(frequency*(source?1:Math.max(.44,.94-weight*.06-capacity*.015)))});
  }
 }
}
function solids(){
 series('wood','дерево','🪵',[
  ['дуба',.81,7,.19,18,.46,.16,.62,'#bb8049'],
  ['берёзы',.67,6,.32,15,.59,.14,.83,'#ead2a1'],
  ['сосны',.49,4,.35,12,.55,.11,.92,'#eab771'],
  ['лиственницы',.69,6.3,.23,16,.48,.15,.57,'#d58a50'],
  ['бука',.72,6.8,.36,17,.5,.17,.47,'#d89c6a'],
  ['ясеня',.74,6.6,.47,19,.81,.16,.39,'#dca767'],
  ['ивы',.43,3.4,.95,11,.72,.12,.77,'#bace85'],
  ['клёна',.65,6.1,.34,14,.53,.18,.66,'#e5a363'],
  ['липы',.42,3,.63,9,.4,.1,.81,'#ecce88'],
  ['ореха',.64,5.9,.29,16,.55,.14,.28,'#a57052']
 ],[
  ['Сучок','twig',.45,1.8,1,.65,0,.65,.48],
  ['Рейка','rod',.85,3.4,1.2,.68,0,.81,.76],
  ['Доска','board',2.5,4,.52,1.2,0,.32,.84],
  ['Брус','block',5,5,.2,1.7,0,.1,.68],
  ['Шпон','sheet',.18,2.3,3,.26,0,.85,.64],
  ['Рама','frame',1.5,3.5,.55,1.2,0,.51,.98],
  ['Клин','wedge',.55,1,.32,.92,0,.59,.92],
  ['Колесо','wheel',1.7,2,.4,1,0,1,.42],
  ['Ось','rod',1.6,2.8,.45,1.25,0,.7,.74],
  ['Корыто','tray',4.1,3.6,.52,1.12,8,.18,.4],
  ['Рукоять','grip',.32,1.4,.85,.85,0,.91,.87],
  ['Поднос','tray',1.1,2.2,.7,.7,2,.69,.52],
  ['Шкатулка','box',.96,1.25,.36,.73,1.4,.62,.5],
  ['Решётка','grid',1.4,3.1,.9,1.1,0,.55,.88],
  ['Катушка','reel',.38,1,.32,.75,0,.9,.71],
  ['Ковш','ladle',.67,1.9,.58,.92,1,.79,.43]
 ],'grove');
 series('rock','камень','🪨',[
  ['гранита',2.75,8,.03,15,.06,.64,.71,'#aba6ac'],
  ['базальта',2.94,8.3,.02,17,.05,.49,.63,'#7e8799'],
  ['мрамора',2.61,6,.05,10,.05,.56,.27,'#f4d2c2'],
  ['песчаника',2.12,5,.06,8,.08,.38,.88,'#ddb173'],
  ['сланца',2.5,5.5,.14,9,.13,.41,.67,'#8798ac'],
  ['известняка',2.32,4.4,.08,8,.06,.34,.79,'#f1d6ad'],
  ['кварцита',2.69,9,.02,16,.03,.78,.19,'#dcaeca'],
  ['туфа',1.31,3.6,.13,6,.1,.2,.52,'#d1aa92']
 ],[
  ['Обломок','rock',.47,1,.66,.41,0,.61,.34],
  ['Плита','board',2.2,3,.3,1.23,0,.12,.53],
  ['Жёрнов','wheel',2.7,2.1,.2,1.3,0,.25,.5],
  ['Опорный блок','block',3.5,2.6,.1,1.76,0,.05,.65],
  ['Ступка','bowl',1.21,1.3,.3,.9,.8,.33,.18],
  ['Пестик','grip',.34,1.1,.59,.6,0,.8,.25],
  ['Жёлоб','tray',1.84,3.4,.43,1.06,2,.21,.63],
  ['Валик','rod',1.13,1.8,.32,.87,0,.92,.35],
  ['Грузик','weight',.29,.7,.41,.76,0,.55,.72],
  ['Крошка','grit',.13,.31,1.4,.08,0,.95,.12],
  ['Плитка','sheet',.53,1.75,.73,.51,0,.68,.77],
  ['Подпятник','ring',.78,1.21,.28,.98,0,.46,.83]
 ],'spring');
 series('metal','металл','⚙',[
  ['железа',2.6,7.4,.55,28,.48,.77,.82,'#b1b8c6'],
  ['стали',2.58,8.5,.72,35,.87,.65,.58,'#accadd'],
  ['меди',2.92,4.6,1.14,19,.33,.98,.54,'#ef9d6a'],
  ['бронзы',2.84,6.5,.63,26,.6,.75,.36,'#d6a664'],
  ['латуни',2.72,5.5,.82,21,.48,.74,.42,'#eed171'],
  ['олова',2.39,2.6,1.31,9,.2,.57,.47,'#bfcbd1'],
  ['алюминия',.91,4.7,.93,17,.51,.87,.65,'#d5eff2'],
  ['серебра',3.42,3.9,1.1,18,.28,1,.13,'#e6e7fe'],
  ['золота',5.4,3.7,1.45,13,.19,.96,.08,'#f8bc38'],
  ['цинка',2.34,4.2,.48,14,.27,.69,.53,'#91b7cf']
 ],[
  ['Листовой прокат','sheet',.58,2.65,1.15,.84,0,.5,.77],
  ['Стержень','rod',.7,3.1,.48,1,0,.58,.72],
  ['Проволока','coil',.11,4,3.6,.78,0,.94,.99],
  ['Кольцо','ring',.23,.9,.52,.95,0,.81,.95],
  ['Скоба','hook',.16,.6,.47,.81,0,.82,1],
  ['Звено','chain',.28,.8,.32,1.2,0,.89,.98],
  ['Цепочка','coil',.79,2.2,5.1,1.14,0,.74,.88],
  ['Заклёпка','pin',.061,.34,.4,.85,0,.87,.99],
  ['Пружина','spring',.29,1.2,2.5,.83,0,.76,.77],
  ['Шестерня','gear',.87,1.8,.24,1.35,0,.85,.73],
  ['Втулка','reel',.36,.74,.27,1.18,0,.74,.8],
  ['Чаша','bowl',.49,1.7,.62,.65,1.5,.6,.32],
  ['Трубка','rod',.38,3.45,.7,.82,.4,.66,.81],
  ['Сетка','grid',.21,2.7,2.7,.7,0,.76,.91],
  ['Пластина','board',1.21,2.18,.29,1.25,0,.3,.8],
  ['Зажим','grip',.24,1.31,.99,1.23,0,.79,.99]
 ]);
 series('kiln','керамика','🏺',[
  ['терракоты',1.22,6.2,.04,9,.05,.32,.88,'#e58c61'],
  ['фарфора',1.49,7.9,.03,11,.07,.42,.28,'#daeeff'],
  ['фаянса',1.31,5.9,.06,8,.04,.28,.66,'#98d5c3'],
  ['шамота',1.44,6.9,.08,10,.09,.19,.59,'#e9b980'],
  ['стекла',1.57,7,.025,7,.03,.38,.56,'#94e5f8'],
  ['цветного стекла',1.64,6.7,.035,7,.045,.41,.39,'#7ec2bc']
 ],[
  ['Кувшин','jug',1.2,1.9,.53,.82,3,.44,.42],
  ['Блюдце','tray',.37,1.3,.46,.54,.32,.68,.15],
  ['Миска','bowl',.67,1.5,.52,.61,1.21,.64,.26],
  ['Бусина','ring',.07,.28,.35,.32,0,.95,.93],
  ['Мозаика','grid',.2,1.25,1.2,.3,0,.78,.78],
  ['Изолятор','reel',.73,1.1,.54,.84,0,.61,.91],
  ['Горшок','pot',1.77,2.4,.44,.98,5,.3,.45],
  ['Плитка','sheet',.48,1.62,.64,.83,0,.66,.79],
  ['Банка','jar',.56,1.6,.53,.7,1.8,.67,.48],
  ['Воронка','funnel',.33,1.4,.48,.6,.28,.73,.72]
 ]);
}

function textiles(){
 series('cord','волокно','🪢',[
  ['льна',.27,2.1,3.4,23,.57,.12,.88,'#f4d498'],
  ['джута',.37,2.5,2.9,22,.34,.14,.81,'#e2ad62'],
  ['сизаля',.38,2.8,2.7,24,.31,.16,.62,'#d2bd7e'],
  ['крапивы',.32,1.9,3.1,17,.42,.11,.86,'#a9c46e'],
  ['кокосового волокна',.43,3.1,2.3,20,.61,.14,.34,'#c37c51'],
  ['луба липы',.33,2.4,2.8,18,.37,.15,.74,'#f1c980'],
  ['ивового луба',.35,2.7,2.96,19,.56,.16,.72,'#bdbb76'],
  ['рами',.29,2,3.2,27,.39,.12,.21,'#d8ddbf']
 ],[
  ['Пучок волокон','twig',.36,1.3,.84,.3,0,.92,.32],
  ['Нить','reel',.19,3.8,1.23,.43,0,.98,.87],
  ['Шпагат','coil',.64,4.5,1,.83,0,.89,.95],
  ['Канат','coil',3.4,5,.56,1.96,0,.48,.84],
  ['Петля','ring',.54,1.6,1.1,.88,0,.81,1],
  ['Тесьма','roll',.78,2.4,1.19,.73,0,.86,.95],
  ['Сеть','grid',1.85,3,.88,1.3,3.1,.78,.81],
  ['Кисть','brush',.76,1,.62,.5,0,.86,.48],
  ['Подвес','hook',1.17,2.35,.94,1.17,1,.77,.95],
  ['Фитиль','rod',.45,1.54,1.12,.29,0,.81,.36]
 ],'grove');
 series('cloth','ткань','🧵',[
  ['шерсти',.59,1.1,3.4,12,.75,.065,.74,'#f3d5ac'],
  ['хлопка',.38,.9,3.6,14,.54,.085,.9,'#e4ecdb'],
  ['шёлка',.17,.7,4.1,17,.71,.11,.18,'#e997b0'],
  ['войлока',.71,1.6,2.1,10,.66,.05,.69,'#89b9ba'],
  ['парусины',.74,2.4,2.6,25,.38,.13,.58,'#d6c690'],
  ['мешковины',.51,2.6,2.8,19,.33,.15,.76,'#d79d61'],
  ['сукна',.62,1.3,2.9,16,.74,.074,.42,'#73b9ce'],
  ['фланели',.45,1,3.3,13,.67,.09,.55,'#da9093'],
  ['бархата',.41,.8,3.7,11,.58,.069,.19,'#c597dc'],
  ['саржи',.46,1.8,3.1,18,.44,.115,.65,'#7eacd5']
 ],[
  ['Лоскут','sheet',.19,.65,1.11,.31,0,.94,.65],
  ['Полотно','sheet',1.84,3,1,1,0,.75,.73],
  ['Лента','roll',.34,2.1,1.24,.54,0,.89,.94],
  ['Сумка','bag',.87,1.7,.89,.93,4.3,.87,.75],
  ['Мешок','sack',1.46,2.2,.94,1.08,8.7,.76,.79],
  ['Покрывало','fold',2.35,3.7,1.13,.96,0,.6,.46],
  ['Повязка','coil',.46,1.86,1.18,.68,0,.82,.91],
  ['Накидка','fold',1.39,2.56,1.1,.84,0,.69,.48],
  ['Чехол','sack',.57,1.32,1.05,.61,1.46,.79,.72],
  ['Прокладка','pad',.83,1.17,.67,.82,0,.7,.54],
  ['Полог','tent',3.9,4.8,.86,1.23,0,.41,.76],
  ['Лямка','ring',.64,1.95,.92,1.25,0,.86,.99]
 ]);
 series('flex','резина','◒',[
  ['каучука',.91,2.6,3.8,16,.95,.15,.44,'#89baa5'],
  ['резины',1.08,3.4,3.1,22,.84,.18,.62,'#7892ab'],
  ['силикона',1.13,1.7,4.2,11,.92,.16,.24,'#96d4df'],
  ['кожи',.82,3.6,2.6,25,.54,.21,.68,'#c58358'],
  ['пробки',.27,2.8,1.2,6,.74,.06,.7,'#dea163'],
  ['пенорезины',.33,.8,2.7,7,.82,.045,.42,'#86c6ac']
 ],[
  ['Уплотнитель','ring',.21,.84,1.2,.71,0,.89,.9],
  ['Вкладыш','pad',.64,1.28,.81,.53,0,.72,.52],
  ['Накладка','fold',.44,1.08,.74,.65,0,.78,.67],
  ['Коврик','sheet',1.75,2.84,.92,1.14,0,.61,.44],
  ['Ролик','reel',.74,1.52,.67,1.07,0,.94,.77],
  ['Заглушка','block',.15,.52,.88,.42,0,.81,.74],
  ['Обод','wheel',1.31,2.07,.53,1.28,0,.98,.71],
  ['Полоса','roll',.63,2.31,1.24,.87,0,.82,.86],
  ['Щиток','frame',1.22,1.81,.69,1.02,0,.51,.62]
 ]);
 series('weave','волокно','🧺',[
  ['ивы',.41,3.2,2.3,17,.73,.16,.82,'#dfab66'],
  ['бамбука',.61,5.1,1.8,24,.81,.19,.48,'#abc468'],
  ['камыша',.24,2.3,2.8,11,.53,.095,.91,'#d9c866'],
  ['соломы',.17,1.4,2.2,7,.31,.073,.88,'#f2c456'],
  ['ротанга',.47,4,2.6,21,.82,.17,.25,'#ca9d67'],
  ['бересты',.34,2.78,2.45,14,.38,.1,.65,'#e4caad']
 ],[
  ['Полоска','twig',.28,2.8,1.27,.48,0,.97,.74],
  ['Корзинка','basket',1.2,1.76,.74,.89,4.2,.85,.75],
  ['Короб','box',2.35,2.74,.46,1.14,9.4,.55,.73],
  ['Циновка','roll',2.54,3,.82,1.27,0,.52,.46],
  ['Ширма','grid',4.8,4.3,.44,1.51,0,.31,.58],
  ['Лукошко','basket',.68,1.12,.88,.62,1.71,.91,.62],
  ['Панно','frame',1.75,1.95,.71,.94,0,.65,.79],
  ['Подставка','pad',.41,.98,.54,.67,0,.65,.61],
  ['Крышка','tray',.93,1.51,.57,.9,0,.71,.75],
  ['Колыбель','bowl',3.1,2.53,.68,1.35,6.1,.4,.86]
 ],'grove');
}
function plants(){
 // name, genitive, mass, nourishment, moisture, growth effort, abundance, colour
 const crops=[
  ['Абрикос','абрикоса',.14,47,67,156,.77,'#ffa54f'],
  ['Слива','сливы',.12,42,70,148,.82,'#a08bea'],
  ['Персик','персика',.23,51,74,173,.64,'#ff9464'],
  ['Вишня','вишни',.08,39,61,131,.85,'#e04f6d'],
  ['Черешня','черешни',.1,44,60,139,.72,'#fc5c68'],
  ['Айва','айвы',.31,54,52,204,.54,'#f2d450'],
  ['Алыча','алычи',.11,38,57,141,.79,'#eea52b'],
  ['Нектарин','нектарина',.22,50,71,166,.58,'#ff8148'],
  ['Гранат','граната',.39,63,64,237,.36,'#d84968'],
  ['Инжир','инжира',.16,59,52,181,.41,'#a077d7'],
  ['Хурма','хурмы',.26,66,56,210,.44,'#ff8539'],
  ['Финик','финика',.06,71,38,257,.27,'#c28463'],
  ['Апельсин','апельсина',.29,48,82,201,.53,'#ff962e'],
  ['Мандарин','мандарина',.17,43,76,182,.64,'#fda444'],
  ['Лимон','лимона',.15,29,69,164,.58,'#f5db4b'],
  ['Лайм','лайма',.13,28,67,151,.49,'#a4d653'],
  ['Грейпфрут','грейпфрута',.43,49,86,215,.31,'#ff9489'],
  ['Помело','помело',.84,57,89,243,.19,'#c5da60'],
  ['Кумкват','кумквата',.07,35,54,129,.23,'#ef9224'],
  ['Мушмула','мушмулы',.09,40,59,156,.46,'#eca855'],
  ['Манго','манго',.54,67,63,261,.25,'#ffb741'],
  ['Гуава','гуавы',.33,58,62,199,.26,'#81cf67'],
  ['Папайя','папайи',.77,60,78,238,.24,'#f8b443'],
  ['Личи','личи',.067,45,64,147,.16,'#e76875'],
  ['Карамбола','карамболы',.19,34,83,189,.17,'#d1d956'],
  ['Мангостин','мангостина',.21,53,62,263,.12,'#ae77b6'],
  ['Рамбутан','рамбутана',.105,46,65,154,.13,'#f06654'],
  ['Джекфрут','джекфрута',1.26,78,53,286,.1,'#bcc951'],
  ['Лонган','лонгана',.073,41,59,146,.21,'#e6b872'],
  ['Саподилла','саподиллы',.195,69,47,229,.14,'#d2a06c'],
  ['Фейхоа','фейхоа',.128,49,68,172,.29,'#91cb68'],
  ['Шелковица','шелковицы',.086,43,58,133,.74,'#aa71c3'],
  ['Кизил','кизила',.076,37,51,143,.65,'#f05d5b'],
  ['Ирга','ирги',.065,48,49,127,.76,'#8280cd'],
  ['Рябина','рябины',.068,32,48,121,.84,'#f35d38'],
  ['Черноплодная рябина','черноплодной рябины',.071,38,47,136,.71,'#8173ba'],
  ['Облепиха','облепихи',.064,42,55,119,.86,'#ffa831'],
  ['Зизифус','зизифуса',.09,62,43,157,.39,'#c3614e'],
  ['Тёрн','тёрна',.069,33,54,123,.8,'#7d98d4'],
  ['Барбарис','барбариса',.063,31,46,122,.45,'#ff7368']
 ];
 for(const [name,from,mass,nutrition,drink,growth,freq,color]of crops){
  const unit={color,substance:from,material:'органика',group:'food',length:round(Math.cbrt(mass)),mobility:.82,
   hardness:round((100-drink)*.037),tensile:.2,flexibility:1.2,conductivity:round(drink/120),elasticity:.26};
  add({...unit,family:'fruit',label:name,shape:'Плод',icon:'🍑',profile:'fruit',temperature:17,mass,nutrition,growth,availability:freq});
  add({...unit,family:'dry',label:'Сушка из '+from,shape:'Ломтики',icon:'◒',profile:'dry',temperature:20,
   mass:round(mass*(1-drink/130)),nutrition:nutrition+12,hardness:round(unit.hardness*1.8),flexibility:2,conductivity:.17,availability:round(freq*.71)});
  add({...unit,family:'juice',label:'Сок из '+from,shape:'Бутылка',icon:'🧃',profile:'juice',group:'water',temperature:12,
   mass:round(.18+mass*.79),drink,capacity:round(mass*.79),hardness:0,tensile:0,flexibility:0,availability:round(freq*.67)});
  add({...unit,family:'jam',label:'Варенье из '+from,shape:'Баночка',icon:'🍯',profile:'jam',temperature:20,
   mass:round(.21+mass*.93),nutrition:nutrition+18,capacity:round(mass*.93),hardness:.3,conductivity:.26,flexibility:.4,availability:round(freq*.6)});
 }
}
function install(types,props){
 if(list.length||types.length!==50||props.length!==50)throw Error('Unexpected catalogue schema');
 for(let i=0;i<50;i++){
  const [label,icon,group]=types[i],p=props[i],m=p.material;
  // Preserve the exact legacy component and composite laws, even for #40..46.
  const physics={...root.craftMaterial(i),...root.GenesisMaterials.properties[i],...root.GenesisWorkshopEvolution.properties[i],...root.GenesisChains.properties[i]};
  const source=[3,18,27,11,33].includes(i)?'spring':[6,36,10,37].includes(i)?'grove':null;
  add({...p,...physics,label,icon,group,shape:label,profile:'legacy',family:'classic',source,
   nutrition:group==='food'?65:0,drink:group==='water'?65:0,growth:i===0?180:0,
   mobility:round(1/(1+p.mass*.2)),join:round(restrict(physics.tensile*.05)),elasticity:round(restrict(physics.flexibility*.26)),
   capacity:i===49?2:i===23?.3:0,conductivity:({металл:.92,камень:.61,ткань:.09,дерево:.13,пена:.06})[m]??.34,
   toxicity:i===15?.72:0,availability:p.rarity==='редкий'?.19:.76});
 }
 solids();textiles();plants();
 if(list.length!==1000||new Set(list.map(x=>x.label)).size!==1000)throw Error('Invalid atlas index');
 for(const t of list.slice(50)){
  types.push([t.label,t.icon,t.group]);props.push(t);
 }
 for(const rows of Object.values(natural))Object.freeze(rows);
 Object.freeze(list);Object.freeze(orchard);
}
const at=i=>Number.isInteger(i)?list[i]:undefined;
const isCrop=i=>at(i)?.family==='fruit';
const grow=t=>isCrop(t?.fruit)?list[t.fruit].growth:180;
const relief=i=>list[i]?.nutrition||list[i]?.drink||65;
function select(pool,seed){
 if(!pool.length)return;
 const total=pool.reduce((s,i)=>s+list[i].availability,0);
 let value=total*((Math.imul((seed^0x357af28d)>>>0,2654435761)>>>0)/4294967296);
 for(const i of pool)if((value-=list[i].availability)<0)return i;
 return pool.at(-1);
}
function sample(w,site){
 const rows=natural[site],q=w.life;
 // At the workshop maintenance threshold, use available stock first.
 if(!rows||!q?.technology||q.technology.tools.length>=8||w.objects.length>=34)return;
 const kinds=rows.filter(i=>i>=50);
 if(w.objects.filter(o=>kinds.includes(o.i)).length>=2)return;
 const candidates=kinds.filter(i=>!w.objects.some(o=>o.i===i));
 return select(candidates,w.tick+Math.round(q.camp.x*19+q.camp.y*23)+q.technology.made);
}
// A seed is taken from a real grove surplus during an existing gathering trip.
// Keep the first orchard and a supply of cooking apples. Never replace a job.
function wild(w,f){
 if(!f.trees.length||f.trees.length>=4||!f.stats.harvest||w.life.grove.supply<3||
  f.trees.some(t=>isCrop(t.fruit))||w.objects.some(o=>isCrop(o.i))||f.stats.sourceFruit%3!==2)return 0;
 return select(orchard,w.tick+f.stats.harvest+Math.round(w.life.grove.x*31))??0;
}
function routes(r){
 if(r.source)return 'Подарок или находка '+(r.source==='spring'?'у родника':'в роще');
 if(r.family==='fruit')return 'Подарок, сбор в роще или урожай';
 if([0,1,21,40,41,42,43,44,45,46].includes(r.i))return 'Подарок или хозяйство жителей';
 if([25,30].includes(r.i))return 'Подарок или добыча жителей';
 return 'Подарок игрока';
}
root.GenesisAtlas={install,at,list,cuts,natural,orchard,isCrop,grow,relief,sample,wild,routes};
})(globalThis);
