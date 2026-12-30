/* Read-only view of observed progress, no generated or fabricated events. */
(function(root){
'use strict';
const action={food:'ищет еду',water:'ищет воду',rest:'отдыхает',explore:'исследует',gather:'собирает припасы'};
const sites={store:'склад',water:'водосборник',grove:'рощу'};
const resource={food:'еду',water:'воду'};
const age=n=>n<120?'новорождённый':n<360?'растёт':'взрослый';
function snapshot(w,status,founders=[]){
  const life=w.life,p=life.population,e=p.community,c=p.civic,prod=life.production;
  const conditions={full:'Поколения: поселение заполнено',limit:'Предел поколений достигнут',wait:'До следующей возможности рождения: '+status.ticks+' тактов',stock:'Для рождения ждут '+[status.food?'еду':'',status.water?'воду':''].filter(Boolean).join(' и ')+' в тайнике',parent:'Для рождения нужен здоровый взрослый у стоянки',ready:'Условия рождения выполнены: '+status.parent};
  const gen=p.members.length?Math.max(...p.members.map(x=>x.generation)):0;
  const birth=conditions[status.state]+' · поколение '+gen+' · родилось '+p.births+(p.culture?' · слов '+p.culture.coined+' · наследовано '+p.culture.inherited:'');
  const stock='Фонд: '+e.stock.food.length+' еды / '+e.stock.water.length+' воды · помощь '+e.received+(p.social?' · споров '+p.social.contests+' · соглашений '+p.social.agreements:'');
  const work='Сырьё '+(prod.delivered+(life.technology?.delivered||0))+' · собрано '+(prod.made+(life.technology?.made||0))+' · ремонт построек '+c.maintained+(p.adaptation?' · изучено '+p.adaptation.covered.length+'/24 участков · смены стратегии '+p.adaptation.stats.switches:'')+(p.invention?' · опытов потомков '+p.invention.completed+' · ошибок '+p.invention.incorrect+' · улучшений '+p.invention.improved:'');
  const kids=p.members.map(x=>x.id+' '+action[x.goal]);
  const tasks=[...founders.map(x=>x.id+' '+x.task),...kids].join(' · ');
  const events=[];
  const add=(tick,label)=>{if(Number.isSafeInteger(tick)&&tick<=w.tick&&label)events.push({tick,label})};
  for(const x of p.history)add(x.tick,x.kind==='birth'?x.id+' родился от '+x.parent:x.id+' завершил жизнь');
  for(const x of c.log)add(x.tick,({propose:'Предложили построить ',build:'Построили ',repair:'Восстановили ',cancel:'Отложили строительство '})[x.kind]+sites[x.site]);
  for(const x of e.log)add(x.tick,({store:x.actor+' принёс '+resource[x.resource],take:x.actor+' получил '+resource[x.resource],teach:x.actor+' учится у '+x.source,loss:x.actor+' потерял груз'})[x.kind]);
  for(const x of life.foodSystem?.log||[]){const labels={plant:'посадил яблоню',water:'полил яблоню',harvest:'собрал яблоко с дерева',cook:'приготовил '+(x.recipe==='pie'?'яблочный пирог':'тушёное яблоко'),'source-fruit':'собрал плод в роще','source-water':'набрал воду в роднике'};if(labels[x.kind])add(x.tick,x.actor+' '+labels[x.kind]);}
  for(const x of p.exchange?.log||[])if(x.kind==='trade')add(x.tick,x.actor+' ↔ '+x.peer+' · обменяли физические припасы');
  for(const x of p.apprentice?.log||[])add(x.tick,x.learner+' · наблюдал работу '+x.teacher);
  for(const x of p.regional?.log||[])if(x.kind==='exchange')add(x.tick,x.actor+' передал местные наблюдения '+x.receiver);
  for(const x of p.lifeplans?.log||[])if(x.kind==='complete'||x.kind==='retry')add(x.tick,x.actor+' · '+(x.kind==='complete'?'достиг долгой цели':'пересмотрел долгую цель'));
  for(const x of p.territories?.log||[]){
    const label=({salvage:'разобрал запасной инструмент для стройки',build:'построил форпост',repair:'отремонтировал форпост'})[x.kind];
    if(label)add(x.tick,x.actor+' · '+label);
  }
  for(const x of p.governance?.log||[])if(['agree','reject','expire'].includes(x.kind))add(x.tick,'Совет · '+x.resource+' · '+({agree:'принято',reject:'отклонено',expire:'срок истёк'})[x.kind]);
  for(const x of p.history22?.events||[])if(x.kind==='master')add(x.tick,x.actor+' · стал мастером по реальному опыту');
  for(const x of life.ecology?.log||[])add(x.tick,'Сезон: '+root.GenesisEcology.season(x.tick).label);
  for(const x of life.workshopEvolution?.events||[])if(x.event==='complete')add(x.tick,x.actor+' · '+root.GenesisWorkshopEvolution.recipes[x.kind].label);
  for(const x of life.materials?.events||[])if(x.event==='transform')add(x.tick,x.actor+' · '+root.GenesisMaterials.recipes[x.kind].label);
  for(const x of life.technology?.maintenance||[])add(x.tick,x.actor+' '+(x.action==='repair'?'восстановил':'разобрал')+' '+root.GenesisTechnology.labels[x.kind]);
  for(const x of life.technology?.tools||[])add(x.tick,x.creator+' собрал '+root.GenesisTechnology.labels[x.kind]);
  for(const x of w.craftTools)add(x.tick,x.creator+' собрал инструмент');
  for(const x of w.craftUses||[])add(x.tick,x.actor+(x.improved?' успешно применил инструмент':' испытал инструмент'));
  const seen=new Set(),latest=events.sort((a,b)=>b.tick-a.tick).filter(x=>{const k=x.tick+'|'+x.label;if(seen.has(k))return false;seen.add(k);return true}).slice(0,8);
  return {birth,stock,work,tasks,events:latest};
}
const api={snapshot,age};root.GenesisLifeBoard=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
