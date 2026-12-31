// Genesis 81–100. All inputs are physical units or observations made before the decision.
(function(root){
'use strict';
/*<gene:2>*/
function rank800(x){return globalThis.GenesisGenome?.rank(2,x)??x[0]}
/*</gene>*/
function create({artels,useGift,unit,note,act,finish,remember,push,person,physical,range,clamp,label,goods,members,names}){
const titles=['Водосбор','Огород','Кухня'],seasons=['Весна','Лето','Осень','Зима'],costs=[4,3,3];
const actions=['raise','fill','sow','pick','cook','mend'];
const keys='built mended stored drawn reserveDays planted crops collected wilted meals served ballots postponed reviews avoided revised adopted protected service lives shortMeals spentRaw routes reciprocated'.split(' ');
const season=w=>Math.floor(Math.max(0,w.day-1)/20)%4;
const site=(h,i)=>({x:h.x+[-30,32,-26][i],y:h.y+[18,17,-9][i]});
function town(){
 return {water:[],meals:[],crop:null,lot:null,sites:[null,null,null],vote:null,last:-1,career:[],lessons:[],
  risk:[0,0],prior:[0,0],weather:Array.from({length:4},()=>[0,0,0]),outlook:[0,0],bad:[0,0],
  draw:0,pick:0,serve:0,miss:0,relations:[0,0,0,0],returns:0,first:[],history:[]}
}
function upgrade(w,options={}){
 if(w.v===100)return w;
 if(w.v!==80||w.commons!==undefined)throw Error('Версия мира');
 w.v=100;
 w.commons={since:w.tick,works:options.works!==false,adapt:options.adapt!==false,prepare:options.prepare!==false,
  stats:Object.fromEntries(keys.map(k=>[k,0])),towns:w.homes.map(town),kin:[],events:[],tests:[],timeline:[]};
 for(const a of w.people)birth(w,a,true);
 for(const g of w.graves.slice().reverse())if(!kin(w,g.id))push(w.commons.kin,{id:g.id,parent:g.parent||'',gen:g.gen,at:g.home,born:g.day-g.age,died:g.day,what:g.cause,by:0},240);
 return w
}
function kin(w,id){return w.commons.kin.find(p=>p.id===id)}
function birth(w,a,prior=false){
 const list=w.commons.kin;
 list.unshift({id:a.id,parent:a.parent,gen:a.gen,at:a.home,born:prior?null:w.day,died:null,what:'',by:0});
 if(list.length>240){let n=list.length-1;while(n>0&&(['A','B'].includes(list[n].id)||list[n].died===null))n--;list.splice(n,1)}
}
function death(w,a,cause){const f=kin(w,a.id);if(f){f.died=w.day;f.what=cause;f.at=a.home}}
function log(w,h,by,text,kind='works'){
 const e={day:w.day,home:h.i,by,text,kind};push(w.commons.events,e,64);
 note(w,kind,h.name+' · '+text,by,h.i)
}
// An observation belongs to the season just ending. The coming season is
// anticipated only if this particular household remembers a previous one.
function observe(w,h,n){
 const c=w.commons,z=c.towns[h.i],stats=c.stats,s=season(w),m=z.weather[s];
 if(c.works&&z.sites[0]){
  const pull=Math.min(z.water.length,Math.max(0,n-z.meals.length-h.bin[1].length));
  if(pull){
   const cargo=z.water.splice(0,pull);h.bin[1].push(...cargo);stats.drawn+=pull;stats.reserveDays++;z.draw+=pull;
   if(z.draw===pull||w.day%5===0)log(w,h,cargo[0].storedBy,'Открыли водосбор · '+pull+' ед. воды. Воду запасли '+[...new Set(cargo.map(t=>t.storedBy))].join(', '),'reserve')
  }
 }
 artels().release(w,h,n);
 const ready=z.meals.length;
 for(let k=0;k<2;k++){
  const available=h.bin[k].length+ready,short=available<n;
  z.bad[k]=short?z.bad[k]+1:0;
  const load=short?4:available<2*n&&h.wild[k]<n?2:h.wild[k]<2*n?1:0;
  z.risk[k]=clamp(z.risk[k]+(load?load:-1),0,24);
  m[k]+=Number(short||load>=2);
  const next=z.weather[(s+1)%4],late=(w.day-1)%20>=14;
  z.prior[k]=late&&next[2]>=10?Math.round(100*next[k]/next[2]):0;
  z.outlook[k]=c.prepare?Math.min(10,Math.floor((z.risk[k]+z.prior[k]/7)/3)):0;
 }
 if(Math.min(...h.bin.slice(0,2).map(b=>b.length))+ready<n)z.miss++;
 m[2]++;stats.lives+=n;
 if(z.crop&&w.day>z.crop.ripe+6){
  stats.wilted++;log(w,h,z.crop.by,'Урожай пропал без сбора. Посев делал '+z.crop.by,'farm');z.crop=null
 }
 if(w.day%5===0)push(z.history,{day:w.day,n,food:h.bin[0].length,water:h.bin[1].length,tank:z.water.length,miss:z.miss},32)
}
function supper(w,h,a){
 const z=w.commons.towns[h.i],portion=z.meals.shift();
 if(!portion)return false;
 artels().ate(w,h,a,portion.n,portion.drink);
 w.spent++;w.totals.consumed++;w.totals.fed++;w.commons.stats.served++;z.serve++;
 a.health=Math.min(7,a.health+2);a.energy=Math.min(100,a.energy+(portion.warm?21:13));
 const maker=person(w,portion.cook);
 if(maker&&maker!==a&&a.health<7)maker.trust+=.3;
 return true
}
function decide(w,h,people){
 const c=w.commons,z=c.towns[h.i],eligible=people.filter(x=>x.age>=5);
 if(!c.works||z.lot||!h.chief||eligible.length<2||people.length<3||w.day-z.last<4)return;
 const n=people.length,[food,water,raw]=h.bin.map(b=>b.length);
 const ratings=[z.risk[1]+(h.wild[1]<n*2?8:0)+(h.rule===1?5:1)+n,
  z.risk[0]+(h.wild[0]<n*2?8:0)+(food<water?3:0)+n,
  people.filter(x=>x.health<6||x.energy<50).length*2+Math.min(8,n)+(raw>4?3:0)];
 const priority=i=>rank800([ratings[i],Math.min(12,ratings[i]/2),Math.min(9,raw),10-costs[i],i===2?people.filter(a=>a.energy<50).length:Math.max(0,2*n-(i?food:water)),Math.min(10,n)]);
 const candidates=[0,1,2].filter(i=>!z.sites[i]).sort((a,b)=>priority(b)-priority(a));
 if(!candidates.length)return;
 const i=candidates[0];z.last=w.day;
 const yes=eligible.filter(a=>a.id===h.chief||ratings[i]+(a.custom===i?3:0)+a.resolve>=7+(Math.min(food,water)<n?5:0)).length;
 const ok=yes>eligible.length/2;c.stats.ballots++;
 const why=i===0?'Риск перебоев с водой':i===1?'Нужна своя еда':'Силы убывают, нужна горячая еда';
 z.vote={day:w.day,i,by:h.chief,yes,n:eligible.length,why,ok};
 if(ok)z.lot={i,start:w.day,by:h.chief,bits:[],authors:[],paused:false};
 else c.stats.postponed++;
 log(w,h,h.chief,titles[i]+' · '+yes+' из '+eligible.length+(ok?' за. ':' · отложили. ')+why,'vote')
}
function service(w,h,a,n,peers,urgent){
 const c=w.commons,z=c.towns[h.i],S=c.stats;
 if(!c.works)return false;
 const [food,water,raw]=h.bin,lot=z.lot;
 if(lot&&lot.paused!==urgent){lot.paused=urgent;if(urgent)S.postponed++}
 if(a.age<5||a.energy<18||peers.some(b=>b.work?.kind==='community'))return false;
 const use=(task,i,verb,why,load=[])=>{
  act(w,a,'community',site(h,i),verb,why,{task,i,load});
  a.work.end+=task==='raise'?12:task==='cook'?9:5;return true
 };
 if(z.crop&&z.crop.ripe<=w.day&&food.length<h.limit-1)return use('pick',1,'Собирает урожай','Посев '+z.crop.by+' созрел');
 if(urgent||Math.min(food.length,water.length)<n)return false;
 const rawFor=(i)=>{
  const j=raw.findIndex(x=>x.special===(i===2?'pan':i===0?'jar':'hoe'));
  return raw.splice(Math.max(0,j),1)[0]
 };
 const broken=z.sites.findIndex(b=>b&&b.hp===0);
 if(broken>=0&&raw.length)return use('mend',broken,'Чинит · '+titles[broken],'Износ после '+z.sites[broken].uses+' работ',[rawFor(broken)]);
 const [tank,field,stove]=z.sites;
 if(stove?.hp&&food.length>=n+2&&water.length>=n+1&&raw.length&&z.meals.length+2<=n&&
    (water.length<n*2||peers.some(b=>b.health<6||b.energy<42)||z.risk[1]>=6)){
  return use('cook',2,'Варит похлёбку','Две порции на одну воду. Потрачу две еды и топливо.',[...food.splice(0,2),water.shift(),raw.shift()])
 }
 if(tank?.hp&&z.water.length<tank.cap&&water.length>n*2&&h.wild[1]>=n&&z.bad[1]===0){
  const m=Math.min(tank.cap-z.water.length,water.length-2*n,4);
  return use('fill',0,'Наполняет водосбор','После раздачи есть излишек · отложу '+m,water.splice(0,m))
 }
 if(lot&&raw.length&&Math.min(food.length,water.length)>=n+1){
  return use('raise',lot.i,'Строит · '+titles[lot.i],z.vote.why+' · часть '+(lot.bits.length+1)+' из '+costs[lot.i],[rawFor(lot.i)])
 }
 if(field?.hp&&!z.crop&&food.length>n&&water.length>=n+2&&
    (food.length<2*n+4||z.risk[0]>=2||season(w)===2)&&water.length+z.water.length>=n*2){
  const j=food.findIndex(x=>x.special==='seeds');
  return use('sow',1,'Засевает огород','Есть вода для полива и еда для посева',[food.splice(Math.max(0,j),1)[0],water.shift()])
 }
 return false
}
function complete(w,h,a,j){
 const c=w.commons,z=c.towns[h.i],S=c.stats,i=j.i,x=j.load,b=z.sites[i],lot=z.lot;
 let msg='';j.completed=true;
 function wear(){b.hp--;b.uses++;S.service++}
 function spend(m){w.spent+=m;w.totals.consumed+=m}
 if(j.task==='raise'&&lot&&lot.i===i&&!b){
  lot.bits.push(x[0]);lot.authors.push(a.id);remember(a,2);
  msg=titles[i]+' · готово '+lot.bits.length+' из '+costs[i];
  if(lot.bits.length===costs[i]){
   const good=lot.bits.some(t=>t.special===['jar','hoe','pan'][i]);
   const strength=physical(lot.bits).strength,life=10+strength+(good?12:0);
   z.sites[i]={bits:lot.bits,authors:lot.authors,start:lot.start,day:w.day,by:lot.by,cap:12+Math.round(strength/2)+(good?6:0),life,hp:life,uses:0,repairs:0,good};
   S.built++;z.lot=null;msg=titles[i]+' · готово, строили '+[...new Set(lot.authors)].join(', ');
   log(w,h,a.id,msg);a.trust++;
  }
 }else if(j.task==='mend'&&b&&!b.hp){
  spend(1);S.spentRaw++;S.mended++;b.hp=b.life;b.repairs++;remember(a,2);msg='Ремонт завершён · '+titles[i];
 }else if(j.task==='fill'&&b?.hp&&z.water.length+x.length<=b.cap){
  for(const t of x)t.storedBy=a.id;
  z.water.push(...x);wear();S.stored+=x.length;remember(a,1);msg='Водосбор · '+z.water.length+' из '+b.cap;
 }else if(j.task==='sow'&&b?.hp&&!z.crop){
  const special=x[0].special==='seeds';spend(2);wear();S.planted++;
  z.crop={by:a.id,day:w.day,ripe:w.day+(season(w)===3?5:3),size:(season(w)===3?3:5)+(special?2:0)+(b.good?1:0),source:x[0].n};
  msg='Жду всходов к дню '+z.crop.ripe;remember(a,0);
 }else if(j.task==='pick'&&z.crop&&z.crop.ripe<=w.day){
  const m=Math.min(z.crop.size,Math.max(0,h.limit-h.bin[0].length));
  for(let n=0;n<m;n++)h.bin[0].push(unit(w,0,h.i,a.id,0,'seed-'+z.crop.source));
  if(!m)j.completed=false;S.collected+=m;z.pick+=m;w.totals.harvest+=m;h.harvest+=m;z.crop.size-=m;artels().harvested(w,h,a,z.crop,m);
  msg='Посев '+z.crop.by+' · собрал '+m;
  if(!z.crop.size){S.crops++;z.crop=null}if(m){remember(a,0);if(S.crops<=4||z.pick%10===0)log(w,h,a.id,label(a)+' · '+msg,'farm')}
 }else if(j.task==='cook'&&b?.hp){
  spend(2);S.spentRaw++;wear();
  if(w.artels?.parcels.some(p=>p.dst===h.i&&p.k===1&&p.left.includes(x[2].n)))x[0].drink=x[2].n;
  for(const t of x.slice(0,2)){t.cook=a.id;t.kitchen=w.day;z.meals.push(t)}
  if(w.horizon&&useGift(w,h.i,1))for(const portion of x.slice(0,2))portion.warm=true;
  S.meals+=2;a.cooked=(a.cooked||0)+2;msg='Похлёбка · две порции готовы';
  if(a.cooked===2)log(w,h,a.id,label(a)+' приготовил первые две порции','cook')
 }else{
  j.completed=false;for(const t of x)h.bin[t.k].push(t);msg='Условия изменились. Вернул материалы.'
 }
 finish(w,a,msg)
}
// 91–94. The cost of carrying a load is paid in actual travel ticks.
// Judge a method on its return. A depleted source is inconclusive.
function delay(t,d){
 const mass=physical(t.parts).mass;
 return Math.round(Math.ceil(d/4)*Math.max(0,mass-5)*.37)
}
function delivery(w,h,a,t,j){
 const z=w.commons.towns[h.i],c=w.commons;
 const distance=range(h,j.from),bare=Math.max(2,Math.ceil(distance/4))*2,full=bare+j.delay;
 const base=Math.min(3,j.limit),gain=j.actual-base;
 if(!t.proved&&j.limit>3){
  if(j.actual*bare<=base*full&&j.limit<j.power&&j.power*bare>3*full)return null;
  const ok=j.actual*bare>base*full,key=t.parts.map(p=>p.mat).join('-')+'-'+j.k;
  const rec={day:w.day,i:h.i,k:j.k,by:a.id,maker:t.author,plan:t.parts.map(p=>p.mat),key,n:t.n,actual:j.actual,base,full,bare,ok};
  push(c.tests,rec,36);push(z.lessons,rec,15);c.stats.reviews++;
  if(t.adjusted)c.stats.revised++;
  if(t.adjusted&&ok)c.stats.adopted++;
  if(!ok){
   log(w,h,a.id,'№'+t.n+' · проверил '+label(a)+'. Груз '+j.actual+' за '+full+' такт., вручную '+base+' за '+bare+'. Слишком медленно.','trial');
   a.limits[j.k]=2;return -1
  }
 }
 return gain
}
function material(w,h,a,p,list,original){
 const c=w.commons,prior=c.towns[h.i].lessons;
 if(!c.adapt||!prior.length||list.length<=1)return original;
 const known=prior.filter(t=>t.k===p.k);
 if(!known.length)return original;
 const score=x=>{
  let merit=x===original?1:0;
  for(const t of known.slice(0,7)){
   if(!t.plan.includes(x.mat))continue;
   merit+=t.ok ? .3 : -1.8;
   if(!t.ok&&t.plan[p.parts.length]===x.mat)merit-=.8
  }
  return merit
 };
 const use=list.reduce((b,x)=>score(x)>score(b)?x:b,original);
 if(use!==original){
  c.stats.avoided++;p.adjusted=true;
  if(!p.learned){
   p.learned=true;const prev=known.find(t=>!t.ok&&t.plan.includes(original.mat))||known[0];
   p.reason+=' · после №'+prev.n+' заменю материал «'+names[original.mat]+'» на «'+names[use.mat]+'»';
   log(w,h,a.id,label(a)+' пересмотрел состав после №'+prev.n+' · '+names[original.mat]+' → '+names[use.mat],'change')
  }
 }
 return use
}
function exchange(w,h,d,a,j){
 if(j.kind!=='aid')return;
 const c=w.commons,z=c.towns[h.i],b=c.towns[d.i];
 if(z.relations[d.i]>0){
  const m=Math.min(z.relations[d.i],j.load.length);z.relations[d.i]-=m;
  c.stats.reciprocated+=m;z.returns+=m;a.trust+=.5;
  log(w,h,a.id,label(a)+' помог в ответ · '+d.name+' получил '+m+' ед.','return')
 }else b.relations[h.i]=Math.min(32,b.relations[h.i]+j.load.length);
 c.stats.routes++
}
function record(w){
 const c=w.commons;
 if(w.day%5===0||w.ended){
  const s=c.stats;
  push(c.timeline,{day:w.day,n:w.people.length,homes:w.homes.filter(x=>x.active).length,
   water:c.towns.reduce((n,x)=>n+x.water.length,0),def:w.totals.shortages,loss:s.shortMeals,
   built:s.built,crops:s.collected,served:s.served,used:s.drawn,gen:w.depth},168)
 }
}
function validate(w,check,units){
 const c=w.commons,nat=x=>Number.isSafeInteger(x)&&x>=0,arr=(x,n)=>Array.isArray(x)&&x.length<=n;
 const three=x=>arr(x,3)&&x.length===3,nums=(x,n)=>arr(x,n)&&x.length===n&&x.every(nat);
 check((w.v===100||w.v===120||w.v===200||w.v===300||w.v===400||w.v===401||w.v===500||w.v===600)&&c&&nat(c.since)&&c.since<=w.tick&&['works','adapt','prepare'].every(k=>typeof c[k]==='boolean')&&
      keys.every(k=>nat(c.stats[k]))&&arr(c.towns,w.homes.length)&&c.towns.length===w.homes.length,'commons');
 check(arr(c.events,64)&&arr(c.kin,240)&&arr(c.tests,36)&&arr(c.timeline,168),'archive');
 function review(t){return t&&nat(t.n)&&nat(t.i)&&t.i<w.homes.length&&nums(t.plan,3)&&t.plan.every(k=>k<names.length)&&nat(t.actual)&&nat(t.full)&&nat(t.bare)}
 check(c.tests.every(review)&&c.timeline.every(t=>t&&nat(t.day)&&nat(t.n)&&nat(t.def))&&c.events.every(t=>t&&nat(t.home)&&t.home<w.homes.length&&typeof t.text==='string'),'chronicle');
 const seen=new Set();
 for(const a of c.kin){check(a&&typeof a.id==='string'&&!seen.has(a.id)&&nat(a.at)&&a.at<w.homes.length&&nat(a.gen)&&(!a.parent||typeof a.parent==='string'),'family');seen.add(a.id)}
 for(const a of w.people){
  check(seen.has(a.id),'missing family');
  const j=a.work;if(!j)continue;
  if(j.kind==='community'){
   const kinds={raise:[2],fill:[1],sow:[0,1],pick:[],cook:[0,0,1,2],mend:[2]};
   check(actions.includes(j.task)&&nat(j.i)&&j.i<3&&arr(j.load,4)&&!j.returning,'task');
   check(j.task==='fill'?j.load.length>0&&j.load.every(u=>u.k===1):j.load.map(x=>x.k).join()===kinds[j.task].join(),'cost')
  }
  if(j.evaluation)check(j.returning&&j.kind==='gather'&&nat(j.delay)&&nat(j.limit)&&nat(j.power)&&j.actual===j.load.length&&w.homes[a.home].tools.some(t=>t.held===a.id&&t.n===j.tool),'trial')
 }
 let water=0,food=0;
 for(const z of c.towns){
  check(z&&three(z.sites)&&nums(z.risk,2)&&nums(z.bad,2)&&nums(z.prior,2)&&nums(z.outlook,2)&&nums(z.relations,w.homes.length)&&
   arr(z.weather,4)&&z.weather.length===4&&z.weather.every(m=>nums(m,3))&&arr(z.history,32)&&z.history.every(t=>t&&nat(t.n))&&
   arr(z.lessons,15)&&z.lessons.every(review)&&nat(z.miss)&&nat(z.draw)&&nat(z.pick)&&nat(z.serve),'village');
  if(z.vote)check(nat(z.vote.i)&&z.vote.i<3&&typeof z.vote.why==='string','vote');
  for(const [i,b] of z.sites.entries())if(b){
   check(nat(b.hp)&&nat(b.life)&&b.hp<=b.life&&nat(b.cap)&&b.cap<=60&&b.bits.length===costs[i]&&
      Array.isArray(b.authors)&&b.authors.length===b.bits.length,'site');
   units(b.bits,2)
  }
  if(z.lot){const p=z.lot;check(z.vote&&nat(p.i)&&p.i<3&&!z.sites[p.i]&&p.bits.length<costs[p.i]&&Array.isArray(p.authors)&&p.authors.length===p.bits.length,'lot');units(p.bits,2)}
  if(z.crop)check(z.sites[1]&&nat(z.crop.ripe)&&nat(z.crop.size)&&z.crop.size<=8+(w.v>=300?(z.crop.bonus||0):0),'crop');
  check(arr(z.water,z.sites[0]?.cap||0)&&arr(z.meals,32),'reserves');units(z.water,1);units(z.meals,0);
  water+=z.water.length;food+=z.meals.length
 }
 check(c.stats.stored===water+c.stats.drawn&&c.stats.meals===food+c.stats.served,'reserve ledger')
}
return {town,upgrade,birth,death,observe,supper,decide,service,complete,delay,delivery,material,exchange,record,validate,site,titles,costs,seasons,kin}
}
root.GenesisCommons=create;
if(typeof module!=='undefined')module.exports=create;
})(globalThis);
