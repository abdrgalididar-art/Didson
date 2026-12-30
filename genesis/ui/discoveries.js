// The saved catalogue holds designs. Each gift is a separate physical instance.
(function(root){
'use strict';
const person=id=>typeof id==='string'&&/^(A|B|C[1-9]\d{0,5})$/.test(id);
const time=(n,t)=>Number.isSafeInteger(n)&&n>=0&&n<=t;
const simple={bread:21,stew:0,pie:21,mill:41,shape:42,fire:43,wood:44,panel:45,spear:25,family:5};
const names={bread:'Хлеб из печи',stew:'Тушёное яблоко',pie:'Яблочный пирог',mill:'Мука',shape:'Деревянная деталь',fire:'Обожжённая глина',wood:'Калиброванная деталь',panel:'Керамическая панель',spear:'Копьё',family:'Семейная книга рецептов',fixture:'Рабочий верстак',composite:'Составной инструмент'};
const icons={bread:'🍞',stew:'🍲',pie:'🥧',mill:'🌾',shape:'🪵',fire:'🏺',wood:'🪵',panel:'▧',spear:'➶',family:'✦',fixture:'⚒',composite:'⚒',support:'△',cushion:'▰',insulate:'◈',carrier:'🧺',fastener:'⌘'};
const title=d=>names[d.kind]||root.GenesisFieldwork?.labels[d.kind]||root.GenesisTechnology.labels[d.kind];
const icon=d=>icons[d.kind]||(root.GenesisFieldwork?.isKind(d.kind)?'⚒':'');
const key=d=>d.kind+(d.parts.length?'/'+d.parts.join('.'):'');
const stock=w=>w.life?.discoveries;
const own=(v,k)=>Object.prototype.hasOwnProperty.call(v,k);
const find=(w,k)=>stock(w)?.entries.find(e=>key(e)===k);
const type=d=>simple[d.kind]??d.parts[0];
const resident=(w,id)=>id==='A'?w:id==='B'?w.peer:w.life.population.members.find(c=>c.id===id);
function check(w,d){
 if(!d||typeof d.kind!=='string'||!time(d.tick,w.tick)||!Array.isArray(d.by)||d.by.length<1||d.by.length>2||
   d.by.some(id=>!person(id))||new Set(d.by).size!==d.by.length||!Array.isArray(d.parts)||d.parts.length>3||
   d.parts.some(i=>!Number.isInteger(i)||types[i]?.[2]!=='explore'))return false;
 const {kind,parts}=d;
 if(root.GenesisFieldwork?.isKind(kind))return root.GenesisFieldwork.validDesign(d);
 if(own(simple,kind))return !parts.length&&(kind!=='family'||d.by.length===2);
 if(kind==='fixture')return parts.join(',')==='44,45';
 if(kind==='composite'){
  if(parts.length!==3||!['A','B'].includes(d.by[0]))return false;
  const items=parts.map(i=>root.craftMaterial(i)),trial=root.GenesisCraft.combine(...items);
  return trial.stability>=.5&&trial.impact>items[0].mass;
 }
 if(!root.GenesisTechnology.classes.includes(kind)||parts.length<2)return false;
 const items=parts.map((i,n)=>({id:n+1,physical:root.techMaterial({i})}));
 return root.GenesisTechnology.trial({kind,ids:items.map(x=>x.id),prediction:null},items,d.tick).qualified;
}
function unlock(w,kind,by,parts=[],tick=w.tick,skills=null){
 const v=stock(w);if(!v)return false;
 const d={kind,parts:parts.slice(),by:by.slice(),tick};
 if(root.GenesisTechnology.classes.includes(kind))d.parts.sort((a,b)=>a-b);
 if(find(w,key(d)))return false;
 try{if(!check(w,d))return false}catch{return false}
 if(kind==='family'&&Array.isArray(skills)&&skills.length===2&&skills.every(x=>['читает','готовит','выращивает','мастерит','исследует','доставляет','строит'].includes(x)))d.skills=skills.slice();
 v.entries.push(d);v.entries.sort((a,b)=>b.tick-a.tick);return d;
}
function device(w,t){
 const parts=t.ids.map(id=>w.objects.find(o=>o.uid===id)?.i);
 return unlock(w,t.kind||'composite',[t.creator],parts,t.tick);
}
function gather(w,old=false){
 const v=w.life;
 for(const t of [...w.craftTools||[],...v.technology?.tools||[]])if(old||t.tick===w.tick)device(w,t);
 for(const t of v.chains?.fixtures||[])if(old||t.tick===w.tick)unlock(w,'fixture',[t.creator],[44,45],t.tick);
 const logs=[v.chains?.events,v.materials?.events,v.workshopEvolution?.events,v.foodSystem?.log,v.conflict?.history];
 for(const log of logs)for(const e of log||[]){
  if(!old&&e.tick!==w.tick)break;
  if(e.event==='fixture')unlock(w,'fixture',[e.actor],[44,45],e.tick);
  if(e.event==='bread')unlock(w,'bread',[e.actor],[],e.tick);
  if(['transform','complete'].includes(e.event)&&own(simple,e.kind)&&e.outputType===simple[e.kind]&&e.inputType!==e.outputType)
   unlock(w,e.kind,[e.actor],[],e.tick);
  if(e.kind==='cook'&&['pie','stew'].includes(e.recipe)&&e.output){
   const team=v.kitchen?.history.find(h=>h.kind==='share'&&h.tick===e.tick&&h.cook===e.actor);
   unlock(w,e.recipe,team?[team.reader,team.cook]:[e.actor],[],e.tick);
  }
  if(e.kind==='spear'&&e.armed)unlock(w,'spear',[e.a],[],e.tick);
 }
}
function restore(w,raw){
 const v=w.life;
 v.discoveries={entries:[]};
 if(Array.isArray(raw?.entries)){
  for(const d of raw.entries){
   if(!d||typeof d.kind!=='string'||!Array.isArray(d.by)||!Array.isArray(d.parts)||!time(d.tick,w.tick)||d.parts.length>3||d.by.length>2)continue;
   unlock(w,d.kind,d.by,d.parts,d.tick,d.skills);
  }
 }else{
  // Only actual finished products and receipts can seed a pre-38 world.
  const k=v.kitchen?.first;
  if(k)unlock(w,'stew',[k.reader,k.cook],[],k.tick);
  const products=Object.values(v.provenance?.products||{}).sort((a,b)=>a.tick-b.tick);
  for(const r of products){
   const parts=r.parts.map(p=>p.type);
   if(r.kind==='food')unlock(w,r.recipe,[r.creator],[],r.tick);
   if(['fixture','technology','composite'].includes(r.kind))unlock(w,r.toolKind||r.kind,[r.creator],parts,r.tick);
  }
  for(const e of Object.values(v.workshopEvolution?.products||{}))
   if(['wood','panel'].includes(e.kind)&&e.outputType===simple[e.kind])unlock(w,e.kind,[e.actor],[],e.tick);
  gather(w,true);
 }
 for(const o of w.objects){
  if(o.special&&!(o.i===5&&o.special==='family'&&find(w,'family')||o.i===25&&o.special==='spear'&&find(w,'spear')))delete o.special;
 }
 return v.discoveries;
}
const skills={cooking:'готовит',gardening:'выращивает',crafting:'мастерит',research:'исследует',hauling:'доставляет',building:'строит'};
function practice(w,id,fallback){
 const profile=w.life.population.vocations?.profiles[id]?.skills;
 const points=Object.keys(skills).map(k=>[k,profile?.[k]?.practice||profile?.[k]?.experience||0]).sort((a,b)=>b[1]-a[1]);
 return points[0][1]>0?skills[points[0][0]]:fallback;
}
function recipe(w,j,fire){
 const v=w.life;
 if(!stock(w))return;
 unlock(w,'stew',[j.reader,j.cook]);
 if(find(w,'family'))return;
 const books=w.objects.filter(o=>o.i===5&&!o.special);
 const book=j.book?books.find(o=>o.uid===j.book):books.find(o=>Math.hypot(o.x-fire.x,o.y-fire.y)<35&&!root.meadowOwners(w).has(o));
 if(!book&&j.book)return;
 const fields=[practice(w,j.reader,'читает'),practice(w,j.cook,'готовит')];
 const different=fields[0]!==fields[1],known=!!v.kitchen.known[j.cook];
 const chance=Math.min(.85,.04+(different ? .14 : 0)+(known ? .12 : 0)+(v.kitchen.meals-1)*.08+(v.pacts?.links.length ? .14 : 0));
 // One draw for an actual shared dish. Reloading a completion cannot roll it again.
 const draw=((w.tick*7919+j.start*997+v.kitchen.meals*439+v.population.serial*53+Math.floor(w.temperament.risk*31219)+Math.floor(w.peer.temperament.sociability*887))%1009)/1009;
 if(draw>=chance)return;
 if(!book&&!root.placeObject(w,5,fire.x+12,fire.y+5))return;
 const item=book||w.objects.at(-1);
 if(!book){root.lifeObjectKeys(w);root.GenesisProvenance.sync(w)}
 item.special='family';
 unlock(w,'family',[j.reader,j.cook],[],w.tick,fields);
}
function after(w){
 if(!stock(w))return;
 gather(w);
 const k=w.life.kitchen;
 if(!k?.first||!find(w,'family'))return;
 // A physical copy can teach a resident the recipe away from its creators.
 for(const o of w.objects)if(o.special==='family'&&o.i===5){
  for(const id of ['A','B',...w.life.population.members.filter(x=>x.health>0&&w.tick-x.born>=360).map(c=>c.id)]){
   if(k.known[id]!=null||root.GenesisConflict.held(w,id))continue;
   const a=resident(w,id);
   if(!a||Math.hypot(o.x-a.x,o.y-a.y)>9||Math.max(a.hunger,a.thirst,a.fatigue)>48)continue;
   k.known[id]=w.tick;root.GenesisKitchen.readBook(w,id);return;
  }
 }
}
function place(w,code,x,y){
 const d=find(w,code),v=w.life;if(!d)return 'Такого открытия в этом мире нет';
 if(![x,y].every(Number.isFinite)||x<0||x>360||y<0||y>280)return 'Выбери место на поляне';
 const {kind,parts}=d,creator=d.by[0],ii=parts.length?parts:[type(d)];
 const capacity='Недостаточно места для подарка';
 if(root.ordinaryCount(w)+ii.length>40||root.baseObjects(w).length+ii.length>root.workshopCapacity(w))return capacity;
 if(kind==='fixture'&&(v.chains.fixtures.length+Object.values(v.chains.jobs).filter(x=>x.kind==='fixture').length>=2||v.chains.serial>=999999))return 'Оба места для верстаков заняты';
 if(kind==='composite'&&w.craftTools.length>=40||root.GenesisTechnology.classes.includes(kind)&&v.technology.tools.length>=10)return 'Нет места для нового инструмента';
 if(root.GenesisFieldwork?.isKind(kind)&&!root.GenesisFieldwork.hasSpace(w))return 'На поляне нет места для дорожного приспособления';
 const start=w.objects.length;
 for(const i of ii)if(!root.placeObject(w,i,x,y)){w.objects.splice(start);return capacity}
 const items=w.objects.slice(start),o=items[0];
 if(kind==='pie'||kind==='stew'){o.foodPrepared=kind;o.foodOrigin='gift'}
 if(kind==='family'||kind==='spear')o.special=kind;
 root.lifeObjectKeys(w);root.GenesisFood.ensureIds(w);
 for(const part of items)root.GenesisProvenance.gift(w,part);
 if(!parts.length){root.GenesisBehavior.offer(w,o);return ''}
 if(root.GenesisFieldwork?.isKind(kind)){root.GenesisFieldwork.addGift(w,d,items);return ''}
 const ids=items.map(m=>m.uid),t={creator,tick:w.tick,x:o.x,y:o.y,ids,condition:1,repairs:0,uses:0,last:w.tick};
 if(kind==='fixture'){
  t.id='W'+(++v.chains.serial);v.chains.fixtures.push(t);root.GenesisProvenance.fixture(w,t);
 }else{
  t.successes=0;
  if(kind==='composite'){
   t.types=parts.slice();t.physical=root.GenesisCraft.combine(...parts.map(i=>root.craftMaterial(i)));w.craftTools.push(t);
  }else{
   t.kind=kind;t.trial=root.GenesisTechnology.trial({kind,ids,prediction:0},items.map(m=>({id:m.uid,physical:root.techMaterial(m)})),w.tick);
   v.technology.tools.push(t);
  }
  root.GenesisProvenance.assemble(w,t);
 }
 return '';
}
const prove=(w,kind,actor,parts)=>root.GenesisFieldwork?.isKind(kind)&&unlock(w,kind,[actor],parts);
root.GenesisDiscoveries={restore,after,recipe,place,title,icon,type,key,find,prove};
})(globalThis);
