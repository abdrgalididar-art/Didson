// Genesis 46.1–50.0 · local societies. No timers, storage access or randomness.
(function(root){
'use strict';
const kinds=['food','water'],names=['Роща','Ключ','Остров'],titles=['Делись первым','Береги запас'];
const home=i=>({x:[276,79,180][i],y:[178,111,226][i]});
const cap=(x,n=1e7)=>Number.isSafeInteger(x)&&x>=0&&x<=n?x:0;
const id=x=>typeof x==='string'&&/^(A|B|C[1-9]\d{0,5}|P[012])$/.test(x);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const num=(x,n=360)=>Number.isFinite(x)&&x>=0&&x<=n?x:0;
const safeList=(a,n)=>Array.isArray(a)?a.slice(0,n):[];
const town=i=>({leader:null,votes:0,short:0,rule:i%2,founder:null,teacher:null,taught:0,stock:[],harvest:0,failed:0});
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
 for(let i=0;i<2;i++)if(r.homes[i].leader&&!r.people[r.homes[i].leader])r.homes[i].leader=null;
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
 if(h.leader&&r.people[h.leader].custom!==null&&h.rule!==r.people[h.leader].custom&&h.short>4){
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
  if(j.cargo)c.fatigue=Math.min(100,c.fatigue+.025*Math.max(0,before-dist(c,target)));
  return true;
 }
 if(j.type==='trade'&&!j.cargo){
   if(!stock(t,j.kind)||!members(r,j.dst).length){cancel(w,k,'запас исчерпан');return false}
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
   if(!r.accord){r.stats.treaties++;record(w,'Роща и Ключ · договор об обмене')}
   r.accord=1;
   record(w,k+' доставил '+(j.kind==='food'?'пищу':'воду')+' №'+j.cargo.n+' · '+names[j.src]+' → '+names[j.dst]);
 }else{
   const kind=i?'water':'food';
   if(stock(t,kind)<12&&make(r,i,kind,k)){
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
}
// Island is a small second simulation under the same save, never a network endpoint.
// Receipts advance in the same synchronous action as the two physical transfers.
function receipt(w,n,local,remote){
 const r=w.life.realms,p=r.port,a=r.homes[0],b=r.homes[2];
 if(!p.open||!p.remote||local!==true||remote!==true||!Number.isSafeInteger(n)||n!==p.last+1||n>9999999)return false;
 if(!a.leader||stock(a,'food')<2||stock(b,'water')<2||stock(a,'water')>=4||stock(b,'food')>=4)return false;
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
   if(!e.returnAt&&r.homes[e.at].stock.length<12&&make(r,e.at,e.at===2?'water':'food',e.id))e.skill++;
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
  const a=old.homes?.[i],t=r.homes[i];if(!a)continue;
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
 r.log=safeList(old.log,50).filter(e=>e&&Number.isSafeInteger(e.tick)&&e.tick>=0&&e.tick<=w.tick&&typeof e.msg==='string').map(e=>({tick:e.tick,msg:e.msg.slice(0,180)}));
}
root.GenesisRealms={enable,restore,after,act,feed,home,members,stock,names,titles,elect,learn,route,cancel,receipt,portTurn};
})(globalThis);
