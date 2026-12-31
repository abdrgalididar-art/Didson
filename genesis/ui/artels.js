// 201–300. Every joint task uses residents from the regular simulation.
// There is no second population, extra clock, or resource replenishment here.
(function(root){
'use strict';
/*<gene:3>*/
function rank800(x){return globalThis.GenesisGenome?.rank(3,x)??x[0]}
/*</gene>*/
function create({act,back,finish,unit,note,push,person,members,range,physical,names,goods,label,H}){
const options=['specialty','friends','tanks','refit','requests','evidence','irrigation'];
const types=['joinTank','brace','storeWater','irrigate','mendTank','refitTank'];
const stages=['основание','стенка','уплотнение','крышка'];
const keys='ballots denied assemblies joints assists broken friendships reunions choices stored draws used after repairs swaps tested sent received eaten unsettled held paused later returns proposed fieldTrials proven diverted irrigated spoiled bonus collected'.split(' ');
const blank=()=>({vote:null,next:0,parts:[],builders:[],helpers:[],day:null,wear:0,stock:[],stored:0,used:0,
  short:0,full:0,peak:0,last:0,edits:0,history:[],refit:null,visits:0,orders:[],delays:[0,0],help:[0,0],out:0,yield:0});
const tankAt=h=>({x:h.x-27,y:h.y-30});
function upgrade(w,opts={}){
 if(w.v===300)return w;
 if(w.v!==200||w.artels!==undefined)throw Error('Версия артели');
 const active=!opts.classic200&&!opts.previous;
 w.v=300;
 w.artels={since:w.tick,flags:Object.fromEntries(options.map(k=>[k,active&&opts[k]!==false])),
  stats:Object.fromEntries(keys.map(k=>[k,0])),local:w.homes.map(blank),bonds:[],log:[],trials:[],orders:[],parcels:[],people:[],
  earned:Array(9).fill(0),assigned:Array(9).fill(0),farm:[],tested:[],last:0};
 return w
}
function extend(w){while(w.artels.local.length<w.homes.length)w.artels.local.push(blank())}
function chronicle(w,h,kind,by,text,headline=false){
 const e={day:w.day,at:h.i,by,kind,text};
 push(w.artels.log,e,36);
 if(headline)note(w,'artel',h.name+' · '+text,by,h.i)
}
// A point now represents a unit of practice. Less frequent complex tasks
// carry more units. Skill is never assigned at birth or on accepting work.
const effort=[1,1,2,2,4,4,3,3,4];
function credit(w,k,n){
 const f=w.artels;
 if(!f?.flags.specialty)return n;
 const add=n*effort[k];f.earned[k]+=add;return add
}
function promoted(w,a,k,old){
 const f=w.artels;if(!f?.flags.specialty)return;
 f.assigned[k]++;
 push(f.people,{day:w.day,id:a.id,k,old,at:a.home,xp:a.trade.xp[k]},36)
}
function bond(w,x,y){
 return w.artels.bonds.find(t=>t.a===x&&t.b===y||t.a===y&&t.b===x)
}
function trust(w,x,y){return w.artels.flags.friends?bond(w,x,y)?.value||0:0}
function together(w,h,a,b,what){
 const f=w.artels;if(!f.flags.friends||!a||!b||a===b)return;
 let r=bond(w,a.id,b.id);
 if(!r){
  r={a:a.id,b:b.id,at:h.i,first:w.day,last:w.day,n:0,value:0,what};push(f.bonds,r,180);
 }else f.stats.reunions++;
 r.at=h.i;r.last=w.day;r.n++;r.value=Math.min(12,r.value+2);r.what=what;
 if(r.n===2){
  f.stats.friendships++;
  chronicle(w,h,'pair',a.id,label(a)+' и '+label(b)+' снова вместе · '+what)
 }
}
function partners(w,a){
 return w.artels.bonds.filter(t=>t.a===a.id||t.b===a.id).map(t=>({...t,id:t.a===a.id?t.b:t.a}))
  .sort((x,y)=>y.value-x.value||y.last-x.last)
}
// Retain all provenance on stored water in a compact record. Four hundred
// units at rest otherwise repeat the same property names in every save.
function pack(u,carrier,poured){
 const {n,k,i,by,mat,ref,owner,...extra}=u;
 return [n,i,by,mat,ref,owner,carrier,poured,Object.keys(extra).length?extra:null]
}
function unpack([n,i,by,mat,ref,owner,carrier,poured,extra]){
 return {...extra,n,k:1,i,by,mat,ref,owner,carrier,poured}
}
function remove(w,a){
 if(a.work?.kind==='irrigate')w.artels.stats.spoiled+=a.work.load.length;
 const f=w.artels;
 f.bonds=f.bonds.filter(x=>x.a!==a.id&&x.b!==a.id)
}
function prefer(w,a,k,peers){
 if(!w.artels.flags.specialty||!w.horizon.flags.careers||a.trade.training?.k===k)return true;
 // A busy, exhausted or absent specialist cannot block a willing generalist.
 const limit=a.trade.xp[k]+3;
 return !peers.some(b=>!b.work&&b.age>=7&&b.health>=4&&b.energy>=45&&b.trade.xp[k]>limit)
}
function shape(parts){
 const p=physical(parts);
 const values=parts.map(t=>physical([t]));
 const bonus=(values[0]?.strength||0)+(values[1]?.volume||0)+(values[2]?.seal||0)+Math.max(0,5-(values[3]?.mass||5));
 return {cap:Math.min(60,Math.floor(5+p.volume+p.seal*.7+bonus*.85)),life:Math.floor(16+p.strength+bonus*.7)}
}
function vote(w,h,group){
 const f=w.artels,z=f.local[h.i];
 if(!f.flags.tanks||!w.tech||!w.commons.works||z.vote?.ok||w.day<z.next||!h.chief||group.length<3)return;
 const voters=group.filter(a=>a.age>=5);
 if(voters.length<2)return;
 const c=w.commons.towns[h.i],risk=c.risk[1]>0||c.bad[1]>0||h.wild[1]<group.length*2||c.prior[1]>0;
 const stock=h.bin[2].filter(u=>!u.special).length;
 const yes=voters.filter(a=>a.id===h.chief||stock>=3&&(risk||a.custom===1||a.resolve>=2||group.length>=5));
 const ok=yes.length*2>voters.length;
 z.vote={day:w.day,by:h.chief,ok,n:voters.length,yes:yes.length,why:risk?'У ручья мало воды или в прошлом был дефицит':'Хотим запастись водой до засухи'};
 z.next=w.day+3;f.stats.ballots++;if(!ok)f.stats.denied++;
 chronicle(w,h,'vote',h.chief,(ok?'Решили строить цистерну':'Строительство отложили')+' · за '+yes.length+' из '+voters.length,ok)
}
const selectable=(h)=>h.bin[2].filter(x=>!x.special);
function candidate(z,raw){
 const before=shape(z.parts);
 let best=null;
 for(const u of raw)for(let i=0;i<4;i++){
  if(u.mat===z.parts[i].mat)continue;
  const parts=z.parts.slice();parts[i]=u;
  const next=shape(parts);
  if(next.cap<=before.cap||next.life<before.life-3||next.life<=z.wear)continue;
  if(!best||next.cap>best.cap||next.cap===best.cap&&next.life>best.life)best={...next,i,u}
 }
 return best
}
function work(w,h,a,n,peers){
 const f=w.artels,z=f.local[h.i],S=f.stats;
 if(!f.flags.tanks||!z.vote?.ok||!w.commons.works||!w.tech||n<2||a.age<5||a.energy<24||
    peers.some(x=>types.includes(x.work?.kind)))return false;
 const ready=Math.min(h.bin[0].length,h.bin[1].length);
 if(ready<n)return false;
 const site=tankAt(h);
 if(z.parts.length<4){
  if(h.bin[2].length<2||!prefer(w,a,5,peers))return false;
  const raw=selectable(h);if(!raw.length)return false;
  const i=z.parts.length;
  const score=u=>{const p=physical([u]);return rank800([[p.strength,p.volume,p.seal,7-p.mass][i],p.strength,p.volume,7-p.mass,p.seal,p.life/2])};
  const u=raw.sort((x,y)=>score(y)-score(x))[0];
  let mate=null;
  if(f.flags.friends){
   const free=peers.filter(b=>b!==a&&!b.work&&b.age>=4&&b.health>=3&&b.energy>=25&&range(b,h)<95);
   if(!free.length)return false;
   const merit=b=>trust(w,a.id,b.id)*3+Math.min(6,b.trade.xp[5])+(b.trade.training?.k===5?8:0)+b.energy/30;
   mate=free.sort((u,v)=>merit(v)-merit(u))[0];
   if(free.length>1&&trust(w,a.id,mate.id)>0)S.choices++
  }
  const load=h.bin[2].splice(h.bin[2].indexOf(u),1);
  act(w,a,'joinTank',site,'Собирает цистерну · '+stages[i],'Совет одобрил запас воды. Деталь №'+u.n+(mate?' · вместе с '+label(mate):''),{i,load,mate:mate?.id||''});
  if(mate){
   act(w,mate,'brace',site,'Помогает на стройке','С '+label(a)+' устанавливаем '+stages[i],{mate:a.id,i});
   const end=Math.max(a.work.end,mate.work.end)+14;
   a.work.end=end;mate.work.end=end+1
  }else a.work.end+=45;
  return true
 }
 const p=shape(z.parts),bin=h.bin[1];
 if(z.wear>=p.life){
  const u=selectable(h)[0];if(!u||!prefer(w,a,5,peers))return false;
  act(w,a,'mendTank',site,'Заделывает трещины','Нужен ремонт перед новым наполнением',{load:h.bin[2].splice(h.bin[2].indexOf(u),1)});
  a.work.end+=18;return true
 }
 // Store only real, already gathered surplus. No rainfall is minted here.
 const field=w.commons.towns[h.i],crop=field.crop;
 if(f.flags.irrigation&&crop&&!crop.bonus&&crop.ripe>w.day&&z.stock.length>=Math.max(12,n*3+2)&&
    (field.risk[0]>0||h.bin[0].length<2*n||h.wild[0]<n)&&h.wild[1]>=n&&prefer(w,a,2,peers)){
  const water=z.stock.splice(0,2).map(unpack);S.diverted+=2;z.out+=2;
  act(w,a,'irrigate',{x:h.x+32,y:h.y+17},'Поливает огород','Сохраним запас на три раздачи. Посев №'+crop.source,{source:crop.source,load:water});
  a.work.end+=8;return true
 }
 const keep=Math.max(n+2,Math.ceil(1.6*n));
 const amount=Math.min(5,bin.length-keep,p.cap-z.stock.length);
 if(amount>0&&prefer(w,a,1,peers)){
  const load=bin.splice(bin.length-amount,amount);
  act(w,a,'storeWater',site,'Несёт запас воды · '+amount,'В доме остаётся '+bin.length+' на '+n+' жителей',{load});
  return true
 }
 if(f.flags.refit&&w.commons.adapt&&w.day-z.last>=10&&(z.full>=3||z.short>=2)&&h.bin[2].length>=3&&prefer(w,a,4,peers)){
  const raw=selectable(h),next=candidate(z,raw);
  if(!next)return false;
  z.last=w.day;
  const reason=z.short>=2?'Цистерна опустела во время нехватки':'Прежнего объёма уже не хватает';
  act(w,a,'refitTank',site,'Меняет конструкцию · '+stages[next.i],reason,
   {i:next.i,load:h.bin[2].splice(h.bin[2].indexOf(next.u),1)});
  a.work.end+=30;S.proposed++;return true
 }
 return false
}
function complete(w,h,a,j){
 const f=w.artels,z=f.local[h.i],S=f.stats,u=j.load?.[0];
 if(j.kind==='brace'){finish(w,a,j.done?'Вместе закрепили деталь':'Не удалось закончить вместе');return}
 const undo=msg=>{for(const t of j.load)h.bin[t.k].push(t);finish(w,a,msg)};
 if(j.kind==='joinTank'){
  const b=j.mate&&person(w,j.mate);
  if(z.parts.length!==j.i||j.mate&&(!b||b.home!==a.home||b.work?.kind!=='brace'||b.work.mate!==a.id||range(a,b)>10)){
   S.broken++;undo('Работу отложили, деталь вернулась на склад');return
  }
  z.parts.push(u);z.builders.push(a.id);z.helpers.push(j.mate);S.joints++;
  if(b){b.work.done=true;H.earn(w,b,5);together(w,h,a,b,'цистерна');S.assists++}
  H.earn(w,a,5);
  if(z.parts.length===4){
   z.day=z.last=w.day;S.assemblies++;
   chronicle(w,h,'built',a.id,'Цистерна готова · объём '+shape(z.parts).cap+' ед. воды',true)
  }
  finish(w,a,'Деталь №'+u.n+' на месте · '+z.parts.length+' из 4');return
 }
 if(j.kind==='storeWater'){
  const p=shape(z.parts);
  if(z.stock.length+j.load.length>p.cap||z.wear>=p.life){undo('Вернул воду домой');return}
  for(const x of j.load)z.stock.push(pack(x,a.id,w.day))
  S.stored+=j.load.length;z.stored+=j.load.length;z.visits++;z.wear++;
  z.peak=Math.max(z.peak,z.stock.length);
  if(z.refit&&!z.refit.ok&&z.stock.length>z.refit.previous){
   z.refit.ok=true;z.refit.proved=w.day;S.tested++;
   const e=f.trials.find(t=>t.n===z.refit.n);if(e){e.ok=true;e.proved=w.day}
   chronicle(w,h,'proved',a.id,'Запас '+z.stock.length+' превысил прежний предел '+z.refit.previous,true)
  }
  H.earn(w,a,1);finish(w,a,'Запасено '+j.load.length+' · всего '+z.stock.length);return
 }
 if(j.kind==='irrigate'){
  const crop=w.commons.towns[h.i].crop;
  if(!crop||crop.source!==j.source||crop.ripe<=w.day||crop.bonus){
   S.spoiled+=j.load.length;undo('Полив не состоялся. Вернул воду в дом');return
  }
  crop.bonus=Math.floor(Math.max(0,w.day-1)/20)%4===1?3:2;crop.size+=crop.bonus;
  S.bonus+=crop.bonus;S.irrigated+=2;w.spent+=2;w.totals.consumed+=2;
  push(f.farm,{at:h.i,by:a.id,planted:crop.by,day:w.day,seed:crop.source,water:j.load.map(u=>u.n),expected:crop.bonus,actual:0},24);
  H.earn(w,a,2);finish(w,a,'Воды из цистерны · 2. Жду дополнительный урожай');return
 }
 if(j.kind==='mendTank'){
  if(z.wear<shape(z.parts).life){undo('Ремонт уже выполнен');return}
  z.wear=0;S.repairs++;w.spent++;H.earn(w,a,5);finish(w,a,'Цистерну снова можно наполнять');return
 }
 if(j.kind==='refitTank'){
  const prev=shape(z.parts),old=z.parts[j.i],parts=z.parts.slice();parts[j.i]=u;
  const now=shape(parts);
  if(now.cap<=prev.cap||now.life<=z.wear){undo('Оставил прежнюю конструкцию');return}
  h.bin[2].push(old);z.parts=parts;z.edits++;z.full=z.short=0;z.last=w.day;S.swaps++;
  const change={n:S.swaps,at:h.i,day:w.day,by:a.id,i:j.i,removed:old.n,added:u.n,from:old.mat,to:u.mat,previous:prev.cap,cap:now.cap,ok:false,proved:null};
  z.refit=change;push(f.trials,{...change},32);H.earn(w,a,4);
  chronicle(w,h,'change',a.id,label(a)+' изменил цистерну · '+prev.cap+' → '+now.cap,true);
  finish(w,a,'Вернул №'+old.n+' на склад. Нужно накопить больше '+prev.cap);return
 }
 throw Error('Работа артели')
}
// The first items of a harvest are the ordinary yield. Only additional
// units physically picked beyond that yield count towards the experiment.
function harvested(w,h,a,crop,m){
 if(!crop.bonus||!m)return;
 const f=w.artels,extra=Math.min(m,Math.max(0,crop.bonus-crop.size));
 if(!extra)return;
 f.stats.collected+=extra;f.local[h.i].yield+=extra;
 const e=f.farm.find(x=>x.seed===crop.source&&x.at===h.i);
 if(e)e.actual+=extra;
 chronicle(w,h,'harvest',a.id,label(a)+' собрал дополнительно '+extra+' · посев №'+crop.source)
}
function release(w,h,n){
 const f=w.artels,z=f.local[h.i],c=w.commons.towns[h.i],S=f.stats;
 if(!f.flags.tanks||!w.commons.works||z.day===null)return;
 const need=Math.max(0,Math.min(n-c.meals.length,h.bin[0].length)-h.bin[1].length);
 const load=z.stock.splice(0,need).map(unpack);
 if(need>load.length)z.short++;
 if(z.stock.length===shape(z.parts).cap)z.full++;
 if(!load.length)return;
 S.used+=load.length;S.draws++;z.used+=load.length;
 const past=load.filter(x=>!person(w,x.carrier)).length;S.after+=past;
 const record={at:h.i,day:w.day,ids:load.map(t=>t.n),hands:load.map(t=>t.carrier),days:load.map(t=>t.poured),past};
 push(z.history,record,6);h.bin[1].push(...load);
 if(z.history.length===1||past)chronicle(w,h,'draw',load[0].carrier,'Открыли цистерну · '+load.length+' ед. воды'+(past?' · после ухода водоноса '+past:''))
}
// Supplies in a village are distinct from goods observed on the road.
// Commitments remain in transit until a courier reaches the receiver.
function supply(w,h,k){
 const c=w.commons.towns[h.i],z=w.horizon.camps[h.i];
 return h.bin[k].length+c.meals.length+(w.horizon.flags.devices?z.stores[k].length:0)+
   (k===1&&w.commons.works?c.water.length+(w.artels.flags.tanks?w.artels.local[h.i].stock.length:0):0)
}
function need(w,b,k,n){
 const inFlight=w.people.reduce((qty,x)=>{
  const j=x.work;
  if(!j||j.k!==k||!j.load?.length)return qty;
  return qty+((j.returning&&x.home===b.i||!j.returning&&j.dest===b.i)?j.load.length:0)
 },0);
 const count=supply(w,b,k)+inFlight;
 return {count,lack:Math.max(0,n-count),soon:Math.max(0,2*n-count)}
}
function request(w,h,a,ns,b,n,k,dispatch){
 const f=w.artels;
 if(!w.aid||k>1||h===b||!f.flags.requests)return false;
 const edge=w.horizon.camps[h.i].links[b.i];
 const protectedBy=w.horizon.flags.pacts&&edge.until>w.day;
 if(!protectedBy&&b.bin[k].length>=n||b.bin[k].length>=2*n)return false;
 const S=f.stats,z=f.local[b.i],target=need(w,b,k,n);
 const urgent=target.lack>0;
 // The messenger only leaves when there is a shortfall or a pact.
 // Load for the trip and the next distribution, within the donor's law.
 const threshold=2*n;
 if(!urgent&&(!protectedBy||b.wild[k]>=n||target.count>=threshold))return false;
 if(!urgent&&z.delays[k]>w.day){S.paused++;return false}
 const keep=(!urgent||h.rule===1)?ns*2:ns;
 const free=h.bin[k].length-keep;
 if(free<=0){S.held++;return false}
 if(free<2)return false;
 const amount=Math.min(4,free,threshold-target.count);
 if(!dispatch(w,h,a,b.i,k,amount,'aid',(urgent?'Срочная просьба':'По договору')+' · '+b.name+' · с учётом резерва и пути '+target.count+' на '+n))return false;
 if(protectedBy){a.work.pledge=true;w.horizon.stats.promised++}
 a.work.requested={count:target.count,n,keep,urgent};
 return true
}
function dispatching(w,j){
 const f=w.artels;
 if(j.kind!=='aid'||!options.some(k=>f.flags[k]))return;
 j.bill=++f.last;f.stats.sent+=j.load.length
}
function lost(w,j){
 if(!j?.bill||j.returning)return;
 w.artels.stats.returns+=j.load.length
}
function delivered(w,h,d,a,j){
 if(!j.bill)return;
 const f=w.artels,s=f.stats,load=j.load.map(x=>x.n);
 const order={i:j.bill,k:j.k,by:a.id,src:h.i,dst:d.i,day:w.day,end:w.day+4,first:load[0],n:load.length,left:load,
  requested:!!j.requested,urgent:!!j.requested?.urgent,pledge:!!j.pledge,people:[],meal:null};
 s.received+=load.length;f.parcels.push(order);
 const chief=person(w,d.chief);
 if(chief&&range(a,chief)<=72)together(w,d,a,chief,'передача груза')
}
// Mark only the numbered food or water that really reached a resident.
// A pot of two portions uses one water unit. Its id occurs only on the first serving.
function ate(w,h,a,food,water){
 const f=w.artels;
 if(!f?.parcels.length)return;
 for(const p of f.parcels){
  if(p.dst!==h.i)continue;
  const index=p.left.indexOf(p.k===0?food:water);
  if(index<0)continue;
  p.left.splice(index,1);p.people.push(a.id);p.meal=w.day;
  f.stats.eaten++;f.local[h.i].help[p.k]++
 }
}
function end(w){
 const f=w.artels,S=f.stats;
 if(f.bonds.length&&w.day%6===0){
  for(const x of f.bonds)if(w.day-x.last>10)x.value--;
  f.bonds=f.bonds.filter(x=>x.value>0)
 }
 if(!f.parcels.length)return;
 const pending=[];
 for(const p of f.parcels){
  if(p.left.length&&p.end>w.day){pending.push(p);continue}
  const z=f.local[p.dst];
  S.unsettled+=p.left.length;
  if(p.requested&&p.left.length===p.n){
   z.delays[p.k]=w.day+6;S.later++
  }
  push(f.orders,p,20);
  if(p.meal!==null&&!p.left.length){
   const h=w.homes[p.dst];
   chronicle(w,h,'served',p.by,goods[p.k]+' из поселения '+w.homes[p.src].name+' · доставил '+p.by+' · получили '+p.people.join(', '))
  }
 }
 f.parcels=pending
}
// Local evidence is scoped to a purpose and a pair of materials. A quiet
// season is not evidence against a design. Imported plans still need a trial.
function evidence(w,h,k,key,old,foreign){
 const f=w.artels;
 if(!f?.flags.evidence||!w.horizon.flags.iterate)return 0;
 const recent=w.horizon.camps[h.i].patterns.filter(e=>e.k===k&&!e.untested).slice(0,9);
 const trials=recent.filter(e=>e.key===key);
 const failures=trials.filter(e=>!e.ok).length;
 if(failures&&trials[0]&&!trials[0].ok)return -Math.min(22,failures*8);
 if(old?.ok)return 2+Math.min(4,trials.filter(e=>e.ok).length);
 if(!old&&recent[0]&&!recent[0].ok)return foreign?4:3;
 return 0
}
function picked(w,h,a,p,k){
 const f=w.artels;
 if(!f.flags.evidence||!w.horizon.flags.iterate)return;
 const e=w.horizon.camps[h.i].patterns.find(e=>e.k===k&&!e.untested);
 if(!e||e.ok||e.key===p.key)return;
 a.work.baseline={serial:e.serial,key:e.key,by:e.by,value:e.value}
}
function proof(w,h,o,e){
 if(!o.baseline)return;
 const f=w.artels;
 f.stats.fieldTrials++;
 if(e.ok)f.stats.proven++;
 push(f.tested,{...o.baseline,at:h.i,k:o.k,day:w.day,trial:e.serial,who:o.by,key2:e.key,result:e.value,ok:e.ok,untested:e.untested},24);
 if(e.ok)chronicle(w,h,'proved',o.by,H.tools[e.k]+' №'+e.serial+' превзошла результат №'+o.baseline.serial+' · '+e.value)
}
function answer(w,a,q){
 const f=w.artels,z=f.local[a.home];
 if(/артел|напарник|друж|друз|с кем/.test(q)){
  const friends=partners(w,a);
  return friends.length?'Последние общие дела · '+friends.slice(0,3).map(x=>x.id+' — '+x.what+' ('+x.n+')').join(', ')+'.':'Пока не работал в паре с местными жителями.'
 }
 if(/цистерн|запас воды|сберега|водохранил/.test(q))return z.day===null?'Собрано частей цистерны · '+z.parts.length+' из 4.':
  'Мы запасли '+z.stock.length+' из '+shape(z.parts).cap+'. На раздачу взяли '+z.used+' ед. воды.';
 if(/помощ|поставк/.test(q))return 'За четыре дня после доставки у нас пошло на питание · еды '+z.help[0]+', воды '+z.help[1]+'.';
 return ''
}
function validate(w,check,units){
 const f=w.artels,nat=x=>Number.isSafeInteger(x)&&x>=0,arr=(a,n)=>Array.isArray(a)&&a.length<=n,
   list=(a,n)=>arr(a,n)&&a.length===n,id=x=>typeof x==='string'&&/^(A|B|[UCI]\d{1,7}|P[012])$/.test(x),
   loc=x=>nat(x)&&x<w.homes.length,role=k=>nat(k)&&k<9,day=x=>nat(x)&&x<=w.day,
   serial=x=>nat(x)&&x>0&&x<=w.issued,part=x=>nat(x)&&x<4,mat=x=>nat(x)&&x<names.length,
   blueprint=x=>typeof x==='string'&&/^[0-2]\/[0-2]\/[0-5]\.[0-5]$/.test(x);
 check(f&&nat(f.since)&&f.since<=w.tick&&options.every(k=>typeof f.flags[k]==='boolean')&&keys.every(k=>nat(f.stats[k]))&&
  list(f.local,w.homes.length)&&arr(f.bonds,180)&&arr(f.log,48)&&arr(f.trials,32)&&arr(f.tested,36)&&arr(f.orders,32)&&arr(f.parcels,512)&&nat(f.last)&&
  arr(f.people,36)&&[f.earned,f.assigned].every(a=>list(a,9)&&a.every(nat)),'artels');
 check(arr(f.farm,24)&&f.farm.every(t=>loc(t.at)&&id(t.by)&&id(t.planted)&&day(t.day)&&serial(t.seed)&&list(t.water,2)&&t.water.every(serial)&&
  [2,3].includes(t.expected)&&nat(t.actual)&&t.actual<=t.expected),'irrigation history');
 const S=f.stats,ids=new Set(w.people.map(a=>a.id)),seen=new Set();
 for(const e of f.bonds){
  const key=[e.a,e.b].sort().join('/');
  check(ids.has(e.a)&&ids.has(e.b)&&e.a!==e.b&&!seen.has(key)&&day(e.first)&&day(e.last)&&e.last>=e.first&&loc(e.at)&&
   nat(e.n)&&e.n>0&&nat(e.value)&&e.value>0&&e.value<=12&&typeof e.what==='string','partners');seen.add(key)
 }
 check(f.log.every(e=>day(e.day)&&loc(e.at)&&id(e.by)&&typeof e.text==='string'&&typeof e.kind==='string')&&
  f.people.every(e=>day(e.day)&&loc(e.at)&&id(e.id)&&role(e.k)&&(e.old===-1||role(e.old))&&nat(e.xp)),'artel history');
 const refit=e=>loc(e.at)&&day(e.day)&&id(e.by)&&part(e.i)&&nat(e.n)&&e.n>0&&e.n<=S.swaps&&serial(e.removed)&&serial(e.added)&&
  mat(e.from)&&mat(e.to)&&nat(e.previous)&&nat(e.cap)&&e.cap>e.previous&&e.cap<=60&&typeof e.ok==='boolean'&&(e.ok?day(e.proved)&&e.proved>=e.day:e.proved===null);
 const base=e=>id(e.by)&&nat(e.serial)&&e.serial>0&&e.serial<=w.horizon.serial&&blueprint(e.key)&&nat(e.value)&&e.value<3;
 check(f.trials.every(refit)&&f.tested.every(e=>base(e)&&day(e.day)&&loc(e.at)&&id(e.who)&&blueprint(e.key2)&&nat(e.result)&&nat(e.trial)&&e.trial<=w.horizon.serial&&nat(e.k)&&e.k<3&&e.ok===(e.result>=3)),'experiments');
 let issues=0,collected=0,poured=0,parts=0,complete=0,edits=0,served=0,assists=0,flying=0,pending=0,toField=0,diverted=0,gain=0;
 const bills=new Set();
 for(const [i,z] of f.local.entries()){
  const v=z.vote,t=z.parts,ready=t.length===4,p=shape(t);
  check(arr(t,4)&&list(z.builders,t.length)&&z.builders.every(id)&&list(z.helpers,t.length)&&z.helpers.every(x=>x===''||id(x))&&
    (!t.length||v?.ok)&&(ready?day(z.day):z.day===null)&&
    (v===null||day(v.day)&&id(v.by)&&nat(v.n)&&v.n>=2&&nat(v.yes)&&v.yes<=v.n&&v.ok===(v.yes*2>v.n)&&typeof v.why==='string')&&
    ['next','wear','stored','used','short','full','peak','last','edits','visits','out','yield'].every(k=>nat(z[k]))&&z.wear<=(ready?p.life:0)&&
    z.peak<=(ready?p.cap:0)&&arr(z.stock,z.peak)&&z.stored===z.stock.length+z.used+z.out&&z.stock.every(u=>list(u,9)&&loc(u[1])&&typeof u[2]==='string'&&u[5]===i&&id(u[6])&&day(u[7]))&&
    [z.delays,z.help].every(a=>list(a,2)&&a.every(nat))&&arr(z.history,12)&&
    (z.refit===null?z.edits===0:ready&&refit(z.refit)&&z.refit.at===i&&z.refit.cap===p.cap),'tank');
  units(z.parts,2);units(z.stock.map(unpack),1);
  const crop=w.commons.towns[i].crop;
  if(crop?.bonus!==undefined)check([2,3].includes(crop.bonus),'extra yield');
  diverted+=z.out;gain+=z.yield;
  for(const r of z.history)check(day(r.day)&&r.at===i&&arr(r.ids,56)&&r.ids.every(serial)&&list(r.hands,r.ids.length)&&r.hands.every(id)&&list(r.days,r.ids.length)&&r.days.every(day)&&nat(r.past),'water service');
  for(const o of w.horizon.camps[i].works)if(o?.baseline)check(base(o.baseline),'prototype source');
  issues+=z.used;collected+=z.stored;poured+=z.stock.length;parts+=t.length;complete+=Number(ready);edits+=z.edits;served+=z.help[0]+z.help[1];assists+=z.helpers.filter(Boolean).length
 }
 const unique=b=>nat(b)&&b>0&&b<=f.last&&!bills.has(b)&&bills.add(b);
 for(const a of w.people){
  const j=a.work;if(!j)continue;
  if(j.baseline)check(j.kind==='device'&&base(j.baseline),'device baseline');
  if(j.bill!=null){
   check(j.kind==='aid'&&Number.isInteger(j.k)&&[0,1].includes(j.k)&&arr(j.load,4)&&j.load.every(u=>u.k===j.k),'aid load');
   if(!j.returning){check(unique(j.bill)&&j.load.length,'outgoing aid');flying+=j.load.length}
  }
  if(!types.includes(j.kind))continue;
  const z=f.local[a.home];
  if(j.kind==='irrigate'){
   check(z.day!==null&&!j.returning&&list(j.load,2)&&j.load.every(t=>t.k===1)&&serial(j.source)&&j.to.x===w.homes[a.home].x+32&&j.to.y===w.homes[a.home].y+17,'irrigation');
   toField+=j.load.length;continue
  }
  check(!j.returning&&z.vote?.ok&&j.to.x===tankAt(w.homes[a.home]).x&&j.to.y===tankAt(w.homes[a.home]).y,'tank site');
  if(j.kind==='brace'){check(id(j.mate)&&part(j.i)&&!j.load,'assistant');continue}
  if(j.kind==='storeWater'){check(z.day!==null&&arr(j.load,5)&&j.load.length&&j.load.every(t=>t.k===1),'water stock');continue}
  check(list(j.load,1)&&j.load[0].k===2&&!j.load[0].special,'part job');
  if(j.kind==='joinTank')check(part(j.i)&&j.i===z.parts.length&&(!j.mate||id(j.mate)),'join');
  else check(z.day!==null&&(j.kind==='mendTank'||part(j.i)),'refit')
 }
 for(const a of [f.parcels,f.orders])for(const p of a){
  check(unique(p.i)&&loc(p.src)&&loc(p.dst)&&p.src!==p.dst&&id(p.by)&&day(p.day)&&p.end===p.day+4&&[0,1].includes(p.k)&&serial(p.first)&&nat(p.n)&&p.n>=1&&p.n<=4&&
    arr(p.left,p.n)&&p.left.every(serial)&&new Set(p.left).size===p.left.length&&list(p.people,p.n-p.left.length)&&p.people.every(id)&&
    (p.meal===null?!p.people.length:day(p.meal)&&p.meal>=p.day&&p.meal<=p.end),'aid receipt');
  if(a===f.parcels)pending+=p.left.length
 }
 check(S.stored===collected&&S.used===issues&&S.stored===S.used+poured+diverted&&S.diverted===diverted&&S.diverted===S.irrigated+S.spoiled+toField&&S.collected===gain&&gain<=S.bonus&&S.joints===parts&&S.assemblies===complete&&S.assists===assists&&
   S.swaps===edits&&S.tested<=edits&&S.after<=S.used&&S.sent===flying+S.returns+S.received&&
   S.received===S.eaten+S.unsettled+pending&&S.eaten===served&&S.proven<=S.fieldTrials,'artel ledger')
}
return {upgrade,extend,credit,promoted,trust,partners,together,remove,prefer,shape,work,complete,vote,release,request,dispatching,lost,delivered,ate,
 harvested,end,answer,validate,types,options,stages,tankAt,evidence,picked,proof,supply}
}
root.GenesisArtels=create;
if(typeof module!=='undefined')module.exports=create;
})(globalThis);
