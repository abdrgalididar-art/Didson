// Genesis 301–400. Instruments, observations and experiments share the normal
// world clock. Only the foreground view can request predictions from Android.
(function(root){
'use strict';
function create({act,back,finish,unit,note,push,person,range,physical,names,goods,H,step,validateImport,F}){
const forecast=root.GenesisForecast||(typeof require==='function'&&require('./ego-forecast.js'));
const K=root.GenesisKernel||(typeof require==='function'&&require('./ego-kernel.js'));
const built=root.GenesisPolicy||(typeof require==='function'&&require('./ego-policy.js'));
const Route=root.GenesisRoute||(typeof require==='function'&&require('./ego-route.js'));
const brain=()=>root.EgoExperience||(typeof require==='function'&&require('./ego-experience.js'));
const joins=['обвязка','вкладыш','полозья'];
const giftNames={book:'книга',rope:'верёвка',chair:'стул',spoon:'ложка',pan:'сковорода',hoe:'мотыга',jar:'кувшин'};
const gear={chair:[3,7,1,5],rope:[1,6,0,1],pan:[3,4,6,5],spoon:[1,3,2,1],book:[2,1,1,3],jar:[3,2,6,6],hoe:[3,6,1,2]};
const kind=p=>Object.hasOwn(giftNames,p.special)?p.special:String(p.mat);
const title=t=>Object.hasOwn(giftNames,t)?giftNames[t]:names[Number(t)];
const describe=o=>title(o.a)+' + '+title(o.b)+' · '+joins[o.op];
const fields='estimates right ideas tried won failed cancelled borrowed legacy bonus recycled remembered retried updates drafts adopted blocked rolled usedAdvice proposals accepts'.split(' ');
const clamp=(x,l,h)=>Math.min(h,Math.max(l,x));
const initial=()=>({next:3,tool:null,plans:[],n:0});
function upgrade(w,opts={}){
 if(w.v===500||w.v===600)return w;
 if(w.v===401){w.ego.forge=F.init(w,opts);w.v=500;return w}
 if(w.v===400){w.ego.route=Route.init(w.ego,opts);w.v=401;return upgrade(w,opts)}
 if(w.v!==300||w.ego!==undefined)throw Error('Версия EGO');
 w.v=400;
 const on=!opts.classic300&&!opts.classic200&&!opts.previous&&opts.ego!==false;
 const program=opts.program??built.program;
 if(!K.valid(program))throw Error('EGO program');
 w.ego={since:w.tick,on,learn:opts.learn!==false,auto:opts.auto!==false,share:opts.share!==false,
  minds:{},labs:Array.from({length:8},initial),stats:Object.fromEntries(fields.map(k=>[k,0])),
  program,weights:K.weights(),diary:[],board:[],advice:null,proposal:null,receipts:[],last:null,archive:[],
  next:w.day+18,serial:0,checkpoint:null,forecasts:[]};
 return upgrade(w,opts)
}
function mind(w,a){
 return w.ego.minds[a.id]??={episodes:[],tried:0,won:0}
}
function memory(w,id){return w.ego.minds[id]?.episodes||[]}
function discard(w,a){
 const e=w.ego;
 if(!e)return;
 if(a.work?.kind==='egoTest')e.stats.cancelled++;
 if(e.advice?.id===a.id)e.advice=null;
 delete e.minds[a.id]
}
function properties(p){
 if(Object.hasOwn(gear,p.special))return gear[p.special];
 const x=physical([p]);return [x.mass,x.strength,x.seal,x.volume]
}
// Constitutive laws for a body and an attachment. No pair names here.
function measure(body,attachment,op,target,demand){
 const [ma,sa,wa,va]=properties(body),[mb,sb,wb,vb]=properties(attachment);
 const mass=ma+mb,seal=wa+wb,strength=sa+sb;
 const grip=[sb+sa/2,wb+va/2,sb+va-mb][op];
 const bulk=[va+vb,va+vb/2,va+vb+sa/2][op];
 const drag=Math.max(0,Math.round(mass*2+(op===1?2:0)-(op===2?grip:sb/2)));
 const useful=target===1?Math.min(bulk+1,seal*1.5):Math.min(bulk+2,strength*1.55);
 const power=clamp(Math.floor(1+(useful+grip*.66+strength*.3-mass*.58)/2.35),1,10);
 return {power,drag,life:clamp(Math.floor((strength+grip)/3),2,7),
  f:[bulk/16,strength/14,seal/12,mass/8,drag/18,demand,grip/14].map(x=>K.round(clamp(x,0,1)))}
}
const pattern=(a,b,op,k)=>[a,b,op,k].join('.');
const silent=new WeakSet();
function prospects(w,h,a,n,peers){
 const e=w.ego,lab=e.labs[h.i],ep=memory(w,a.id);
 const seen=new Set(),bag=[];
 for(const u of h.bin[2]){
  if(u.special==='seeds'||seen.has(kind(u)))continue;
  seen.add(kind(u));bag.push(u)
 }
 if(bag.length<2)return null;
 const fx=e.program===built.program?built.score:K.compile(e.program);
 const hint=e.advice&&e.advice.id===a.id&&e.advice.at===a.home&&w.day<=e.advice.until?e.advice:null;
 const r=e.route;let previous=null;
 const options=e.experience&&e.learn?[]:null;
 let top=null,plain=null,avoid=null,count=0;
 for(let k=0;k<2;k++){
  const room=h.limit-h.bin[k].length;
  if(room<4||h.wild[k]<4)continue;
  const ctx=r?Route.context(h,k,a,peers,range):null;
  const demand=clamp((n*3+3-h.bin[k].length)/(n*3+3),0,1);
  for(const p of bag)for(const q of bag){
   if(p===q)continue;
   for(let op=0;op<3;op++){
    const x=kind(p),y=kind(q),key=pattern(x,y,op,k);
    const model=measure(p,q,op,k,demand);
    const last=e.learn?ep.find(r=>r.key===key):null;
    const known=w.teach&&e.share?lab.plans.find(r=>r.key===key):null;
    const predicted=e.learn?K.forward(e.weights,model.f).p:0;
    const liked=hint&&hint.code===k*3+op;
    const preference=.06*((a.resolve+op+a.custom+k)%3);
    const value=fx(model.f)+(r?.coordinate?3.15:1.35)*demand+.85*predicted+preference+(.72*Number(!!p.special)+.72*Number(!!q.special))
     +(liked?12:0)+(known?.by!==a.id&&known?.ok?0.32:0);
    const penalty=last&&!last.ok?3.2:known&&!known.ok&&e.learn?1.5:0;
    const base=value-penalty;
    const chance=r&&(r.trained||r.freeze)?Route.chance(r,Route.signal(model,k,ctx)):0.5;
    if(!previous||base>previous.base)previous={base,key,chance,ctx};
    const score=base+(r&&!silent.has(r)?2.6*(chance-.5):0);
    if(value>(plain?.value??-Infinity))plain={value,key,penalty};
    if(options||score>(top?.score??-Infinity)){
     const proposal={p,q,a:x,b:y,op,k,key,score,model,ctx,chance,liked:!!liked,teacher:known?.ok?known.by:'',predicted:K.round(predicted)};
     if(options)options.push(proposal);
     if(score>(top?.score??-Infinity))top=proposal;
    }
    count++
   }
  }
 }
 if(!top)return null;
 if(options)top=brain().choose(w,a,top,options);
 if(plain.penalty&&plain.key!==top.key)avoid=plain.key;
 if(r&&top.key!==previous.key&&top.chance>previous.chance){
  top.alt=previous.key;top.other=previous.chance;top.otherBooked=previous.ctx[0]
 }
 return {...top,avoid,count}
}
function recycle(h,z,e){
 if(!z.tool)return;
 h.bin[2].push(...z.tool.parts);z.tool=null;e.stats.recycled++
}
function tryWork(w,h,a,n,peers){
 const e=w.ego;
 if(!e?.on||!w.tech||w.day<3||a.age<5||a.health<4||a.energy<34)return false;
 const z=e.labs[h.i],S=e.stats;
 if(w.day<z.next||Math.min(h.bin[0].length,h.bin[1].length)<n||peers.some(b=>b.work?.kind==='egoTest'))return false;
 if(z.tool&&(w.day-z.tool.day>=12||!z.tool.left))recycle(h,z,e);
 const tool=z.tool;
 let parts,design,plan;
 if(tool){
  if(h.wild[tool.k]<4||h.limit-h.bin[tool.k].length<4)return false;
  parts=tool.parts;z.tool=null;
  const {parts:unused,...shape}=tool;
  design={...shape,repeat:true,by:a.id,started:w.tick};
 }else{
  if(h.bin[2].length<4||h.projects.length||!w.teach&&z.n>0&&w.day<z.next+1)return false;
  const x=prospects(w,h,a,n,peers);if(!x)return false;plan=x;
  parts=[x.p,x.q];
  for(const u of parts)h.bin[2].splice(h.bin[2].indexOf(u),1);
  const teacher=x.teacher&&x.teacher!==a.id?x.teacher:'';
  const source=x.liked?'GGUF':teacher?'lesson':e.learn?'network':'rule';
  design={i:++e.serial,at:h.i,by:a.id,maker:a.id,day:w.day,started:w.tick,a:x.a,b:x.b,k:x.k,op:x.op,key:x.key,
   teacher,avoided:x.avoid||'',left:x.model.life,source,repeat:false,choices:x.count,predicted:x.predicted,f:x.model.f};
  if(x.liked){S.usedAdvice++;e.advice=null}
  if(teacher)S.remembered++;
  if(x.avoid)S.retried++;
  S.ideas++;z.n++
 }
 const k=design.k,model=measure(parts[0],parts[1],design.op,k,design.f[5]);
 design.inputs=[...model.f,k,Math.min(10,h.limit-h.bin[k].length)/10,Math.min(10,h.wild[k])/10,Number(design.repeat)];
 design.forecast=forecast.predict(design.inputs);
 act(w,a,'egoTest',h.spots[k],(tool?'Использует':'Проверяет')+' · '+describe(design),
  (tool?'Способ '+design.maker:design.avoided?'После неудачи сменил сочетание':design.source==='GGUF'?'Совет EGO':'Гипотеза №'+design.i)+' · '+goods[k]+' · склад '+h.bin[k].length+'/'+h.limit,
  {k,load:parts,design,delay:model.drag,capacity:model.power});
 const j=a.work;
 if(e.route)Route.record(w,j,design,plan||{ctx:Route.context(h,k,a,peers,range)});
 j.normal=(j.end-j.begin)+Math.max(2,Math.ceil(range(h,h.spots[k])/4));
 if(e.experience&&e.learn)brain().before(w,a,j,plan?.ctx||Route.context(h,k,a,peers,range),!!tool);
 j.end+=tool?0:4;
 return true
}
function arrive(w,h,a,j){
 const e=w.ego,S=e.stats,d=j.design,k=d.k,lab=e.labs[h.i];
 if(!j.returning){
  const inbound=w.people.reduce((n,p)=>n+(p!==a&&p.home===h.i&&p.work?.returning?p.work.load?.filter(u=>u.k===k).length||0:0),0);
  const limit=Math.max(0,Math.min(h.wild[k],h.limit-h.bin[k].length-inbound));
  j.plain=Math.min(3,limit);j.got=Math.min(j.capacity,limit);h.wild[k]-=j.got;
  for(let i=0;i<j.got;i++)j.load.push(unit(w,k,h.i,a.id,0,'ego-'+d.i));
  h.harvest+=j.got;w.totals.harvest+=j.got;
  back(w,a,j,h);j.end+=j.delay;a.job='Несёт результат опыта · '+j.got;
  return
 }
 const parts=j.load.slice(0,2);
 for(const u of j.load.slice(2))h.bin[k].push(u);
 const time=w.tick-d.started,extra=j.got-j.plain,reward=K.round((j.got*j.normal/time-j.plain));
 const ok=extra>0&&reward>0;
 const result={...d,ids:parts.map(x=>x.n),when:w.day,got:j.got,plain:j.plain,time,extra,reward,ok,
  estimated:j.capacity,weight:K.round(d.predicted)};
 if(e.learn&&j.plain===3){
  const change=K.learn(e.weights,d.f,reward);
  result.before=change.before;result.after=change.after;S.updates++;
  push(e.archive,{f:d.f,reward},48)
 }
 if(e.experience&&e.learn)brain().after(w,a,j,result);
 Route.observe(w,j,result);
 S.estimates++;if(ok===d.forecast)S.right++;
 S.tried++;S.bonus+=Math.max(0,extra);
 if(ok)S.won++;else S.failed++;
 if(d.repeat&&a.id!==d.maker){
  S.borrowed++;if(!person(w,d.maker))S.legacy++
 }
 if(ok)H.earn(w,a,4);
 const m=mind(w,a);m.tried++;if(ok)m.won++;
 push(m.episodes,{key:d.key,day:w.day,ok,got:j.got,plain:j.plain,op:d.op,k,by:d.maker},12);
 if(!d.repeat||!ok){
  lab.plans=lab.plans.filter(x=>x.key!==d.key);
  push(lab.plans,{key:d.key,day:w.day,ok,by:d.maker},12)
 }
 push(e.diary,result,14);
 if(ok&&d.left>1&&w.day-d.day<12){
  const {started,repeat,by,...rem}=d;
  lab.tool={...rem,parts,left:d.left-1}
 }else{h.bin[2].push(...parts);S.recycled++}
 lab.next=w.day+(lab.tool?1:2);
 const msg=(ok?'Подтвердил':'Отклонил')+' · '+j.got+' за '+time+' такт. · без предмета '+j.plain+' за '+j.normal;
 if(!d.repeat||!person(w,d.maker))note(w,'ego',a.id+' · '+describe(d)+' · '+msg,a.id,h.i);
 finish(w,a,msg)
}
// Only validated plans are accepted. The request identity lives in the view
// and a response is never attached to an unrelated or already replaced world.
function request(w,kind='PLAN',selected=''){
 const e=w.ego;if(!e?.on||w.ended)return null;
 if(kind==='CODE'){
  if(e.archive.length<4)return null;
  return {kind,day:w.day,at:0,id:'',context:'Current rule '+e.program+'; improve score for real trips. Features V B S M T D R. Rows inputs => reward.',
   records:e.archive.slice(0,5).map(r=>r.f.map(x=>x.toFixed(2)).join(' ')+' => '+r.reward.toFixed(2))}
 }
 const eligible=w.people.filter(p=>p.age>=5&&p.health>=4);
 const a=eligible.find(p=>p.id===selected)||eligible[(w.day+e.stats.accepts)%Math.max(1,eligible.length)];
 if(!a)return null;
 const h=w.homes[a.home],ep=memory(w,a.id);
 const records=ep.map(x=>goods[x.k]+' '+x.key+' '+x.got+' вместо '+x.plain+' · '+(x.ok?'успех':'отказ'))
  .concat(a.memory.map(x=>(x.verb+' · '+x.result).replace(/[\r\n<>]/g,' ').slice(0,96))).slice(0,6);
 return {kind:'PLAN',id:a.id,at:h.i,day:w.day,context:'Житель '+a.id+' · '+h.name+'. Еда '+h.bin[0].length+', вода '+h.bin[1].length+
  ', источники '+h.wild.slice(0,2).join('/')+', материалы '+[...new Set(h.bin[2].map(x=>title(kindOf(x))))].join(', ')+'. Как лучше нести ресурсы?',records}
}
const kindOf=kind;
function accept(w,q,text,mode){
 const e=w.ego;
 if(!e?.on||!q||typeof text!=='string'||w.ended||q.day>w.day||w.day-q.day>6||!['vector','words','empty'].includes(mode))return false;
 if(q.kind==='CODE'&&K.valid(text)&&text!==e.program){
  e.proposal={program:text,day:w.day};e.stats.proposals++
 }else if(q.kind==='PLAN'&&/^[A-F]$/.test(text)&&person(w,q.id)?.home===q.at){
  e.advice={code:text.charCodeAt(0)-65,id:q.id,at:q.at,until:w.day+12}
 }else return false;
 e.stats.accepts++;push(e.receipts,{day:w.day,kind:q.kind,id:q.id,text,mode},8);return true
}
function delta(w){
 const s=w.ego.stats;
 return [s.tried,s.won,s.bonus,w.commons.stats.shortMeals,w.totals.hunger,w.people.length,s.failed,w.commons.stats.lives]
}
function progress(before,w){
 const after=delta(w);
 return after.map((x,i)=>i===5?x:x-before[i])
}
// A fork gets the same clocks, backlog, source stocks and previous experiences.
// Suppress only the forward contribution in a control copy. Every fork still
// tracks predictions and outcomes. No real clock or model calls in any fork.
function compareRoutes(w){
 if(!w.ego?.route||w.ended)throw Error('EGO route comparison');
 const serialized=JSON.stringify(w);
 const rows=[0,1,2].map(level=>{
  const q=JSON.parse(serialized),e=q.ego,r=e.route,before=delta(q);
  if(level<2)silent.add(r);
  if(level===0)r.coordinate=false;
  let count=e.stats.tried,food=0,water=0,empty=0;
  for(let i=0;i<1200;i++){
   step(q,true);
   const k=e.stats.tried-count;
   if(!k)continue;
   for(const d of e.diary.slice(0,k)){if(d.k===0)food+=d.got;else water+=d.got;empty+=+(d.got===0)}
   count+=k
  }
  validateImport(q);
  const [tried,won,extra,miss,deaths,people]=progress(before,q);
  return {tried,won,extra,miss,deaths,people,food,water,empty}
 });
 return {start:w.tick,day:w.day+1,rows}
}
function quality(x){return 2*x[2]+x[1]-2*x[6]-8*x[3]-80*x[4]}
function passes(a,b){
 return b[0]>0&&b[3]<=a[3]&&b[4]<=a[4]&&b[5]>=a[5]&&b[5]>0&&b[6]<=a[6]&&quality(b)>quality(a)
}
// Simulate both alternatives from the same fully serialized state, without
// booting another engineer inside the clones or contacting a language model.
function compare(w,program,days=10){
 if(!K.valid(program)||!Number.isInteger(days)||days<1||days>40)throw Error('EGO comparison');
 const raw=JSON.stringify(w),prior=delta(w);
 const [a,b]=[w.ego.program,program].map(c=>{
  const sim=JSON.parse(raw);sim.ego.program=c;
  for(let t=0;t<days*120;t++)step(sim,true);
  validateImport(sim);return progress(prior,sim)
 });
 return {a,b,days,ok:passes(a,b)}
}
function revert(w){
 const e=w.ego;if(!e.checkpoint)return false;
 const old=e.program;e.program=e.checkpoint;e.checkpoint=null;e.auto=false;e.stats.rolled++;
 e.last={day:w.day,old,program:e.program};return true
}
function day(w,shadow){
 const e=w.ego;
 if(!e?.on)return;
 // Keep full experimental episodes. Retire redundant presentation entries
 // in mature games to stay within the same mobile storage budget as 300.
 if(w.day>120){
  for(const a of w.people)if(a.memory.length>3)a.memory.length=3;
  for(const [list,max] of [[w.events,48],[w.history,55],[w.trips,24],[w.commons.timeline,90],[w.horizon.ledger,24]])
   if(list.length>max)list.length=max
 }
 // Beyond 350 days retain a smaller tail of presentation-only journals.
 // Do not discard personal memories, training rows, inventories or kinship.
 if(w.day>350&&e.forge){
  for(const [list,max] of [[w.events,32],[w.history,32],[w.trips,14],[w.commons.timeline,64],
    [w.commons.events,35],[w.horizon.events,30],[w.horizon.ledger,16]])
   if(list.length>max)list.length=max
 }
 if(e.advice&&e.advice.until<w.day)e.advice=null;
 for(const h of w.homes){
  const z=e.labs[h.i];
  if(z.tool&&w.day-z.tool.day>=12)recycle(h,z,e)
 }
 if(shadow||w.ended||w.day<e.next)return;
 const S=e.stats;
 const last=e.forecasts[0],now=delta(w);
 const view=now.map((x,i)=>i===5?x:x-(last?.totals[i]||0));
 push(e.forecasts,{day:w.day,totals:now,view},10);
 e.next=w.day+28;
 if(!e.auto||e.archive.length<4||!view[0]||!w.tech)return;
 const proposal=e.proposal;
 const chosen=proposal?.program||K.breed(e.program,e.archive,w.seed,1)[0].code;
 const old=e.program;
 e.proposal=null;
 const result=compare(w,chosen);
 S.drafts++;
 const item={...result,day:w.day,old,program:chosen,source:proposal?'GGUF':'search'};
 push(e.board,item,10);
 if(result.ok){
  e.checkpoint=old;e.program=chosen;S.adopted++;
  note(w,'ego','EGO · проверка на двух копиях пройдена. Новый способ выбора деталей · '+chosen)
 }else S.blocked++
}
function answer(w,a,q){
 if(!w.ego?.on||!/гипотез|опыт|эксперимент|проверя|изобрет|памят|помниш|придумал|нейросет/.test(q))return '';
 const r=memory(w,a.id)[0];
 if(!r)return 'У меня ещё нет своего испытанного способа.';
 const [x,y]=r.key.split('.');
 return 'В день '+r.day+' я проверил сочетание «'+title(x)+' + '+title(y)+'» для задачи «'+goods[r.k]+'». Принёс '+r.got+' вместо '+r.plain+'. '+(r.ok?'Даже с учётом времени это выгодно.':'С учётом времени выгоды нет. Попробую иначе.')
}
function validate(w,check,units){
 const e=w.ego,nat=x=>Number.isSafeInteger(x)&&x>=0,day=x=>nat(x)&&x<=w.day;
 const id=x=>typeof x==='string'&&/^(A|B|[UCI]\d{1,7}|P[012])$/.test(x);
 const list=(x,n)=>Array.isArray(x)&&x.length<=n,finite=x=>Number.isFinite(x)&&Math.abs(x)<=10;
 const signal=x=>list(x,11)&&x.length===11&&x.every(v=>finite(v)&&v>=0&&v<=1);
 const features=x=>list(x,7)&&x.length===7&&x.every(v=>finite(v)&&v>=0&&v<=1);
 const pair=x=>[0,1].includes(x.k)&&[0,1,2].includes(x.op)&&title(x.a)&&title(x.b)&&x.key===pattern(x.a,x.b,x.op,x.k);
 const key=x=>typeof x==='string'&&/^(?:[0-5]|chair|rope|book|pan|jar|spoon|hoe)\.(?:[0-5]|chair|rope|book|pan|jar|spoon|hoe)\.[0-2]\.[01]$/.test(x);
 const scores=x=>list(x,8)&&x.length===8&&x.every(nat);
 const S=e?.stats;
 check(e&&S&&fields.every(k=>nat(S[k]))&&nat(e.since)&&e.since<=w.tick&&['on','learn','auto','share'].every(k=>typeof e[k]==='boolean')&&
  e.minds&&list(e.labs,8)&&e.labs.length===8&&nat(e.serial)&&nat(e.next)&&K.valid(e.program)&&
  list(e.weights,46)&&e.weights.length===46&&e.weights.every(x=>finite(x)&&Math.abs(x)<=4)&&
  list(e.archive,48)&&e.archive.every(x=>features(x.f)&&finite(x.reward))&&
  list(e.diary,14)&&list(e.receipts,8)&&list(e.forecasts,10)&&list(e.board,10)&&(!e.checkpoint||K.valid(e.checkpoint)),'ego data');
 if(e.experience!==undefined)check(brain().valid(e.experience,w),'invalid learning state');
 if(w.v>=500)F.validate(w,check,units);else check(e.forge===undefined,'future program');
 if(w.v>=401)Route.validate(e,check,key,id,day);else check(e.route===undefined,'future route data');
 let trials=0;
 function verify(d,parts,i){
  check(d&&pair(d)&&signal(d.inputs)&&typeof d.forecast==='boolean'&&key(d.key)&&d.at===i&&nat(d.i)&&d.i>0&&d.i<=e.serial&&id(d.maker)&&day(d.day)&&
    nat(d.left)&&d.left>=1&&d.left<=7&&features(d.f)&&finite(d.predicted)&&parts.length===2&&
    parts.every(u=>u.k===2&&u.owner===i)&&kind(parts[0])===d.a&&kind(parts[1])===d.b,'ego components')
 }
 for(const [i,z] of e.labs.entries()){
  check(z&&nat(z.n)&&nat(z.next)&&list(z.plans,12)&&z.plans.every(x=>key(x.key)&&typeof x.ok==='boolean'&&day(x.day)&&id(x.by)),'ego lab');
  if(z.tool){verify(z.tool,z.tool.parts,i);units(z.tool.parts,2)}
 }
 for(const a of w.people){
  const j=a.work;
  if(j?.kind!=='egoTest')continue;
  if(j.inquiry!==undefined)check(e.experience&&brain().tripOK(j.inquiry,j.k),'invalid prediction');
  trials++;verify(j.design,j.load.slice(0,2),a.home);
  const d=j.design,x=measure(...j.load.slice(0,2),d.op,d.k,d.f[5]);
  if(j.route!==undefined)check(e.route&&Route.trace(j.route,d,key)&&j.route.extra[2]===j.capacity/10,'route outbound');
  check(d.by===a.id&&nat(d.started)&&d.started<=w.tick&&j.capacity===x.power&&j.delay===x.drag&&j.k===d.k&&nat(j.normal)&&j.normal>0&&
   (j.returning?nat(j.got)&&j.got<=j.capacity&&nat(j.plain)&&j.plain<=3&&j.load.length===2+j.got&&j.load.slice(2).every(u=>u.k===j.k):j.load.length===2),'ego job')
 }
 for(const [name,m] of Object.entries(e.minds)){
  check(id(name)&&person(w,name)&&nat(m.tried)&&nat(m.won)&&m.won<=m.tried&&list(m.episodes,12)&&
   m.episodes.every(x=>day(x.day)&&id(x.by)&&key(x.key)&&nat(x.got)&&nat(x.plain)&&[0,1].includes(x.k)&&[0,1,2].includes(x.op)&&typeof x.ok==='boolean'),'ego memory')
 }
 for(const x of e.diary)check((x.route===undefined||(e.route&&Route.trace(x.route,x,key)))&&pair(x)&&signal(x.inputs)&&typeof x.forecast==='boolean'&&key(x.key)&&id(x.by)&&id(x.maker)&&day(x.day)&&day(x.when)&&w.homes[x.at]&&
  list(x.ids,2)&&x.ids.length===2&&x.ids.every(nat)&&features(x.f)&&nat(x.got)&&nat(x.plain)&&finite(x.reward)&&
  finite(x.predicted)&&x.ok===(x.extra>0&&x.reward>0)&&x.extra===x.got-x.plain&&nat(x.time)&&['GGUF','network','rule','lesson'].includes(x.source),'ego outcome');
 for(const x of e.forecasts)check(day(x.day)&&scores(x.totals)&&scores(x.view),'ego observer');
 for(const x of e.board)check(day(x.day)&&K.valid(x.old)&&K.valid(x.program)&&scores(x.a)&&scores(x.b)&&x.days===10&&x.ok===passes(x.a,x.b)&&['search','GGUF'].includes(x.source),'ego comparison');
 for(const x of e.receipts)check(day(x.day)&&['vector','words','empty'].includes(x.mode)&&(x.kind==='PLAN'?id(x.id)&&/^[A-F]$/.test(x.text):x.kind==='CODE'&&K.valid(x.text)),'ego receipts');
 check((e.proposal===null||day(e.proposal.day)&&K.valid(e.proposal.program))&&(e.advice===null||id(e.advice.id)&&nat(e.advice.until)&&w.homes[e.advice.at]&&nat(e.advice.code)&&e.advice.code<6),'ego request');
 check(S.estimates===S.tried&&S.right<=S.estimates&&S.tried===S.won+S.failed&&S.drafts===S.adopted+S.blocked&&S.ideas===e.serial&&S.updates<=S.tried&&S.borrowed<=S.tried&&S.legacy<=S.borrowed&&
   S.ideas===e.labs.reduce((a,z)=>a+z.n,0)&&S.ideas===S.recycled+S.cancelled+trials+e.labs.filter(z=>z.tool).length,'ego ledger')
}
return {upgrade,tryWork,arrive,discard,day,validate,describe,request,accept,memory,answer,compare,compareRoutes,passes,progress,delta,quality,revert,measure,built,forecast,kernel:K,joins,Route}
}
root.GenesisEgo=create;
if(typeof module!=='undefined')module.exports=create
})(globalThis);
