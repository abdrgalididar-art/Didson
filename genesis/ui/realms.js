// Genesis 51.0–60.0 · local societies. No timers, storage access or randomness.
(function(root){
'use strict';
const kinds=['food','water'],names=['Роща','Ключ','Остров'],titles=['Делись первым','Береги запас'];
const home=i=>({x:[276,79,180][i],y:[178,111,226][i]});
const cap=(x,n=1e7)=>Number.isSafeInteger(x)&&x>=0&&x<=n?x:0;
const id=x=>typeof x==='string'&&/^(A|B|C[1-9]\d{0,5}|P[012])$/.test(x);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const num=(x,n=360)=>Number.isFinite(x)&&x>=0&&x<=n?x:0;
const safeList=(a,n)=>Array.isArray(a)?a.slice(0,n):[];
const town=i=>({leader:null,votes:0,short:0,rule:i%2,founder:null,teacher:null,taught:0,stock:[],harvest:0,failed:0,patch:i===2?0:2});
const stats=['elections','changes','moves','splits','trades','lost','lessons','dissent','treaties','births','visits','arrivals','inherit','swaps'];
function fresh(){
 return {version:1,serial:0,homes:[town(0),town(1),town(2)],people:{},jobs:{},log:[],stats:Object.fromEntries(stats.map(k=>[k,0])),
   accord:0,until:0,port:{open:false,remote:true,last:0,turn:0,envoys:[]}};
}
const record=(w,msg)=>{const r=w.life.realms;r.log.unshift({tick:w.tick,msg});r.log.length=Math.min(50,r.log.length)};
const roster=w=>[w,...(root.originSolo?.(w)?[]:[w.peer]),...w.life.population.members].filter(Boolean);
const who=(w,c)=>c===w?'A':c===w.peer?'B':c.id;
const resident=(w,k)=>k==='A'?w:k==='B'?w.peer:w.life.population.members.find(c=>c.id===k);
const members=(r,i)=>Object.keys(r.people).filter(k=>r.people[k].home===i);
const stock=(t,kind)=>t.stock.filter(o=>o.kind===kind).length;
function make(r,i,kind,by){
 if(r.serial>=9999999||r.homes[i].stock.length>=16)return false;
 r.homes[i].stock.push({n:++r.serial,origin:i,kind,by});return true;
}
function withdraw(t,kind){
 const index=t.stock.findIndex(x=>x.kind===kind);
 return index<0?null:t.stock.splice(index,1)[0];
}
function reconcile(r){
 for(const u of Object.values(r.people))if(u.voice&&r.people[u.voice]?.home!==u.home)u.voice=null;
 for(let i=0;i<2;i++){
  const h=r.homes[i];
  if(h.leader&&r.people[h.leader]?.home!==i)h.leader=null;
  h.votes=h.leader?members(r,i).filter(k=>r.people[k].voice===h.leader).length:0;
 }
}
function sync(w){
 const r=w.life.realms;
 for(const k of Object.keys(r.people)){
   if(resident(w,k))continue;
   const p=r.people[k],children=w.life.population.members.filter(c=>c.parent===k);
   if(children.length){
    const child=children[0],heir=r.people[child.id];
    if(heir){heir.legacy+=p.legacy+1;r.stats.inherit++;
     if(p.property){if(!heir.property)heir.property=p.property;else r.homes[heir.home].stock.push(p.property)};
     if(heir.custom===null&&p.custom!==null){heir.custom=p.custom;heir.from=k}
     record(w,k+' → '+child.id+' · семейный опыт, поколение '+child.generation)}
   }
   if(p.property&&!children.length)r.homes[p.home].stock.push(p.property);
   cancel(w,k,'перевозчик выбыл');delete r.people[k];
 }
 for(const c of roster(w)){
  const k=who(w,c);if(r.people[k])continue;
  const parent=r.people[c.parent];
  const i=parent?.home??0;
  r.people[k]={home:i,score:0,voice:null,custom:null,from:null,legacy:0,moved:0,last:w.tick,acts:0};
  if(parent){r.stats.births++;if(parent.custom!==null){
    r.people[k].custom=parent.custom;r.people[k].from=c.parent;r.stats.lessons++;
    record(w,c.parent+' → '+k+' · семейный обычай «'+titles[parent.custom]+'»')
  }}
 }
 reconcile(r);
}
function enable(w){
 if(!w.life?.population||w.life.realms)return false;
 w.life.realms=fresh();sync(w);record(w,'Роща · жители начали вести общий запас');return true;
}
function reward(r,k,n){
 const p=r.people[k];if(p){p.score=Math.max(-24,Math.min(48,p.score+n));if(n>0)p.acts++}
}
function elect(w,i){
 const r=w.life.realms,h=r.homes[i],ids=members(r,i),old=h.leader;
 if(!ids.length){h.leader=null;h.votes=0;return}
 const votes={};
 for(const k of ids){
  const voter=r.people[k],c=resident(w,k);
  let best=null,mark=0;
  for(const a of ids){
   if(a===k||!r.people[a].acts)continue;
   const u=r.people[a],rel=(w.life.origin||w.life.community)?.pairs?.[[a,k].sort().join('.')];
   const merit=u.score+Math.max(-5,Math.min(5,(rel?.trust||0)/12))+(c?.parent===a?1:0)+(voter.voice===a?.6:0)+(u.custom!==null&&u.custom===voter.custom?1:0);
   if(merit>mark){mark=merit;best=a}
  }
  voter.voice=best;if(best)votes[best]=(votes[best]||0)+1;
 }
 const winner=Object.keys(votes).sort((a,b)=>votes[b]-votes[a]||r.people[b].score-r.people[a].score||a.localeCompare(b))[0];
 h.votes=votes[winner]||0;h.leader=h.votes>=Math.max(1,Math.ceil(ids.length/3))?winner:null;
 if(old!==h.leader){
  if(h.leader)r.stats.elections++;
  if(old)r.stats.changes++;
  record(w,names[i]+' · '+(old?old+' утратил поддержку. ':'')+(h.leader?'За '+h.leader+' · '+h.votes+' из '+ids.length:'Нет согласия о лидере'));
 }
 if(h.leader&&r.people[h.leader].custom!==null&&h.rule!==r.people[h.leader].custom&&h.short>4&&ids.filter(k=>r.people[k].custom===r.people[h.leader].custom).length>ids.length/2){
   h.rule=r.people[h.leader].custom;record(w,names[i]+' · '+h.leader+' предложил «'+titles[h.rule]+'»');
 }
}
function learn(w,k){
 const r=w.life.realms,p=r.people[k],h=r.homes[p.home],c=resident(w,k);
 if(p.custom===h.rule)return;
 const teacher=members(r,p.home).find(a=>a!==k&&r.people[a].custom===h.rule&&dist(c,resident(w,a))<=19);
 if(!teacher&&members(r,p.home).some(a=>a!==k&&r.people[a].custom===h.rule))return;
 if(!teacher&&(!p.acts||p.custom!==null))return;
 if(p.custom!==null&&c.traits?.caution>1&&h.short>=1){
   if(w.tick-p.last>=360){p.last=w.tick;r.stats.dissent++;record(w,k+' сохраняет прежний обычай из-за нехватки запасов')}
   return;
 }
 p.custom=h.rule;p.from=teacher||k;
 if(!h.founder)h.founder=k;
 if(teacher){h.teacher=teacher;h.taught++;r.stats.lessons++}
 record(w,(teacher?teacher+' → '+k:k)+' · «'+titles[h.rule]+'»');
}
function cancel(w,k,why){
 const r=w.life.realms,j=r.jobs[k];if(!j)return;
 if(j.cargo){
  // A full depot keeps its incoming crate in the same warehouse, above the production ceiling.
  r.homes[j.src].stock.push(j.cargo);r.stats.lost++;
  record(w,k+' · груз №'+j.cargo.n+' вернулся в '+names[j.src]+' · '+why);
 }
 delete r.jobs[k];
}
function route(w,k){
 const r=w.life.realms,p=r.people[k],src=p.home,dst=1-src,t=r.homes[src],b=r.homes[dst];
 if(!members(r,dst).length||!t.leader||!b.leader||r.jobs[k]||w.tick<r.until)return null;
 const reserve=(p.custom??t.rule)===1?3:1;
 const kind=kinds.find(g=>stock(t,g)>reserve&&stock(b,g)<3&&stock(t,g)-stock(b,g)>=2);
 if(!kind||Object.values(r.jobs).some(j=>j.kind===kind&&j.dst===dst))return null;
 const cost=dist(home(src),home(dst))*.025,actor=resident(w,k);
 if(actor.fatigue+cost>=42||b.stock.length>=16)return null;
 return {src,dst,kind,cost};
}
function act(w,c,walk){
 const r=w.life.realms,k=c.id,p=r?.people[k];if(!p||w.tick-c.born<120)return false;
 const i=p.home,t=r.homes[i],max=Math.max(c.hunger,c.thirst,c.fatigue);
 let j=r.jobs[k];
 if(j&&w.tick-j.start>360){cancel(w,k,'истекло время');return false}
 if(max>=48)return false;
 if(!j){
  if(max>=35||w.tick%12!==0||w.tick-p.last<100)return false;
  const other=1-i,peers=members(r,i),there=members(r,other);
  const dissident=t.leader&&p.voice!==t.leader&&peers.length>3;
  const better=!there.length||r.homes[other].short<t.short||there.length+2<peers.length;
  if(peers.length>=4&&k!==t.leader&&(!p.moved||w.tick-p.moved>1200)&&better&&(t.short>=2||dissident&&t.failed>=2)&&!Object.values(r.jobs).some(x=>x.type==='move')){
    j={type:'move',src:i,dst:other,start:w.tick,reason:dissident?'спор':'дефицит'};
  }else{
   const deal=route(w,k);
   if(deal)j={...deal,type:'trade',start:w.tick};
   else if(t.stock.length<12||dist(c,home(i))>55)j={type:'work',src:i,dst:i,start:w.tick};
  }
  if(!j)return false;r.jobs[k]=j;
 }
 const target=home(j.type==='trade'&&!j.cargo?j.src:j.dst);
 c.goal='gather';const before=dist(c,target);
 if(!walk(c,target)){
  if(j.cargo){
   const method=r.settlement?.stats.exports?design(r.settlement.sent):null;
   const factor=1-.05*(method?.[j.kind]||0);
   c.fatigue=Math.min(100,c.fatigue+.025*factor*Math.max(0,before-dist(c,target)));
  }
  return true;
 }
 if(j.type==='trade'&&!j.cargo){
   const keep=(p.custom??t.rule)===1?3:1;
   const dest=r.homes[j.dst];
   if(!t.leader||!dest.leader||w.tick<r.until||stock(t,j.kind)<=keep||dest.stock.length>=16||
      stock(dest,j.kind)>=3||stock(t,j.kind)-stock(dest,j.kind)<2||!members(r,j.dst).length){cancel(w,k,'запас исчерпан');return false}
   j.cargo=withdraw(t,j.kind);return true;
 }
 if(j.type==='move'){
   if(members(r,i).length<=2){cancel(w,k,'осталось мало соседей');return false}
   const first=!members(r,j.dst).length;
   p.home=j.dst;p.moved=w.tick;p.voice=null;
   if(t.leader===k)t.leader=null;
   r.stats.moves++;if(first)r.stats.splits++;
   record(w,k+' · '+names[i]+' → '+names[j.dst]+' · '+j.reason+' · родитель '+c.parent+(p.property?' · личный запас №'+p.property.n:''));
 }else if(j.cargo){
   const dest=r.homes[j.dst];
   if(!members(r,j.dst).length||dest.stock.length>=16){cancel(w,k,'нет получателя или места');return true}
   dest.stock.push(j.cargo);r.stats.trades++;reward(r,k,4);
   if(!r.accord&&w.tick>=r.until){r.stats.treaties++;record(w,'Роща и Ключ · договор об обмене')}
   r.accord=w.tick>=r.until?1:0;
   record(w,k+' доставил '+(j.kind==='food'?'пищу':'воду')+' №'+j.cargo.n+' · '+names[j.src]+' → '+names[j.dst]);
 }else{
   const kind=i?'water':'food';
   const spring=i?w.life.spring:w.life.grove;
   if(stock(t,kind)<12&&(t.patch>0||spring?.supply>=2)&&make(r,i,kind,k)){
    if(t.patch)t.patch--;else spring.supply--;
    t.harvest++;reward(r,k,2);
    if(!p.property&&stock(t,kind)>=4)p.property=t.stock.pop();
   }
   learn(w,k);
 }
 p.last=w.tick;delete r.jobs[k];return true;
}
function feed(w,c){
 const r=w.life.realms,p=r?.people[c.id];if(!p)return false;
 const t=r.homes[p.home],kind=c.thirst>=c.hunger?'water':'food',need=kind==='food'?'hunger':'thirst';
 if(c[need]<36||dist(c,home(p.home))>12||!stock(t,kind))return false;
 const o=withdraw(t,kind);c[need]=Math.max(0,c[need]-36);c[kind]++;reward(r,o.by,1);return true;
}
function after(w){
 const r=w.life.realms;if(!r)return;
 sync(w);
 for(const [k,j] of Object.entries(r.jobs))if(w.tick-j.start>360)cancel(w,k,'другая работа или отдых');
 if(w.tick%120)return;
 for(let i=0;i<2;i++){
  const h=r.homes[i],people=members(r,i);
  // A local orchard or well is finite, with a slower recovery in the lean season.
  const lean=Math.floor(w.tick/1440)%4===(i?1:3);
  if(w.tick%(lean?360:120)===0)h.patch=Math.min(4,h.patch+1);
  if(!people.length)continue;
  // A large depot spends some of its surplus on communal upkeep.
  if(h.stock.length>=12&&w.tick%240===0){
   const use=i?'water':'food';if(stock(h,use)>4)withdraw(h,use);
  }
  const low=kinds.some(g=>stock(h,g)<Math.ceil(people.length/4));
  h.short=low?Math.min(100,h.short+1):0;
  if(low&&h.leader&&h.short%3===0){
    reward(r,h.leader,-4);h.failed++;
    if(r.accord&&h.failed%4===0){r.accord=0;r.until=w.tick+120;record(w,names[i]+' · недоверие из-за нехватки запасов, торговля приостановлена')}
  }
  if(w.tick%240===0)elect(w,i);
  if(w.tick%600===0)for(const k of people)r.people[k].score=Math.trunc(r.people[k].score*.8);
 }
 if(w.tick%240===0)portTurn(w);
 settlement(w);
}
// Island is a small second simulation under the same save, never a network endpoint.
// Receipts advance in the same synchronous action as the two physical transfers.
function receipt(w,n,local,remote){
 const r=w.life.realms,p=r.port,a=r.homes[0],b=r.homes[2];
 if(!p.open||!p.remote||local!==true||remote!==true||!Number.isSafeInteger(n)||n!==p.last+1||n>9999999)return false;
 if(!a.leader||stock(a,'food')<=(a.rule?3:1)||stock(b,'water')<2||stock(a,'water')>=4||stock(b,'food')>=4)return false;
 const left=withdraw(a,'food'),right=withdraw(b,'water');
 b.stock.push(left);a.stock.push(right);p.last=n;r.stats.swaps++;
 record(w,'Обмен №'+n+' · пища №'+left.n+' на Остров, вода №'+right.n+' в Рощу');
 return true;
}
function portTurn(w){
 const r=w.life.realms,p=r.port,b=r.homes[2];
 if(!p.open)return;
 p.turn++;
 if(!p.envoys.length){
  p.envoys=[{id:'P1',home:0,at:0,parent:r.homes[0].leader||'A',skill:0,returnAt:0},
   {id:'P2',home:2,at:2,parent:'P0',skill:0,returnAt:0}];
 }
 for(const e of p.envoys){
   if(e.returnAt&&p.turn>=e.returnAt){e.at=e.home;e.returnAt=0;record(w,e.id+' вернулся · '+names[e.home])}
   if(!e.returnAt&&r.homes[e.at].stock.length<12&&(e.at===2||r.homes[0].patch)&&make(r,e.at,e.at===2?'water':'food',e.id)){
     e.skill++;if(!e.at)r.homes[0].patch--;
   }
 }
 // The keeper draws water even when both envoys have moved away.
 if(stock(b,'water')<5&&make(r,2,'water','P0'))b.harvest++;
 if(p.turn%2===0){withdraw(b,'food');withdraw(b,'water')}
 if(!p.remote)return;
 const consent=stock(b,'water')>=2&&stock(b,'food')<4;
 const ok=receipt(w,p.last+1,!!r.homes[0].leader,consent);
 if(!ok)return;
 const guest=p.envoys[(p.last-1)%2];
 if(guest.returnAt)return;
 const dst=2-guest.home;
 const move=guest.skill>=4&&r.stats.swaps>=4&&stock(r.homes[dst],'food')+stock(r.homes[dst],'water')>r.homes[guest.home].stock.length;
 guest.at=dst;
 if(move){guest.home=dst;r.stats.arrivals++}
 else{guest.returnAt=p.turn+2;r.stats.visits++}
 record(w,guest.id+(move?' переселился · ':' в гостях · ')+names[dst]+' · опыт '+guest.skill);
}
function restore(w,old){
 if(old?.version!==1)return;
 const r=w.life.realms=fresh(),used=new Set();
 r.serial=cap(old.serial);r.accord=cap(old.accord,1);r.until=cap(old.until,w.tick+120);
 for(const k of Object.keys(r.stats))r.stats[k]=cap(old.stats?.[k]);
 const unit=x=>{
  if(!x||!cap(x.n,r.serial)||used.has(x.n)||!kinds.includes(x.kind)||!id(x.by)||![0,1,2].includes(x.origin))return null;
  used.add(x.n);return {n:x.n,origin:x.origin,kind:x.kind,by:x.by};
 };
 for(const c of roster(w)){
  const k=who(w,c),p=old.people?.[k];if(!p)continue;
  r.people[k]={home:cap(p.home,1),score:Number.isInteger(p.score)?Math.min(48,Math.max(-24,p.score)):0,voice:id(p.voice)?p.voice:null,
   custom:[0,1].includes(p.custom)?p.custom:null,from:id(p.from)?p.from:null,legacy:cap(p.legacy),moved:cap(p.moved,w.tick),last:cap(p.last,w.tick),acts:cap(p.acts)};
 }
 sync(w);
 for(let i=0;i<3;i++){
  const a=old.homes?.[i],t=r.homes[i];if(a?.patch!=null)t.patch=cap(a.patch,4);if(!a)continue;
  for(const key of ['votes','short','taught','harvest','failed'])t[key]=cap(a[key]);
  for(const key of ['founder','teacher'])t[key]=id(a[key])?a[key]:null;
  t.rule=cap(a.rule,1);t.leader=id(a.leader)&&r.people[a.leader]?.home===i?a.leader:null;
  t.stock=safeList(a.stock,32).map(unit).filter(Boolean);
 }
 for(const k of Object.keys(r.people)){
  const item=unit(old.people?.[k]?.property);if(item)r.people[k].property=item;
 }
 for(const c of w.life.population.members){
  const k=c.id,j=old.jobs?.[k];
  if(!j||j.src!==r.people[k].home||!['trade','move','work'].includes(j.type)||
    j.dst!==(j.type==='work'?j.src:1-j.src)||!Number.isSafeInteger(j.start)||j.start<0||j.start>w.tick||w.tick-j.start>360)continue;
  const data={type:j.type,src:j.src,dst:j.dst,start:j.start};
  if(j.type==='move')data.reason=j.reason==='спор'?'спор':'дефицит';
  if(j.type==='trade'){
   if(!kinds.includes(j.kind))continue;
   data.kind=j.kind;data.cost=dist(home(j.src),home(j.dst))*.025;
   if(j.cargo){const cargo=unit(j.cargo);if(!cargo||cargo.kind!==j.kind)continue;data.cargo=cargo}
  }
  r.jobs[k]=data;
 }
 const p=old.port;
 if(p){
  r.port.open=p.open===true;r.port.remote=p.remote===true;r.port.last=cap(p.last,9999999);r.port.turn=cap(p.turn);
  for(const e of safeList(p.envoys,2)){
   if(!e||!['P1','P2'].includes(e.id)||r.port.envoys.some(a=>a.id===e.id)||![0,2].includes(e.home)||![0,2].includes(e.at)||!id(e.parent))continue;
   r.port.envoys.push({id:e.id,at:e.at,home:e.home,parent:e.parent,skill:cap(e.skill),returnAt:cap(e.returnAt,r.port.turn+2)});
  }
 }
 reconcile(r);
 if(old.settlement)r.settlement=readSettlement(old.settlement,w.tick);
 r.log=safeList(old.log,50).filter(e=>e&&Number.isSafeInteger(e.tick)&&e.tick>=0&&e.tick<=w.tick&&typeof e.msg==='string').map(e=>({tick:e.tick,msg:e.msg.slice(0,180)}));
}
// Istok is an isolated demographic experiment. One turn per 120 ticks.
// No supplies arrive from the parent settlements.
const counts=['prototypes','upgrades','unsuitable','abandoned','gained','passed','pupilUse','second','fromLesson','born','dead','hunger','lessons','applied','continued','trials','better','rejected','short','adapted','saved','weather','grain','water','work','asked','failed','exports'];
const bounded=(a,max)=>Math.min(max,cap(a));
const triple=a=>[0,1,2].map(i=>bounded(a?.[i],1000));
function readSettlement(x,tick){
 const rows=[],seen=new Set();
 for(const a of safeList(x?.people,12)){
  if(!a||!cap(a.n)||seen.has(a.n))continue;
  seen.add(a.n);
  rows.push({n:a.n,parent:cap(a.parent,a.n-1),gen:cap(a.gen),age:bounded(a.age,100),health:bounded(a.health,6),
   rule:cap(a.rule,2),xp:bounded(a.xp,999),design:validPlan(a.design),pending:checkTrial(a,x),tested:cap(a.tested,15),teacher:cap(a.teacher),used:!!a.used,
   continued:!!a.continued,tries:cap(a.tries),last:cap(a.last),job:cap(a.job,6),dry:safeList(a.dry,48).filter(k=>cap(k,48)),cold:safeList(a.cold,48).filter(k=>cap(k,48)),bad:bounded(a.bad,5)});
 }
 const d={start:cap(x?.start,tick),day:cap(x?.day),seed:cap(x?.seed,4294967295),serial:Math.max(cap(x?.serial),...seen),
  parents:safeList(x?.parents,2).filter(id),people:rows,stock:triple(x?.stock),wild:triple(x?.wild),
  last:cap(x?.last),peak:bounded(x?.peak,12),deep:cap(x?.deep),next:cap(x?.next),sent:validPlan(x?.sent),best:validPlan(x?.best),
  methods:[...new Set(safeList(x?.methods,48).filter(i=>cap(i,48)))],
  advances:[...new Set(safeList(x?.advances,480).filter(n=>n>48&&validPlan(n)))],
  proofs:safeList(x?.proofs,12).filter(e=>e&&validPlan(e.plan)&&e.plan>48&&cap(e.by,cap(x.serial))&&cap(e.day,cap(x.day))&&
   nextPlan(e.base,e.part)===e.plan&&[0,1].includes(e.need)&&cap(e.old,12)&&cap(e.amount,12)>e.old&&
   e.amount<=4+design(e.plan)[e.need?'water':'food']&&e.old===4+design(e.base)[e.need?'water':'food'])
   .map(e=>({day:e.day,by:e.by,teacher:cap(e.teacher,cap(x.serial)),base:e.base,part:e.part,plan:e.plan,need:e.need,old:e.old,amount:e.amount})),
  stats:Object.fromEntries(counts.map(k=>[k,cap(x?.stats?.[k],1e9)])),
  log:safeList(x?.log,18).filter(e=>typeof e?.msg==='string').map(e=>({day:cap(e.day),msg:e.msg.slice(0,145)})),
  history:safeList(x?.history,32).map(e=>({day:cap(e?.day),pop:cap(e?.pop,12),gen:cap(e?.gen),methods:cap(e?.methods,48),short:cap(e?.short)}))};
 return d;
}
function journal(d,msg){d.log.unshift({day:d.day,msg});if(d.log.length>18)d.log.pop()}
function random(d,n){d.seed=(Math.imul(d.seed,1664525)+1013904223)>>>0;return Math.floor(n*d.seed/4294967296)}
function newborn(d,parent,rule){
 const n=++d.serial,gen=parent?parent.gen+1:1;
 d.people.push({n,parent:parent?.n||0,gen,age:parent?0:12,health:6,rule,xp:0,design:0,pending:null,tested:0,teacher:0,used:false,continued:false,tries:0,last:0,job:0,bad:0,dry:[],cold:[]});
 d.deep=Math.max(d.deep,gen);d.peak=Math.max(d.peak,d.people.length);
 if(parent){d.stats.born++;parent.last=d.day;journal(d,'И'+parent.n+' → И'+n+' · родился потомок, поколение '+gen)}
}
const parts=['лоза','кора','тростник','дерево'];
const joins=['узел','плетение','рама'];
// A method encodes one existing recipe and a mask of up to two different attachments.
const additions=['обвязка','вкладыш','сетка','крышка'];
const masks=[0,1,2,4,8,3,5,9,6,10,12];
const mask=n=>Math.floor((n-1)/48);
const validPlan=n=>cap(n,624)&&masks.includes(mask(n))?n:0;
function nextPlan(n,part){
 if(!validPlan(n)||!Number.isInteger(part)||part<0||part>3||mask(n)&(1<<part))return 0;
 return validPlan(n+48*(1<<part));
}
function checkTrial(a,x){
 const q=a.pending;
 if(!q||!a.used||!cap(q.day,cap(x.day))||x.day-q.day>16||!nextPlan(a.design,q.part))return null;
 return {part:q.part,day:q.day};
}
function design(n){
 const original=basic((n-1)%48+1);
 if(n<=48)return original;
 const m=mask(n),frame=(n-1)%4,lining=Math.floor((n-1)/4)%4;
 const food=original.food+((m&1)&&frame!==3?1:0)+((m&4)&&lining!==1?1:0);
 const water=original.water+((m&2)&&lining!==1?1:0)+((m&8)&&frame!==2?1:0);
 return {name:original.name+' · '+additions.filter((_,i)=>m&(1<<i)).join(' + '),food,water};
}
function basic(n){
 if(!n)return {name:'вручную',food:0,water:0};
 const a=(n-1)%4,b=Math.floor((n-1)/4)%4,c=Math.floor((n-1)/16);
 // Load bearing and water retention compete with mass. Assembly costs a turn and a resource.
 const stiffness=[1,2,1,4][a],seal=[1,3,2,1][b],mass=[1,2,1,3][a]+[1,2,1,3][b];
 return {name:parts[a]+' + '+parts[b]+' · '+joins[c],
 food:Math.max(0,stiffness+[0,1,2][c]-Math.floor(mass/2)),
 water:Math.max(0,seal+[0,2,1][c]-Math.floor(mass/3))};
}
function prototype(d,a,need){
 if(!a.design||!a.used||a.pending||d.stock[2]<1)return false;
 const parts=[need,need+2,1-need,3-need].filter(i=>nextPlan(a.design,i)&&!(a.tested&(1<<i)));
 if(!parts.length)return false;
 const part=parts[0];
 a.pending={day:d.day,part};a.job=3;a.tries++;d.stock[2]--;d.stats.prototypes++;
 return true;
}
// Compare the two yields against exactly the same remaining source and storage.
// Until the trial succeeds the resident keeps the original method.
function fieldTest(d,a,i,limit){
 const q=a.pending,k=i?'water':'food',old=Math.min(limit,4+design(a.design)[k]);
 if(!q||i!==q.part%2||old<=0||limit<=old)return old;
 const n=nextPlan(a.design,q.part),amount=Math.min(limit,4+design(n)[k]);
 a.pending=null;a.tested|=1<<q.part;
 if(amount<=old){d.stats.unsuitable++;return old}
 const e={day:d.day,by:a.n,teacher:a.teacher,base:a.design,part:q.part,plan:n,need:i,old,amount};
 d.proofs.unshift(e);if(d.proofs.length>12)d.proofs.pop();
 if(!d.advances.includes(n))d.advances.push(n);
 d.stats.upgrades++;d.stats.gained+=amount-old;
 if(e.base>48)d.stats.second++;
 if(a.teacher)d.stats.fromLesson++;
 a.design=n;a.teacher=0;a.continued=false;a.tested=0;a.dry=[];a.cold=[];
 journal(d,'И'+a.n+' · '+additions[q.part]+' · '+(i?'вода':'еда')+' '+old+' → '+amount);
 return amount;
}
function project(d,a,need){
 if(a.used&&d.stock[2]>=2&&a.tries%3===0&&prototype(d,a,need))return;
 const s=d.stats,k=need?'water':'food',old=design(a.design);
 let n=1+random(d,48);
 if(a.design&&a.design<=48&&random(d,3)){
  const unit=[1,4,16][random(d,3)],base=unit===16?3:4;
  n=a.design-(Math.floor((a.design-1)/unit)%base)*unit+random(d,base)*unit;
 }
 if(n===a.design)n=n%48+1;
 // Remember failed combinations for this particular task. Retry after the whole space has been sampled.
 const failures=need?a.dry:a.cold;
 for(let tries=0;tries<48&&(n===a.design||failures.includes(n));tries++)n=n%48+1;
 if(n===a.design||failures.includes(n)){failures.length=0;return}
 const candidate=design(n);
 a.job=3;a.tries++;s.trials++;d.stock[2]--;
 // Use the same local source and the same baseline for both prototypes.
 const gain=Math.min(d.wild[need],4+candidate[k])-Math.min(d.wild[need],4+old[k]);
 if(gain<=0){s.rejected++;if(d.wild[need]>4+old[k])failures.push(n);return}
 a.dry=[];a.cold=[];a.design=n;a.tested=0;a.teacher=0;a.used=false;a.continued=false;s.better++;
 if(!d.methods.includes(n)){d.methods.push(n);journal(d,'И'+a.n+' · '+candidate.name+' · '+(need?'вода':'еда')+' +'+gain+' за выход')}
}
function istokDay(d){
 if(!d.people.length)return;
 const s=d.stats,store=d.stock,land=d.wild;
 d.day++;
 const season=Math.floor((d.day-1)/20)%4,dry=season===1,winter=season===3;
 if(d.day%80===21||d.day%80===61){s.weather++;journal(d,dry?'Засуха · родник мелеет':'Зима · запасы пищи скудеют')}
 for(let i=0;i<3;i++)land[i]=Math.min(36,land[i]+[winter?2:14,dry?2:14,2][i]);
 const people=d.people;
 for(const a of people){a.age++;a.job=0;if(a.pending&&d.day-a.pending.day>16){a.pending=null;s.abandoned++}}
 d.people=people.filter(a=>a.age<66+a.n%13);
 if(d.people.length){
  const turn=random(d,d.people.length),order=d.people.slice(turn).concat(d.people.slice(0,turn));
  // Families remember the most recent shortages and keep a larger buffer.
  const target=Math.min(48,d.people.length*(s.short?5:4)+6);
  for(const a of order){
   if(a.age<4||a.job)continue;
   const urge=store[0]<d.people.length||store[1]<d.people.length;
   const need=urge?(store[0]<store[1]?0:1):store[0]-(a.rule===1?4:0)<store[1]-(a.rule===2?4:0)?0:1;
   const safe=Math.min(store[0],store[1])>=d.people.length;
   if(safe&&!a.design&&a.age>=5&&a.xp>=3&&Math.min(store[0],store[1])>=target){
    s.asked++;const mentor=d.people.filter(b=>b!==a&&b.used&&b.design&&b.xp>=3&&!b.job&&design(b.design)[need?"water":"food"]>0).sort((u,v)=>v.xp-u.xp)[0];
    if(mentor){
     s.lessons++;if(mentor.design>48)s.passed++;a.design=mentor.design;a.tested=0;a.teacher=mentor.n;mentor.job=5;a.job=4;
     journal(d,'И'+a.n+' нашёл мастера И'+mentor.n+' · '+design(a.design).name);continue
    }
    s.failed++;
   }
   if(!a.pending&&safe&&store[0]>=target&&store[1]>=target){
    if(store[2]<2&&land[2]){a.job=6;land[2]--;store[2]++;continue}
    if(store[2]&&a.age>=6&&a.xp>=2&&random(d,3)===0){project(d,a,need);continue}
    if(Math.min(store[0],store[1])>=target+8)continue;
   }
   const desired=a.pending&&!urge&&store[a.pending.part%2]<55?a.pending.part%2:need;
   const i=land[desired]?desired:1-desired;
   const amount=fieldTest(d,a,i,Math.min(land[i],60-store[i]));
   if(amount<=0)continue;
   a.job=i+1;land[i]-=amount;store[i]+=amount;s.work++;s[i?'water':'grain']+=amount;a.xp=Math.min(999,a.xp+1);
   if(amount>4){
    s.saved+=amount-4;
    if(a.teacher&&!a.used){s.applied++;if(a.design>48)s.pupilUse++}
    a.used=true;
    if(a.teacher&&!a.continued&&!d.people.some(x=>x.n===a.teacher)){
     a.continued=true;s.continued++;journal(d,'И'+a.n+' применил способ после смерти И'+a.teacher)
    }
    const old=design(d.best),now=design(a.design);
    if(now.water+now.food>old.water+old.food)d.best=a.design;
   }
  }
  if(Math.min(store[0],store[1])<order.length)s.short++;
  for(const a of order.sort((a,b)=>a.health-b.health)){
   if(store[0]&&store[1]){store[0]--;store[1]--;a.health=Math.min(6,a.health+1);a.bad=0}
   else{
    a.health--;a.bad++;
    if(a.bad>=2){const rule=store[0]<=store[1]?1:2;if(rule!==a.rule){a.rule=rule;s.adapted++}a.bad=0}
   }
  }
  d.people=d.people.filter(a=>a.health>0);
 }
 for(const a of people)if(!d.people.includes(a)){
  if(a.pending)s.abandoned++;s.dead++;if(!a.health)s.hunger++;
  journal(d,'Умер И'+a.n+' · '+(a.health?'старость':'нехватка запасов')+' · поколение '+a.gen)
 }
 if(!d.people.length){journal(d,'Поселение угасло. Возрождения из пустого мира нет.');return}
 if(d.day>=d.next&&d.people.length<12&&d.serial<999999&&Math.min(store[0],store[1])>=d.people.length*(s.short?3:2)+5){
  const parent=d.people.filter(a=>a.age>=12&&a.age<54&&a.health>=5&&d.day-a.last>=11).sort((a,b)=>a.last-b.last||b.xp-a.xp)[0];
  if(parent){store[0]-=3;store[1]-=3;newborn(d,parent,parent.rule);d.next=d.day+5}
 }
 if(d.day%10===0){
  d.history.unshift({day:d.day,pop:d.people.length,gen:d.deep,methods:d.methods.length,short:s.short});
  if(d.history.length>32)d.history.pop();
 }
}
function settlement(w){
 const r=w.life.realms;
 if(!r.settlement){
  const parents=[0,1].map(i=>members(r,i).find(k=>k.startsWith('C')&&w.tick-resident(w,k).born>=360));
  if(!parents.every(Boolean))return;
  const d=r.settlement=readSettlement({start:w.tick,parents,seed:w.tick+17*r.serial,stock:[0,0,0],wild:[28,28,8]},w.tick);
  parents.forEach((k,i)=>newborn(d,null,(r.people[k].custom??r.homes[i].rule)+1));
  record(w,'Исток · две семьи основали самостоятельное поселение');
  journal(d,'И1 и И2 · семьи '+parents.join(' и ')+'. Продовольствие нужно добыть самим.');
 }
 const d=r.settlement;
 if(d.last===w.tick)return;
 d.last=w.tick;istokDay(d);
 if(d.people.length&&d.day%20===0){
  const info=design(d.best);
  // A messenger brings a tested method back. Each journey costs the colony its own food and water.
  if(d.best&&Math.min(...d.stock.slice(0,2))>d.people.length+4&&d.people.some(a=>a.design===d.best&&a.used)){
   d.stock[0]--;d.stock[1]--;d.stats.exports++;d.sent=d.best;
   record(w,'Исток · передали долинам «'+info.name+'» для перевозок')
  }
 }
}
root.GenesisRealms={prototype,fieldTest,nextPlan,additions,design,istokDay,settlement,enable,restore,after,act,feed,home,members,stock,names,titles,elect,learn,route,cancel,receipt,portTurn};
})(globalThis);
