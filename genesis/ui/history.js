/* Genesis 22.0: evidence-based settlement history and generations.
 * Read-only observer of real simulation state. No rewrites of residents or ledgers.
 * A migrated world starts a dated baseline, never invents old events.
 */
(function(root){
'use strict';
const LIMIT={lineage:128,dead:48,masters:36,knowledge:72,events:96,samples:48,eras:24,generations:32};
const MAX=1000000000, SAMPLE=120, ERA=1200, MASTER=10;
const valid=id=>typeof id==='string'&&/^(?:[AB]|C[1-9][0-9]{0,5})$/.test(id);
const descendant=id=>valid(id)&&id[0]==='C';
const time=(n,t)=>Number.isSafeInteger(n)&&n>=0&&n<=t;
const count=n=>Number.isFinite(n)&&n>=0?Math.min(MAX,Math.floor(n)):0;
const amount=n=>Number.isFinite(n)&&n>=0?Math.min(MAX,n):0;
const own=(o,k)=>!!o&&Object.prototype.hasOwnProperty.call(o,k);
const skillLabels={cooking:'Кулинария',gardening:'Садоводство',crafting:'Ремесло',research:'Исследование',hauling:'Перенос',building:'Строительство',
  trading:'Обмен',teaching:'Наставничество',engineering:'Инженерия',medicine:'Помощь',care:'Уход',exploration:'Исследование местности',negotiation:'Переговоры'};
const skillKey=k=>typeof k==='string'&&/^[a-z][a-z-]{0,24}$/.test(k)&&!['constructor','prototype'].includes(k);
const labels={births:'Рождения',deaths:'Смерти',residents:'Жители',generation:'Поколение',structures:'Постройки',tools:'Собранные инструменты',
  technologies:'Технологические изделия',techUses:'Применения технологий',harvests:'Урожаи',meals:'Приготовленные блюда',sharedStored:'Общинные поставки',
  sharedReceived:'Полученная общинная помощь',privateGathered:'Добытые личные запасы',trades:'Обмены',tradeRelief:'Облегчение потребностей от обмена',
  studies:'Завершённые исследования',improvements:'Улучшенные испытания',words:'Созданные слова',lessons:'Очные уроки',confirmedWords:'Подтверждённые слова',
  inheritedWords:'Родительские слова',traditions:'Традиции',roles:'Смены специализации',agreements:'Соглашения',surveys:'Исследования территории',
  territories:'Посещённые области',apprenticeships:'Завершённое ученичество',apprenticeLessons:'Практические занятия',familyLessons:'Семейные занятия',generationLessons:'Межпоколенческие занятия',masterRecords:'Примеры мастерства',processed:'Переработано материалов',advanced:'Улучшено деталей',seasons:'Смены сезонов',techBuilt:'Создано изделий',outposts:'Аванпосты',fieldSurveys:'Реальные обследования',localRests:'Отдых в аванпостах',deliveries:'Логистические доставки',travel:'Пройденный грузовой путь',council:'Решения совета',shortages:'Наблюдения недостатка',bread:'Испечённый хлеб',fixtures:'Созданные верстаки',fixtureUses:'Применения верстаков',longGoals:'Завершённые долгие цели',goalStages:'Этапы планов',regionalTrips:'Межпоселенческие поездки',regionalExchange:'Очный обмен местными знаниями'};
const gauges=new Set(['residents','generation','structures','technologies','traditions','territories','masterRecords','outposts']);
function metrics(w,p){
  const a={residents:2+(p.members||[]).length,generation:Math.max(0,...(p.members||[]).map(c=>count(c.generation)))};
  const add=(k,v)=>{if(Number.isFinite(v)&&v>=0)a[k]=amount(v)};
  add('births',p.births);add('deaths',p.deaths);add('structures',p.civic?.buildings?.length);add('tools',w.life?.production?.made);
  const tech=w.life?.technology;add('technologies',tech?.tools?.length);add('techUses',tech?.used??tech?.uses??tech?.stats?.uses??tech?.applied);add('techBuilt',tech?.made);add('processed',w.life?.materials?.transformed);add('advanced',w.life?.workshopEvolution?.completed);add('seasons',w.life?.ecology?.stats?.transitions);
  const food=w.life?.foodSystem?.stats;add('harvests',food?.harvest);add('meals',food?.cook);
  add('sharedStored',p.community?.stored);add('sharedReceived',p.community?.received);
  add('privateGathered',p.exchange?.gathered);add('trades',p.exchange?.trades);add('tradeRelief',p.exchange?.tradeRelief);
  add('studies',p.invention?.completed);add('improvements',p.invention?.improved);
  add('words',p.culture?.coined);add('lessons',p.culture?.taught);add('confirmedWords',p.culture?.confirmed);add('inheritedWords',p.culture?.inherited);
  if(p.culture?.traditions)add('traditions',Object.keys(p.culture.traditions).length);
  add('roles',p.vocations?.changes);add('agreements',p.social?.agreements);add('surveys',p.adaptation?.stats?.surveys);add('territories',p.adaptation?.covered?.length);add('outposts',p.territories?.outposts?.length);add('fieldSurveys',p.territories?.stats?.surveys);add('localRests',p.territories?.stats?.rests);add('deliveries',w.life?.logistics?.delivered);add('travel',w.life?.logistics?.distance);add('council',p.governance?.agreements);add('shortages',p.governance?.observed);add('bread',w.life?.chains?.baked);add('fixtures',w.life?.chains?.built);add('fixtureUses',w.life?.chains?.used);add('longGoals',p.lifeplans?.stats?.completed);add('goalStages',p.lifeplans?.stats?.stages);add('regionalTrips',p.regional?.stats?.journeys);add('regionalExchange',p.regional?.stats?.exchanges);
  const ap=p.apprentice||p.apprenticeship||p.apprenticeships||p.training;
  add('apprenticeships',ap?.completed??ap?.stats?.completed);add('apprenticeLessons',ap?.lessons??ap?.stats?.lessons);add('familyLessons',ap?.family);add('generationLessons',ap?.generations);add('masterRecords',p.history22?.masters?.length);
  return a;
}
function metricMap(o){const a={};for(const k of Object.keys(labels))if(Number.isFinite(o?.[k])&&o[k]>=0)a[k]=amount(o[k]);return a}
function personShape(c,tick,first=tick){
  if(!descendant(c?.id)||!valid(c.parent)||c.id===c.parent||!time(c.born,tick))return null;
  const f=time(first,tick)?Math.max(c.born,first):tick;
  return {id:c.id,parent:c.parent,generation:Math.max(1,count(c.generation)),born:c.born,firstSeen:f,lastSeen:tick,died:null,birthTracked:false};
}
function lineShape(c,tick){
  const a=personShape(c,tick,c.firstSeen);if(!a)return null;
  a.lastSeen=time(c.lastSeen,tick)&&c.lastSeen>=a.firstSeen?c.lastSeen:a.firstSeen;
  a.died=time(c.died,tick)&&c.died>=c.born&&c.died>=a.firstSeen&&c.died>=a.lastSeen?c.died:null;
  a.birthTracked=c.birthTracked===true&&a.firstSeen===a.born;return a;
}
function skillMap(o){
  const values={};for(const [k,v] of Object.entries(o||{}).slice(0,20)){
    if(skillKey(k)){const n=Number.isFinite(v)?count(v):count(v?.experience);if(n>0)values[k]=n}
  }return values;
}
function profileShape(x,t){
  const line=lineShape(x,t);if(!line)return null;
  return {...line,role:skillKey(x.role)?x.role:null,skills:skillMap(x.skills),words:count(x.words),studies:count(x.studies),
    contribution:count(x.contribution),received:count(x.received),trades:count(x.trades),tradeRelief:amount(x.tradeRelief),
    harvests:count(x.harvests),meals:count(x.meals),food:count(x.food),water:count(x.water),apprenticeLessons:count(x.apprenticeLessons),familyLessons:count(x.familyLessons),generationLessons:count(x.generationLessons)};
}
function profile(w,p,c,line){
  const v=p.vocations?.profiles?.[c.id],b=p.invention?.books?.[c.id],lang=p.culture?.books?.[c.id],work=p.community?.accounts?.[c.id],ex=p.exchange?.accounts?.[c.id],f=w.life?.foodSystem?.skills?.[c.id];
  const ap=p.apprentice||p.apprenticeship||p.apprenticeships||p.training,training=ap?.profiles?.[c.id]||ap?.accounts?.[c.id]||ap?.people?.[c.id];
  const learn=k=>Object.values(training?.skills||{}).reduce((n,s)=>n+count(s?.[k]),0);
  return {...line,lastSeen:w.tick,role:skillKey(v?.role)?v.role:null,skills:skillMap(v?.skills),words:Object.values(lang?.words||{}).filter(x=>x&&x.confirmed!==null&&x.confirmed!==undefined).length,
    studies:count(b?.completed),contribution:count(work?.food)+count(work?.water),received:count(work?.received),trades:count(ex?.gave),tradeRelief:amount(ex?.tradeRelief),
    harvests:count(f?.harvest),meals:count(f?.cook),food:count(c.food),water:count(c.water),apprenticeLessons:count(training?.lessons??training?.completed??learn('lessons')),familyLessons:count(learn('family')),generationLessons:count(learn('fromGenerations'))};
}
function genShape(x){
  return {births:count(x?.births),deaths:count(x?.deaths),observed:count(x?.observed),masterDeaths:count(x?.masterDeaths),studies:count(x?.studies),contributions:count(x?.contributions),words:count(x?.words),trades:count(x?.trades),meals:count(x?.meals)};
}
function eraShape(x,t){
  if(!x||!time(x.from,t)||!time(x.to,t)||x.to<x.from)return null;
  return {from:x.from,to:x.to,start:metricMap(x.start),end:metricMap(x.end),min:metricMap(x.min),max:metricMap(x.max),periods:Math.max(1,count(x.periods))};
}
function eventShape(x,t){
  if(!x||!time(x.tick,t)||!['birth','death','master','technology','word','experiment','lesson','tradition','building','trade','harvest','meal','role'].includes(x.kind))return null;
  const e={kind:x.kind,tick:x.tick};
  for(const k of ['actor','parent','peer'])if(valid(x[k]))e[k]=x[k];
  if(Number.isSafeInteger(x.generation)&&x.generation>0)e.generation=count(x.generation);
  for(const k of ['key','detail'])if(typeof x[k]==='string'&&x[k].length<=80)e[k]=x[k];
  if(Number.isFinite(x.value)&&x.value>=0)e.value=amount(x.value);
  if(['birth','death','master','role','word','experiment','lesson'].includes(e.kind)&&!e.actor)return null;
  return e;
}
function restore(old,tick,members=[]){
  const validOld=old?.version===1&&time(old.since,tick);
  const h={version:1,since:validOld?old.since:tick,cursor:validOld&&time(old.cursor,tick)?old.cursor:tick,
    baseline:validOld&&old.baseline?metricMap(old.baseline):null,last:validOld&&old.last?metricMap(old.last):null,
    deltas:validOld?metricMap(old.deltas):{},peaks:validOld?metricMap(old.peaks):{},resets:count(validOld?old.resets:0),
    lineage:{},active:{},dead:[],generations:{},older:{from:null,to:null,...genShape()},masters:[],knowledge:[],events:[],first:{},samples:[],eras:[],past:null,era:null};
  if(validOld){
    for(const [id,x] of Object.entries(old.lineage||{}).slice(0,LIMIT.lineage)){const a=lineShape(x,tick);if(a&&a.id===id)h.lineage[id]=a}
    for(const [id,x] of Object.entries(old.active||{}).slice(0,10)){const a=profileShape(x,tick);if(a&&a.id===id&&!a.died)h.active[id]=a}
    for(const raw of (Array.isArray(old.dead)?old.dead:[]).slice(0,LIMIT.dead)){const a=profileShape(raw,tick);if(a&&a.died!==null&&!h.dead.some(x=>x.id===a.id))h.dead.push(a)}
    for(const [k,x] of Object.entries(old.generations||{}).slice(0,LIMIT.generations))if(/^[1-9][0-9]{0,8}$/.test(k))h.generations[k]=genShape(x);
    const g=old.older;if(g&&Number.isSafeInteger(g.from)&&Number.isSafeInteger(g.to)&&g.from>0&&g.to>=g.from)h.older={from:g.from,to:g.to,...genShape(g)};
    for(const x of (Array.isArray(old.masters)?old.masters:[]).slice(0,LIMIT.masters)){
      if(!x||!descendant(x.id)||!skillKey(x.skill)||!time(x.tick,tick)||!Number.isSafeInteger(x.generation)||x.generation<=0||count(x.experience)<MASTER)continue;
      h.masters.push({id:x.id,skill:x.skill,generation:count(x.generation),tick:x.tick,experience:count(x.experience),died:time(x.died,tick)&&x.died>=x.tick?x.died:null});
    }
    for(const x of (Array.isArray(old.knowledge)?old.knowledge:[]).slice(0,LIMIT.knowledge)){
      const e=eventShape(x,tick);if(e&&['word','experiment','lesson','technology'].includes(e.kind)&&e.key&&!h.knowledge.some(y=>y.kind===e.kind&&y.key===e.key))h.knowledge.push(e);
    }
    h.events=(Array.isArray(old.events)?old.events:[]).slice(0,LIMIT.events).map(x=>eventShape(x,tick)).filter(Boolean);
    for(const [k,x] of Object.entries(old.first||{}).slice(0,24)){const e=eventShape(x,tick);if(e&&e.kind===k)h.first[k]=e}
    for(const s of (Array.isArray(old.samples)?old.samples:[]).slice(0,LIMIT.samples))if(s&&time(s.tick,tick))h.samples.push({tick:s.tick,metrics:metricMap(s.metrics)});
    h.eras=(Array.isArray(old.eras)?old.eras:[]).slice(0,LIMIT.eras).map(x=>eraShape(x,tick)).filter(Boolean);
    h.era=eraShape(old.era,tick);h.past=eraShape(old.past,tick);
  }
  for(const c of members.slice(0,10)){
    if(!descendant(c.id))continue;const a=h.lineage[c.id];
    if(!a||a.died!==null){const n=personShape(c,tick);if(n){h.lineage[c.id]=n;generation(h,n.generation).observed++;delete h.active[c.id]}}
  }
  return h;
}
function event(h,e){
  const n=eventShape(e,e.tick);if(!n||n.tick<h.since)return;
  const key=JSON.stringify(n);
  if(h.events.some(x=>JSON.stringify(x)===key))return;
  h.events.unshift(n);h.events.length=Math.min(LIMIT.events,h.events.length);
  if(!h.first[n.kind])h.first[n.kind]=n;
  if(['word','experiment','lesson','technology'].includes(n.kind)&&n.key&&!h.knowledge.some(x=>x.kind===n.kind&&x.key===n.key)){
    h.knowledge.unshift(n);h.knowledge.length=Math.min(LIMIT.knowledge,h.knowledge.length);
  }
}
function generation(h,n){
  const k=String(n);
  if(h.older.to!==null&&n<=h.older.to&&!own(h.generations,k)){h.older.from=Math.min(h.older.from,n);return h.older}
  if(!h.generations[k])h.generations[k]=genShape();
  const keys=Object.keys(h.generations).map(Number).sort((a,b)=>a-b);
  if(keys.length>LIMIT.generations){
    const a=keys[0],entry=h.generations[a];h.older.from=h.older.from===null?a:Math.min(h.older.from,a);h.older.to=h.older.to===null?a:Math.max(h.older.to,a);
    for(const z of Object.keys(genShape()))h.older[z]=Math.min(MAX,h.older[z]+entry[z]);
    delete h.generations[a];
  }
  return h.generations[k]||h.older;
}
function master(w,h,x){
  for(const [skill,n] of Object.entries(x.skills)){
    if(n<MASTER)continue;
    const key=x.id+'.'+skill,prior=h.masters.find(y=>y.id+'.'+y.skill===key);
    if(prior){prior.experience=Math.max(prior.experience,n);if(x.died!==null)prior.died=x.died;continue}
    // Preserve evidence for strongest practitioners while bounding the registry.
    const m={id:x.id,skill,generation:x.generation,tick:w.tick,experience:n,died:x.died};
    h.masters.push(m);h.masters.sort((a,b)=>b.experience-a.experience||a.tick-b.tick||a.id.localeCompare(b.id));h.masters.length=Math.min(LIMIT.masters,h.masters.length);
    if(h.masters.includes(m))event(h,{kind:'master',actor:x.id,tick:w.tick,generation:x.generation,key:skill,value:n});
  }
}
function pruneLineage(h){
  const ids=Object.keys(h.lineage);
  if(ids.length<=LIMIT.lineage)return;
  const old=ids.filter(k=>h.lineage[k].died!==null||!h.active[k]).sort((a,b)=>(h.lineage[a].died??h.lineage[a].lastSeen)-(h.lineage[b].died??h.lineage[b].lastSeen));
  for(let i=0;i<old.length&&Object.keys(h.lineage).length>LIMIT.lineage;i++)delete h.lineage[old[i]];
}
function seen(w,p,c,trackBirth=false){
  const h=p.history22;if(!h)return null;
  let l=h.lineage[c.id];
  if(!l||l.died!==null){
    l=personShape(c,w.tick);if(!l)return null;
    h.lineage[c.id]=l;generation(h,l.generation).observed++;
  }
  l.lastSeen=w.tick;
  if(trackBirth&&!l.birthTracked&&c.born===w.tick&&w.tick>=h.since){
    l.birthTracked=true;l.firstSeen=w.tick;generation(h,l.generation).births++;
    event(h,{kind:'birth',actor:c.id,parent:c.parent,tick:w.tick,generation:l.generation});
  }
  const x=profile(w,p,c,l);h.active[c.id]=x;master(w,h,x);pruneLineage(h);return x;
}
function birth(w,p,c){
  if(!p.history22||!p.members.includes(c)||c.born!==w.tick)return false;
  return !!seen(w,p,c,true);
}
function death(w,p,c){
  const h=p.history22;if(!h||!descendant(c?.id)||!(c.health<=0||w.tick-c.born>=9000))return false;
  const l=h.lineage[c.id];if(l?.died!==null&&l?.died!==undefined)return false;
  const x=seen(w,p,c,false);if(!x)return false;
  const line=h.lineage[c.id];line.died=w.tick;x.died=w.tick;
  h.dead.unshift(x);h.dead.length=Math.min(LIMIT.dead,h.dead.length);delete h.active[c.id];
  const g=generation(h,x.generation);g.deaths++;g.studies=Math.min(MAX,g.studies+x.studies);g.contributions=Math.min(MAX,g.contributions+x.contribution);
  g.words=Math.min(MAX,g.words+x.words);g.trades=Math.min(MAX,g.trades+x.trades);g.meals=Math.min(MAX,g.meals+x.meals);
  if(Object.values(x.skills).some(n=>n>=MASTER))g.masterDeaths++;
  master(w,h,x);
  event(h,{kind:'death',actor:c.id,parent:c.parent,tick:w.tick,generation:x.generation});pruneLineage(h);return true;
}
function before(w,p){if(!p.history22)return;if(!p.history22.baseline)snapshot(w,p);for(const c of p.members)if(!p.history22.active[c.id])seen(w,p,c,false)}
function snapshot(w,p){
  const h=p.history22,m=metrics(w,p);
  if(!h.baseline){h.baseline={...m};h.last={...m};h.peaks={...m};h.era={from:w.tick,to:w.tick,start:{...m},end:{...m},min:{...m},max:{...m},periods:1}}
  else{
    for(const [k,n] of Object.entries(m)){
      if(!own(h.baseline,k))h.baseline[k]=n;
      const prev=h.last?.[k];
      if(!gauges.has(k)&&Number.isFinite(prev)){
        if(n>=prev)h.deltas[k]=Math.min(MAX,(h.deltas[k]||0)+n-prev);
        else h.resets++;
      }
      h.peaks[k]=Math.max(h.peaks[k]||0,n);
    }
    h.last={...m};
  }
  if(!h.era)h.era={from:w.tick,to:w.tick,start:{...m},end:{...m},min:{...m},max:{...m},periods:1};
  h.era.to=w.tick;h.era.end={...m};
  for(const [k,n] of Object.entries(m)){h.era.min[k]=own(h.era.min,k)?Math.min(h.era.min[k],n):n;h.era.max[k]=own(h.era.max,k)?Math.max(h.era.max[k],n):n}
  if(w.tick-h.era.from>=ERA){
    h.eras.unshift(h.era);
    if(h.eras.length>LIMIT.eras){const old=h.eras.pop();if(!h.past)h.past=old;else{
      h.past.to=old.to;h.past.end={...old.end};h.past.periods++;
      for(const [k,n] of Object.entries(old.min))h.past.min[k]=own(h.past.min,k)?Math.min(h.past.min[k],n):n;
      for(const [k,n] of Object.entries(old.max))h.past.max[k]=own(h.past.max,k)?Math.max(h.past.max[k],n):n;
    }}
    h.era={from:w.tick,to:w.tick,start:{...m},end:{...m},min:{...m},max:{...m},periods:1};
  }
  if(!h.samples.length||w.tick-h.samples[0].tick>=SAMPLE){h.samples.unshift({tick:w.tick,metrics:{...m}});h.samples.length=Math.min(LIMIT.samples,h.samples.length)}
}
function collect(w,p){
  const h=p.history22,now=w.tick,accept=t=>time(t,now)&&t>h.cursor&&t>=h.since;
  const add=e=>{if(accept(e.tick))event(h,e)};
  for(const x of (p.culture?.archive||[])){if(accept(x.tick)&&valid(x.actor)&&valid(x.source)&&typeof x.key==='string'&&/^[a-z]{4,8}$/.test(x.word))
    add({kind:'word',tick:x.tick,actor:x.actor,peer:x.source,key:(x.key+':'+x.word).slice(0,80),generation:count(x.generation)})}
  for(const [k,x] of Object.entries(p.culture?.traditions||{}))if(['food','water'].includes(k)&&Array.isArray(x.evidence)&&x.evidence.length>=3)add({kind:'tradition',tick:x.tick,key:k});
  for(const x of (p.invention?.archive||[]))if(accept(x.tick)&&valid(x.actor)&&['compare','prototype'].includes(x.mode)&&Array.isArray(x.types)&&x.types.every(n=>Number.isInteger(n)&&n>=0&&n<256))
    add({kind:'experiment',tick:x.tick,actor:x.actor,key:(x.mode+':'+x.types.join(',')+':'+(x.dimension||'')).slice(0,80),detail:x.correct?'Прогноз подтверждён':'Прогноз не подтвердился'});
  for(const x of (p.vocations?.log||[]))if(accept(x.tick)&&valid(x.id)&&skillKey(x.skill))add({kind:'role',tick:x.tick,actor:x.id,key:x.skill});
  for(const x of (w.life?.technology?.tools||[]))if(accept(x.tick)&&valid(x.creator)&&typeof x.kind==='string'&&Array.isArray(x.ids)&&x.ids.every(Number.isSafeInteger))add({kind:'technology',tick:x.tick,actor:x.creator,key:x.kind+':'+x.ids.join(',')});
  for(const x of (p.territories?.outposts||[]))if(valid(x.creator))add({kind:'building',tick:x.built,actor:x.creator,key:'outpost:'+x.id});
  for(const x of (p.civic?.buildings||[]))if(['store','water','grove'].includes(x.kind))add({kind:'building',tick:x.tick,key:x.kind});
  for(const x of (p.exchange?.log||[]))if(accept(x.tick)&&x.kind==='trade'&&descendant(x.actor)&&descendant(x.peer)&&/^E[1-9][0-9]{0,11}$/.test(x.token)&&/^E[1-9][0-9]{0,11}$/.test(x.otherToken))add({kind:'trade',tick:x.tick,actor:x.actor,peer:x.peer,key:x.token+':'+x.otherToken});
  for(const x of (w.life?.foodSystem?.log||[]))if(accept(x.tick)&&valid(x.actor)&&['harvest','cook'].includes(x.kind)&&Number.isSafeInteger(x.output))add({kind:x.kind==='harvest'?'harvest':'meal',tick:x.tick,actor:x.actor,key:String(x.output),detail:typeof x.recipe==='string'?x.recipe:undefined});
  for(const x of (p.apprentice?.log||[]))if(accept(x.tick)&&valid(x.teacher)&&valid(x.learner)&&x.teacher!==x.learner&&skillKey(x.skill))add({kind:'lesson',tick:x.tick,actor:x.learner,peer:x.teacher,key:x.skill+':'+x.teacher+':'+x.learner,detail:x.family?'Семейное занятие':x.across?'Межпоколенческое занятие':'Очное занятие'});
  h.cursor=now;
}
function lesson(w,p,e){
  const h=p.history22;if(!h||!e||!valid(e.teacher)||!valid(e.learner)||e.teacher===e.learner||e.tick!==w.tick||!skillKey(e.skill)||!p.apprentice?.log?.some(x=>x.teacher===e.teacher&&x.learner===e.learner&&x.tick===e.tick&&x.skill===e.skill))return false;
  event(h,{kind:'lesson',tick:w.tick,actor:e.learner,peer:e.teacher,key:e.skill+':'+e.teacher+':'+e.learner,detail:e.family?'Семейное занятие':e.across?'Межпоколенческое занятие':'Очное занятие'});return true;
}
function after(w,p){
  const h=p.history22;if(!h)return;
  // Actual birth can be noticed here if the engine omitted the explicit birth hook.
  for(const c of p.members){if(!h.active[c.id]||w.tick%30===0||c.born===w.tick)seen(w,p,c,c.born===w.tick&&w.tick>h.since)}
  // Missing without a recorded death is not declared dead. Archive only a real death entry.
  const live=new Set(p.members.map(c=>c.id));
  for(const [id,x] of Object.entries(h.active))if(!live.has(id)){
    const d=(p.history||[]).find(y=>y.kind==='death'&&y.id===id&&y.tick===w.tick);
    if(d){const l=h.lineage[id];if(l&&l.died===null){
      x.died=w.tick;l.died=w.tick;l.lastSeen=Math.min(w.tick,l.lastSeen);
      h.dead.unshift(x);h.dead.length=Math.min(LIMIT.dead,h.dead.length);
      const g=generation(h,x.generation);g.deaths=count(g.deaths+1);g.studies=count(g.studies+x.studies);g.contributions=count(g.contributions+x.contribution);g.words=count(g.words+x.words);g.trades=count(g.trades+x.trades);g.meals=count(g.meals+x.meals);
      if(Object.values(x.skills).some(n=>n>=MASTER))g.masterDeaths++;
      event(h,{kind:'death',tick:w.tick,actor:id,parent:l.parent,generation:l.generation});
    }}
    delete h.active[id];
  }
  if(w.tick>h.cursor)collect(w,p);
  // Census/trajectories sampled, not invented back to world creation.
  if(!h.baseline||w.tick%30===0) snapshot(w,p);
  pruneLineage(h);
}
function resident(p,id){
  const h=p?.history22;if(!h||!valid(id))return null;
  return h.active[id]||h.dead.find(x=>x.id===id)||h.lineage[id]||null;
}
function summary(w,p){
  const h=p?.history22;if(!h)return null;
  const current=metrics(w,p),deltas={...h.deltas};
  for(const [k,n] of Object.entries(current))if(!gauges.has(k)&&Number.isFinite(h.last?.[k])&&n>=h.last[k])deltas[k]=Math.min(MAX,(deltas[k]||0)+n-h.last[k]);
  return {since:h.since,tick:w.tick,elapsed:w.tick-h.since,baseline:metricMap(h.baseline),current,deltas,peaks:{...h.peaks},resets:h.resets,
    generations:Object.keys(h.generations).length+(h.older.to===null?0:1),archived:h.dead.length,lineages:Object.keys(h.lineage).length,
    masters:h.masters.length,knowledge:h.knowledge.length};
}
function compare(a,b){
  if(!a||!b||!Number.isFinite(a.elapsed)||!Number.isFinite(b.elapsed))return [];
  return Object.keys(labels).filter(k=>Number.isFinite(a.current?.[k])&&Number.isFinite(b.current?.[k])).map(k=>{
    const av=a.current[k],bv=b.current[k],ad=a.deltas?.[k],bd=b.deltas?.[k];
    return {key:k,label:labels[k],left:av,right:bv,difference:bv-av,
      ...(Number.isFinite(ad)&&Number.isFinite(bd)?{leftRecorded:ad,rightRecorded:bd}:{}),
      ...(a.elapsed>0&&b.elapsed>0&&Number.isFinite(ad)&&Number.isFinite(bd)?{leftPer1000:ad*1000/a.elapsed,rightPer1000:bd*1000/b.elapsed}:{})};
  });
}
const api={restore,before,birth,death,after,lesson,resident,summary,compare,labels,skillLabels,LIMIT};root.GenesisHistory=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
