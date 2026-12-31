// 101–120. A resident knows only the trails personally found or described to them.
// The commons hold field stocks, not knowledge shared by all living residents.
(function(root){
'use strict';
function create({unit,act,back,finish,push,person,remember,range,note,label,goods}){
const coords=[[19,115,144,40],[337,48,215,36],[106,255,109,183],[292,145,244,251]];
const names=['Малинник','Тихий ключ','Ореховый склон','Перекат','Лесной луг','Родник у скал','Старая роща','Синяя заводь'];
const keys='searches dry found loads food water meetings marked read solo after lost interrupted gathered passed vanished forgotten reports deferred'.split(' ');
const stats=()=>Object.fromEntries(keys.map(k=>[k,0]));
const knowledge=(a,i)=>a.paths.find(p=>p.i===i);
const guide=p=>p&&p.runs>=2;
function birth(a){a.paths=[];a.teaches=0}
const east=['Терновник','Каменка','Морошка','Белая вода','Брусничник','Зеркало','Сосновый бор','Горный ключ'];
function extend(w){
 for(let k=0;k<8;k++){
  const i=k+8,c=coords[k>>1],d=(w.phase*7+i*5)%11-5;
  w.trails.spots.push({i,at:i>>1,k:i%2,name:east[k],x:360+c[2*(k%2)]+d,y:c[2*(k%2)+1]-d,cap:7,stock:3,added:0,taken:0,arrived:0,lost:0,
    report:null,founder:'',since:0,last:0,sign:null,next:0,empty:0,visits:0,served:0,passed:0})
 }
}
function upgrade(w,opts={}){
 if(w.v===120)return w;
 if(w.v!==100||w.trails!==undefined)throw Error('Версия троп');
 w.v=120;
 w.trails={since:w.tick,reports:opts.reports!==false,enabled:opts.routes!==false,mentors:opts.mentors!==false,marks:opts.marks!==false,
  stats:stats(),events:[],stories:[],spots:names.map((name,i)=>{
   const at=i>>1,k=i%2,c=coords[at],delta=(w.phase*7+i*5)%11-5;
   return {i,at,k,name,x:c[k*2]+delta,y:c[k*2+1]-delta,cap:7,stock:3,added:0,taken:0,arrived:0,lost:0,
    report:null,founder:'',since:0,last:0,sign:null,next:0,empty:0,visits:0,served:0,passed:0}
  })};
 for(const a of w.people)birth(a);
 return w
}
function log(w,p,a,kind,msg){
 const e={day:w.day,at:w.tick,i:p.i,id:a.id,kind,text:label(a)+' · '+msg};
 push(w.trails.events,e,54);note(w,'path',p.name+' · '+e.text,a.id,p.at)
}
function observe(w){
 const f=w.trails,season=Math.floor((w.day-1)/20)%4;
 for(const p of f.spots){
  const tough=p.k===1?(season===1||w.block===p.at&&w.storm>w.day):season===3;
  const m=Math.min(p.cap-p.stock,tough?Number((w.day+p.i+w.phase)%3!==0):1+(w.day+p.i+w.phase)%2);
  p.stock+=m;p.added+=m;
  if(p.sign&&w.day>=p.sign.end){
   f.stats.vanished++;
   log(w,p,{id:p.sign.by},'fade','Знак стёрся. Остались только воспоминания жителей.');
   p.sign=null
  }
 }
}
function learn(w,p,a,b,how){
 const link={i:p.i,source:b.id,learned:w.day,how,runs:0,total:0,last:0,after:false,depth:b.depth+1,chain:[b.id,...b.chain].slice(0,5)};
 a.paths.push(link);
 const reading=how==='sign';
 if(reading)w.trails.stats.read++;else w.trails.stats.meetings++;
 log(w,p,a,how,(reading?'Запомнил знак ':'Узнал путь от ')+b.id+' · нужна самостоятельная проверка')
}
// Describing a path occupies both residents. A sign is an alternative when no guide is available.
function lesson(w,h,a,n,peers,available){
 const f=w.trails;
 if(!f.enabled||!w.teach||a.age<4||a.energy<24||Math.min(available[0],available[1])<n+1)return false;
 for(const k of [h.request===0?0:1,h.request===0?1:0]){
  const p=f.spots[h.i*2+k];
  if(!p.founder)continue;
  const path=knowledge(a,p.i);
  if(!path){
   const b=f.mentors&&peers.find(b=>b!==a&&!b.work&&b.energy>=26&&range(a,b)<65&&guide(knowledge(b,p.i)));
   if(b){
    act(w,a,'routeLesson',b,'Учится у '+label(b),p.name+' · '+goods[k]+'. Запоминает ориентиры.',{i:p.i,teacher:b.id});
    a.work.end+=15;
    act(w,b,'routeShow',b,'Объясняет путь',p.name+' · ученик '+label(a),{i:p.i,pupil:a.id,msg:'Встреча закончилась'});
    b.work.end=a.work.end+1;return true
   }
   if(f.marks&&p.sign){
    act(w,a,'routeRead',h,'Изучает знак',p.name+' · оставил '+p.sign.by,{i:p.i,sign:p.sign.n});
    a.work.end+=9;return true
   }
  }else if(f.marks&&guide(path)&&!p.sign&&h.bin[2].length>=3&&
           !peers.some(b=>b.work?.kind==='routeMark'&&b.work.i===p.i)){
   const index=h.bin[2].findIndex(x=>!x.special);
   if(index<0)continue;
   act(w,a,'routeMark',h,'Вырезает указатель',p.name+' · оставлю путь тем, кто придёт позже',{i:p.i,load:h.bin[2].splice(index,1)});
   a.work.end+=24;return true
  }
 }
 return false
}
function leave(w,h,a,k,n,peers,why,urgent){
 const f=w.trails;
 if(!f.enabled||a.age<4||w.day<3||k>1)return false;
 const p=f.spots[h.i*2+k],memory=knowledge(a,p.i);
 if(h.wild[k]>=Math.min(3,n)||w.day<p.next||peers.some(b=>b.work?.kind==='field'&&b.work.i===p.i))return false;
 // Only a courier who made it back can warn the others. The report is dated
 // at the time of collection. Today's stock is not consulted from the village.
 if(f.reports&&p.report&&p.report.left===0){
  const elapsed=w.day-p.report.day;
  if(elapsed===0||(!urgent&&elapsed===1&&p.report.poor)){
   f.stats.deferred++;return false
  }
 }
 if(!memory&&(a.energy<18||a.age<6||n<2))return false;
 const explore=!memory;
 const reason=explore?why+' · ищу другой источник':p.name+' · '+(memory.source?'путь от '+memory.source:'помню дорогу')+' · '+goods[k];
 act(w,a,'field',p,explore?'Разведывает окрестности':!memory.runs?'Проверяет маршрут':'Идёт по тропе',reason,{i:p.i,k,explore,depart:w.tick});
 // The additional time is spent searching, never added to carrying capacity.
 if(explore){a.work.end+=76;f.stats.searches++}
 else if(!memory.runs)a.work.end+=8;
 return true
}
function field(w,h,a,j,p){
 const f=w.trails,S=f.stats;
 if(!j.returning){
  const room=Math.max(0,h.limit-h.bin[p.k].length-w.people.reduce((s,x)=>s+(x!==a&&x.home===h.i&&x.work?.returning&&x.work.k===p.k?(x.work.load?.length||0):0),0));
  const n=Math.min(room,p.stock,j.explore?1:3);
  p.stock-=n;p.taken+=n;S.gathered+=n;j.load=[];
  for(let q=0;q<n;q++)j.load.push(unit(w,p.k,p.at,a.id,0,'path-'+p.i));
  j.seen={day:w.day,by:a.id,left:p.stock,poor:p.stock===0&&n<=1};
  j.empty=!n&&!p.stock;
  if(j.empty){S.dry++;p.empty++;p.next=w.day+2}
  a.job=n?'Несёт '+goods[p.k]+' · '+n:'Возвращается без груза';
  back(w,a,j,h);return
 }
 const n=j.load.length;
 if(f.reports){
  p.report=j.seen;S.reports++;
  if(!j.seen.left&&j.seen.poor&&(p.visits===1||w.day%14===0))log(w,p,a,'report',p.name+' · сообщил, что запас иссяк')
 }
 if(!n){finish(w,a,j.empty?'На месте пусто. Дам источнику восстановиться.':'Склад заполнен');return}
 for(const u of j.load)h.bin[u.k].push(u);
 S.loads++;S[p.k?'water':'food']+=n;w.totals.harvest+=n;h.harvest+=n;p.arrived+=n;p.visits++;p.last=w.day;
 let r=knowledge(a,p.i);
 if(!r){
  r={i:p.i,source:'',how:'self',learned:w.day,runs:0,total:0,last:0,depth:0,chain:[],after:false};a.paths.push(r);
  if(!p.founder){p.founder=a.id;p.since=w.day;S.found++}
  log(w,p,a,'discover','Нашёл путь · '+p.name+'. Принёс '+n+' ед.')
 }
 const solo=!r.runs&&r.source,after=r.source&&!person(w,r.source)&&!r.after;
 r.runs++;r.total+=n;r.last=w.day;remember(a,3);remember(a,p.k);a.failure[p.k]=0;
 if(solo){S.solo++;p.passed++}
 if(r.source){S.passed+=n;p.served+=n}
 if(after){S.after++;r.after=true}
 if(solo||after){
  const story={day:w.day,tick:w.tick,i:p.i,who:a.id,by:r.source,how:r.how,learned:r.learned,gen:a.gen,depth:r.depth,
   chain:r.chain.slice(),after:!!after,first:!!solo,n,firstUnit:j.load[0].n,duration:w.tick-j.depart};
  push(f.stories,story,48);
  log(w,p,a,'proof',(solo?'Проверил путь':'Снова прошёл по тропе')+' от '+r.source+(after?' после его ухода':'')+' · доставлено '+n)
 }
 if(r.runs===2)log(w,p,a,'guide','Два успешных похода. Теперь может показать путь.');
 finish(w,a,p.name+' · '+goods[p.k]+' +'+n+' за '+(w.tick-j.depart)+' такт.')
}
function arrive(w,h,a,j){
 const p=w.trails.spots[j.i],S=w.trails.stats;
 if(j.kind==='field'){field(w,h,a,j,p);return}
 if(j.kind==='routeShow'){finish(w,a,j.msg);return}
 if(j.kind==='routeMark'){
  const r=knowledge(a,p.i),x=j.load[0];
  if(!p.sign&&guide(r)){
   p.sign={n:x.n,by:a.id,day:w.day,end:w.day+38,depth:r.depth,chain:r.chain.slice()};
   w.spent++;w.totals.material++;S.marked++;remember(a,2);
   log(w,p,a,'mark','Поставил знак из детали №'+x.n+' до дня '+p.sign.end);
   finish(w,a,'Оставил указатель · '+p.name)
  }else{h.bin[2].push(x);finish(w,a,'Вернул материал')}
  return
 }
 if(!knowledge(a,p.i)){
  if(j.kind==='routeLesson'){
   const b=person(w,j.teacher),r=b&&knowledge(b,p.i);
   if(b?.home===a.home&&b.work?.kind==='routeShow'&&b.work.pupil===a.id&&b.work.i===p.i&&guide(r)&&range(a,b)<12){
    learn(w,p,a,{...r,id:b.id},'guide');b.teaches++;remember(b,4);if(w.horizon)root.GenesisUnited.horizon.earn(w,b,8);b.trust+=.5;
    finish(w,a,'Запомнил ориентиры. Проверю сам.');return
   }
  }else if(p.sign&&j.sign===p.sign.n){
   learn(w,p,a,{...p.sign,id:p.sign.by},'sign');finish(w,a,'Прочёл указатель. Сам ещё не ходил.');return
  }
 }
 S.interrupted++;finish(w,a,'Не успел узнать маршрут')
}
function death(w,a){
 const j=a.work,f=w.trails;
 if(j?.kind==='field'&&j.load?.length){f.stats.lost+=j.load.length;f.spots[j.i].lost+=j.load.length}
 for(const r of a.paths){
  const p=f.spots[r.i];
  if(!p.sign&&!w.people.some(x=>x!==a&&x.home===a.home&&knowledge(x,p.i))){
   f.stats.forgotten++;log(w,p,a,'forgot','Путь забыт в доме. Следующему разведчику придётся искать заново.')
  }
 }
}
function validate(w,check){
 const f=w.trails,nat=x=>Number.isSafeInteger(x)&&x>=0;
 const id=x=>typeof x==='string'&&/^(A|B|[UCI]\d{1,7}|P[012])$/.test(x);
 const size=w.homes.length*2,index=i=>nat(i)&&i<size,time=t=>nat(t)&&t<=w.day,chain=x=>nat(x.depth)&&Array.isArray(x.chain)&&x.chain.length===Math.min(5,x.depth)&&x.chain.every(id);
 check(f&&nat(f.since)&&f.since<=w.tick&&['enabled','mentors','marks','reports'].every(k=>typeof f[k]==='boolean')&&keys.every(k=>nat(f.stats[k])),'trails');
 check(Array.isArray(f.spots)&&f.spots.length===size&&Array.isArray(f.stories)&&f.stories.length<=48&&Array.isArray(f.events)&&f.events.length<=54,'field archive');
 const carried=Array(size).fill(0);
 for(const a of w.people){
  check(Array.isArray(a.paths)&&a.paths.length<=size&&new Set(a.paths.map(r=>r.i)).size===a.paths.length&&nat(a.teaches),'path memory');
  for(const r of a.paths)check(index(r.i)&&time(r.learned)&&time(r.last)&&nat(r.runs)&&nat(r.total)&&r.runs<=r.total&&chain(r)&&typeof r.after==='boolean'&&
   (r.how==='self'?!r.depth&&r.source===''&&r.runs>0:['guide','sign'].includes(r.how)&&id(r.source)&&r.chain[0]===r.source),'path lesson');
  const j=a.work;if(!j||!types.includes(j.kind))continue;
  check(index(j.i)&&(j.i>>1)===a.home,'path job');
  if(j.kind==='field'){
   check(j.k===j.i%2&&nat(j.depart)&&j.depart<=w.tick&&typeof j.explore==='boolean'&&j.explore===!knowledge(a,j.i),'path load');
   if(j.returning){
    check(j.seen&&j.seen.by===a.id&&time(j.seen.day)&&nat(j.seen.left)&&j.seen.left<=7&&typeof j.seen.poor==='boolean','sighting');
    check(j.load.length<=(j.explore?1:3)&&j.load.every(x=>x.ref==='path-'+j.i&&x.k===j.k&&x.by===a.id),'field goods');
    carried[j.i]+=j.load.length
   }else check(!j.load,'early harvest')
  }else if(j.kind==='routeMark'){
   check(j.load.length===1&&j.load[0].k===2&&guide(knowledge(a,j.i)),'marker')
  }else check(!j.load&&(j.kind==='routeRead'?nat(j.sign):j.kind==='routeShow'?id(j.pupil):id(j.teacher)),'route class')
 }
 const sum=k=>f.spots.reduce((s,p)=>s+p[k],0),S=f.stats;
 for(const [i,p] of f.spots.entries()){
  const s=p.sign,c=coords[(i>>1)%4],d=(w.phase*7+i*5)%11-5;
  check(p.i===i&&p.name===(i>=8?east[i-8]:names[i])&&p.at===(i>>1)&&p.k===i%2&&p.x===(i>=8?360:0)+c[2*p.k]+d&&p.y===c[2*p.k+1]-d&&
   ['stock','added','taken','arrived','lost','since','next','empty','visits','served','passed'].every(k=>nat(p[k]))&&
   (p.founder===''||id(p.founder))&&p.cap===7&&p.stock<=p.cap&&time(p.last)&&time(p.since)&&
   3+p.added===p.stock+p.taken&&p.taken===p.arrived+carried[i]+p.lost,'field balance');
  const v=p.report;
  check(v===null||id(v.by)&&time(v.day)&&nat(v.left)&&v.left<=7&&typeof v.poor==='boolean','field report');
  if(s)check(id(s.by)&&nat(s.n)&&s.n<=w.issued&&time(s.day)&&s.end===s.day+38&&w.day<s.end&&chain(s),'sign')
 }
 check(sum('taken')===S.gathered&&sum('lost')===S.lost&&sum('arrived')===S.food+S.water&&sum('served')===S.passed&&sum('passed')===S.solo&&sum('visits')===S.loads&&
  f.spots.filter(p=>p.founder).length===S.found&&f.spots.filter(p=>p.sign).length+S.vanished===S.marked,'expeditions');
 check(f.events.every(e=>index(e.i)&&time(e.day)&&id(e.id)&&typeof e.text==='string')&&
 f.stories.every(e=>index(e.i)&&time(e.day)&&time(e.learned)&&id(e.by)&&id(e.who)&&chain(e)&&e.chain[0]===e.by&&
  ['guide','sign'].includes(e.how)&&nat(e.duration)&&nat(e.n)&&e.n>0&&e.n<=3&&nat(e.firstUnit)&&e.firstUnit<=w.issued),'trail evidence')
}
const types=['routeMark','routeLesson','routeRead','routeShow','field'];
return {extend,upgrade,birth,death,observe,lesson,leave,arrive,validate,types,guide}
}
root.GenesisTrails=create;
if(typeof module!=='undefined')module.exports=create
})(globalThis);
