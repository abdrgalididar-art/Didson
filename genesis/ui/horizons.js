// Genesis 121–200. All settlement decisions run on the existing world clock.
(function(root){
'use strict';
/*<gene:1>*/
function rank800(x){return globalThis.GenesisGenome?.rank(1,x)??x[0]}
/*</gene>*/
function create({artels,unit,act,back,finish,push,person,remember,range,note,label,goods,members,names,home,commons,trails,physical}){
const professions=['собиратель','водонос','огородник','повар','изобретатель','строитель','проводник','перевозчик','наставник'];
const gifts=['book','spoon','chair','rope'],giftNames=['Книга','Ложка','Стул','Верёвка'];
const tools=['Сушилка','Сборник росы','Тележка'],forms=['Связка','Каркас','Обшивка'];
const options=['expansion','careers','apprentices','devices','iterate','pacts'];
const keys='awards changes tuition practice legacy speeds saved gifts used donated votes crossings joined settlers traffic cargo promised accepted refused fulfilled failed supplies invented variants retired rejected repaired revised inherited dew dried released water food reports copies borrowed inconclusive times carts dividends'.split(' ');
const types=['ford','device','restoreDevice','learnJob','showJob','installGift','depot'];
const levels=[0,3,9,20,42],index=n=>n>=42?4:n>=20?3:n>=9?2:n>=3?1:0;
const point={x:355,y:148};
const camp=()=>({works:[null,null,null],stores:[[],[]],patterns:[],last:[-10,-10,-10],tales:[],passed:0,
 links:Array.from({length:8},()=>({trust:0,sent:0,received:0,last:0,until:0})),stock:[null,null,null,null],next:0,food:0,water:0});
function birth(a){
 a.trade={xp:Array(9).fill(0),role:-1,level:0,changes:0,training:null,learned:[],students:0,practice:0,from:'',last:-8}
}
function upgrade(w,opts={}){
 if(w.v===200)return w;
 if(w.v!==120||w.horizon!==undefined)throw Error('Версия поселений');
 w.v=200;
 w.horizon={since:w.tick,flags:Object.fromEntries(options.map(k=>[k,!opts.previous&&opts[k]!==false])),
  stats:Object.fromEntries(keys.map(k=>[k,0])),camps:w.homes.map(camp),
  bridge:{parts:[],hands:[],from:[],started:null,opened:null,yes:0,total:0,next:0},events:[],proof:[],promises:[],ledger:[],families:[],
  serial:0,designs:[],proposals:0,last:0,founded:[],first:null};
 for(const a of w.people)birth(a);
 return w
}
function event(w,h,a,kind,msg,important=false){
 const f=w.horizon,e={day:w.day,tick:w.tick,home:h.i,by:a?.id||'',kind,text:msg};
 push(f.events,e,60);if(important)push(f.ledger,e,40);
 note(w,'horizon',h.name+' · '+msg,e.by,h.i)
}
function current(a){return a.trade.role<0?'Ищет дело':professions[a.trade.role]}
function earn(w,a,k,n=1){
 const f=w.horizon,t=a.trade;if(!f||!f.flags.careers||!t||k<0||!n)return;
 n=artels().credit(w,k,n);
 const S=f.stats,h=w.homes[a.home],course=t.training;
 if(course&&course.k===k){
  t.training=null;t.practice++;t.from=course.by;
  const gone=!person(w,course.by);S.practice++;if(gone)S.legacy++;
  if(!t.learned.includes(k))t.learned.push(k);
  n+=2;
  const msg=label(a)+' · первая практика по совету '+course.by+' · '+professions[k]+(gone?' · после ухода учителя':'');
  event(w,h,a,'practice',msg);
  push(f.families,{k,day:w.day,home:h.i,who:a.id,by:course.by,met:course.day,gone},30)
 }
 t.xp[k]=Math.min(10000,t.xp[k]+n);
 const old=t.role;
 if(index(t.xp[k])&&(old<0||old===k||t.xp[k]>t.xp[old]+3)){
  t.role=k;t.level=index(t.xp[k]);
  if(old!==k){
   artels().promoted(w,a,k,old);
   const first=old<0;if(first)S.awards++;else{S.changes++;t.changes++}
   event(w,h,a,'career',label(a)+' · '+(first?'освоил дело':professions[old]+' →')+' '+professions[k]+' · опыт '+t.xp[k])
  }
 }
}
function occupation(j){
 if(j.kind==='joinTank'||j.kind==='mendTank')return 5;
 if(j.kind==='refitTank')return 4;
 if(j.kind==='storeWater')return 1;
 if(j.kind==='gather')return j.k===2?0:j.k;
 if(j.kind==='community')return ({sow:2,pick:2,cook:3,raise:5,mend:5,fill:1})[j.task];
 if(['device','build','restoreDevice','repair'].includes(j.kind))return 4;
 if(['routeMark','installGift','ford'].includes(j.kind))return 5;
 if(['scout','field'].includes(j.kind))return 6;
 if(['trade','aid','settle','move','depot'].includes(j.kind))return 7;
 if(['routeShow','show','showJob'].includes(j.kind))return 8;
 return -1
}
function speed(w,a,j){
 if(!w.horizon?.flags.careers||!a.trade)return;
 const k=occupation(j);
 if(k<0||k===8)return;
 const level=index(a.trade.xp[k]);if(!level)return;
 const duration=j.end-j.begin,cut=Math.min(duration-2,Math.floor(duration*level*.055));
 if(cut>0){j.end-=cut;j.bySkill=(j.bySkill||0)+cut;w.horizon.stats.speeds++;w.horizon.stats.saved+=cut}
}
function finished(w,a,j){
 if(!w.horizon||!a.trade)return;
 if(j.kind==='gather'&&j.returning&&j.load?.length)earn(w,a,occupation(j));
 if(j.kind==='scout'&&j.returning&&a.idea)earn(w,a,6);
 if(j.kind==='field'&&j.returning&&j.load?.length)earn(w,a,6);
 if(j.kind==='community'&&j.completed)earn(w,a,occupation(j));
 if(j.kind==='rest'){
  const o=w.horizon.camps[a.home].stock[2];if(o&&a.energy<100){a.energy=Math.min(100,a.energy+18);useGift(w,a.home,2)}
 }
}
function lesson(w,h,a,n,peers){
 const f=w.horizon,t=a.trade;
 if(!w.teach||!f.flags.apprentices||!f.flags.careers||t.training||w.day-t.last<7||a.age<4||a.age>48||a.energy<33||
  Math.min(h.bin[0].length,h.bin[1].length)<n+2||peers.some(b=>b.work?.kind==='learnJob'))return false;
 function teacherRank(b){
  const bond=artels().trust(w,a.id,b.id);
  return rank800([b.trade.level+bond*.35,b.trade.level,b.energy/12,Math.max(0,8-b.trade.students),Math.max(0,bond),8-range(a,b)/10])
 }
 const teacher=peers.filter(b=>b!==a&&!b.work&&b.energy>=28&&b.trade.role>=0&&b.trade.role<8&&b.trade.level>=2&&
  range(a,b)<74&&t.xp[b.trade.role]<5&&!t.learned.includes(b.trade.role)).sort((x,y)=>globalThis.GenesisGenome?.active||globalThis.World800?
    teacherRank(y)-teacherRank(x)||x.trade.students-y.trade.students:
    y.trade.level-x.trade.level+(artels().trust(w,a.id,y.id)-artels().trust(w,a.id,x.id))*.35||x.trade.students-y.trade.students)[0];
 if(!teacher)return false;
 const k=teacher.trade.role;
 act(w,a,'learnJob',teacher,'Учится делу · '+professions[k],label(teacher)+' покажет приём. Нужна своя практика.',{teacher:teacher.id,k});
 a.work.end+=16;
 act(w,teacher,'showJob',teacher,'Обучает '+label(a),'Умею это делать · '+professions[k],{pupil:a.id,k});
 teacher.work.end=a.work.end+1;t.last=w.day;return true
}
function vote(w){
 const f=w.horizon,b=f.bridge;
 if(!f.flags.expansion||w.isolated||b.started!==null||w.day<b.next||w.people.length<17||!w.homes.every(h=>h.active))return;
 let yes=0,total=0;
 for(const h of w.homes){
  const n=members(w,h.i).length;if(!h.chief)continue;
  total++;
  if(n>=5&&(h.rule===2||h.wild[1]<n*2||n>=6||h.scarce))yes++
 }
 if(total<3)return;
 b.next=w.day+5;b.total=total;b.yes=yes;f.stats.votes++;
 if(yes*2<=total)return;
 b.started=w.day;
 event(w,w.homes[0],null,'vote','За переправу · '+yes+' из '+total+' советов. Нужны 10 деталей из двух поселений.',true)
}
function keepRope(w,h,a,x){
 const f=w.horizon,c=f.camps[h.i];
 if(c.stock[3]||w.isolated||!f.flags.expansion||f.bridge.opened!==null)return false;
 c.stock[3]={unit:x,left:1,by:a.id};f.stats.gifts++;
 event(w,h,a,'gift',label(a)+' оставил верёвку №'+x.n+' для переправы.');
 return true
}
function bridge(w,h,a,n,peers){
 const f=w.horizon,b=f.bridge;
 if(!f.flags.expansion||w.isolated||b.started===null||b.opened!==null||a.age<7||a.energy<52||n<4||
    Math.min(h.bin[0].length,h.bin[1].length)<n+2||h.bin[2].length<3||h.closed>w.day||peers.some(x=>x.work?.kind==='ford'))return false;
 const flying=w.people.filter(x=>x.work?.kind==='ford'&&!x.work.returning);
 if(b.parts.length+flying.length>=10||b.from.filter(x=>x===h.i).length>=6)return false;
 const stock=f.camps[h.i].stock;
 const rope=h.bin[2].findIndex(x=>x.special==='rope');
 const available=rope>=0?rope:h.bin[2].findIndex(x=>!x.special);
 if(available<0&&!stock[3])return false;
 const load=stock[3]?[stock[3].unit]:h.bin[2].splice(available,1);stock[3]=null;
 act(w,a,'ford',point,'Несёт деталь к переправе','Советы договорились открыть путь на восток',{load});
 return true
}
function expand(w,h,a){
 const f=w.horizon,b=f.bridge;
 if(b.opened!==null||b.parts.length!==10||new Set(b.from).size<2||w.homes.length!==4)throw Error('Переправа');
 b.opened=w.day;
 for(const town of w.homes){
  const stock=f.camps[town.i].stock;
  if(stock[3]){town.bin[2].push(stock[3].unit);stock[3]=null}
 }
 for(let i=4;i<8;i++){
  const d=home(i);w.homes.push(d);w.commons.towns.push(commons.town());f.camps.push(camp())
 }
 for(const z of w.commons.towns)while(z.relations.length<8)z.relations.push(0);
 trails.extend(w);artels().extend(w);
 event(w,h,a,'cross','Переправа готова. Открыта разведка Нагорья. Там пока никто не живёт.',true)
}
function arrival(w,h,d,a,j){
 const f=w.horizon,S=f.stats;
 if(j.kind==='settle'){
  const first=!f.founded.includes(d.i);if(first)f.founded.push(d.i);
  if(d.i>=4){S.joined++;event(w,d,a,'colony',label(a)+' пришёл из поселения '+h.name+' с запасами и основал дом.',true)}
 }
 if((h.i>=4)!==(d.i>=4)){
  S.crossings++;S.cargo+=j.load?.length||0;if(j.kind==='settle'||j.kind==='move')S.settlers++
 }
 if(j.kind==='trade'||j.kind==='aid'){
  const x=f.camps[h.i].links[d.i],y=f.camps[d.i].links[h.i],m=j.load.length;
  const reward=j.kind==='aid'?2:1;
  // A design is communicated on arrival only. Receiving the plan does not
  // supply its parts, pay for assembly, or confirm usefulness in this home.
  if(w.teach&&f.flags.iterate&&f.flags.devices&&a.age>=5){
   const local=f.camps[h.i],dest=f.camps[d.i],known=local.patterns.find(e=>e.ok&&e.at===h.i&&
      !dest.patterns.some(x=>x.key===e.key)&&!dest.tales.some(x=>x.key===e.key));
   if(known){
    push(dest.tales,{...known,courier:a.id,received:w.day},9);S.reports++;
    event(w,d,a,'report',label(a)+' принёс схему · '+tools[known.k]+' №'+known.serial+' из поселения '+h.name)
   }
  }
  x.sent+=m;y.received+=m;S.traffic++;
  for(const o of [x,y]){o.trust=Math.min(20,o.trust+reward);o.last=w.day}
  if(j.pledge){
   S.fulfilled++;S.supplies+=m;
   push(f.promises,{day:w.day,by:a.id,src:h.i,dst:d.i,k:j.k,n:m,unit:j.load[0].n,ok:true},30);
   if(!f.first)f.first={day:w.day,from:h.i,to:d.i,n:m,by:a.id};
   event(w,h,a,'pact',label(a)+' выполнил договор с '+d.name+' · '+goods[j.k]+' +'+m)
  }
  if(f.flags.pacts&&x.until<=w.day&&x.sent&&x.received&&x.trust>=5){
   const ok=h.chief&&d.chief&&h.closed<=w.day&&d.closed<=w.day;
   if(ok){x.until=y.until=w.day+32;S.accepted++;
    event(w,h,a,'treaty','Договор о запасах · '+h.name+' и '+d.name+' до дня '+x.until,true)
   }
  }
 }
 earn(w,a,7)
}
function breach(w,j,a){
 if(!j?.pledge||j.broken||j.returning)return;
 const f=w.horizon,h=w.homes[j.origin],x=f.camps[h.i].links[j.dest],y=f.camps[j.dest].links[h.i];
 j.broken=true;f.stats.failed++;
 for(const r of [x,y]){r.trust=Math.max(0,r.trust-3);if(r.trust<3)r.until=w.day}
 push(f.promises,{day:w.day,by:a.id,src:h.i,dst:j.dest,k:j.k,n:0,unit:j.load[0]?.n||0,ok:false},30)
}
function alliance(w,h,a,ns,b,n,k,dispatch){
 const f=w.horizon;
 if(!w.aid||!f.flags.pacts||k>1||h===b||f.camps[h.i].links[b.i].until<=w.day)return false;
 // A partner may ask before the last ration is gone. Stored goods are never copied.
 const available=b.bin[k].length+w.commons.towns[b.i].meals.length;
 if(available<n||available>=2*n||b.wild[k]>=n||w.people.some(x=>x.work?.dest===b.i&&x.work?.k===k))return false;
 const spare=h.bin[k].length-2*ns;
 if(spare<2){f.stats.refused++;return false}
 if(!dispatch(w,h,a,b.i,k,Math.min(4,spare,2*n-available),'aid','Договор · в '+b.name+' осталось меньше двух выдач'))return false;
 a.work.pledge=true;f.stats.promised++;return true
}
function death(w,a){
 const j=a.work;
 if(j?.pledge)breach(w,j,a);
 if(j?.cart){
  const obj=w.horizon.camps[a.home].works[2];if(obj?.held===a.id)obj.held=''
 }
}
function useGift(w,i,k){
 const c=w.horizon.camps[i],o=c.stock[k];
 if(!o)return false;
 o.left--;w.horizon.stats.used++;
 if(!o.left){w.spent++;c.stock[k]=null}return true
}
function furnish(w,h,a,n,peers){
 const c=w.horizon.camps[h.i];
 if(a.age<4||a.energy<23||peers.some(x=>x.work?.kind==='installGift'))return false;
 const idx=h.bin[2].findIndex(x=>{const j=gifts.indexOf(x.special);return j>=0&&j<3&&!c.stock[j]});
 if(idx===-1)return false;
 const o=h.bin[2].splice(idx,1)[0],i=gifts.indexOf(o.special);
 act(w,a,'installGift',h,'Обустраивает дом · '+giftNames[i],'Нашёл применение подарку',{i,load:[o]});return true
}
// There are three purposes, three joints and unordered pairs from the local stock.
// Builders evaluate available combinations, then keep the results of real use.
function shape(bits,mode){
 const p=physical(bits),hard=p.strength,bulk=p.volume,seal=p.seal,mass=p.mass;
 const lift=[bulk+hard-mass,hard*2+bulk/2-mass,bulk+seal-mass][mode];
 const tight=[seal+bulk*.4-mass*.45,seal+hard*.4-mass*.5,seal*1.5+bulk*.6-mass*.55][mode];
 return {mass,cap:[Math.max(2,Math.floor(2+lift*.68)),Math.max(2,Math.floor(2+tight*.68)),Math.max(0,Math.floor(lift*2.3-mass))],
  life:Math.floor(19+hard*2+seal+mode*2),catch:Math.max(0,Math.min(3,Math.floor(tight/5)))}
}
const blueprint=(bits,m,k)=>k+'/'+m+'/'+bits.map(x=>x.mat).sort().join('.');
function plan(w,h,a,k,list){
 const f=w.horizon,z=f.camps[h.i],past=z.patterns.filter(x=>x.k===k);
 const seen=new Set();let choice=null;
 for(let l=0;l<list.length;l++)for(let r=l+1;r<list.length;r++){
  if(list[l].special||list[r].special)continue;
  const bits=[list[l],list[r]];
  for(let m=0;m<3;m++){
   const key=blueprint(bits,m,k);if(seen.has(key))continue;seen.add(key);
   const p=shape(bits,m),score=p.cap[k]+p.life/12-p.mass*.32+(k===1?p.catch:0);
   const old=f.flags.iterate&&past.find(x=>x.key===key&&!x.untested);
   const foreign=!old&&w.teach&&f.flags.iterate&&z.tales.find(x=>x.key===key);
   const explored=f.flags.iterate&&past.length&&!old;
   const weight=score+artels().evidence(w,h,k,key,old,foreign)+(foreign?4.5:0)+(old?(old.ok?Math.min(6,old.value*.45):-7):explored?1.5:0)+((a.resolve+7*m+l+r+w.phase)%5)*.62;
   if(!choice||weight>choice.weight)choice={bits,key,mode:m,weight,prior:old?.by||foreign?.by||'',source:foreign?foreign.at:-1,changed:!!(f.flags.iterate&&past[0]&&!past[0].ok&&!past[0].untested&&past[0].key!==key)}
  }
 }
 return choice
}
function createDevice(w,h,a,n,peers){
 const f=w.horizon,z=f.camps[h.i],c=w.commons.towns[h.i];
 if(!f.flags.devices||!w.tech||a.age<6||a.energy<26||n<3||h.bin[2].length<3||peers.some(x=>['device','restoreDevice'].includes(x.work?.kind)))return false;
 if(!artels().prefer(w,a,4,peers))return false;
 const worn=z.works.find(o=>o&&!o.hp&&!o.held);
 if(worn){
  const idx=h.bin[2].findIndex(x=>!x.special);
  if(worn.value>=3&&worn.repairs<1&&idx>=0){
   act(w,a,'restoreDevice',h.spots[2],'Меняет крепления · '+tools[worn.k],'Устройство уже принесло пользу',{i:worn.k,load:h.bin[2].splice(idx,1)});
   return true
  }
  retire(w,h,worn);act(w,a,'rest',h,'Разбирает · '+tools[worn.k],'Верну обе детали',{msg:'Материалы снова на складе'});return true
 }
 const candidates=[0,1,2].filter(k=>!z.works[k]&&w.day-z.last[k]>=5&&(k!==2||!w.isolated&&h.gave>=3));
 if(!candidates.length)return false;
 const demand=[c.risk[0]+(h.bin[0].length>n*2?5:0),c.risk[1]+(h.wild[1]<n*2?7:0),Math.min(12,h.gave/5)];
 const k=candidates.sort((u,v)=>demand[v]-demand[u])[0],p=plan(w,h,a,k,h.bin[2]);
 if(!p||demand[k]<2)return false;
 for(const u of p.bits)h.bin[2].splice(h.bin[2].indexOf(u),1);
 act(w,a,'device',h.spots[2],'Собирает · '+tools[k],p.changed?'Меняю неудачную схему':p.prior?'Проверю способ '+p.prior:['Есть излишки еды','Нужна вода на сухие дни','Много дальних доставок'][k],
  {i:k,mode:p.mode,prior:p.prior,source:p.source,changed:p.changed,load:p.bits});
 artels().picked(w,h,a,p,k);a.work.end+=31;return true
}
function settleProof(w,h,o){
 if(o.checked)return;
 const f=w.horizon,z=f.camps[h.i],ok=o.value>=3;
 o.checked=true;
 const untested=!ok&&!o.value&&!o.opportunities;
 const e={untested,source:o.source,serial:o.serial,at:h.i,k:o.k,key:o.key,day:w.day,by:o.by,prior:o.prior,mode:o.mode,plan:o.bits.map(u=>u.mat),
   ok,value:o.value,uses:o.uses,start:o.day,changed:o.changed};
 artels().proof(w,h,o,e);push(z.patterns,e,18);push(f.proof,e,48);
 if(untested)f.stats.inconclusive++;else if(!ok)f.stats.rejected++;
 if(ok&&o.source>=0)f.stats.copies++;
 if(o.prior&&o.prior!==o.by&&!person(w,o.prior)&&ok)f.stats.inherited++;
 if(o.changed&&ok)f.stats.dividends++;
 event(w,h,{id:o.by},'tested',tools[o.k]+' №'+o.serial+' · '+(ok?'подтверждено':untested?'не было спроса':'мало пользы')+' · '+o.value+(o.k===2?' такт.':' ед.'))
}
function retire(w,h,o){
 const f=w.horizon,z=f.camps[h.i];settleProof(w,h,o);
 h.bin[2].push(...o.bits);z.works[o.k]=null;z.last[o.k]=w.day;f.stats.retired++
}
function deviceWork(w,h,a,n,peers){
 const f=w.horizon,z=f.camps[h.i],dry=z.works[0];
 if(!f.flags.devices||!dry?.hp||a.age<4||z.stores[0].length>=dry.cap||h.bin[0].length<=n*2+1||
    peers.some(x=>x.work?.kind==='depot'))return false;
 const len=Math.min(3,h.bin[0].length-n*2,dry.cap-z.stores[0].length);
 act(w,a,'depot',h,'Запасает еду','Сушилка №'+dry.serial+' · отложу '+len,{i:dry.serial,load:h.bin[0].splice(0,len)});
 a.work.end+=10;return true
}
function cart(w,h,a){
 const f=w.horizon,o=f.camps[h.i].works[2],j=a.work;
 if(!f.flags.devices||!o?.hp||o.held)return;
 o.opportunities++;const duration=j.end-j.begin,save=Math.min(duration-2,Math.floor(duration*Math.min(44,o.cap)/100));
 if(save<=0){o.hp--;return}
 o.held=a.id;j.cart=o.serial;j.saved=save;j.end-=save
}
function unload(w,h,a,j,good){
 const o=w.horizon.camps[h.i].works[2];if(!j.cart||o?.held!==a.id)return;
 o.held='';o.hp=Math.max(0,o.hp-1);o.uses++;
 if(good){o.value+=j.saved;w.horizon.stats.times+=j.saved;w.horizon.stats.carts++;if(o.value>=3)settleProof(w,h,o)}
}
function reserve(w,h,n){
 const f=w.horizon,z=f.camps[h.i],pool=z.stores,c=w.commons.towns[h.i],S=f.stats;
 if(!f.flags.devices)return;
 const water=z.works[1],season=Math.floor((w.day-1)/20)%4;
 if(water?.hp&&season!==1&&!(w.block===h.i&&w.day<w.storm)&&(w.day+h.i+w.phase)%3!==0){
  const add=Math.max(0,Math.min(shape(water.bits,water.mode).catch,water.cap-pool[1].length));
  for(let i=0;i<add;i++)pool[1].push(unit(w,1,h.i,water.by,0,'dew-'+water.serial));
  if(add){S.dew+=add;water.uses++;water.hp--}
 }
 for(const k of [0,1]){
  const need=Math.max(0,n-h.bin[k].length-c.meals.length-(k&&w.commons.works&&c.sites[0]?c.water.length:0));
  if(need&&z.works[k])z.works[k].opportunities++;
  const load=pool[k].splice(0,need);if(!load.length)continue;
  h.bin[k].push(...load);S.released+=load.length;z[k?'water':'food']+=load.length;S[k?'water':'food']+=load.length;
  const o=z.works[k];if(o){
   o.value+=load.filter(u=>k?u.ref==='dew-'+o.serial:u.rack===o.serial).length;
   if(o.value>=3)settleProof(w,h,o)
  }
 }
 for(const o of z.works)if(o&&!o.held&&o.hp&&w.day-o.day>=64&&o.value<3){o.hp=0;settleProof(w,h,o)}
}
function work(w,h,a,n,peers){
 if(furnish(w,h,a,n,peers))return true;
 if(bridge(w,h,a,n,peers))return true;
 if(lesson(w,h,a,n,peers))return true;
 if(deviceWork(w,h,a,n,peers))return true;
 return createDevice(w,h,a,n,peers)
}
function complete(w,h,a,j){
 const f=w.horizon,b=f.bridge,S=f.stats,z=f.camps[h.i];
 if(j.kind==='ford'){
  if(j.returning){finish(w,a,'Вернулся с переправы');return}
  b.parts.push(j.load[0]);b.hands.push(a.id);b.from.push(h.i);if(j.load[0].special==='rope')S.used++;
  j.load=[];S.donated++;earn(w,a,5);
  if(b.parts.length===10)expand(w,h,a);
  a.job='Возвращается со стройки';back(w,a,j,h);return
 }
 if(j.kind==='learnJob'){
  const other=person(w,j.teacher);
  if(other?.work?.kind==='showJob'&&other.work.pupil===a.id&&other.home===a.home&&range(a,other)<12){
   const extra=useGift(w,h.i,0)?12:0;
   a.trade.training={k:j.k,day:w.day,by:other.id,end:w.day+15+extra};other.trade.students++;S.tuition++;earn(w,other,8);artels().together(w,h,a,other,'обучение профессии');
   finish(w,a,'Запомнил приём · теперь надо попробовать');return
  }
  finish(w,a,'Урок прервался');return
 }
 if(j.kind==='showJob'){finish(w,a,'Занятие окончилось');return}
 if(j.kind==='installGift'){
  if(z.stock[j.i]){h.bin[2].push(...j.load);finish(w,a,'Вернул подарок');return}
  z.stock[j.i]={unit:j.load[0],left:[12,18,30][j.i],by:a.id};S.gifts++;
  event(w,h,a,'gift',label(a)+' · '+giftNames[j.i]+' №'+j.load[0].n+' теперь служит дому.');
  finish(w,a,'Подарок пригодился · '+giftNames[j.i]);return
 }
 if(j.kind==='depot'){
  const o=z.works[0];
  if(o?.hp&&o.serial===j.i&&o.cap>=z.stores[0].length+j.load.length){
   for(const x of j.load)x.rack=o.serial;
   z.stores[0].push(...j.load);o.hp--;o.uses++;S.dried+=j.load.length;earn(w,a,3);finish(w,a,'Отложил еды · '+j.load.length)
  }else{h.bin[0].push(...j.load);finish(w,a,'Еда вернулась на склад')}
  return
 }
 if(j.kind==='restoreDevice'){
  const o=z.works[j.i];
  if(o&&!o.hp&&o.repairs===0){
   o.hp=o.life;o.repairs++;w.spent++;S.repaired++;earn(w,a,4);finish(w,a,'Устройство №'+o.serial+' снова работает')
  }else{h.bin[2].push(...j.load);finish(w,a,'Вернул запасную деталь')}
  return
 }
 if(j.kind==='device'){
  if(z.works[j.i]){h.bin[2].push(...j.load);finish(w,a,'Вернул детали');return}
  const k=j.i,p=shape(j.load,j.mode),key=blueprint(j.load,j.mode,k);
  const obj={k,key,serial:++f.serial,bits:j.load,mode:j.mode,by:a.id,prior:j.prior,source:j.source,opportunities:0,day:w.day,life:p.life,hp:p.life,repairs:0,
   cap:p.cap[k],uses:0,value:0,checked:false,held:'',changed:j.changed};
  if(j.baseline)obj.baseline=j.baseline;
  z.works[k]=obj;S.invented++;if(j.changed)S.revised++;if(j.source>=0)S.borrowed++;
  if(!f.designs.includes(key)){f.designs.push(key);S.variants++}
  earn(w,a,4);
  event(w,h,a,'device',label(a)+' · '+tools[k]+' №'+obj.serial+' · '+j.load.map(u=>names[u.mat]).join(' + '));
  finish(w,a,'Собрал №'+obj.serial+' · жду результата');return
 }
 throw Error('Неизвестная работа')
}
function end(w){
 if(w.ended)return;
 vote(w);
 for(const a of w.people){
  const t=a.trade;if(t.training&&t.training.end<=w.day)t.training=null
 }
 if(w.day%8===0)for(const c of w.horizon.camps)for(const x of c.links)if(w.day-x.last>15)x.trust=Math.max(0,x.trust-1)
}
function answer(w,a,q){
 const h=w.homes[a.home],z=w.horizon.camps[a.home],b=w.horizon.bridge,t=a.trade;
 if(/переправ|нагорь|восток/.test(q))return b.opened!==null?'Переправа открылась на '+b.opened+'-й день. На востоке домов · '+w.homes.filter(x=>x.active&&x.i>=4).length+'.':
  b.started!==null?'Доставили '+b.parts.length+' из 10 деталей.':'Сначала четырём домам надо договориться.';
 if(/професс|ремесл|кем ты|работаеш/.test(q))return (t.role<0?'Ещё выбираю дело.':'Моё дело · '+current(a)+'. Уровень '+t.level+', опыт '+t.xp[t.role]+'.')+(t.training?' Сейчас учусь у '+t.training.by+'.':t.from?' Мне помог '+t.from+'.':'');
 if(/договор|союз/.test(q))return 'Помогаем по договору · '+(w.homes.filter(d=>z.links[d.i].until>w.day).map(d=>d.name).join(', ')||'пока нет союзников')+'.';
 if(/изобрет|сушилк|тележк|росы/.test(q))return 'У нас работают · '+(z.works.filter(x=>x?.hp).map(x=>tools[x.k]+' №'+x.serial).join(', ')||'пока нет устройств')+'.';
 return ''
}
function validate(w,check,units){
 const f=w.horizon,n=w.homes.length,nat=x=>Number.isSafeInteger(x)&&x>=0,id=x=>typeof x==='string'&&/^(A|B|[UCI]\d{1,7}|P[012])$/.test(x);
 const arr=(x,m)=>Array.isArray(x)&&x.length<=m,list=(x,m)=>arr(x,m)&&x.length===m,role=k=>nat(k)&&k<9,loc=i=>nat(i)&&i<n,
   kind=k=>nat(k)&&k<3,day=t=>nat(t)&&t<=w.day;
 check(f&&nat(f.since)&&f.since<=w.tick&&list(f.camps,n)&&options.every(k=>typeof f.flags[k]==='boolean')&&keys.every(k=>nat(f.stats[k])),'horizon');
 const b=f.bridge,S=f.stats;
 check(arr(b.parts,10)&&list(b.hands,b.parts.length)&&list(b.from,b.parts.length)&&b.hands.every(id)&&b.from.every(i=>loc(i)&&i<4)&&
   (b.started===null?b.parts.length===0:day(b.started))&&S.donated===b.parts.length&&
   (n===4?b.opened===null&&b.parts.length<10:n===8&&day(b.opened)&&b.started!==null&&b.started<=b.opened&&b.parts.length===10&&new Set(b.from).size>=2),'bridge');
 units(b.parts,2);
 check(arr(f.designs,189)&&S.variants===f.designs.length&&new Set(f.designs).size===f.designs.length&&f.designs.every(k=>/^[0-2]\/[0-2]\/[0-5]\.[0-5]$/.test(k))&&
  nat(f.serial)&&f.serial===S.invented&&arr(f.founded,8)&&f.founded.every(loc)&&arr(f.events,60)&&arr(f.ledger,40)&&arr(f.proof,48)&&arr(f.families,30)&&arr(f.promises,30),'archive');
 const trial=e=>e&&loc(e.at)&&day(e.day)&&id(e.by)&&nat(e.value)&&nat(e.serial)&&kind(e.k)&&kind(e.mode)&&
    list(e.plan,2)&&e.plan.every(m=>nat(m)&&m<6)&&typeof e.untested==='boolean'&&(e.source===-1||loc(e.source))&&e.ok===(e.value>=3)&&e.key===blueprint(e.plan.map(mat=>({mat})),e.mode,e.k);
 check(f.proof.every(trial)&&[...f.events,...f.ledger].every(e=>loc(e.home)&&day(e.day)&&typeof e.text==='string')&&
  f.families.every(e=>day(e.day)&&role(e.k)&&id(e.who)&&id(e.by))&&f.promises.every(p=>loc(p.src)&&loc(p.dst)&&kind(p.k)&&day(p.day)&&id(p.by)&&nat(p.n)),'stories');
 let devices=0,food=0,water=0,issuedFood=0,issuedWater=0,pledged=0,incoming=0;
 const serials=new Set();
 for(const a of w.people){
  const t=a.trade,r=t?.training;
  check(t&&list(t.xp,9)&&t.xp.every(x=>nat(x)&&x<=10000)&&
   (t.role===-1?t.level===0:role(t.role)&&t.level>0&&t.level===index(t.xp[t.role]))&&arr(t.learned,9)&&t.learned.every(role)&&nat(t.changes)&&nat(t.students)&&nat(t.practice)&&
   (r===null||role(r.k)&&id(r.by)&&day(r.day)&&r.end>w.day&&r.end<=r.day+27),'career');
  const j=a.work;if(!j)continue;
  if(j.pledge&&!j.returning)pledged++;
  if(j.cart&&!j.returning)check(['trade','aid'].includes(j.kind)&&f.camps[a.home].works[2]?.held===a.id&&nat(j.saved),'cart');
  if(!types.includes(j.kind))continue;
  if(j.kind==='ford'){
   check(a.home<4&&b.started!==null&&(j.returning?list(j.load,0):list(j.load,1)&&j.load[0].k===2),'construction');
   if(!j.returning)incoming++
  }else if(j.kind==='learnJob'||j.kind==='showJob')check(!j.load&&role(j.k)&&id(j.teacher||j.pupil),'lesson');
  else if(j.kind==='depot')check(arr(j.load,3)&&j.load.length&&j.load.every(x=>x.k===0)&&nat(j.i),'depot job');
  else{
   check(kind(j.i)&&list(j.load,j.kind==='device'?2:1)&&j.load.every(x=>x.k===2),'parts');
   if(j.kind==='device')check(kind(j.mode)&&(j.source===-1||loc(j.source))&&typeof j.changed==='boolean'&&(!j.prior||id(j.prior)),'prototype');
   if(j.kind==='installGift')check(j.load[0].special===gifts[j.i],'gift effect')
  }
 }
 for(const [i,z] of f.camps.entries()){
  check(list(z.works,3)&&list(z.stores,2)&&list(z.last,3)&&arr(z.patterns,18)&&z.patterns.every(trial)&&arr(z.tales,9)&&z.tales.every(e=>trial(e)&&e.ok&&id(e.courier)&&day(e.received))&&list(z.stock,4)&&list(z.links,8)&&nat(z.food)&&nat(z.water),'camp');
  for(const [k,o] of z.works.entries())if(o){
   const p=shape(o.bits,o.mode);devices++;
   check(o.k===k&&kind(o.mode)&&id(o.by)&&list(o.bits,2)&&nat(o.hp)&&o.hp<=o.life&&o.life===p.life&&o.cap===p.cap[k]&&
    o.key===blueprint(o.bits,o.mode,k)&&f.designs.includes(o.key)&&nat(o.serial)&&o.serial<=f.serial&&!serials.has(o.serial)&&
    nat(o.opportunities)&&(o.source===-1||loc(o.source))&&nat(o.value)&&nat(o.repairs)&&o.repairs<=1&&nat(o.uses)&&day(o.day)&&(!o.held||k===2&&person(w,o.held)?.work?.cart===o.serial),'device');
   units(o.bits,2);serials.add(o.serial)
  }
  for(const [k,o] of z.stock.entries())if(o){
   check((k<3||b.opened===null)&&o.unit.special===gifts[k]&&id(o.by)&&nat(o.left)&&o.left>0&&o.left<=[12,18,30,1][k],'furnishings');units([o.unit],2)
  }
  for(const [k,l] of z.links.entries()){
   const other=f.camps[k]?.links[i];
   check(nat(l.trust)&&l.trust<=20&&nat(l.sent)&&nat(l.received)&&day(l.last)&&nat(l.until)&&
    (!other?l.sent===0&&l.received===0:other.sent===l.received&&other.until===l.until&&other.trust===l.trust),'agreement')
  }
  units(z.stores[0],0);units(z.stores[1],1);food+=z.stores[0].length;water+=z.stores[1].length;issuedFood+=z.food;issuedWater+=z.water
 }
 check(b.parts.length+incoming<=10&&S.invented===S.retired+devices&&S.dried===food+issuedFood&&S.dew===water+issuedWater&&
  S.released===S.food+S.water&&issuedFood===S.food&&issuedWater===S.water&&S.promised===S.fulfilled+S.failed+pledged,'horizon ledger')
}
return {upgrade,keepRope,birth,earn,speed,finished,arrival,work,end,complete,death,breach,alliance,cart,unload,reserve,validate,types,answer,current,options,shape,giftNames,gifts,professions,tools,forms,useGift}
}
root.GenesisHorizons=create;
if(typeof module!=='undefined')module.exports=create
})(globalThis);
