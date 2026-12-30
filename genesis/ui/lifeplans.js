/* Genesis 27.0: individual causal plans over existing physical activities.
 * This module only schedules preferences and observes personal evidence.
 * It never creates jobs, moves residents, gifts resources or awards skill.
 */
(function(root){
'use strict';
const MAX=1000000, MAX_RETRIES=2, MAX_TOTAL=7200, LOG=48, PERSONAL_LOG=18;
const valid=id=>typeof id==='string'&&/^C[1-9][0-9]{0,5}$/.test(id);
const time=(x,t)=>Number.isSafeInteger(x)&&x>=0&&x<=t;
const amount=x=>Number.isFinite(x)&&x>=0?Math.min(MAX,x):0;
const count=x=>Number.isSafeInteger(x)&&x>=0?Math.min(MAX,x):0;
const inc=x=>Math.min(MAX,count(x)+1);
const needs=c=>Math.max(c.hunger,c.thirst,c.fatigue);
const activityKeys=['food','technology','materials','workshop','exchange','economy','territories','logistics','culture','invention','apprentice','regional','personality'];
const stage=(activity,metric,target,label,timeout=720)=>Object.freeze({activity,metric,target,label,timeout});
const goals=Object.freeze({
 gardener:{label:'Освоить садоводство',role:'gardening',stages:[stage('food','plant',1,'Посадить настоящий росток',1200),stage('food','water',1,'Полить растение',1200),stage('food','harvest',1,'Собрать урожай',1500)]},
 orchard:{label:'Ухаживать за существующим садом',role:'gardening',stages:[stage('food','water',1,'Полить существующее дерево',1200),stage('food','harvest',1,'Собрать реальный плод',1500),stage('food','harvest',1,'Повторить сбор',1500)]},
 cook:{label:'Освоить приготовление еды',role:'cooking',stages:[stage('food','harvest',1,'Получить собственный урожай',1500),stage('food','cook',1,'Приготовить блюдо',1500),stage('food','cook',1,'Повторить приготовление',1500)]},
 researcher:{label:'Развить исследовательскую практику',role:'research',stages:[stage('invention','study',1,'Завершить проверку гипотезы',600),stage('apprentice','lessons',1,'Увидеть подтверждённое занятие',900),stage('invention','study',2,'Выполнить два собственных исследования',1200)]},
 provider:{label:'Укрепить снабжение поселения',role:'hauling',stages:[stage('economy','shared',1,'Доставить порцию в общий фонд',600),stage('exchange','gathered',1,'Добыть реальный личный запас',900),stage('economy','shared',2,'Пополнить общий фонд ещё дважды',1000)]},
 trader:{label:'Освоить добровольный обмен',role:'hauling',stages:[stage('exchange','gathered',1,'Добыть свою порцию',900),stage('exchange','gave',1,'Выполнить добровольный обмен',1500),stage('exchange','tradeRelief',1,'Использовать реально полученный запас',1000)]},
 workshop:{label:'Развить ремесло',role:'crafting',stages:[stage('invention','study',1,'Исследовать свойства материала',900),stage('technology','techBuilt',1,'Создать функциональное изделие',1500),stage('workshop','wood',1,'Обработать материал в мастерской',1500)]},
 engineer:{label:'Развить обработку материалов',role:'crafting',stages:[stage('apprentice','lessons',1,'Увидеть практическую работу',900),stage('workshop','wood',1,'Получить обработанную деталь',1500),stage('workshop','panel',1,'Сделать изделие следующей стадии',1800)]},
 explorer:{label:'Освоить местность',role:'building',stages:[stage('territories','visited',1,'Лично обследовать область',900),stage('logistics','deliveries',1,'Доставить материал к станции',1300),stage('territories','outposts',1,'Построить материальный опорный пункт',1800)]},
 keeper:{label:'Развить знание и передачу опыта',role:'research',stages:[stage('culture','words',1,'Самостоятельно подтвердить слово',900),stage('apprentice','lessons',1,'Получить очное занятие',1000),stage('invention','study',1,'Применить исследовательский подход',900)]},
 regional:{label:'Освоить знания соседних районов',role:'hauling',stages:[stage('regional','regionalVisits',1,'Лично посетить станцию',1200),stage('regional','regionalLessons',1,'Получить местное знание при встрече',1200),stage('logistics','deliveries',1,'Доставить материальный груз',1300)]}
});
const knownGoal=k=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(goals,k);
const finite=x=>Number.isFinite(x)&&x>=0?amount(x):null;
const read=(obj,k)=>obj===undefined||obj===null?null:finite(obj[k]??0);
const sum=(a,b)=>a===null||b===null?null:amount(a+b);
function measure(w,p,c,key){
 const id=c.id,food=w.life?.foodSystem,ex=p.exchange,community=p.community,inv=p.invention,voc=p.vocations;
 switch(key){
 case 'plant':case 'water':case 'harvest':case 'cook':return food?read(food.skills?.[id]||{},key):null;
 case 'shared':return community?sum(read(community.accounts?.[id]||{},'food'),read(community.accounts?.[id]||{},'water')):null;
 case 'gathered':case 'gave':case 'tradeRelief':return ex?read(ex.accounts?.[id]||{},key):null;
 case 'study':return inv?read(inv.books?.[id]||{},'completed'):null;
 case 'lessons':return p.apprentice?amount(Object.values(p.apprentice.profiles?.[id]?.skills||{}).reduce((n,x)=>n+count(x?.lessons),0)):null;
 case 'techBuilt':return w.life?.technology?amount((w.life.technology.tools||[]).filter(x=>x.creator===id).length):null;
 case 'wood':case 'panel':{const s=w.life?.workshopEvolution||w.life?.workshop||w.life?.workshopevolution||p.workshop;return s?read(s.books?.[id]||{},key):null}
 case 'visited':return p.territories?amount(p.territories.people?.[id]?.visited?.length||0):null;
 case 'outposts':return p.territories?amount((p.territories.outposts||[]).filter(x=>x.creator===id).length):null;
 case 'deliveries':{
  const s=w.life?.logistics||p.logistics;if(!s)return null;
  // Durable per-person ledger when available; otherwise recent actual deliveries.
  const a=s.accounts?.[id]||s.people?.[id];
  if(a&&Number.isFinite(a.delivered))return read(a,'delivered');
  return amount((s.log||[]).filter(x=>x.actor===id&&['deliver','delivered','delivery'].includes(x.kind||x.event)).length)}
 case 'words':return p.culture?amount(Object.values(p.culture.books?.[id]?.words||{}).filter(x=>x&&x.confirmed!==null&&x.confirmed!==undefined).length):null;
 case 'regionalVisits':case 'regionalLessons':{
  const a=p.regional?.people?.[id]||p.regional?.profiles?.[id];if(!p.regional)return null;
  const v=key==='regionalVisits'?(a?.stats?.observations??a?.visits??a?.observations??a?.visited?.length):(a?.stats?.exchanges??a?.lessons??a?.learned??a?.received);
  return Number.isFinite(v)?amount(v):null;}
 default:return null;
 }
}
function fresh(tick){return {next:tick,plan:null,outcomes:{},lessons:{},recent:[]}}
function stats(old){return {started:count(old?.started),stages:count(old?.stages),completed:count(old?.completed),retries:count(old?.retries),abandoned:count(old?.abandoned),recorded:count(old?.recorded),observed:count(old?.observed)}}
function outcome(raw){return {completed:count(raw?.completed),abandoned:count(raw?.abandoned),retries:count(raw?.retries)}}
function learning(raw){return {success:count(raw?.success),failure:count(raw?.failure),cost:amount(raw?.cost),last:amount(raw?.last)}}
function eventShape(x,tick){
 if(!x||!valid(x.actor)||!knownGoal(x.goal)||!time(x.tick,tick)||!['start','stage','retry','complete','abandon','death'].includes(x.kind))return null;
 const out={kind:x.kind,actor:x.actor,goal:x.goal,tick:x.tick};
 if(Number.isInteger(x.stage)&&x.stage>=0&&x.stage<goals[x.goal].stages.length)out.stage=x.stage;
 if(activityKeys.includes(x.activity))out.activity=x.activity;
 if(['timeout','no-progress','needs','unavailable','life-ended'].includes(x.reason))out.reason=x.reason;
 if(Number.isFinite(x.progress)&&x.progress>=0)out.progress=amount(x.progress);
 if(Number.isFinite(x.cost)&&x.cost>=0)out.cost=amount(x.cost);
 if(['action','observed'].includes(x.evidence))out.evidence=x.evidence;
 return out;
}
function planShape(x,tick){
 if(!x||!knownGoal(x.kind)||!time(x.started,tick)||tick-x.started>MAX_TOTAL||!Number.isInteger(x.stage)||x.stage<0||x.stage>=goals[x.kind].stages.length||!time(x.since,tick)||x.since<x.started)return null;
 const s=goals[x.kind].stages[x.stage];
 const progress=Math.min(s.target,amount(x.progress));
 // A serialized current stage cannot already be complete.
 if(progress>=s.target)return null;
 return {kind:x.kind,started:x.started,stage:x.stage,since:x.since,limit:Math.min(tick+s.timeout,Number.isSafeInteger(x.limit)&&x.limit>=x.since?x.limit:x.since+s.timeout),
   lastProgress:time(x.lastProgress,tick)?Math.max(x.since,x.lastProgress):x.since,progress,lastValue:finite(x.lastValue),rebase:true,retries:Math.min(MAX_RETRIES,count(x.retries)),
   attempts:count(x.attempts),misses:count(x.misses),handledTicks:count(x.handledTicks),cost:amount(x.cost),distance:amount(x.distance),actionEvidence:amount(x.actionEvidence),observedEvidence:amount(x.observedEvidence),totalCost:amount(x.totalCost)};
}
function restore(old,tick,members=[]){
 const v={version:1,people:{},stats:stats(old?.stats),log:[],archive:[]};
 for(const c of members.slice(0,6)){
  if(!valid(c.id))continue;const raw=old?.people?.[c.id],p=fresh(tick);
  p.next=Number.isSafeInteger(raw?.next)?Math.min(tick+MAX_TOTAL,Math.max(0,raw.next)):tick;
  p.plan=planShape(raw?.plan,tick);
  for(const k of Object.keys(goals))if(raw?.outcomes?.[k])p.outcomes[k]=outcome(raw.outcomes[k]);
  for(const a of activityKeys)if(raw?.lessons?.[a])p.lessons[a]=learning(raw.lessons[a]);
  p.recent=(Array.isArray(raw?.recent)?raw.recent:[]).slice(0,PERSONAL_LOG).map(x=>eventShape(x,tick)).filter(x=>x?.actor===c.id);v.people[c.id]=p;
 }
 for(const x of (Array.isArray(old?.log)?old.log:[]).slice(0,LOG)){const e=eventShape(x,tick);if(e)v.log.push(e)}
 for(const x of (Array.isArray(old?.archive)?old.archive:[]).slice(0,24)){if(x&&valid(x.id)&&time(x.tick,tick))v.archive.push({id:x.id,tick:x.tick,completed:count(x.completed),abandoned:count(x.abandoned)})}
 return v;
}
function person(w,p,c){return p.lifeplans.people[c.id]||(p.lifeplans.people[c.id]=fresh(w.tick))}
function stat(v,k){v.stats[k]=inc(v.stats[k])}
function rec(w,p,c,pl,kind,extra={}){
 const v=p.lifeplans,pr=person(w,p,c),e={kind,actor:c.id,goal:pl.kind,tick:w.tick,stage:pl.stage,activity:goals[pl.kind].stages[pl.stage]?.activity,progress:pl.progress,cost:pl.cost,...extra};
 const n=eventShape(e,w.tick);v.log.unshift(n);v.log.length=Math.min(LOG,v.log.length);pr.recent.unshift(n);pr.recent.length=Math.min(PERSONAL_LOG,pr.recent.length);
}
function availableKeys(available){return new Set((Array.isArray(available)?available:activityKeys).map(a=>typeof a==='string'?a:a?.key||a?.activity).filter(a=>activityKeys.includes(a)))}
function chooseGoal(w,p,c,pr,set){
 const role=p.vocations?.profiles?.[c.id]?.role,skills=p.vocations?.profiles?.[c.id]?.skills||{},curiosity=Number(c.traits?.curiosity)||1;
 const ranked=[];
 for(const [k,g] of Object.entries(goals)){
  if(!g.stages.every(s=>set.has(s.activity)&&measure(w,p,c,s.metric)!==null))continue;
  const trees=w.life?.foodSystem?.trees;if(k==='orchard'&&(!Array.isArray(trees)||!trees.length))continue;
  if(k==='gardener'&&Array.isArray(trees)&&trees.length>=3)continue;
  if(k==='explorer'&&Array.isArray(p.territories?.outposts)&&p.territories.outposts.length>=2)continue;
  if(k==='workshop'&&w.life?.technology?.tools?.length>=10)continue;
  if(k==='trader'&&Array.isArray(p.exchange?.tokens)&&p.exchange.tokens.length<2&&!p.exchange.trades)continue;
  // Physical evidence from the inhabitant's own past, not another person's totals.
  const skill=count(skills[g.role]?.experience),o=pr.outcomes[k]||{},lessons=g.stages.reduce((n,s)=>n+(pr.lessons[s.activity]?.success||0)-(pr.lessons[s.activity]?.failure||0),0);
  const actual=g.stages.reduce((n,s)=>n+Math.min(10,measure(w,p,c,s.metric)||0),0);
  const affinity=(role===g.role?8:0)+Math.min(10,skill*.45)+Math.min(6,actual*.18);
  const curiosityBias=['researcher','keeper','explorer'].includes(k)?curiosity*1.3:1;
  const history=Math.min(8,count(o.completed)*2)-Math.min(12,count(o.abandoned)*4)+Math.max(-4,Math.min(4,lessons*.3));
  const diversity=((Number(c.id.slice(1))*17+Math.floor(w.tick/120)+k.length*13)%11)*.16;
  const adaptive=p.evolution&&root.GenesisEvolution?g.stages.reduce((n,s)=>n+root.GenesisEvolution.score(w,p,c,s.activity),0)/g.stages.length:0;
  ranked.push({k,score:affinity+curiosityBias+history+diversity+adaptive});
 }
 ranked.sort((a,b)=>b.score-a.score||a.k.localeCompare(b.k));return ranked[0]?.k||null;
}
function newStage(w,p,c,pl,index){
 const s=goals[pl.kind].stages[index];
 Object.assign(pl,{stage:index,since:w.tick,limit:w.tick+s.timeout,lastProgress:w.tick,progress:0,lastValue:measure(w,p,c,s.metric),rebase:false,retries:0,attempts:0,misses:0,handledTicks:0,cost:0,distance:0,actionEvidence:0,observedEvidence:0});
}
function ensurePlan(w,p,c,available){
 const pr=person(w,p,c),v=p.lifeplans;
 if(pr.plan||w.tick<pr.next||w.tick-c.born<360||needs(c)>=38||c.health<65)return pr.plan;
 const k=chooseGoal(w,p,c,pr,availableKeys(available));
 if(!k){pr.next=w.tick+90;return null}
 const pl={kind:k,started:w.tick,totalCost:0};newStage(w,p,c,pl,0);pr.plan=pl;stat(v,'started');rec(w,p,c,pl,'start');return pl;
}
function choose(w,p,c,available){
 if(!p?.lifeplans||!valid(c?.id)||needs(c)>=43||c.health<60)return null;
 const pl=ensurePlan(w,p,c,available);if(!pl)return null;
 const s=goals[pl.kind].stages[pl.stage];return availableKeys(available).has(s.activity)?s.activity:null;
}
function score(w,p,c,activity){
 if(!p?.lifeplans||!valid(c?.id)||needs(c)>=43||!activityKeys.includes(activity))return 0;
 const pr=p.lifeplans.people[c.id],pl=pr?.plan;if(!pl)return 0;
 const s=goals[pl.kind].stages[pl.stage],l=pr.lessons[activity]||{};
 return activity===s.activity?Math.max(3,Math.min(10,7+count(l.success)*.2-count(l.failure)*.4)):0;
}
function rebase(w,p,c,pl){
 if(!pl.rebase)return;pl.lastValue=measure(w,p,c,goals[pl.kind].stages[pl.stage].metric);pl.rebase=false;
}
function before(w,p,c){
 if(!p?.lifeplans||!valid(c?.id))return null;
 const pr=person(w,p,c),pl=pr.plan;if(!pl)return null;rebase(w,p,c,pl);
 const s=goals[pl.kind].stages[pl.stage];
 return {id:c.id,tick:w.tick,kind:pl.kind,started:pl.started,stage:pl.stage,value:measure(w,p,c,s.metric),x:c.x,y:c.y,fatigue:c.fatigue,hunger:c.hunger,thirst:c.thirst};
}
function finishStage(w,p,c,pr,pl,evidence){
 const v=p.lifeplans,s=goals[pl.kind].stages[pl.stage],learn=pr.lessons[s.activity]||(pr.lessons[s.activity]=learning());
 learn.success=inc(learn.success);learn.cost=Math.min(MAX,learn.cost+pl.cost);learn.last=w.tick;
 stat(v,'stages');rec(w,p,c,pl,'stage',{evidence});pl.totalCost=Math.min(MAX,pl.totalCost+pl.cost);
 if(pl.stage+1<goals[pl.kind].stages.length){newStage(w,p,c,pl,pl.stage+1);return}
 const o=pr.outcomes[pl.kind]||(pr.outcomes[pl.kind]=outcome());
 o.completed=inc(o.completed);stat(v,'completed');rec(w,p,c,pl,'complete',{cost:pl.totalCost,evidence});pr.plan=null;pr.next=w.tick+180;
}
function observe(w,p,c,pr,pl,origin='observed',beforeValue=null){
 rebase(w,p,c,pl);
 const s=goals[pl.kind].stages[pl.stage],now=measure(w,p,c,s.metric);
 if(now===null){pl.lastValue=null;return false}
 if(pl.lastValue===null||now<pl.lastValue){pl.lastValue=now;return false}
 const delta=now-pl.lastValue;
 if(delta<=0)return false;
 pl.lastValue=now;
 // Huge imported/ambiguous changes cannot fabricate one physical achievement.
 if(delta>50)return false;
 const earned=Math.min(s.target-pl.progress,delta);
 if(earned<=0)return false;
 pl.progress+=earned;pl.lastProgress=w.tick;pl.misses=0;
 const attributed=origin==='action'&&Number.isFinite(beforeValue)&&now>beforeValue?Math.min(earned,now-beforeValue):0;
 if(attributed>0){pl.actionEvidence+=attributed;stat(p.lifeplans,'recorded')}
 if(earned>attributed){pl.observedEvidence+=earned-attributed;stat(p.lifeplans,'observed')}
 if(pl.progress>=s.target)finishStage(w,p,c,pr,pl,attributed===earned?'action':'observed');
 return true;
}
function record(w,p,c,activity,handled,b){
 if(!p?.lifeplans||!valid(c?.id)||!activityKeys.includes(activity)||!b||b.id!==c.id||b.tick!==w.tick)return false;
 const pr=person(w,p,c),pl=pr.plan;
 if(!pl||pl.kind!==b.kind||pl.stage!==b.stage||pl.started!==b.started)return false;
 const s=goals[pl.kind].stages[pl.stage];if(activity!==s.activity||pl.lastAttempt===w.tick)return false;
 pl.lastAttempt=w.tick;pl.attempts=inc(pl.attempts);if(handled)pl.handledTicks=inc(pl.handledTicks);
 const travel=[b.x,b.y,c.x,c.y].every(Number.isFinite)?Math.hypot(c.x-b.x,c.y-b.y):0;
 const cost=['fatigue','hunger','thirst'].reduce((n,k)=>n+(Number.isFinite(c[k])&&Number.isFinite(b[k])?Math.max(0,c[k]-b[k]):0),0);
 pl.distance=Math.min(MAX,pl.distance+Math.min(8,travel));pl.cost=Math.min(MAX,pl.cost+Math.min(30,cost)+Math.min(8,travel)*.02);
 const progress=observe(w,p,c,pr,pl,'action',b.value);
 if(!progress&&pr.plan===pl&&!handled)pl.misses=inc(pl.misses);
 return progress;
}
function fail(w,p,c,pr,reason){
 const v=p.lifeplans,pl=pr.plan;if(!pl)return;
 const s=goals[pl.kind].stages[pl.stage],o=pr.outcomes[pl.kind]||(pr.outcomes[pl.kind]=outcome()),l=pr.lessons[s.activity]||(pr.lessons[s.activity]=learning());
 l.failure=inc(l.failure);l.cost=Math.min(MAX,l.cost+pl.cost);l.last=w.tick;
 if(reason!=='life-ended'&&pl.retries<MAX_RETRIES&&w.tick-pl.started<MAX_TOTAL-s.timeout){
  pl.retries++;o.retries=inc(o.retries);stat(v,'retries');rec(w,p,c,pl,'retry',{reason});
  pl.totalCost=Math.min(MAX,pl.totalCost+pl.cost);pl.cost=0;pl.distance=0;pl.attempts=0;pl.misses=0;pl.handledTicks=0;
  pl.limit=w.tick+s.timeout;pl.lastProgress=w.tick;pl.since=w.tick;return;
 }
 o.abandoned=inc(o.abandoned);stat(v,'abandoned');rec(w,p,c,pl,reason==='life-ended'?'death':'abandon',{reason,cost:Math.min(MAX,pl.totalCost+pl.cost)});
 pr.plan=null;pr.next=w.tick+240;
}
function assess(w,p,c){
 const pr=person(w,p,c),pl=pr.plan;if(!pl)return;
 observe(w,p,c,pr,pl);
 if(pr.plan!==pl)return;
 if(w.tick-pl.started>=MAX_TOTAL){fail(w,p,c,pr,'timeout');return}
 if(w.tick>=pl.limit){fail(w,p,c,pr,needs(c)>=48?'needs':'timeout');return}
 if(pl.misses>=24&&w.tick-pl.lastProgress>=120){fail(w,p,c,pr,'no-progress')}
}
function after(w,p){
 const v=p?.lifeplans;if(!v)return;
 const ids=new Set(p.members.map(c=>c.id));
 for(const c of p.members)assess(w,p,c);
 for(const id of Object.keys(v.people))if(!ids.has(id)){
  const pr=v.people[id],last=pr.plan;
  if(last){const dummy={id};fail(w,p,dummy,pr,'life-ended')}
  const completed=Object.values(pr.outcomes).reduce((n,x)=>n+count(x.completed),0),abandoned=Object.values(pr.outcomes).reduce((n,x)=>n+count(x.abandoned),0);
  v.archive.unshift({id,tick:w.tick,completed:count(completed),abandoned:count(abandoned)});v.archive.length=Math.min(24,v.archive.length);
  delete v.people[id];
 }
}
function summary(p,id){
 const r=p?.lifeplans?.people?.[id],pl=r?.plan;if(!r)return null;
 if(!pl)return {plan:null,next:r.next,outcomes:r.outcomes,lessons:r.lessons,recent:r.recent};
 const g=goals[pl.kind],s=g.stages[pl.stage];
 return {plan:{...pl,label:g.label,stageLabel:s.label,target:s.target,activity:s.activity,stages:g.stages.map(x=>x.label)},next:r.next,outcomes:r.outcomes,lessons:r.lessons,recent:r.recent};
}
const api={restore,choose,score,before,record,after,summary,goals,measure};root.GenesisLifePlans=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
