// Genesis 600. Living workshops. Actions always operate on the parent world's inventory.
// The generator and each member use separate, persisted two-layer policies.
(function(root){
'use strict';
/*<gene:4>*/
function rank800(x){return globalThis.GenesisGenome?.rank(4,x)??x[0]}
/*</gene>*/
const vec=(n,f=()=>0)=>Array.from({length:n},(_,i)=>f(i)), cap=(x,l=0,h=1)=>Math.max(l,Math.min(h,x));
const rnd=b=>(b.seed=(Math.imul(1664525,b.seed)+1013904223)>>>0)/4294967296;
const round=x=>Math.round(x*1e5)/1e5,dupe=x=>JSON.parse(JSON.stringify(x)),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const sum=xs=>xs.reduce((a,b)=>a+b,0),argmax=xs=>xs.indexOf(Math.max(...xs));
const professions=['зодчий','мукомол','меняла','наставник'];
const senses=['запас еды','запас воды','сырьё','люди','износ','сила потока','связи','усталость'];
const outputs=['строить','готовить','менять','учить','ловить ветер','запасать воду'];
const instruments=['запуски','результат','отдача'];
const axes=[8,2,4,6,3,3];
const counts='made rebuilt worked produced cooked deals failed disputes peace classes archives picked hopes trials releases refused rolled blocks revisions lessons actions taught leaders goods research'.split(' ');
const materials=['лоза','кора','тростник','дерево','глина','ткань','стул','книга','ложка','сковорода','верёвка','кувшин','мотыга'];
// Mass, rigidity, tightness, surface, flexibility. No pair appears in a recipe table.
const physics=[[1,3,1,3,8],[2,3,4,3,3],[1,2,2,5,6],[4,6,2,4,2],[6,4,6,6,1],[1,2,3,4,9],
 [3,7,1,5,1],[2,1,2,7,4],[1,4,2,2,2],[3,5,7,5,1],[1,6,0,1,9],[3,2,8,6,1],[3,6,1,2,1]];
const special=['chair','book','spoon','pan','rope','jar','hoe'];
const type=u=>special.includes(u.special)?6+special.indexOf(u.special):u.mat;
function makeNet(seed,x,h,y){
 const b={seed:seed>>>0,steps:0};
 const row=n=>vec(n,()=>round((rnd(b)-.5)*.65));
 b.a=vec(h,()=>row(x+1));b.b=vec(y,()=>row(h+1));return b
}
const dot=(row,x)=>{let y=row[0];for(let i=0;i<x.length;i++)y+=row[i+1]*x[i];return y};
function forward(b,x){
 const h=b.a.map(r=>Math.tanh(dot(r,x)));
 return {x,h,logits:b.b.map(r=>dot(r,h))}
}
function draw(b,logits){
 const m=Math.max(...logits),nums=logits.map(v=>Math.exp(v-m)),total=sum(nums),prob=nums.map(v=>v/total);
 let p=rnd(b),k=0;while(k<prob.length-1&&(p-=prob[k])>=0)k++;
 return {k,grad:prob.map((v,i)=>+(k===i)-v)}
}
function learn(b,t,gain){
 const rate=cap(gain,-1,1)*.114/(1+.002*b.steps)**.45,d=vec(t.h.length);
 const add=(a,x,u)=>{for(let j=0;j<a.length;j++)a[j]=round(cap(a[j]+rate*u*(j?x[j-1]:1),-4,4))};
 t.grad.forEach((u,i)=>{if(!u)return;for(let j=0;j<d.length;j++)d[j]+=u*b.b[i][1+j];add(b.b[i],t.h,u)});
 d.forEach((u,i)=>add(b.a[i],t.x,u*(1-t.h[i]*t.h[i])));b.steps++
}
function propose(b,inputs){
 const rows=[],tape=[];
 for(let i=0;i<5;i++){
  const t=forward(b,[...inputs,i/4,(rows.at(-1)?.[3]??-1)/6]);
  let at=0;t.grad=[];
  const ks=axes.map(n=>{const r=draw(b,t.logits.slice(at,at+n));at+=n;t.grad.push(...r.grad);return r.k});
  const stop=draw(b,t.logits.slice(at));
  t.grad.push(...(i<1||i===4?[0,0]:stop.grad));rows.push(ks);tape.push(t);
  if(i>=1&&stop.k===1)break
 }
 return {rows,tape}
}
const shape=(a,n)=>Array.isArray(a)&&a.length===n, nat=n=>Number.isSafeInteger(n)&&n>=0;
const rule=r=>shape(r,6)&&r.every((n,i)=>nat(n)&&n<axes[i]);
const valid=c=>Array.isArray(c)&&c.length>=2&&c.length<=5&&c.every(rule);
function codeFor(rows){
 if(!valid(rows))throw Error('Invalid city rule');
 return 'function cityPolicy(signal,effect){\n'+rows.map(([s,op,d,k,p,m],i)=>
  '  if(signal['+s+'] '+(op?'>=':'<')+' '+(d+1)/5+') effect('+[i,k,p+1,m].join(',')+');').join('\n')+'\n}'
}
const explain=r=>senses[r[0]]+(r[1]?' ≥ ':' < ')+((r[2]+1)*20)+'% → '+outputs[r[3]]+' ×'+(r[4]+1);
function design(parts,form){
 const t=parts.map(type),[a,b]=t.map(i=>physics[i]);
 const [mass,rigid,tight,area,flex]=a.map((n,i)=>n+b[i]);
 const axle=cap(Math.round((rigid+flex+area-mass+form*2)/6),2,7);
 const seal=cap(Math.floor((tight+area+rigid)/(6+form)),1,5);
 const hp=cap(8+rigid+Math.floor(flex/2)-form*2,8,32);
 return {t,form,axle,seal,hp,mass,area,flex,rigid,power:round((axle*area+seal*flex)/(mass+5)),key:t.join('.')+'.'+form}
}
const name=d=>(d.axle>=5?'Мельница':d.seal>=3?'Водосбор':'Дробилка')+' · '+d.axle+' лоп.';
const position=h=>({x:h.x-28,y:h.y+14});
function create({unit,act,back,finish,note,push,person,remember,step,openRoad,F,validateImport,names}){
 const get=w=>w.ego?.forge?.city;
 function birth(c,a){
  if(c.minds[a.id])return c.minds[a.id];
  return c.minds[a.id]={net:makeNet(Math.floor(rnd(c)*4294967296),9,6,4),xp:vec(4),lost:0,last:-1,job:-1,mentor:'',lastGain:0}
 }
 function enter(w,opt={}){
  if(w.v===600)return w;
  if(w.v!==500)throw Error('World not upgraded');
  w.v=600;
  const f=w.ego.forge;
  if(f){
   const c=f.city={since:w.tick,seed:(w.seed^0x610205)>>>0,auto:true,on:opt.on!==false,train:opt.train!==false,recall:opt.recall!==false,
    minds:{},teams:vec(8,()=>({head:'',site:null,next:w.tick+1,trust:0,locked:0,actions:0,visits:0,charge:0,cache:[[],[]],stored:0,given:0,pumped:0,partners:vec(8),builds:0})),
    net:makeNet(w.seed^0x751306,10,8,sum(axes)+2),rules:[],meters:[],prior:null,pending:null,edition:0,
    next:w.day+(w.day?2:4),events:[],history:[],memory:[],drawings:[],supply:[],counters:Object.fromEntries(counts.map(k=>[k,0]))};
   for(const a of w.people)birth(c,a);
   if(w.day&&f.installed.length>1&&f.auto)f.next=Math.min(f.next,w.day+1);
  }
  return w
 }
 function retire(w,a){
  const c=get(w);if(!c)return;
  for(const z of c.teams)if(z.head===a.id)z.head='';
  delete c.minds[a.id]
 }
 function log(w,h,a,kind,msg){
  const c=get(w);push(c.events,{at:w.day,by:a?.id||'',i:h?.i??0,kind,msg},26);
  if(kind!==1||c.counters.worked<5)note(w,'ego',(h?h.name+' · ':'')+msg,a?.id||'',h?.i??0)
 }
 function conditions(w,h,n,a){
  const z=get(w).teams[h.i],d=z.site;
  return [cap(h.bin[0].length/(n*3+1)),cap(h.bin[1].length/(n*3+1)),cap(h.bin[2].length/10),cap(n/8),
   d?round(1-d.hp/d.model.hp):1,cap((h.wild[0]+h.wild[1])/48),cap(sum(z.partners)/10),cap(1-(a?.energy??60)/100)]
 }
 function active(c,s){
  const buffs=[0,0,0,0,0,0],matches=[];
  const effect=(i,k,p,m)=>{matches.push(i);buffs[k]=Math.min(5,buffs[k]+p)};
  if(c.rules.length&&root.GenesisCityScript&&eq(c.rules,root.GenesisCityScript.rows))root.GenesisCityScript.run(s,effect);
  else c.rules.forEach(([j,o,d,k,p,m],i)=>{if(o?s[j]>=(d+1)/5:s[j]<(d+1)/5)effect(i,k,p+1,m)});
  return {buffs,matches}
 }
 function ballot(w,h,z){
  const c=get(w),all=w.people.filter(a=>a.home===h.i&&a.age>=5);
  const merit=a=>a.trust*.25+sum(c.minds[a.id].xp)+c.minds[a.id].xp[3]*1.45;
  const head=all.sort((a,b)=>merit(b)-merit(a))[0]?.id||'';
  if(head!==z.head){
   z.head=head;
   if(head){c.counters.leaders++;log(w,h,all[0],4,head+' возглавил бригаду · участников '+all.length)}
  }
 }
 function pairs(w,h,z,buff){
  const list=h.bin[2].slice().sort((a,b)=>!!b.special-!!a.special).slice(0,7);
  let top=null;
  for(let l=0;l<list.length;l++)for(let r=l+1;r<list.length;r++)for(let form=0;form<3;form++){
   const parts=[list[l],list[r]],model=design(parts,form);
   const gain=model.power+.13*model.hp+(h.wild[1]<h.wild[0]?model.seal*1.1:0)+buff[4]*model.axle*.16+buff[5]*model.seal*.5+parts.filter(x=>x.special).length*2
    +(get(w).drawings.some(v=>v.key===model.key)?0:2.5);
   const grade=rank800([gain,model.power,model.axle,model.hp/4,model.seal,model.flex/2]);
   if(!top||grade>top.gain)top={gain:grade,parts,model}
  }
  return top
 }
 function partner(w,h,z,n){
  if(w.isolated||!w.aid||z.locked>w.day||n<1)return;
  let best;
  for(const d of w.homes)if(d!==h&&d.active&&openRoad(w,h.i,d.i)&&get(w).teams[d.i].locked<=w.day){
   const b=w.people.filter(a=>a.home===d.i).length;
   for(let k=0;k<3;k++)for(let ask=0;ask<3;ask++){
    if(k===ask||h.bin[k].length<=(k===2?3:n+2)||d.bin[k].length>=d.limit||h.bin[ask].length>=h.limit||d.bin[ask].length<=(ask===2?2:b+1))continue;
    const spread=h.bin[k].length-d.bin[k].length+d.bin[ask].length-h.bin[ask].length;
    const value=spread+Math.min(2,z.partners[d.i]*.25);
    if(spread>1&&(!best||value>best.value))best={value,d,k,ask}
   }
  }
  return best
 }
 function attempt(w,h,a,n,peers){
  const c=get(w);
  if(!c?.on||!w.tech||a.age<5||a.energy<30||a.health<4)return false;
  const z=c.teams[h.i],site=z.site;
  if(z.next>w.tick||peers.some(x=>x.work?.kind==='city600'))return false;
  if(!z.head)ballot(w,h,z);
  const m=c.minds[a.id],s=conditions(w,h,n,a),{buffs:b,matches}=active(c,s),raw=h.bin[2];
  const canBuild=raw.length>=2&&(!site||site.hp===0||site.age>=16&&raw.some(t=>t.special));
  const canRun=!!site?.hp&&(h.wild[0]>0||h.wild[1]>0||h.bin[0].length>n&&h.bin[1].length>n);
  const trade=site&&partner(w,h,z,n);
  const pupil=site&&w.teach&&peers.find(q=>q!==a&&q.age>=3&&q.energy>24&&!q.work&&sum(c.minds[q.id].xp)<sum(m.xp));
  const can=[canBuild,canRun,!!trade,!!pupil];
  if(!can.some(Boolean))return false;
  const t=forward(m.net,[...s,+!!site]),pref=[site?1:4,1.05,1.05,.35];
  const logits=t.logits.map((v,i)=>can[i]?v+pref[i]+b[i]*.62+Math.min(.65,m.xp[i]*.04):-Infinity);
  const {k,grad}=draw(m.net,logits);t.grad=grad;delete t.logits;
  const more={action:k,policy:t,load:[],matches,edition:c.edition,boost:b};
  let target=position(h),reason='Выбор '+a.id+' · опыт '+m.xp[k],verb;
  if(k===0){
   const plan=pairs(w,h,z,b);if(!plan)return false;
   more.load=plan.parts;more.form=plan.model.form;
   for(const p of plan.parts)raw.splice(raw.indexOf(p),1);
   verb='Строит · '+name(plan.model);reason=plan.model.t.map(i=>materials[i]).join(' + ');
  }else if(k===1){
   verb='Запускает · '+name(site.model);reason='В работе узел №'+site.parts[0].n
  }else if(k===2){
   const {d,k:g,ask}=trade;
   target=d;more.dest=d.i;more.ask=ask;more.k=g;
   more.load=[h.bin[g].pop()];verb='Идёт на обмен · '+d.name;reason='Меняет груз №'+more.load[0].n
  }else{
   more.student=pupil.id;target=pupil;verb='Передаёт опыт · '+pupil.id;
   act(w,pupil,'rest',pupil,'Наблюдает за мастером',a.id+' показывает приём')
  }
  z.next=w.tick+Math.max(65,116-4*b[k]);z.actions++;c.counters.actions++;
  act(w,a,'city600',target,verb,reason,more);
  if(k===3)pupil.work.end=a.work.end+1;
  return true
 }
 function arrive(w,h,a,j){
  const c=get(w),z=c.teams[h.i],S=c.counters,m=c.minds[a.id],k=j.action;
  let msg='',gain=-.7,result=0;
  if(k===0){
   const d=design(j.load,j.form);
   if(z.site){h.bin[2].push(...z.site.parts);S.rebuilt++}
   z.site={model:d,parts:j.load,hp:d.hp,age:0,by:a.id,start:w.day,out:0,meals:0,owner:h.i};
   j.load=[];S.made++;z.builds++;
   if(!c.drawings.some(x=>x.key===d.key))push(c.drawings,{key:d.key,by:a.id,i:h.i,day:w.day},48);
   result=1;gain=cap(.2+d.power/18,.2,.9);
   msg=a.id+' собрал «'+name(d)+'» из деталей '+d.t.map((x,i)=>materials[x]+' №'+z.site.parts[i].n).join(' и ');remember(a,2)
  }else if(k===1){
   const site=z.site;
   if(site&&site.hp){
    const b=j.boost,D=site.model,stock=w.commons.towns[h.i],people=w.people.filter(p=>p.home===h.i).length;
    const wind=1+((w.phase+w.day+7*h.i)%5),turn=Math.min(4,1+Math.floor((D.power+wind+b[4]+Math.min(3,m.xp[1]/5))/7));
    const need=h.bin[1].length-b[5]<h.bin[0].length?1:0;
    const first=need?D.seal:D.axle,limit=Math.min(turn,first);
    for(let t=0;t<limit;t++){
     const choice=t%2?1-need:need;
     const which=[choice,1-choice].find(i=>h.wild[i]>0&&h.bin[i].length<h.limit);
     if(which===undefined)break;
     h.wild[which]--;h.bin[which].push(unit(w,which,h.i,a.id,0,'wheel-'+site.parts[0].n));
     result++;w.totals.harvest++;h.harvest++
    }
    const batch=Math.min(1+Math.floor((b[1]+D.seal)/4),h.bin[0].length,h.bin[1].length,people-stock.meals.length);
    let made=0;
    for(let i=0;i<batch;i++){
     const food=h.bin[0].shift(),water=h.bin[1].shift();
     food.cook=a.id;food.kitchen=w.day;food.drink=water.n;food.warm=D.seal+wind>=5;
     stock.meals.push(food);w.spent++;w.totals.consumed++;w.commons.stats.meals++;made++;
    }
    z.charge=Math.min(18,z.charge+1+Math.floor(D.axle/3));site.hp--;site.age++;site.out+=result;site.meals+=made;
    S.worked++;S.produced+=result;S.cooked+=made;
    gain=cap((result+made-1)*.34,-.7,.95);
    msg=a.id+' · '+name(D)+' · добыто '+result+' · готово порций '+made;
    result+=made;remember(a,0)
   }else msg='Механизм требует замены'
  }else if(k===2){
   const dest=w.homes[j.dest],other=c.teams[j.dest];
   if(!j.returning){
    const dist=w.people.filter(v=>v.home===dest.i).length;
    const safe=dest.active&&openRoad(w,h.i,dest.i)&&dest.bin[j.ask].length>(j.ask===2?1:dist+1)&&dest.bin[j.k].length<dest.limit;
    const favoured=z.partners[dest.i]>0||j.boost[2]>1||dest.rule!==1||dest.bin[j.k].length<dest.bin[j.ask].length;
    const cargo=j.load[0];
    if(safe&&favoured){
     const payment=dest.bin[j.ask].pop();cargo.owner=dest.i;dest.bin[j.k].push(cargo);
     j.load=[payment];j.barter=true;j.sent=cargo.n;
     if(!z.partners[dest.i]&&z.trust<0)S.peace++;
     z.partners[dest.i]++;other.partners[h.i]++;other.visits++;z.trust=cap(z.trust+1,-6,12);
     S.deals++;S.goods+=2
    }else{
     z.locked=w.day+2;z.trust=cap(z.trust-1,-6,12);S.disputes++;S.failed++;a.trust-=.1;
     j.barter=false
    }
    back(w,a,j,h);a.job=j.barter?'Несёт оплату домой':'Возвращает груз после спора';return
   }
   const payment=j.load.shift();payment.owner=h.i;h.bin[payment.k].push(payment);
   if(j.barter){gain=.88;result=2;msg=a.id+' · обмен с '+dest.name+' · №'+j.sent+' на №'+payment.n;remember(a,3)}
   else msg=dest.name+' отказался от сделки. Груз №'+payment.n+' вернулся';
  }else{
   const p=person(w,j.student);
   if(p&&p.home===a.home&&w.teach){
    const other=c.minds[p.id],part=argmax(m.xp);
    if(c.train)for(const key of ['a','b'])for(const [i,row] of other.net[key].entries())for(let l=0;l<row.length;l++)row[l]=round(.8*row[l]+.2*m.net[key][i][l]);
    other.mentor=a.id;other.xp[part]++;S.classes++;a.trust+=.2;S.taught++;
    msg=a.id+' → '+p.id+' · передал приём · '+professions[part];
    gain=.5;result=1;remember(a,4)
   }else msg='Ученик уже ушёл'
  }
  if(c.train){learn(m.net,j.policy,gain);S.lessons++}
  m.last=w.day;m.job=k;m.lastGain=round(gain);
  if(gain>0)m.xp[k]++;else m.lost++;
  if(c.edition===j.edition)for(const i of j.matches){
   const r=c.meters[i];r[0]++;r[1]+=result;r[2]=round(r[2]+gain)
  }
  log(w,h,a,k,msg);finish(w,a,msg)
 }
 // Charge is earned only by doing work. Recover part of the natural overflow
 // which would otherwise be clipped to a stock of 32. Each stored unit is unique.
 function reserve(w,h,n,overflow){
  const c=get(w);if(!c?.on||!w.tech)return;
  const z=c.teams[h.i];if(!z.site)return;
  const {by,model}=z.site,ready=w.commons.towns[h.i].meals.length;
  const before=z.given+z.pumped;
  const draw=(k,from)=>{
   z.charge--;w.totals.harvest++;h.harvest++;
   return unit(w,k,h.i,by,0,from+'-'+z.site.parts[0].n)
  };
  for(const k of [0,1]){
   const store=z.cache[k],bin=h.bin[k];
   while(store.length&&bin.length+ready<n){bin.push(store.shift());z.given++}
   let limit=k?model.seal:model.axle;
   while(z.charge&&limit>0&&h.wild[k]&&bin.length+ready<n){
    h.wild[k]--;bin.push(draw(k,'urgent'));limit--;z.pumped++
   }
   // Water storage scales with sealed area. Every replacement leaves its
   // filled containers in the settlement, but adds no free water.
   let excess=Math.min(overflow[k],k?model.seal:1);
   while(excess>0&&z.charge>3&&store.length<(k?3+model.seal*3+Math.min(z.builds*2,8):3+model.axle)){
    excess--;
    store.push(draw(k,'surplus'));z.stored++
   }
  }
  if(z.given+z.pumped>before)log(w,h,null,8,'Перед ужином добавлено из запаса и источника · '+(z.given+z.pumped-before))
 }
 function summary(w){
  const d=get(w).counters;
  return {people:w.people.length,miss:w.commons.stats.shortMeals,dead:w.totals.hunger,
   meals:d.cooked,trades:d.deals,teach:d.classes,output:d.produced,disputes:d.disputes,work:d.worked,build:d.made,
   variety:get(w).drawings.length,wins:w.ego.stats.won,stress:0}
 }
 function change(v,base){
  for(const k in v)if(k!=='people')v[k]-=base[k];return v
 }
 function lack(w){
  let s=0;
  for(const h of w.homes)if(h.active){
   const n=w.people.filter(a=>a.home===h.i).length-w.commons.towns[h.i].meals.length;
   for(const k of [0,1])s+=Math.max(0,n-h.bin[k].length)
  }
  return s
 }
 function apply(c,rows){c.rules=dupe(rows);c.meters=rows.map(()=>[0,0,0])}
 function run(raw,rows,days){
  const w=JSON.parse(raw),c=get(w);for(const a of w.people)if(a.work?.kind==="city600")a.work.matches=[];apply(c,rows);
  const before=summary(w);let stress=0,hits=0;
  for(let i=0;i<days*120&&!w.ended;i++){
   step(w,true);
   if(i%120===119)stress+=lack(w)
  }
  validateImport(w);
  for(const m of c.meters)hits+=m[0];
  return {...change(summary(w),before),stress,hits}
 }
 const score=(a,b)=>round(42*(a.miss-b.miss)+180*(a.dead-b.dead)+12*(b.people-a.people)+1.35*(a.stress-b.stress)
  +.55*(b.meals-a.meals)+.28*(b.output-a.output)+1.9*(b.trades-a.trades)+.7*(b.teach-a.teach)
  +.6*(a.disputes-b.disputes)+.2*(b.wins-a.wins)+1.1*(b.variety-a.variety));
 const better=(a,b)=>b.people>0&&a.people<=b.people&&b.dead<=a.dead&&b.miss<=a.miss&&b.hits>0&&score(a,b)>.05;
 function pushChange(c,v){push(c.history,v,12)}
 function revert(w,manual=true){
  const c=get(w);if(!c?.prior)return false;
  const was=dupe(c.rules),prev=c.prior;c.pending=null;c.prior=null;
  apply(c,prev);c.edition++;c.counters.rolled++;
  if(manual)c.auto=false;
  c.next=w.day+12;
  pushChange(c,{day:w.day,why:manual?'manual':'rollback',rows:prev,old:was,edition:c.edition});
  log(w,null,null,6,manual?'Вернули предыдущие правила. Автопроекты на паузе.':'Результат ухудшился. Возврат к прежним правилам.');
  return true
 }
 function review(w){
  const c=get(w),p=c.pending;if(!p)return;
  p.stress+=lack(w);
  if(w.day<p.due)return;
  const live=change(summary(w),p.base);live.stress=p.stress;
  const bad=live.dead>p.control.dead||live.miss>p.control.miss||live.people+1<p.control.people||score(p.control,live)<-3;
  const t=c.history[0];if(t)t.actual={control:p.control,live,bad};
  c.pending=null;
  if(bad)revert(w,false);
  else log(w,null,null,6,'Повторная проверка пройдена · проект №'+c.edition+' остаётся')
 }
 function roundCity(w){
  const c=get(w),f=w.ego.forge,S=c.counters;
  const homes=w.homes.filter(x=>x.active);
  if(!homes.length)return;
  const inputs=vec(8);
  for(const h of homes){
   const features=conditions(w,h,w.people.filter(a=>a.home===h.i).length,null);
   features.forEach((x,i)=>inputs[i]+=x/homes.length)
  }
  const raw=JSON.stringify(w),pool=vec(3,()=>propose(c.net,inputs));
  const a=run(raw,c.rules,5);
  for(const v of pool){v.short=run(raw,v.rows,5);v.reward=score(a,v.short)}
  const mean=sum(pool.map(p=>Math.tanh(p.reward/6)))/pool.length;
  if(c.train)for(const t of pool)for(const record of t.tape)learn(c.net,record,(Math.tanh(t.reward/6)-mean)/t.tape.length**.5);
  pool.sort((l,r)=>Number(better(a,r.short))-Number(better(a,l.short))||r.reward-l.reward);
  const win=pool[0],test=better(a,win.short),days=test?10:5;
  const base=test?run(raw,c.rules,days):a,candidate=test?run(raw,win.rows,days):win.short;
  const ok=test&&better(base,candidate)&&!eq(c.rules,win.rows);
  const previous=dupe(c.rules);S.trials+=pool.length;S.research++;S.refused+=pool.length-Number(ok);
  c.next=w.day+(ok?21:c.rules.length?16:7);
  if(ok){
   c.prior=previous;apply(c,win.rows);
   c.edition++;S.releases++;S.blocks+=c.rules.length;
   c.pending={due:w.day+14,control:run(raw,previous,14),base:summary(w),stress:0};
   log(w,null,null,6,'Установлен проект №'+c.edition+' · новых условий '+c.rules.length)
  }
  pushChange(c,{day:w.day,old:previous,rows:win.rows,edition:c.edition,why:ok?'released':'rejected',days,a:base,b:candidate,score:score(base,candidate)})
 }
 function day(w,shadow){
  const c=get(w);if(!c||!c.on||w.ended)return;
  for(const h of w.homes)if(h.active){
   const z=c.teams[h.i];if(!z.head||w.day%7===0)ballot(w,h,z);
   if(z.trust<0&&w.day===z.locked){z.trust++;c.counters.peace++;log(w,h,null,5,'Бригада снова готова к обмену')}
  }
  if(shadow||!w.tech)return;
  review(w);
  if(!c.auto)return;
  if(w.day>=c.next&&!c.pending)roundCity(w)
 }
 // Compare the archived supply programs with the strongest fresh proposal.
 function recall(w,raw,base,win,span,passed){
  const f=w.ego.forge,c=get(w),unique=[];
  if(!c?.on||!c.recall||!f.code)return null;
  for(const old of f.installed)if(!eq(f.code,old.code)&&!unique.some(p=>eq(p.code,old.code)))unique.push(old);
  if(!unique.length)return null;
  const shortlist=[],book=[];
  const lookup=span===10?base:F.branch(raw,f.code,10);
  for(const x of unique){
   const v=F.branch(raw,x.code,10),ok=F.better(lookup,v);
   c.counters.archives++;
   book.push({when:x.day,s:F.score(lookup,v),pass:ok});
   if(ok)shortlist.push({when:x.day,code:x.code,value:F.score(lookup,v)})
  }
  const best=shortlist.sort((a,b)=>b.value-a.value)[0];let result=null;
  if(best){
   const days=w.isolated?45:30,a=F.branch(raw,f.code,days),b=F.branch(raw,best.code,days);
   let newScore=null;
   if(passed)newScore=F.score(a,F.branch(raw,win.code,days));
   if(F.better(a,b)&&(newScore===null||F.score(a,b)>newScore)){
    c.counters.picked++;result={a,b,days,when:best.when,code:best.code};
    log(w,null,null,7,'EGO вернул проект дня '+(best.when+1)+' · дефицит '+a.stress+' → '+b.stress)
   }
   book.find(x=>x.when===best.when).long=[F.score(a,b),newScore]
  }
  push(c.supply,{day:w.day,book,chosen:result?.when??-1},10);
  return result
 }
 function validate(w,check,units){
  const c=get(w);
  if(w.v!==600||!w.ego.forge){check(c===undefined&&!w.people.some(a=>a.work?.kind==='city600'),'future works');return}
  const hist=(x,limit)=>Array.isArray(x)&&x.length<=limit;
  const id=t=>typeof t==='string'&&/^(A|B|[UCI]\d{1,7}|P[012])$/.test(t);
  const nums=(a,n,lo,hi)=>shape(a,n)&&a.every(t=>Number.isFinite(t)&&t>=lo&&t<=hi);
  const mat=(a,n,k)=>shape(a,n)&&a.every(row=>nums(row,k,-4,4));
  const net=(m,n,h,k)=>m&&nat(m.seed)&&m.seed<4294967296&&nat(m.steps)&&mat(m.a,h,n+1)&&mat(m.b,k,h+1);
  const rows=x=>shape(x,0)||valid(x),time=n=>nat(n)&&n<=w.day,flag=b=>typeof b==='boolean';
  check(c&&nat(c.since)&&c.since<=w.tick&&nat(c.seed)&&c.seed<4294967296&&['auto','on','train','recall'].every(k=>flag(c[k]))&&nat(c.edition)&&nat(c.next),'workshop state');
  check(net(c.net,10,8,sum(axes)+2)&&rows(c.rules)&&(!c.prior||rows(c.prior))&&shape(c.meters,c.rules.length)&&c.meters.every(r=>nums(r,3,-1e10,1e10)&&nat(r[0])&&nat(r[1])),'workshop generator');
  const d=c.counters;
  check(counts.every(k=>nat(d[k]))&&d.trials===d.releases+d.refused&&d.releases+d.rolled===c.edition&&d.research*3===d.trials&&d.goods===d.deals*2,'workshop totals');
  const metrics=v=>v&&'people miss dead meals trades teach output disputes work build wins stress'.split(' ').every(k=>nat(v[k]))&&Number.isSafeInteger(v.variety);
  const p=c.pending;
  check(!p||nat(p.due)&&nat(p.stress)&&metrics(p.control)&&metrics(p.base)&&c.prior,'pending review');
  check(hist(c.history,12)&&c.history.every(v=>time(v.day)&&rows(v.rows)&&rows(v.old)&&nat(v.edition)&&(!v.actual||v.why==='released'&&metrics(v.actual.control)&&metrics(v.actual.live)&&flag(v.actual.bad))&&
    (['manual','rollback'].includes(v.why)||['released','rejected'].includes(v.why)&&[5,10].includes(v.days)&&metrics(v.a)&&metrics(v.b)&&v.score===score(v.a,v.b)&&
     (v.why!=='released'||better(v.a,v.b)))),'city history');
  check(hist(c.supply,10)&&c.supply.every(x=>time(x.day)&&hist(x.book,5)&&x.book.every(t=>time(t.when)&&Number.isFinite(t.s)&&flag(t.pass))&&(time(x.chosen)||x.chosen===-1)),'supply history');
  check(hist(c.events,26)&&c.events.every(t=>time(t.at)&&nat(t.kind)&&typeof t.msg==='string'&&t.msg.length<=255&&!!w.homes[t.i])&&hist(c.drawings,48)&&c.drawings.every(t=>typeof t.key==='string'&&t.key.length<20&&id(t.by)&&time(t.day)),'workshop journal');
  check(Object.keys(c.minds).length===w.people.length&&shape(c.teams,8),'workshop roster');
  for(const a of w.people){
   const m=c.minds[a.id];check(m&&net(m.net,9,6,4)&&shape(m.xp,4)&&m.xp.every(nat)&&nat(m.lost)&&(!m.mentor||id(m.mentor))&&Number.isFinite(m.lastGain),'private mind');
   const j=a.work;
   if(j?.kind!=='city600')continue;
   check(nat(j.action)&&j.action<4&&nums(j.policy?.h,6,-1,1)&&nums(j.policy.x,9,0,1)&&nums(j.policy.grad,4,-1,1)&&nums(j.boost,6,0,5)&&
    nat(j.edition)&&j.edition<=c.edition&&hist(j.matches,5)&&j.matches.every(t=>nat(t)&&t<(j.edition===c.edition?c.rules.length:5)),'private decision');
   check(j.action===0?shape(j.load,2)&&j.load.every(t=>t.k===2)&&nat(j.form)&&j.form<3:
    j.action===2?shape(j.load,1)&&nat(j.dest)&&!!w.homes[j.dest]&&nat(j.ask)&&j.ask<3&&nat(j.k)&&j.k<3&&j.ask!==j.k&&j.load[0].k===(j.barter?j.ask:j.k):
    !j.load.length&&(j.action!==3||id(j.student)),'workshop cargo')
  }
  for(const [i,z] of c.teams.entries()){
   const s=z.site;
   check(shape(z.partners,8)&&z.partners.every((v,k)=>nat(v)&&v===c.teams[k].partners[i])&&(!z.head||id(z.head))&&
    ['locked','next','visits','actions','builds'].every(k=>nat(z[k]))&&Number.isFinite(z.trust),'workshop team');
   check(nat(z.charge)&&z.charge<=18&&nat(z.stored)&&nat(z.given)&&nat(z.pumped)&&shape(z.cache,2)&&hist(z.cache[0],10)&&hist(z.cache[1],26)&&z.stored-z.given===z.cache[0].length+z.cache[1].length,'reserve');
   units(z.cache[0],0);units(z.cache[1],1);
   if(!s)continue;
   check(s.owner===i&&shape(s.parts,2)&&id(s.by)&&time(s.start)&&nat(s.model.form)&&s.model.form<=2&&eq(design(s.parts,s.model.form),s.model)&&
    nat(s.out)&&nat(s.meals)&&nat(s.hp)&&nat(s.age)&&s.hp+s.age===s.model.hp,'workshop design');
   units(s.parts,2)
  }
 }
 return {get,enter,reserve,birth,retire,attempt,arrive,day,validate,valid,codeFor,explain,materials,physics,professions,senses,outputs,instruments,score,better,run,roundCity,revert,position,recall,design,type,name,active,conditions,forward}
}
root.GenesisCity=create;if(typeof module!=='undefined')module.exports=create
})(globalThis);
