// Genesis 62–80. One clock, one resident list and one physical inventory.
// A turn is 60 ticks. Goods leave their source at dispatch, and arrive only after the walk.
(function(root){
'use strict';
/*<gene:0>*/
function rank800(x){return globalThis.GenesisGenome?.rank(0,x)??x[0]}
/*</gene>*/
const sites=[['Роща',87,98],['Ключ',273,99],['Исток',177,221],['Остров',312,239]];
const eastern=[['Утёс',447,98],['Перевал',633,99],['Заря',537,221],['Маяк',672,239]];
const goods=['еда','вода','сырьё'],names=['лоза','кора','тростник','дерево','глина','ткань'];
// mass, strength, retention, useful volume. The same law applies to gifts and wild resources.
const matter=[[1,3,1,3],[2,3,4,3],[1,2,2,5],[4,6,2,4],[6,4,6,6],[1,2,3,4]];
const words=[['ми','ло','ки'],['са','ну','те'],['ра','ви','до'],['ом','ай','се'],['ка','ро','ян'],['я','ир','джу'],['аль','ве','си'],['им','на','ор']];
const rules=['Делиться','Держать запас','Искать землю'];
const roles=['добытчик','водонос','мастер','разведчик','наставник'];
const countKeys='births deaths old hunger firstGone arrivals scouts settled moves lost failedTrips dispatch delivered closed interrupted shortages fed harvest duty made trials rejected reused repaired recycled joint refusals taught repeated posthumous read forgotten votes removed dissent learned misunderstood conflicts rescues relief recovery effort shifts material lessons travel paused resumed replan shortagesWater shortagesFood waste consumed gifts imported lostMaster protected'.split(' ');
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x)),point=(x,y)=>({x,y}),range=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const choose=(w,n)=>{w.seed=(Math.imul(w.seed,1664525)+1013904223)>>>0;return Math.floor(n*w.seed/4294967296)};
const person=(w,id)=>w.people.find(a=>a.id===id),members=(w,i)=>w.people.filter(a=>a.home===i);
const label=a=>a.id==='A'?'А':a.id==='B'?'Б':a.id.replace(/^I/,'И');
const push=(xs,x,limit)=>{xs.unshift(x);if(xs.length>limit)xs.pop()};
function note(w,type,text,id='',home=-1){
 const e={tick:w.tick,day:w.day,type,text,id,home};
 push(w.events,e,72);
 if(['found','extinct','crisis','founder','first','legacy','end'].includes(type))push(w.landmarks,e,30);
}
function home(i){
 const [name,x,y]=i<4?sites[i]:eastern[i-4],side=i%2?-1:1;
 return {i,name,x,y,active:i===0,ruin:false,remoteStock:4,bin:[[],[],[]],wild:[16,16,9],limit:24,
  spots:[point(x-36,y-29),point(x+30*side,y+35),point(x+31,y-34)],remote:point(clamp(x-137*side,i<4?10:370,i<4?350:710),Math.min(y+110,268)),
  chief:'',votes:0,rule:i%3,proposal:'',refusals:0,failed:0,closed:0,request:-1,deficit:[0,0],
  tools:[],projects:[],records:[],first:false,born:0,lastBirth:0,helped:0,lex:words[i].slice(),used:[0,0,0],
  scarce:0,harvest:0,gave:0,received:0,crisis:0,building:'',migrant:''};
}
function resident(w,id,i,parent='',gen=1,age=12){
 const h=w.homes[i],a={id,home:i,x:h.x+choose(w,11)-5,y:h.y+choose(w,11)-5,parent,gen,age,
  life:64+choose(w,19),health:7,energy:90,skill:[0,0,0,0,0],trust:2,resolve:choose(w,5),custom:h.rule,
  terms:h.lex.slice(),misheard:0,method:null,source:'',lesson:'',master:false,practised:false,
  usedAfter:false,work:null,bag:[],memory:[],failure:[0,0],limits:[0,0],need:-1,rest:0,idea:null,
  pause:0,lastBirth:0,lastMove:0,job:'Осматривается',why:'Новая местность',result:'',rank:0,role:0};
 w.people.push(a);if(w.ego?.forge?.city)D.birth(w.ego.forge.city,a);w.depth=Math.max(w.depth,gen);w.peak=Math.max(w.peak,w.people.length);return a;
}
function unit(w,k,i,by,mat=0,ref=''){
 return {n:++w.issued,k,i,by,mat,ref,owner:i};
}
function base(seed){
 return {v:80,seed:seed>>>0,tick:0,day:0,start:0,serial:0,issued:0,spent:0,peak:0,depth:0,phase:seed%13,
  homes:sites.map((_,i)=>home(i)),people:[],loose:[],events:[],landmarks:[],trips:[],graves:[],proof:[],history:[],
  totals:Object.fromEntries(countKeys.map(k=>[k,0])),initial:0,arrival:true,ended:false,storm:0,block:-1,
  next:0,tools:0,recipes:[],survived:[],bridges:[],migrated:false,originTick:0,previousDays:0,
  tech:true,teach:true,aid:true,isolated:false,disasters:true,focus:'A',crisisLog:[],lastCrisis:-1,
  away:null,lastAction:'',claims:[],legacy:[],ship:0};
}
function start(seed=1,options={}){
 const w=base(seed),h=w.homes[0];for(const k of ['tech','teach','aid','isolated','disasters'])if(typeof options[k]==='boolean')w[k]=options[k];
 resident(w,'A',0);w.initial=1;
 for(let k=0;k<3;k++)for(let j=0;j<(k===2?3:2);j++)h.bin[k].push(unit(w,k,0,'старт',choose(w,4)));
 note(w,'first','А осматривает Рощу. Рядом есть ручей, пища и материалы.','A',0);
 return E.upgrade(G.upgrade(H.upgrade(T.upgrade(C.upgrade(w,options),options),options),options),options);
}
function statistic(w,h){return h.bin.map(xs=>xs.length)}
function gift(w,kind,x,y,mat=0,special=''){
 if(special&&!['seeds','pan','jar','hoe',...H.gifts].includes(special))return false;
 if(special){kind=special==='seeds'?0:2;mat=special==='jar'?4:special==='hoe'||special==='chair'?3:special==='book'?5:0}
 if(![0,1,2].includes(kind)||!Number.isInteger(mat)||!matter[mat]||![x,y].every(Number.isFinite)||w.loose.length>=60||w.ended)return false;
 const h=w.homes.filter(b=>b.active).sort((a,b)=>range(a,{x,y})-range(b,{x,y}))[0];if(!h)return false;
 w.loose.push({item:unit(w,kind,h.i,'игрок',mat),x:clamp(x,8,w.homes.length===8?712:352),y:clamp(y,12,272),name:kind===2?names[mat]:goods[kind],claim:''});
 if(special){const o=w.loose.at(-1);o.item.special=special;o.name=H.giftNames[H.gifts.indexOf(special)]||({seeds:'Семена',pan:'Сковорода',jar:'Кувшин',hoe:'Мотыга'})[special]}
 w.totals.gifts++;contact?.see(w,w.loose.at(-1));note(w,'gift','Игрок оставил предмет. Жители сами решат, стоит ли его брать.');return true;
}
// 62–65. Diagnoses use what actually constrained the last trip.
function diagnose(a,h,k){
 const free=h.limit-h.bin[k].length,seen=a.limits[k];
 if(free<=0)return 'full';
 if(h.wild[k]===0)return 'dry';
 if(a.failure[k]>=2)return 'change';
 if(seen>=2&&h.wild[k]>3)return 'capacity';
 return 'inspect';
}
function trace(w,a,verb,why,result){
 a.job=verb;a.why=why;a.result=result;
 push(a.memory,{day:w.day,verb,why,result},5);
}
function act(w,a,kind,target,verb,reason,more={}){
 const travel=Math.max(2,Math.ceil(range(a,target)/4));
 a.job=verb;a.why=reason;a.result='';a.work={kind,origin:a.home,from:point(a.x,a.y),to:point(target.x,target.y),
  begin:w.tick,end:w.tick+travel,reason,verb,...more};
 H.speed(w,a,a.work);w.totals.shifts++;
}
function back(w,a,job,h){
 job.from=point(a.x,a.y);job.to=point(h.x,h.y);job.begin=w.tick;
 job.end=w.tick+Math.max(2,Math.ceil(range(a,h)/4));job.returning=true;H.speed(w,a,job);
}
function finish(w,a,msg){
 const j=a.work;
 if(j.fieldtrip&&a.practice)a.practice.task=null;
 H.finished(w,a,j);trace(w,a,j.verb,j.reason,msg);a.work=null;
 if(w.people.length===1||a.id===w.focus)w.lastAction=label(a)+' · '+msg;
}
function role(a){
 const k=a.skill.indexOf(Math.max(...a.skill));
 if(a.skill[k]>=3)a.role=k;
}
function remember(a,k,n=1){a.skill[k]=Math.min(5000,a.skill[k]+n);role(a)}
function toolName(t){return t.parts.map(x=>names[x.mat]).join(' + ')}
function physical(parts){
 let mass=0,strength=0,seal=0,volume=0;
 for(const p of parts){
  const [m,s,r,v]=matter[p.mat];mass+=m;strength+=s;seal+=r;volume+=v
 }
 return {mass,strength,seal,volume,life:Math.max(3,Math.floor(strength*1.6+seal/2)),capacity:[Math.floor((volume+strength)/5),Math.floor((volume+seal)/5)]};
}
function yieldFor(parts,k,distance){
 const p=physical(parts);return Math.max(1,3+p.capacity[k]-Math.floor(p.mass*distance/540));
}
function product(w,h,k){
 const d=range(h,h.spots[k]);return h.tools.filter(t=>t.k===k&&t.hp>0&&!t.held).sort((a,b)=>yieldFor(b.parts,k,d)-yieldFor(a.parts,k,d)||b.hp-a.hp)[0];
}
function recycle(w,h,t){
 const idx=h.tools.indexOf(t);if(idx<0||t.held)return false;
 h.tools.splice(idx,1);h.bin[2].push(...t.parts);w.totals.recycled++;
 note(w,'craft',h.name+' · разобрали №'+t.n+' и вернули '+t.parts.length+' детали.',t.author,h.i);return true;
}
function material(h,k,a,step){
 const list=h.bin[2];if(!list.length)return null;
 const prefer=a.method?.[step],index=list.findIndex(x=>x.mat===prefer);
 if(index>=0)return list[index];
 const value=x=>{const [m,s,r,v]=matter[x.mat];return rank800([(k?r:s)+v*.6-m*.35,k?r:s,v,8-m,k?s:r,+!!x.special*4])};
 return list.slice().sort((a,b)=>value(b)-value(a))[0];
}
function offerProject(w,h,a,k,why){
 if(!w.tech||h.projects.length||h.tools.length>=3||!h.bin[2].length)return false;
 const p={k,by:a.id,reason:why,born:w.day,last:w.day,parts:[],authors:[],maker:'',assigned:'',paused:false,tester:'',cost:0,declined:[]};
 h.projects.push(p);w.focus=a.id;
 note(w,'idea',label(a)+' · '+why+'. Нужна '+(k?'ёмкость для воды':'переноска для еды')+'.',a.id,h.i);return true;
}
function build(w,h,p,a){
 const step=p.parts.length;if(!h.bin[2].length)return false;
 const x=C.material(w,h,a,p,h.bin[2],material(h,p.k,a,step));
 h.bin[2].splice(h.bin[2].indexOf(x),1);p.parts.push(x);p.authors.push(a.id);p.last=w.day;p.maker=a.id;p.cost++;
 w.totals.material++;remember(a,2);
 if(p.parts.length===3){
  const t={n:++w.tools,parts:p.parts,k:p.k,authors:p.authors,by:p.by,author:a.id,held:'',hp:physical(p.parts).life,
   used:0,proved:false,repairs:0,cost:p.cost,trial:0,reason:p.reason,adjusted:!!p.adjusted};
  h.tools.push(t);h.projects.splice(h.projects.indexOf(p),1);w.totals.made++;
  note(w,'craft',label(a)+' закончил №'+t.n+' · '+toolName(t)+'. Ждут испытания.',a.id,h.i);
 }
 return true;
}
function method(w,h,t,a,gain,j){
 if(!t.proved){
  w.totals.trials++;t.trial++;
  if(gain<=0){
   if(j.limit<=3)return;
   a.failure[j.k]++;w.totals.rejected++;t.hp=0;
   const maker=person(w,t.author);if(maker)maker.trust--;
   note(w,'failure',label(a)+' · №'+t.n+' не окупился в пути. Отложили для разборки.',a.id,h.i);return;
  }
  t.proved=true;
  if(new Set([t.by,t.author,a.id]).size===3)w.totals.joint++;
  const plan=t.parts.map(p=>p.mat),key=plan.join('-')+'-'+t.k;
  if(!w.recipes.includes(key))w.recipes.push(key);
  push(w.proof,{day:w.day,home:h.i,by:t.by,maker:t.author,user:a.id,plan,k:t.k,base:Math.min(3,j.limit),actual:j.actual,cost:t.cost,steps:t.authors.slice(),reason:t.reason},18);
  push(h.records,{plan,by:a.id,day:w.day,k:t.k},5);
  note(w,'craft',label(a)+' испытал №'+t.n+' · '+goods[t.k]+' '+Math.min(3,j.limit)+' → '+j.actual+'. Автор '+t.author+'.',a.id,h.i);
  const maker=person(w,t.author);if(maker){maker.trust+=2;remember(maker,2)}
 }
 if(gain>0){
  const plan=t.parts.map(p=>p.mat);
  const copy=a.method&&a.method.every((x,i)=>x===plan[i]);
  if(copy&&a.source&&!a.practised)w.totals.repeated++;
  if(copy&&a.source&&!a.usedAfter&&!person(w,a.source)){
   a.usedAfter=true;w.totals.posthumous++;
   const key=plan.join('-')+'-'+t.k;if(!w.survived.includes(key))w.survived.push(key);
   note(w,'legacy',label(a)+' применил способ после ухода '+a.source+' · '+toolName(t),a.id,h.i)
  }
  if(!copy){a.source='';a.usedAfter=false}
  a.method=plan;a.master=true;a.practised=true;a.lesson='практика';
 }
}
// A cargo is a physical set of numbered units, never a promise of future resources.
function manifest(w,a,j,status){
 const cargo=j.load||[];if(!cargo.length)return;
 push(w.trips,{day:w.day,by:a.id,from:j.origin,to:j.dest??j.origin,status,why:j.reason,
  items:cargo.map(x=>({n:x.n,k:x.k,owner:x.owner,source:x.i,by:x.by}))},36);
}
function road(w,i,k){return w.homes[i].closed<=w.day&&w.homes[k].closed<=w.day}
function openRoad(w,i,k){return road(w,i,k)&&(w.horizon.flags.expansion||(i>=4)===(k>=4))}
function dispatch(w,h,a,dst,k,n,kind,reason){
 const dest=w.homes[dst],reserve=kind==='aid'?members(w,h.i).length:Math.max(1,members(w,h.i).length*(h.rule===1?2:1));
 if(!openRoad(w,h.i,dst)||!dest.active||h.bin[k].length-n<reserve||dest.bin[k].length+n>dest.limit)return false;
 if(w.people.some(b=>b.work?.dest===dst&&b.work.k===k))return false;
 act(w,a,kind,dest,kind==='aid'?'Несёт помощь':'Везёт запас',reason,{dest:dst,k,load:h.bin[k].splice(0,n)});
 G.dispatching(w,a.work);H.cart(w,h,a);manifest(w,a,a.work,'отправлен');w.totals.dispatch++;return true;
}
function dispatchFamily(w,h,a,dest){
 if(!openRoad(w,h.i,dest.i)||dest.active||dest.building||h.bin.some((xs,k)=>xs.length<(k===2?2:4)))return false;
 dest.building=a.id;
 const load=[...h.bin[0].splice(0,3),...h.bin[1].splice(0,3),...h.bin[2].splice(0,2)];
 act(w,a,'settle',dest,'Перевозит имущество','Разведка нашла свободное место у воды',{dest:dest.i,load});
 manifest(w,a,a.work,'основание');w.totals.dispatch++;return true;
}
function communicate(w,a,h){
 if(a.terms.every((x,i)=>x===h.lex[i]))return;
 a.misheard++;w.totals.misunderstood++;
 if(a.resolve===4&&a.misheard<=2){w.totals.dissent++;note(w,'culture',label(a)+' сохранил своё слово «'+a.terms[1]+'».',a.id,h.i);return}
 if(a.misheard>=2){const k=a.terms.findIndex((x,j)=>x!==h.lex[j]);a.terms=h.lex.slice();a.custom=h.rule;w.totals.learned++;note(w,'culture',label(a)+' усвоил «'+a.terms[k]+'» · '+goods[k],a.id,h.i)}
}
function moveHome(w,a,h){
 const old=w.homes[a.home];if(old.chief===a.id){old.chief='';old.votes=0}
 a.home=h.i;a.lastMove=w.day;a.misheard=0;a.idea=null;for(const x of a.bag)x.owner=h.i;
 w.totals.moves++;communicate(w,a,h);if(w.contact1200)contact.relocate(w,a,h)
}
function examine(w,h,a){
 const options=w.homes.filter(b=>b.i!==h.i&&!b.active&&!b.building&&openRoad(w,h.i,b.i));
 return options.sort((b,c)=>prospect(w,c,h)-prospect(w,b,h))[0];
}
function prospect(w,b,h){return Math.min(...b.wild.slice(0,2))*2+Math.max(...b.wild.slice(0,2))-range(b,h)/8-(b.i===3?6:0)}
const study=()=>root.EgoForaging||(typeof require==='function'&&require('./ego-foraging.js'));
const discover=()=>root.EgoDiscovery||(typeof require==='function'&&require('./ego-discovery.js'));
const purpose=()=>root.EgoPurpose||(typeof require==='function'&&require('./ego-purpose.js'));
function arrival(w,a){
 const j=a.work,h=w.homes[j.origin],d=w.homes[j.dest],k=j.k,s=w.totals;
 if(j.kind==='way'){discover().arrive(w,a,finish,remember);return}
 if(j.kind==='prototype'){purpose().arrive(w,h,a,j,finish,note,remember);return}
 if(j.kind==='inquiry1200'){contact.arrive(w,a);return}
 if(j.kind==='city600'){D.arrive(w,h,a,j);return}
 if(j.kind==='assemble500'){F.assemble(w,h,a,j);return}
 if(j.kind==='egoTest'){E.arrive(w,h,a,j);return}
 if(G.types.includes(j.kind)){G.complete(w,h,a,j);return}
 if(H.types.includes(j.kind)){H.complete(w,h,a,j);return}
 if(T.types.includes(j.kind)){T.arrive(w,h,a,j);return}
 if(j.kind==='community'){C.complete(w,h,a,j);return}
 if(j.returning){
  if(j.evaluation){
   const t=h.tools.find(t=>t.n===j.tool&&t.held===a.id);
   if(!t)throw Error('Нарушена передача инструмента');
   const gain=C.delivery(w,h,a,t,j);
   if(gain!==null)method(w,h,t,a,gain,j);
   t.used++;t.hp=Math.max(0,t.hp-1);
   if(t.proved&&!person(w,t.author))s.reused++;
   if(t.used===6&&t.hp>0){const maker=person(w,t.author);if(maker){maker.trust++;remember(maker,2)}}
   if(gain<0)j.msg+=' · много времени в пути. Нужна другая сборка.';
   t.held=''
  }
  if(j.load?.length){
   for(const x of j.load){
    x.owner=h.i;
    if(x.special==='rope'&&!(w.ego?.on&&w.tech&&h.bin[2].some(u=>u.special))&&H.keepRope(w,h,a,x))j.msg='Отложил верёвку №'+x.n+' для переправы';
    else h.bin[x.k].push(x)
   }
   school?.delivered(w,a,j);
   if(!j.cancelled)craft900.fire(w,h,1,a);
   if(j.cancelled)manifest(w,a,j,'возврат');
   else if(j.load[0].ref?.startsWith('haul-'))manifest(w,a,j,'доставлен');
  }
  if(j.fieldtrip)study().settle(w,a,j);
  const msg=j.msg||'Вернулся домой';
  finish(w,a,msg);return
 }
 if(j.kind==='gather'){
  const t=h.tools.find(t=>t.held===a.id);
  const available=j.remote?h.remoteStock:h.wild[k],distance=range(j.to,h);
  const room=Math.max(0,h.limit-h.bin[k].length-w.people.reduce((s,b)=>s+(b!==a&&b.home===h.i&&b.work?.kind==='gather'&&b.work.k===k?(b.work.load?.length||0):0),0));
  const power=t?yieldFor(t.parts,k,distance):3+(school?.boost(w,a,k,Math.min(available,room))||0);
  const limit=Math.min(available,room),got=Math.min(limit,j.fieldtrip?study().load(power,j.fieldtrip):power);
  j.limit=limit;j.actual=got;j.load=[];
  if(j.remote)h.remoteStock-=got;else h.wild[k]-=got;
  for(let n=0;n<got;n++)j.load.push(unit(w,k,h.i,a.id,k===2?choose(w,matter.length):0));
  if(k<2){
   a.limits[k]=got===power&&limit>power?Math.min(5,a.limits[k]+1):0;
   if(!got)a.failure[k]++;else a.failure[k]=0
  }
  if(t){
   if(got){j.evaluation=true;j.delay=C.delay(t,distance);j.power=power}
   else t.held='';
  }
  s.harvest+=got;h.harvest+=got;
  if(got){
   remember(a,k);a.trust+=.1;h.used[k]++;
   if(h.used[k]===4){
    const word=h.lex[k]+['на','ри','су','ко'][(a.resolve+h.i+k)%4];h.lex[k]=word;
    for(const b of members(w,h.i))if(range(b,a)<64||b===a)b.terms[k]=word;
    note(w,'culture',h.name+' · '+label(a)+' закрепил «'+word+'» · '+goods[k],a.id,h.i)
   }
  }
  j.msg=got?'Доставлено · '+goods[k]+' +'+got:room?'Источник пуст. Меняю путь.':'Склад полон. Ищу получателя.';
  a.job=got?'Возвращается · +'+got:'Возвращается без груза';
  back(w,a,j,h);if(j.delay)j.end+=j.delay;
  if(j.fieldtrip)study().depart(w,a,j);
  return
 }
 if(j.kind==='gift'){
  const n=w.loose.findIndex(x=>x.item.n===j.n&&x.claim===a.id);
  if(n>=0){const x=w.loose.splice(n,1)[0];j.load=[x.item];j.msg='Нашёл предмет · '+x.name}
  back(w,a,j,h);return;
 }
 if(j.kind==='scout'){
  const viable=!d.active&&road(w,h.i,j.dest)&&prospect(w,d,h)>0;
  if(viable){a.idea={dst:d.i,day:w.day};j.msg='Есть место · '+d.name}
  else{a.idea=null;j.msg='Риск слишком велик';s.failedTrips++}
  s.scouts++;remember(a,3);note(w,'travel',label(a)+' · '+j.msg,a.id,h.i);
  back(w,a,j,h);return
 }
 if(['settle','move','aid','trade'].includes(j.kind)){
  const found=j.kind==='settle';
  const failed=!road(w,h.i,d.i)||(found?d.active||d.building!==a.id||members(w,h.i).length<3:!d.active)||
    (j.kind==='move'&&members(w,h.i).length<3)||(!found&&j.load&&j.load.some(u=>d.bin[u.k].length+j.load.filter(x=>x.k===u.k).length>d.limit));
  if(failed){
   G.lost(w,j);H.breach(w,j,a);H.unload(w,h,a,j,false);
   if(found){d.building='';a.idea=null}
   j.msg='Путь закрыт или нет места. Возврат.';s.failedTrips++;j.cancelled=true;
   a.job='Возвращает имущество';back(w,a,j,h);return;
  }
  if(found){
   d.active=true;d.building='';d.born=w.day;d.lastBirth=w.day;d.migrant=a.id;d.ruin=false;s.settled++;
   note(w,'found',label(a)+' основал поселение '+d.name+' · доставлены еда, вода и материалы.',a.id,d.i);
  }
  G.delivered(w,h,d,a,j);H.arrival(w,h,d,a,j);H.unload(w,h,a,j,true);
  if(j.load){
   C.exchange(w,h,d,a,j);
   for(const x of j.load){x.owner=d.i;d.bin[x.k].push(x)}
   manifest(w,a,j,'доставлен');s.delivered++;h.gave+=j.load.length;d.received+=j.load.length;
   if(j.kind==='aid'){s.relief+=j.load.length;d.helped=w.day;s.rescues++;note(w,'aid',h.name+' → '+d.name+' · '+goods[k]+' +'+j.load.length,a.id,d.i)}
   j.load=[];
  }
  a.trust++;remember(a,3);
  if(found||j.kind==='move'){
   moveHome(w,a,d);finish(w,a,'Новый дом · '+d.name)
  }else{j.msg='Запас доставлен в '+d.name;a.job='Идёт домой';back(w,a,j,h)}
  return
 }
 if(j.kind==='build'){
  const p=h.projects[0];if(p?.assigned===a.id)p.assigned='';
  const ok=p&&!p.paused&&build(w,h,p,a);
  if(p?.paused){finish(w,a,'Отложил сборку до пополнения запаса');return}
  if(ok)H.earn(w,a,4);
  finish(w,a,ok?'Собрано узлов · '+p.parts.length+' / 3':'Сырьё уже занято');return;
 }
 if(j.kind==='repair'){
  const t=h.tools.find(t=>t.n===j.n);if(t)t.held='';
  if(t&&h.bin[2].length){
   h.bin[2].shift();w.spent++;t.hp=physical(t.parts).life;t.repairs++;s.repaired++;s.material++;remember(a,2);a.trust++;
   H.earn(w,a,4);finish(w,a,'Починил №'+t.n+' · потрачена 1 деталь')
  }else finish(w,a,'Ремонт отложен');
  return
 }
 if(j.kind==='study'){
  const b=person(w,j.teacher);
  if(b&&b.home===a.home&&b.master&&range(a,b)<16&&b.method){
   a.method=b.method.slice();a.source=b.id;a.lesson='рассказ';a.practised=false;a.master=false;a.usedAfter=false;
   s.taught++;H.earn(w,b,8);G.together(w,h,a,b,'урок ремесла');remember(b,4);note(w,'lesson',label(b)+' → '+label(a)+' · показал способ, нужна практика.',a.id,h.i);
   finish(w,a,'Запомнил показ. Проверю в деле.')
  }else finish(w,a,'Учитель уже ушёл');
  return
 }
 if(j.kind==='read'){
  const r=j.record||h.records[0];if(r){a.method=r.plan.slice();a.source=r.by;a.lesson='запись';a.master=false;a.practised=false;s.read++}
  finish(w,a,'Прочитал запись. Навык ещё не освоен.');return;
 }
 if(j.kind==='inspect'){a.limits[k]++;finish(w,a,'Осмотрел источник · доступно '+h.wild[k]);return}
 if(j.kind==='rest')a.energy=Math.min(100,a.energy+48);
 finish(w,a,j.msg||'Отдохнул')
}
function travel(w,a){
 const j=a.work;if(!j)return;
 if(w.ego?.discovery&&w.tick===j.begin+1&&discover().begin(w,a,j,finish))return;
 if(j.kind!=='rest')w.totals.duty++;
 const n=clamp((w.tick-j.begin)/(j.end-j.begin),0,1);
 a.x=j.from.x+(j.to.x-j.from.x)*n;a.y=j.from.y+(j.to.y-j.from.y)*n;
 if(n>=1){
  const len=range(j.from,j.to);let cost=Math.round(len*(1+(j.load?.length||0)*.09));
  if(w.ego?.discovery)cost=discover().complete(w,a,j,cost);
  if(j.fieldtrip)cost=study().leg(w,a,j,cost);
  w.totals.travel+=Math.round(len);w.totals.effort+=cost;
  a.energy=Math.max(0,a.energy-cost/23);
  arrival(w,a);
 }
}
function market(w,h,a,urgent){
 if(w.isolated||!h.chief||!road(w,h.i,h.i))return false;
 const ns=members(w,h.i).length;
 const homes=w.homes.filter(b=>b.active&&b!==h&&openRoad(w,h.i,b.i));
 const relation=w.commons.towns[h.i].relations;
 for(const b of homes.sort((u,v)=>v.scarce-u.scarce||relation[v.i]-relation[u.i])){
  const n=members(w,b.i).length;if(!n)continue;
  for(const k of [b.request,0,1,2]){
   if(k<0)continue;
   const low=b.bin[k].length,spare=h.bin[k].length-ns*(h.rule===1?2:1);
   if(k<2&&w.artels.flags.requests&&G.request(w,h,a,ns,b,n,k,dispatch))return true;
   if(k<2&&!w.artels.flags.requests&&low<n&&w.aid&&spare>=2&&a.resolve+2>=h.rule&&dispatch(w,h,a,b.i,k,Math.min(4,spare),'aid',b.name+' просит «'+b.lex[k]+'» · осталось '+low))return true;
   if(!w.artels.flags.requests&&!urgent&&H.alliance(w,h,a,ns,b,n,k,dispatch))return true;
   if(urgent||low<(k===2?0:n)||spare<3||low>=(k===2?2:2*n)||h.bin[k].length<=low+3)continue;
   if(dispatch(w,h,a,b.i,k,Math.min(3,spare-1),'trade',h.name+' · избыток, у соседей '+goods[k]+' заканчивается'))return true;
  }
 }
 return false
}
function gather(w,h,a,k,why,remote=false){
 const spot=remote?h.remote:h.spots[k];let tool=k<2&&product(w,h,k);
 if(tool&&tool.proved&&yieldFor(tool.parts,k,range(spot,h))<=3)tool=null;
 if(tool)tool.held=a.id;
 act(w,a,'gather',spot,remote?'Меняет маршрут':['Собирает еду','Идёт за водой','Ищет материал'][k],why,{k,remote,tool:tool?.n||0});
}
// Let the learner choose BOTH the destination and carrying method.
function independent(w,h,a,n,stocks,act){
 const brain=study();
 if(!w.agency||!w.ego?.learn||!w.ego.on)return false;
 // Do not suppress the old remote-supply and relief paths when the scarce resource has run out.
 if(stocks.some((v,i)=>i<2&&v<n&&!h.wild[i]))return false;
 const gear=h.spots.map((spot,k)=>{
  const t=k<2?product(w,h,k):null;
  return {t,power:t?yieldFor(t.parts,k,range(spot,h)):3}
 });
 const p=brain.decide(w,a,h,stocks,n,gear,(plan)=>{
  // Frozen neighbours, real movement, inventory, physical losses, identical tool.
  // Deliberately no advance of tomorrow's weather or autonomous plans in the copy.
  const basis={...w,agency:{climate:w.agency.climate},
   people:w.people.map(({practice,...person})=>person)};
  const twin=JSON.parse(JSON.stringify(basis)),actor=person(twin,a.id),target=twin.homes[h.i];
  const box=brain.simulate(twin);
  send(twin,actor,target,{...plan});
  for(let i=0;actor.work&&i<490;i++){twin.tick++;travel(twin,actor)}
  if(!actor.work&&!box.y)return null; // A staffed lookout can cancel an empty trip.
  if(actor.work||!box.y)throw Error('Проба пути не завершилась');
  return box
 });
 if(!p)return false;
 send(w,a,h,p);
 function send(world,agent,base,proposal){
  const k=proposal.i;
  const tool=base.tools.find(t=>t.n===proposal.tool);if(tool)tool.held=agent.id;
  act(world,agent,'gather',base.spots[k],['Идёт за едой','Идёт за водой','Идёт за сырьём'][k],
   'Нужнее всего '+goods[proposal.goal]+' · в запасе '+proposal.stock,{k,remote:false,tool:proposal.tool,fieldtrip:proposal});
 }
 return true
}
function plan(w,a){
 const s=w.totals,h=w.homes[a.home],peers=members(w,a.home),n=peers.length;
 // A private ration is spent before asking for aid. Ownership is kept during a move.
 if(a.bag.length&&a.bag.some(x=>h.bin[x.k].length<n)){
  const i=a.bag.findIndex(x=>h.bin[x.k].length<n),u=a.bag.splice(i,1)[0];h.bin[u.k].push(u);
  act(w,a,'share',h,'Делится запасом','Дома не хватает ресурсов',{msg:'Отдал личный запас №'+u.n});return
 }
 const adult=peers.filter(x=>x.age>=4),supply=statistic(w,h);
 const incoming=[0,0,0];
 for(const b of peers){
  const j=b.work;
  if(j?.kind==='gather'||j?.kind==='field')incoming[j.k]+=j.returning?j.load.length:j.explore?1:3;
 }
 const z=w.commons.towns[h.i];
 const available=supply.map((q,i)=>q+incoming[i]+(i<2?z.meals.length:0)),raw=h.bin[2].length;
 const urgent=Math.min(available[0],available[1])<n;
 const value=k=>available[k]-(a.custom===k?1:0)-(h.deficit[k]?1:0)-Math.min(z.outlook[k],Math.max(0,h.limit-1-available[k]));
 let k=value(0)===value(1)?(a.skill[0]>a.skill[1]?0:1):Number(value(1)<value(0));
 if(urgent)k=Number(available[1]<available[0]);
 else k=E.Route.coordinate(w,peers,h,available,value,k);
 const p=h.projects[0],problem=diagnose(a,h,k);
 if(a.terms[k]!==h.lex[k]&&a.age>=3){
  communicate(w,a,h);if(a.terms[k]!==h.lex[k]){act(w,a,'listen',h,'Уточняет сигнал','Незнакомое слово «'+h.lex[k]+'»',{msg:'Проверил местное значение'});return}
 }
 if(a.age<3){act(w,a,'rest',h,'Наблюдает','Ещё мал для самостоятельного выхода');return}
 if(urgent&&p&&!p.paused){p.paused=true;s.paused++;note(w,'work',h.name+' · отложили опыт, семья без запасов.',a.id,h.i)}
 if(!urgent&&p?.paused&&Math.min(...supply.slice(0,2))>=n){p.paused=false;s.resumed++;note(w,'work',h.name+' · есть резерв, опыт продолжается.',a.id,h.i)}
 if(w.contact1200?.host===a.id&&contact.plan(w,a,h,urgent))return;
 if(!urgent&&a.energy<20){act(w,a,'rest',h,'Отдыхает','Путь отнял много сил');return}
 const near=w.loose.filter(x=>!x.claim&&(!urgent||x.item.k===k)&&h.bin[x.item.k].length<h.limit&&range(a,x)<(urgent?96:67)).sort((l,r)=>range(a,l)-range(a,r))[0];
 if(near&&(!urgent||range(a,near)<range(a,h.spots[k])||!h.wild[k])){
  near.claim=a.id;act(w,a,'gift',near,'Подбирает · '+near.name,'Предмет рядом и пригодится семье',{n:near.item.n});return
 }
 if(w.agency&&a.energy>=12&&(urgent||Math.min(available[0],available[1])<=n+1||available[2]<2)){
  if(independent(w,h,a,n,available,act))return;
 }
 if(C.service(w,h,a,n,peers,urgent))return;
 if(!urgent&&!w.isolated&&a.age>=9&&a.health>=4&&a.energy>=35&&n>=4&&a.id!==h.chief&&w.day-a.lastMove>4){
  if(a.idea){
   const b=w.homes[a.idea.dst];
   if(b.active||w.day-a.idea.day>8||!openRoad(w,h.i,b.i)){a.idea=null;s.failedTrips++}
   else if(dispatchFamily(w,h,a,b))return
  }
  const family=w.people.find(x=>x.home!==h.i&&(x.parent===a.id||a.parent===x.id)&&x.lastMove&&w.day-x.lastMove<16&&members(w,x.home).length<3);
  if(family&&openRoad(w,h.i,family.home)){
   const dest=w.homes[family.home],load=[];
   if(w.ego?.purpose&&w.ego.on&&w.ego.learn&&w.tech){
    // Count relatives already in transit. Carry at most one meal from a
    // genuine surplus if the receiving family may run short by tomorrow.
    const incoming=w.people.filter(v=>v.work?.kind==='move'&&v.work.dest===dest.i&&!v.work.returning);
    const count=members(w,dest.i).length+incoming.length+1;
    const meals=w.commons.towns[dest.i].meals.length;
    for(const k of [0,1]){
     const stock=dest.bin[k].length+incoming.reduce((n,v)=>n+(v.work.load?.filter(x=>x.k===k).length||0),0);
     if(stock<dest.limit&&stock+meals<2*count&&h.bin[k].length>n+1)load.push(h.bin[k].shift())
    }
   }
   act(w,a,'move',dest,'Догоняет семью','Родственник '+family.id+' живёт в другом доме'+(load.length?' · несу запас к ужину':''),{dest:family.home});
   if(load.length){a.work.load=load;manifest(w,a,a.work,'отправлен');s.dispatch++}
   return
  }
  const b=examine(w,h,a);
  if(b&&prospect(w,b,h)>0&&(n>=5||h.rule===2||h.failed>=2)&&raw>=2&&!peers.some(x=>x.idea||['scout','settle'].includes(x.work?.kind))){
   act(w,a,'scout',b,'Разведывает · '+b.name,'В доме '+n+' жителей. Сравню запасы и расстояние.',{dest:b.i});return
  }
 }
 if(!urgent&&w.ego?.purpose&&purpose().start(w,h,a,n,act))return;
 if(!urgent&&w.ego?.discovery&&discover().start(w,h,a,n,act))return;
 if(!urgent&&F.build(w,h,a,peers))return;
 if(!urgent&&D.attempt(w,h,a,n,peers))return;
 if(!urgent&&E.tryWork(w,h,a,n,peers))return;
 if(!urgent&&a.age>=6&&a.energy>=25&&market(w,h,a,Math.min(available[0],available[1])<2*n))return;
 if(!urgent&&G.work(w,h,a,n,peers))return;
 if(!urgent&&H.work(w,h,a,n,peers))return;
 if(!urgent&&T.lesson(w,h,a,n,peers,available))return;
 if(!urgent&&w.teach&&!a.method&&a.age>=4&&Math.min(available[0],available[1])>=n+1){
  const lost=h.records.find(r=>!person(w,r.by)&&!peers.some(p=>p.master&&p.method.join()===r.plan.join()));
  if(lost){act(w,a,'read',h,'Изучает запись','У способа не осталось местных мастеров',{record:lost});return}
  const b=peers.find(b=>b!==a&&b.master&&!b.work&&b.method&&b.energy>=25);
  if(b&&range(a,b)<92){
   act(w,a,'study',b,'Идёт к мастеру','У '+label(b)+' есть проверенный способ',{teacher:b.id});
   act(w,b,'show',b,'Показывает навык','Ученик '+label(a)+' попросил помощи',{msg:'Показал способ'});b.work.end=a.work.end+1;return
  }
  if(h.records.length&&!peers.some(x=>x.master)){act(w,a,'read',h,'Изучает запись','Живого мастера здесь нет');return}
 }
 const keep=Math.min(h.limit-1,n*(h.rule===1||h.failed>0?3:2)+2+z.outlook[k]);
 const needStock=urgent||available[k]<keep;
 const broken=h.tools.find(t=>!t.hp&&!t.held);
 if(!urgent&&broken&&(raw||!broken.proved||broken.repairs>=2)){
  if(!broken.proved||broken.repairs>=2){
   recycle(w,h,broken);act(w,a,'rest',h,'Разбирает инструмент','Износ или неудачная проба',{msg:'Вернул детали на склад'});return
  }
  broken.held=a.id;act(w,a,'repair',h.spots[2],'Чинит №'+broken.n,'Ремонт дешевле трёх новых узлов',{n:broken.n});return;
 }
 if(w.tech&&!urgent&&p&&!p.assigned&&raw&&!p.paused){
  const craftsmen=adult.filter(x=>!x.work&&!p.declined.includes(x.id));
  if(a.energy<31&&craftsmen.length>1){
   if(!p.declined.includes(a.id)){p.declined.push(a.id);s.refusals++}
  }else{
   const merit=b=>b.skill[2]*.3+b.trust+(b.method?4:0)+(b.id!==p.by?3:0);
   const maker=craftsmen.sort((l,r)=>merit(r)-merit(l))[0];
   if(!maker||maker===a){
    p.assigned=a.id;act(w,a,'build',h.spots[2],['Делает основу','Соединяет детали','Собирает инструмент'][p.parts.length],p.reason);return
   }
  }
 }
 if(w.agency&&a.energy>=18&&needStock&&independent(w,h,a,n,available,act))return;
 if(!urgent&&available[2]<3&&h.wild[2]){gather(w,h,a,2,'Нужны детали для ремонта и переезда');return}
 if(!urgent&&w.tech&&!p&&raw&&h.tools.length<3&&a.age>=5){
  const issue=[k,1-k].find(i=>a.limits[i]>=2&&!h.tools.some(t=>t.k===i));
  if(issue!==undefined&&offerProject(w,h,a,issue,'Повторно не унести всю '+(issue?'воду':'еду'))){
   act(w,a,'propose',h,'Предлагает решение','Два выхода подряд остался ресурс',{msg:'Заказ на инструмент принят'});return
  }
 }
 if(needStock&&problem!=='full'){
  if(T.leave(w,h,a,k,n,peers,'Мало ресурса рядом · '+goods[k],urgent))return;
  if(problem==='dry'||problem==='change'){
   h.request=k;
   if(h.remoteStock>0&&(!h.wild[k]||a.failure[k]>=2)){
    s.replan++;gather(w,h,a,k,problem==='dry'?'Местный источник пуст':'Предыдущий путь дважды не помог',true);return
   }
   if(!h.wild[k]&&h.wild[1-k]&&available[1-k]<keep){gather(w,h,a,1-k,'Прежний источник пуст. Пока соберу другой запас.');return}
   if(!h.wild[k]){act(w,a,'signal',h,'Просит «'+h.lex[k]+'»','Здесь иссякли оба источника',{msg:'Ждём ответа соседей'});return}
  }
  gather(w,h,a,k,(urgent?'Срочно · ':'')+goods[k]+' '+supply[k]+' на '+n+' жит.'+(product(w,h,k)?' · беру инструмент':''));return
 }
 if(available[2]<6&&h.wild[2]){gather(w,h,a,2,'Запас сырья на будущее');return}
 if(a.energy>75&&h.wild[k]&&problem==='inspect'&&a.limits[k]===0){act(w,a,'inspect',h.spots[k],'Осматривает место','Неясно, хватит ли запаса',{k});return}
 act(w,a,'rest',h,'Отдыхает',problem==='full'?'Склад заполнен, новая добыча пропадёт':'Семье пока хватает запасов')
}
function remove(w,a,cause){
 if(w.contact1200)contact.death(w,a);
 const h=w.homes[a.home],j=a.work,s=w.totals;
 // Never recreate cargo. Units on a dead courier become recoverable objects at the exact location.
 if(j?.load?.length)manifest(w,a,j,'на месте гибели');
 for(const x of [...a.bag,...(j?.load||[])]){
  if(w.loose.length<80)w.loose.push({x:a.x,y:a.y,item:x,name:goods[x.k],claim:''});
  else{s.lost++;w.spent++;note(w,'loss','Утрата №'+x.n+' · '+cause,a.id,h.i)}
 }
 for(const b of w.homes){
  if(b.chief===a.id){b.chief='';b.votes=0}
  if(b.building===a.id)b.building='';
  for(const t of b.tools)if(t.held===a.id)t.held='';
  for(const p of b.projects)if(p.assigned===a.id)p.assigned='';
 }
 for(const x of w.loose)if(x.claim===a.id)x.claim='';
 D.retire(w,a);E.discard(w,a);G.lost(w,j);G.remove(w,a);H.death(w,a);T.death(w,a);C.death(w,a,cause);w.people.splice(w.people.indexOf(a),1);s.deaths++;
 if(cause==='старость')s.old++;if(cause==='нехватка запасов')s.hunger++;
 const founder=['A','B','I1','I2'].includes(a.id);
 if(founder)s.firstGone++;
 if(a.master){
  s.lostMaster++;
  const same=m=>m?.join()===a.method.join();
  if(!w.people.some(x=>same(x.method))&&!w.homes.some(b=>b.records.some(e=>same(e.plan))))s.forgotten++;
 }
 push(w.graves,{id:a.id,parent:a.parent,gen:a.gen,day:w.day,home:h.i,cause,age:a.age},64);
 note(w,founder?'founder':'death',label(a)+' · '+cause+', возраст '+a.age+' дн. Осталось жителей · '+w.people.length,a.id,h.i);
 if(!w.people.length&&!w.ended){w.ended=true;w.arrival=false;note(w,'end','Мир опустел на '+w.day+'-й день. Последняя причина · '+cause)}
}
function council(w,h,roster){
 const pool=roster.filter(a=>a.age>=7);
 if(!pool.length){h.chief='';h.votes=0;return}
 const previous=h.chief,old=person(w,previous),bad=h.scarce>=2;
 if(bad&&old){old.trust=Math.max(-10,old.trust-5);h.failed++}
 const scores=new Map();
 for(const a of pool){
  const ranked=pool.map(b=>[b,clamp(b.trust,-10,12)+Math.min(6,b.skill[2]*.2+b.skill[3]*.2)+(a.parent===b.id?3:0)+(a.custom===b.custom?2:0)+(a.id===b.id?0:1)+G.trust(w,a.id,b.id)*.25]);
  const [b,v]=ranked.sort((x,y)=>y[1]-x[1])[0];if(v>=0)scores.set(b,(scores.get(b)||0)+1);
 }
 const winner=[...scores].sort((x,y)=>y[1]-x[1])[0],chief=winner?.[0];
 h.chief=chief?.id||'';h.votes=winner?.[1]||0;
 if(h.chief!==previous){
  if(previous)w.totals.removed++;
  note(w,'council',h.name+' · '+(bad?'из-за дефицита ':'')+(chief?'выбран '+label(chief):'нет доверия')+' · голосов '+h.votes,h.chief,h.i);
 }
 if(!chief)return;
 const proposal=bad?1:pool.length>=5&&examine(w,h,chief)?2:chief.custom;
 const yes=pool.filter(a=>a.custom===proposal||a.id===h.chief||a.resolve<=1||bad&&a.health<5).length;
 const accepted=yes>pool.length/2;
 h.proposal=rules[proposal]+' · '+yes+' из '+pool.length+(accepted?' за':' · отклонено');
 w.totals.votes++;
 if(accepted)h.rule=proposal;
 else{h.refusals++;w.totals.dissent++;chief.trust-=1}
 if(bad&&!accepted&&h.closed<=w.day){
  h.closed=w.day+2;w.totals.conflicts++;note(w,'council',h.name+' · спор о запасах. Торговлю закрыли на два дня.',chief.id,h.i)
 }
 if(w.day%8===0)for(const a of pool)a.trust=clamp(a.trust*.7,-10,12)
}
function crisis(w){
 // Climate and disruption follow the same calendar in paired runs, independent of decisions.
 if(!w.disasters||w.day<45)return;
 if((w.day-45)%96===0){
  const h=w.homes[w.isolated?0:(Math.floor((w.day-45)/96)+w.phase)%(w.homes.length===8?8:3)];w.block=h.i;w.storm=w.day+5+(w.phase+h.i*3+Math.floor(w.day/96)%3)%7;
  h.closed=w.day+3;h.crisis=w.day;w.totals.closed++;
  const chief=person(w,h.chief);
  if(chief&&members(w,h.i).some(x=>x.custom!==chief.custom)){
   chief.trust-=7;h.refusals++;w.totals.conflicts++;
   note(w,'council',h.name+' · разногласия о запасах подорвали доверие.',chief.id,h.i);
  }
  const master=members(w,h.i).filter(a=>a.master&&a.age>=38).sort((a,b)=>b.age-a.age)[0];
  push(w.crisisLog,{day:w.day,home:h.i,people:w.people.length,aid:w.totals.relief,victim:master?.id||'',result:''},10);
  note(w,'crisis','Засуха · '+h.name+' отрезан от соседей на 3 дня. Вода восстанавливается медленнее.','',h.i);
  if(master)remove(w,master,'потеря мастера при засухе');
 }
 if(w.storm&&w.day===w.storm+6){
  const e=w.crisisLog[0],h=w.homes[w.block];
  e.result=(h.active&&h.scarce===0?'Запасы восстановлены':h.active?'Дефицит остался':'Место пустует')+' · помощь в мире +'+(w.totals.relief-e.aid);
  note(w,'crisis',h.name+' · '+e.result,'',h.i);w.block=-1;
 }
}
function sunset(w){
 const s=w.totals;w.day++;const season=Math.floor((w.day-1)/20)%4;
 for(const a of w.people.slice()){
  a.age++;if(a.age>=a.life)remove(w,a,'старость')
 }
 if(!w.ended)crisis(w);T.observe(w);school?.daily(w);
 for(const h of w.homes){
  const i=h.i,storm=w.block===i&&w.day<w.storm;
  const dry=season===1||storm,frost=season===3;
  const food=h.wild[0]+(frost?(i===0?4:2):i===1?5:10);h.wild[0]=Math.min(32,food);
  const water=h.wild[1]+(storm?(w.phase+h.i)%3:dry?(i===1?4:2):i===0?6:11);h.wild[1]=Math.min(32,water);
  h.wild[2]=Math.min(20,h.wild[2]+(season===3?1:3));
  h.remoteStock=Math.min(8,h.remoteStock+(storm?0:1));
  if(!h.active)continue;
  const group=members(w,i);
  if(!group.length){
   h.active=false;h.ruin=true;h.chief='';h.votes=0;
   note(w,'extinct',h.name+' пустует. Запасы остались на месте.','',i);continue
  }
  craft900.fire(w,h,0,null);
  if(w.ego?.purpose)purpose().serve(w,h,group,unit,remember,note);
  H.reserve(w,h,group.length);C.observe(w,h,group.length);F.pulse(w,h,group.length);D.reserve(w,h,group.length,[food-32,water-32]);
  const turn=choose(w,group.length),queue=group.slice(turn).concat(group.slice(0,turn)).sort((a,b)=>a.health-b.health);
  for(const k of [0,1]){
   const short=h.bin[k].length+w.commons.towns[i].meals.length<queue.length;
   if(short)s[k?'shortagesWater':'shortagesFood']++;
   h.deficit[k]=short?h.deficit[k]+1:0
  }
  const low=h.deficit.some(Boolean);
  if(low){
   h.scarce++;s.shortages++;h.request=Number(h.deficit[1]>=h.deficit[0]);
   if(h.scarce===1)note(w,'need',h.name+' · '+goods[h.request]+' заканчивается. Сигнал «'+h.lex[h.request]+'».','',i);
  }else{
   if(h.scarce&&w.day-h.helped<=3&&h.helped){s.recovery++;note(w,'aid',h.name+' · снова хватает припасов после помощи.','',i)}
   h.scarce=0;h.request=-1;
  }
  for(const a of queue){
   if(a.misheard&&a.terms.some((x,i)=>x!==h.lex[i]))communicate(w,a,h);
   if(C.supper(w,h,a))continue;
   if(h.bin[0].length&&h.bin[1].length){
    G.ate(w,h,a,h.bin[0].shift().n,h.bin[1].shift().n);w.spent+=2;s.consumed+=2;s.fed++;
    a.health=Math.min(7,a.health+1);a.energy=Math.min(100,a.energy+7)
   }else{
    w.commons.stats.shortMeals++;a.health--;a.energy=Math.max(0,a.energy-7);
    if(a.health<=0)remove(w,a,'нехватка запасов')
   }
  }
  const live=members(w,i);
  if(!live.length){h.active=false;h.ruin=true;note(w,'extinct',h.name+' опустел после голода.','',i);continue}
  school?.dinner(w,h,live);
  if(w.day%4===0||!h.chief)council(w,h,live);
  C.decide(w,h,live);G.vote(w,h,live);
  if(h.projects.length&&w.day-h.projects[0].last>10){
   const p=h.projects.shift();h.bin[2].push(...p.parts);s.interrupted++;
   note(w,'work',h.name+' · проект остановлен, детали вернули.',p.by,i)
  }
  h.records=h.records.filter(x=>w.day-x.day<=54);
  const n=live.length;
  if(w.day-h.lastBirth>=5&&n<8&&w.people.length<(w.homes.length===8?56:28)&&Math.min(h.bin[0].length,h.bin[1].length)>=n+3){
   const parent=live.filter(a=>a.age>=10&&a.age<57&&a.health>=5&&w.day-a.lastBirth>=8)
    .sort((a,b)=>a.lastBirth-b.lastBirth||b.gen-a.gen)[0];
   if(parent){
    for(const k of [0,1])h.bin[k].splice(0,2);
    w.spent+=4;s.consumed+=4;
    const a=resident(w,'U'+(++w.serial),i,parent.id,parent.gen+1,0);a.custom=parent.custom;a.terms=parent.terms.slice();
    C.birth(w,a);T.birth(a);H.birth(a);a.lastBirth=parent.lastBirth=h.lastBirth=w.day;s.births++;
    note(w,'birth',label(parent)+' → '+label(a)+' · поколение '+a.gen,a.id,i)
   }
  }
 }
 if(w.arrival&&w.day>=3&&w.people.length&&!w.ended){
  w.arrival=false;const a=resident(w,'B',0);a.x=143;a.y=78;C.birth(w,a);T.birth(a);H.birth(a);s.arrivals++;
  note(w,'first','Б пришёл в Рощу · стартовое событие.',a.id,0)
 }
 G.end(w);H.end(w);C.record(w);
 if(w.ego?.purpose)purpose().decide(w,note);
 if(w.ego?.discovery)discover().daily(w,note);
 if(w.day%10===0||w.ended)push(w.history,{day:w.day,alive:w.people.length,depth:w.depth,
  homes:w.homes.filter(h=>h.active).length,methods:w.recipes.length,short:s.shortages,work:s.shifts,food:s.harvest},90)
}
function step(w,shadow=false){
 w.tick++;if(w.ended)return;
 if(w.contact1200)contact.tick(w);
 for(const a of w.people)travel(w,a);
 if(w.ferry)J.move(w,openRoad,note,shadow);
 if(w.tick%120===0){sunset(w);E.day(w,shadow);F.day(w,shadow);D.day(w,shadow)}
 if(w.tick%60===1&&!w.ended){
  const n=w.people.length,offset=choose(w,n);
  for(let i=0;i<n;i++){const a=w.people[(i+offset)%n];if(!a.work)plan(w,a)}
 }
}
function invariant(w){
 function check(condition,msg){if(!condition)throw Error(msg+' @'+w?.tick)}
 const ids=new Set(),tokens=new Set(),tools=new Set(),integer=n=>Number.isSafeInteger(n)&&n>=0;
 check((w?.v===80||w?.v===100||w?.v===120||w?.v===200||w?.v===300||w?.v===400||w?.v===401||w?.v===500||w?.v===600)&&integer(w.tick)&&integer(w.day)&&integer(w.seed)&&integer(w.issued)&&integer(w.spent)&&integer(w.serial),'world');
 check((w.homes.length===4||w.v>=200&&w.homes.length===8)&&w.people.length<=(w.homes.length===4?32:56)&&w.loose.length<=80&&w.events.length<=72&&w.history.length<=90&&w.trips.length<=36,'bounds');
 check(w.people.length===w.initial+w.totals.arrivals+w.totals.births-w.totals.deaths&&w.ended===!w.people.length,'roster');
 check(countKeys.every(k=>integer(w.totals[k])),'counters');
 const units=(items,k)=>{
  for(const t of items){
   check(integer(t.n)&&t.n>0&&t.n<=w.issued&&!tokens.has(t.n)&&[0,1,2].includes(t.k)&&(k===undefined||k===t.k)&&integer(t.mat)&&!!matter[t.mat]&&integer(t.owner)&&!!w.homes[t.owner],'unit '+t.n);
   tokens.add(t.n)
  }
 };
 for(const a of w.people){
  check(/^(A|B|[UCI]\d{1,7}|P[012])$/.test(a.id)&&!ids.has(a.id)&&integer(a.home)&&w.homes[a.home]?.active&&Number.isFinite(a.x)&&Number.isFinite(a.y)&&integer(a.age)&&a.health>0&&a.health<=7,'resident '+a.id);
  ids.add(a.id);units(a.bag);
  if(a.work){
   const j=a.work;
   check(j.origin===a.home&&integer(j.begin)&&integer(j.end)&&j.begin<=w.tick&&j.end>w.tick&&j.end-j.begin<500&&[j.to.x,j.to.y,j.from.x,j.from.y].every(Number.isFinite),'job '+a.id);
   if(j.dest!==undefined)check(integer(j.dest)&&!!w.homes[j.dest],'destination');
   units(j.load||[])
  }
 }
 for(const [i,h] of w.homes.entries()){
  check(h.i===i&&h.wild.length===3&&h.wild.every(integer)&&h.bin.length===3&&h.projects.length<=1&&h.tools.length<=3,'depot');
  h.bin.forEach((xs,k)=>units(xs,k));
  check(!h.chief||person(w,h.chief)?.home===i,'vote');
  for(const p of h.projects){units(p.parts,2);check(p.parts.length<3&&p.parts.length===p.authors.length,'assembly')}
  for(const t of h.tools){
   check(!tools.has(t.n)&&t.parts.length===3&&t.authors.length===3&&(!t.held||ids.has(t.held)),'tool');tools.add(t.n);units(t.parts,2)
  }
 }
 if(w.v>=100)C.validate(w,check,units);
 if(w.v>=120)T.validate(w,check);
 if(w.v>=200)H.validate(w,check,units);
 if(w.v>=300)G.validate(w,check,units);
 if(w.v>=400){E.validate(w,check,units);D.validate(w,check,units)}else check(w.ego===undefined,"future data");
 if(w.ego?.purpose!==undefined||w.people.some(a=>a.work?.kind==='prototype'))purpose().valid(w,check,units);
 if(w.ego?.discovery!==undefined||w.people.some(a=>a.work?.kind==='way'||a.work?.paving!==undefined))discover().valid(w,check,units);
 if(w.ferry!==undefined)J.validate(w,check,units);
 if(w.crafts900!==undefined)craft900.validate(w,check);
 if(w.school1000!==undefined)School.validate(w,check);
 if(w.contact1200!==undefined||w.people.some(a=>a.inquiry!==undefined||a.work?.kind==='inquiry1200')){
  check(!!contact,'contact module');contact.validate(w,check)
 }
 if(w.agency!==undefined||w.people.some(a=>a.practice!==undefined||a.work?.fieldtrip!==undefined))study().valid(w,check);
 units(w.loose.map(x=>x.item));
 check(tokens.size+w.spent===w.issued,'stock '+tokens.size+' + '+w.spent+' / '+w.issued);
 return true
}
// Explicit transition only. The original game remains recoverable in the previous slot.
// One active representation per object. Old tasks are released without spending a second unit.
function migrate(old,types=[]){
 if(!old.life||old.united)throw Error('Для перехода нужен прежний мир');
 const v=old.life,r=v.realms,d=r?.settlement,w=base((old.tick+1)*613+old.objects.length);
 w.migrated=true;w.originTick=old.tick;w.previousDays=d?.day||0;
 w.arrival=v.origin?.joined===null;
 const add=(k,i,c,age,gen,parent)=>{
  const a=resident(w,k,i,parent||'',gen,age);
  w.homes[i].active=true;
  const prev=r?.people[k],profile=v.population?.vocations?.profiles[k];
  if(c){a.x=clamp(c.x,6,354);a.y=clamp(c.y,6,274);a.health=clamp(Math.ceil((c.health??100)*.07),1,7)}
  if(prev){a.trust=prev.score;a.custom=prev.custom??i}
  if(profile){
   const xp=key=>Math.min(5000,Math.floor(profile.skills[key]?.experience||0));
   a.skill=[Math.max(xp('gardening'),xp('cooking')),xp('hauling'),Math.max(xp('crafting'),xp('building')),xp('research'),0];
  }
  role(a);return a
 };
 const elder=Math.min(49,12+Math.floor(old.tick/120));
 add('A',0,old,elder,1);
 if(!w.arrival)add('B',0,old.peer,Math.max(12,elder-3),1);
 for(const c of v.population.members)add(c.id,r?.people[c.id]?.home||0,c,Math.floor((old.tick-c.born)/120),c.generation+1,c.parent);
 const refs=new Set();
 function oldItem(x,dest){
  const id='D'+x.n;if(refs.has(id))throw Error('Повтор груза');refs.add(id);
  const u=unit(w,x.kind==='water'?1:0,x.origin===2?3:x.origin,x.by,0,id);u.owner=dest;return u;
 }
 const insert=(h,x)=>h.bin[x.k].push(x);
 if(r){
  for(const [j,b] of r.homes.entries()){
   const h=w.homes[j===2?3:j];
   for(const t of b.stock)insert(h,oldItem(t,h.i));
   h.rule=b.rule;h.chief=b.leader&&person(w,b.leader)?.home===h.i?b.leader:'';
   h.votes=h.chief?b.votes:0;if(j<2)h.wild[j]=b.patch??0;
  }
  for(const a of w.people){
   const x=r.people[a.id]?.property;if(x)a.bag.push(oldItem(x,a.home));
   const j=r.jobs[a.id];
   if(j?.cargo){
    const item=oldItem(j.cargo,a.home);act(w,a,'trade',w.homes[j.dst===2?3:j.dst],'Везёт запас','Продолжает поставку из долин',{dest:j.dst===2?3:j.dst,k:item.k,load:[item]});
    manifest(w,a,a.work,'перенесён');w.totals.dispatch++;
   }
  }
  if(r.port.envoys.length){
   add('P0',3,null,elder,1);
   for(const e of r.port.envoys){const a=add(e.id,e.at===2?3:0,null,18,2,e.parent);a.skill[3]=e.skill}
  }
 }
 if(d){
  const h=w.homes[2];h.wild=d.wild.slice();h.ruin=!d.people.length;
  for(const c of d.people){
   const a=add('I'+c.n,2,null,c.age,c.gen+1,c.parent?'I'+c.parent:d.parents[c.n-1]);
   a.health=Math.max(1,c.health);a.skill[0]=a.skill[1]=c.xp;a.custom=c.rule;role(a);
   a.life=66+c.n%13;
   a.legacy={design:c.design,tested:c.tested,tries:c.tries,pending:c.pending};
   if(c.design){
    const base=(c.design-1)%48;a.method=[base%4,Math.floor(base/4)%4,Math.floor(base/16)];
    a.source=c.teacher?'I'+c.teacher:'';a.lesson=c.used?'практика':'рассказ';a.master=a.practised=c.used;
   }
  }
  for(const [k,n] of d.stock.entries())for(let j=0;j<n;j++)insert(h,unit(w,k,2,'Исток',choose(w,4),'I'+k+'.'+j));
  w.legacy=d.proofs||[];
 }
 // Stage "bring" has already removed one ration from its source. In contrast,
 // production and logistics carry a UID which is still present in old.objects.
 for(const [id,j] of [...Object.entries(v.haul||{}),...Object.entries(v.population.community?.jobs||{})]){
  if(!(j?.phase==='bring'||j?.stage==='bring')||!['food','water','farm'].includes(j.kind))continue;
  const a=person(w,id);if(!a)throw Error('Нет перевозчика');
  const h=w.homes[a.home],k=j.kind==='food'?0:1,u=unit(w,k,h.i,id,0,'haul-'+id);
  if(a.work)a.bag.push(u);
  else{
   act(w,a,'gather',h,'Возвращается с запасом','Продолжает доставку с поляны',{k,returning:true,load:[u],msg:'Доставил запас с поляны'});
   manifest(w,a,a.work,'перенесён');
  }
 }
 // Renewing sources stay in the landscape, distinct from collected goods.
 const glade=w.homes[0];
 if(v.grove)glade.wild[0]=(v.grove.supply||0)+(r?.homes[0]?.patch||0);
 if(v.spring)glade.wild[1]=v.spring.supply||0;
 if(v.production?.stock)glade.wild[2]=Object.values(v.production.stock).reduce((n,x)=>n+x,0);
 w.structures=[];
 for(const site of old.town?.sites||[]){
  const h=w.homes[person(w,site.by)?.home||0],k=site.kind==='well'?1:0;
  for(let n=0;n<site.stock;n++)insert(h,unit(w,k,h.i,site.by,0,site.kind+'-'+n));
  w.structures.push({kind:site.kind,home:h.i,by:site.by,day:site.built,parts:[]})
 }
 for(const b of v.population.territories?.outposts||[]){
  // Old building inputs were consumed on completion. Store their provenance
  // in the structure rather than issuing those materials again.
  const h=w.homes[person(w,b.creator)?.home||0];
  h.limit+=b.capacity||0;
  w.structures.push({kind:'outpost',id:b.id,home:h.i,by:b.creator,day:b.built,parts:b.parts.slice(),extra:b.capacity||0})
 }
 for(const b of [v.stock,v.population.community?.stock])for(const k of [0,1]){
  for(const id of b?.[k?'water':'food']||[]){
   const i=person(w,id)?.home||0;insert(w.homes[i],unit(w,k,i,id));
  }
 }
 for(const x of v.population.exchange?.tokens||[]){
  const a=person(w,x.owner),i=a?.home||0,u=unit(w,x.kind==='water'?1:0,i,x.gatherer,0,x.id);
  if(a)a.bag.push(u);
  else if(w.loose.length+old.objects.length<80)w.loose.push({item:u,x:x.x,y:x.y,name:goods[u.k],claim:''});
  else insert(w.homes[i],u);
 }
 for(let n=0;n<(v.materials?.grain?.stock||0);n++)insert(w.homes[0],unit(w,0,0,'урожай'));
 for(const [index,o] of old.objects.entries()){
  const t=types[o.i]||[],k=t[2]==='water'?1:t[2]==='food'?0:2;
  const i=w.homes.filter(b=>b.active).sort((a,b)=>range(o,a)-range(o,b))[0].i;
  const materialType=/ткан|нит|волок|шерст/i.test(t[0])?5:/дерев|ветк|доск|полен/i.test(t[0])?3:/глин|камень|керамик/i.test(t[0])?4:/трост|солом/i.test(t[0])?2:/кора/i.test(t[0])?1:/лоз|верёв/i.test(t[0])?0:o.i%matter.length;
  const item=unit(w,k,i,'поляна',materialType,'O'+(o.uid??'x'+index));
  item.type=o.i;item.originalName=t[0]||'Предмет '+o.i;item.provenance=o.provenanceId||'';
  w.loose.push({item,x:clamp(o.x,6,354),y:clamp(o.y,6,274),name:t[0]||'Предмет '+o.i,claim:''});
 }
 w.initial=w.people.length;w.totals.imported=w.issued;
 note(w,'first','Переход · '+w.initial+' жителей и '+w.issued+' единиц имущества. Началась общая история.');
 E.upgrade(G.upgrade(H.upgrade(T.upgrade(C.upgrade(w)))));invariant(w);return w
}
function answer(w,id,question){
 const a=person(w,id);if(!a)return 'Житель покинул мир. Его следы остались в истории.';
 const h=w.homes[a.home],q=String(question).toLowerCase();
 const z=w.commons.towns[h.i],family=w.commons.kin;
 if(K&&w.v===600&&/кто (здесь|там|остав|дар|полож)|наблюдат|создател|кто я|подар|смотрят|слышишь|за небом|твой знак/.test(q)){
  const c=w.contact1200;
  return (c?.host===a.id&&c.sign?.lit?'Я сменил место и оставил знак. ':'')+K.thought(a)
 }
 const thought=E.answer(w,a,q);if(thought)return thought;
 const teamwork=G.answer(w,a,q);if(teamwork)return teamwork;
 const horizonAnswer=H.answer(w,a,q);if(horizonAnswer)return horizonAnswer;
 if(/троп|путь|маршрут|проводник|ученик|знак/.test(q)){
  const paths=a.paths.filter(x=>w.trails.spots[x.i].at===a.home);
  return (paths.length?paths.map(x=>w.trails.spots[x.i].name+' · '+(x.source?(x.how==='guide'?'показал ':'знак оставил ')+x.source:'нашёл сам')+' · '+(x.runs?'походов с грузом '+x.runs:'ещё не проверял')).join('. '):'Пока не знаю здешних троп')+'. Объяснил дорогу жителям · '+a.teaches+'.'
 }
 if(/постро|строи|строй/.test(q))return z.lot?'Строим · '+C.titles[z.lot.i]+'. '+z.vote.why+'. Уже готово частей · '+z.lot.bits.length:'У нас есть '+(z.sites.map((b,i)=>b&&C.titles[i]).filter(Boolean).join(', ')||'место для будущей стройки')+'.';
 if(/огород|урож|гряд/.test(q))return z.crop?'Посеял '+z.crop.by+'. Созреет к дню '+z.crop.ripe+'.':'Собрано в огороде · '+z.pick+'.';
 if(/засух|резерв|водосбор/.test(q))return 'Сейчас в резерве '+z.water.length+' воды. Уже использовали '+z.draw+'.';
 if(/предк|родосл/.test(q))return 'Моя линия · '+ancestors(w,a.id).map(f=>f.id).join(' ← ')+'.';
 if(/семь|родит|дети|дом/.test(q))return 'Мой дом — '+h.name+'. '+(a.parent?'Мой родитель — '+a.parent+'. ':'Я здесь с самого начала. ')+'Дети рядом · '+(w.people.filter(b=>b.parent===id&&b.home===a.home).map(label).join(', ')||'пока никого');
 if(/учил|уме|мастер|знаеш/.test(q))return !a.method?'Пока ищу свой способ.':(a.master?'Проверил на практике':'Ещё нужно попробовать')+' · '+a.method.map(m=>names[m]).join(' + ')+(a.source?' · от '+a.source:'');
 if(/совет|лидер|правил/.test(q))return (h.chief?'Сейчас ведёт '+h.chief:'Пока не договорились')+'. Наш выбор — '+rules[h.rule].toLowerCase()+'.';
 if(/вод|еда|запас/.test(q))return 'У нас '+h.bin[0].length+' еды и '+h.bin[1].length+' воды на '+members(w,h.i).length+' жителей.';
 return a.job+'. '+a.why+'. '+(a.result||'Результат ещё неизвестен.')
}

// Reject incompatible data before any change to the two storage slots.
function validateImport(w){
 invariant(w);
 const need=ok=>{if(!ok)throw Error('Неполное сохранение')};
 const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
 const fields=(x,keys)=>keys.split(' ').every(k=>Array.isArray(x[k]));
 const trio=x=>Array.isArray(x)&&x.length===3,plan=x=>trio(x)&&x.every(i=>Number.isInteger(i)&&!!matter[i]);
 need(fields(w,'events landmarks history trips proof recipes survived crisisLog graves legacy')&&Number.isSafeInteger(w.tick+11000));
 need(['tech','teach','aid','isolated','disasters','ended','arrival'].every(k=>typeof w[k]==='boolean'));
 for(const a of w.people){
  need(trio(a.terms)&&a.skill.length===5&&a.skill.every(Number.isFinite)&&a.failure.length===2&&a.limits.length===2&&a.memory.length<=5);
  need(Array.isArray(a.memory)&&a.memory.every(e=>e&&typeof e.verb==='string')&&(!a.method||plan(a.method))&&Number.isFinite(a.life)&&Number.isFinite(a.energy));
  need(!a.idea||!!w.homes[a.idea.dst]);
  const j=a.work;
  if(j){
   need([...(w.v===600?['city600','inquiry1200','prototype','way']:[]),...(w.v>=500?['assemble500']:[]),...(w.v>=400?['egoTest']:[]),...(w.v>=300?G.types:[]),...(w.v>=200?H.types:[]),...(w.v>=120?T.types:[]),'community','scout','share','rest','move','settle','trade','aid','gather','gift','study','build','show','read','propose','repair','inspect','listen','signal'].includes(j.kind));
   if(['scout','settle','aid','trade','move'].includes(j.kind))need(!!w.homes[j.dest]);
   if(j.kind==='gather')need([0,1,2].includes(j.k)&&(!j.returning||Array.isArray(j.load)));
   need(!j.record||plan(j.record.plan))
  }
 }
 for(const h of w.homes){
  need(point(h)&&point(h.remote)&&trio(h.spots)&&h.spots.every(point)&&trio(h.lex)&&trio(h.used)&&trio(h.bin)&&h.deficit.length===2);
  need(fields(h,'records tools projects')&&h.records.every(x=>plan(x.plan))&&h.projects.every(x=>Array.isArray(x.declined)));
  need(h.tools.every(t=>t.authors.length===3&&Number.isSafeInteger(t.hp)&&t.hp>=0));
 }
 need(!w.structures||Array.isArray(w.structures)&&w.structures.every(b=>w.homes[b.home]&&Array.isArray(b.parts)));
 need(w.loose.every(g=>point(g))&&w.proof.every(e=>plan(e.plan)&&w.homes[e.home]&&trio(e.steps)));
 need(w.trips.every(e=>w.homes[e.to]&&w.homes[e.from]&&e.items.every(u=>w.homes[u.source]&&w.homes[u.owner])));
 need(w.crisisLog.every(e=>!!w.homes[e.home])&&[...w.events,...w.graves,...w.landmarks].every(e=>e&&typeof e==='object'));
 return true
}

const K=root.GenesisContact||(typeof require==='function'&&require('./ego-contact.js'));
const contact=K?.engine({act,finish,note,label,gather});
const School=root.School1000||(typeof require==='function'&&require('./ego-school.js'));
const school=School?.engine({note,remember,label});
const craft900=(root.Crafts900||(typeof require==='function'&&require('./ego-crafts.js'))).engine({unit,note,remember,label,physical});
const C=(root.GenesisCommons||(typeof require==='function'&&require('./commons.js')))({artels:()=>G,useGift:(...args)=>H.useGift(...args),unit,note,act,finish,remember,push,person,physical,range,clamp,label,goods,members,names});
const T=(root.GenesisTrails||(typeof require==='function'&&require('./trails.js')))({unit,act,back,finish,push,person,remember,range,note,label,goods});
const H=(root.GenesisHorizons||(typeof require==='function'&&require('./horizons.js')))({artels:()=>G,unit,act,back,finish,push,person,remember,range,note,label,goods,members,names,home,commons:C,trails:T,physical});
const G=(root.GenesisArtels||(typeof require==='function'&&require('./artels.js')))({act,back,finish,unit,note,push,person,members,range,physical,names,goods,label,H});
const F=(root.GenesisForge||(typeof require==='function'&&require('./ego-forge.js')))({city:()=>D,act,finish,note,remember,unit,step,validateImport,push});
const J=root.GenesisFerry||(typeof require==='function'&&require('./ego-ferry.js'));
const D=(root.GenesisCity||(typeof require==='function'&&require('./ego-city.js')))({unit,act,back,finish,note,push,person,remember,step,openRoad,F,validateImport,names});
const E=(root.GenesisEgo||(typeof require==='function'&&require('./ego.js')))({act,back,finish,unit,note,push,person,range,physical,names,goods,H,step,validateImport,F});
function upgrade(w){
 validateImport(w);if(w.v===600)return w;
 if(w.v===80)C.upgrade(w);
 if(w.v===100)T.upgrade(w);
 if(w.v===120)H.upgrade(w);
 if(w.v<400)G.upgrade(w);E.upgrade(w);D.enter(w);validateImport(w);return w;
}
function ancestors(w,id){
 const line=[],seen=new Set();
 for(let f=C.kin(w,id);f&&!seen.has(f.id);f=C.kin(w,f.parent)){line.push(f);seen.add(f.id)}
 return line
}
function compare(w,field='works',days=40){
 if(![...G.options,...H.options,'works','aid','adapt','teach','prepare','routes','mentors','marks','reports'].includes(field)||!Number.isInteger(days)||days<1||days>80)throw Error('Вариант опыта');
 const raw=JSON.stringify(w);
 const branches=[true,false].map(flag=>{
  const b=JSON.parse(raw);
  if(G.options.includes(field))b.artels.flags[field]=flag;else if(H.options.includes(field))b.horizon.flags[field]=flag;else if(['teach','aid'].includes(field))b[field]=flag;else if(['routes','mentors','marks','reports'].includes(field))b.trails[field==='routes'?'enabled':field]=flag;else b.commons[field]=flag;
  for(let i=0;i<days*120;i++)step(b);
  validateImport(b);const stats=b.commons.stats,prior=w.commons.stats;
  const routes=b.trails.stats,before=w.trails.stats;
  const now=b.horizon.stats,prev=w.horizon.stats;
  const delta=k=>b.artels.stats[k]-w.artels.stats[k];
  return {grown:delta('collected'),built:delta('assemblies'),wet:delta('used'),heritage:delta('after'),pairs:delta('friendships'),joint:delta('assists'),rework:delta('tested'),effective:delta('eaten'),lost:delta('unsettled'),proof:delta('proven'),
    settled:b.homes.filter(h=>h.active).length,formed:now.awards-prev.awards,used:now.practice-prev.practice,
   devices:now.invented-prev.invented,reserve:now.released-prev.released,cart:now.times-prev.times,pact:now.supplies-prev.supplies,
   empty:routes.dry-before.dry,searches:routes.searches-before.searches,warned:routes.deferred-before.deferred,rations:stats.lives-prior.lives,carried:routes.water+routes.food-before.water-before.food,solo:routes.solo-before.solo,
    inherited:routes.passed-before.passed,returns:routes.after-before.after,
    people:b.people.length,survived:!b.ended,day:b.day,loss:stats.shortMeals-prior.shortMeals,
    deaths:b.totals.deaths-w.totals.deaths,shortages:b.totals.shortages-w.totals.shortages,
    served:stats.served-prior.served,water:stats.drawn-prior.drawn,food:stats.collected-prior.collected,
    tools:b.totals.made-w.totals.made,taught:b.totals.taught-w.totals.taught,help:b.totals.relief-w.totals.relief}
 });
 return {field,days,start:w.tick,branches}
}
function start600(seed,opts={}){return D.enter(start(seed,opts),opts)}
function start700(seed,opts={}){return J.enable(start600(seed,opts))}
const api={selfStudy:(w,seed)=>study().enable(w,seed),contact:K,ferry:J,start700,city:D,start600,forge:F,ego:E,artels:G,horizon:H,upgrade,ancestors,compare,titles:C.titles,costs:C.costs,site:C.site,validateImport,migrate,answer,start,step,invariant,gift,diagnose,physical,yieldFor,toolName,names,goods,roles,rules,label,sites};
root.GenesisUnited=api;
if(typeof module!=='undefined')module.exports=api;
})(globalThis);
