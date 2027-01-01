// Goals are mined from completed journeys, not a list of errands or a day script.
// The world supplies the endpoints, actual costs and threshold for each proposal.
(function(g){
'use strict';
const vec=(n,f=()=>0)=>Array.from({length:n},(_,i)=>f(i));
const clip=(x,lo=0,hi=1)=>Math.min(hi,Math.max(lo,x)),round=x=>Math.round(1e6*x)/1e6;
const N=15,H=8,O=(N+1)*H,L=O+H+1;
function init(){
 let s=92771;
 return {v:1,weights:vec(L,i=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return i<O?round((s/4294967296-.5)*.62):0}),
  seen:0,hits:0,err:[],tracks:[],roads:[],plan:null,next:0,serial:0,started:0,built:0,kept:0,removed:0,
  changed:0,judged:0,combo:0,adopted:0,memory:vec(80,()=>[0,0]),log:[],gain:vec(4),kinds:vec(4),uses:0}
}
const awake=w=>w.v===600&&w.ego?.on&&w.ego.learn&&w.tech&&!w.ended;
function enable(w){if(awake(w))return w.ego.discovery??=init()}
// Predict whether a path will be used at least three times in the NEXT six days.
// All observations mature, including paths EGO never elected to improve.
function predict(b,x,hidden){
 let out=b.weights[L-1];
 for(let i=0;i<H;i++){
  const offset=i*(N+1);let v=b.weights[offset+N];
  for(let j=0;j<N;j++)v+=b.weights[offset+j]*(2*x[j]-1);
  const a=Math.tanh(v);if(hidden)hidden.push(a);out+=b.weights[O+i]*a
 }
 return round(1/(1+Math.exp(-clip(out,-16,16))))
}
function learn(b,row,y){
 const h=[],v=b.weights,d=.075*(y-predict(b,row.x,h));
 const adj=(i,change)=>v[i]=round(clip(v[i]+change,-3,3));
 for(let i=0;i<H;i++){
  const z=d*(1-h[i]*h[i])*v[O+i];
  for(let j=0;j<=N;j++)adj(i*(N+1)+j,z*(j===N?1:2*row.x[j]-1));
  adj(O+i,d*h[i])
 }
 adj(L-1,d);b.seen++;b.hits+=y;
 b.err.push([round((row.forecast-y)**2),round((row.base-y)**2)]);
 if(b.err.length>72)b.err.shift()
}
function trust(b){
 const count=b.err.length;
 const avg=k=>count?b.err.reduce((n,x)=>n+x[k],0)/count:0;
 const net=avg(0),base=avg(1);
 return {count,net,base,ok:count>=18&&net+.003<base}
}
const point=(w,p)=>{const h=w.homes[Math.floor(p/5)],k=p%5;return k===0?h:k===4?h.remote:h.spots[k-1]};
const from=(w,p)=>w.homes[p.i],to=(w,p)=>point(w,p.e);
function center(w,p){
 const a=from(w,p),b=to(w,p);return {x:(a.x+b.x)/2,y:(a.y+b.y)/2}
}
function between(w,i,e){
 const a=w.homes[i],b=point(w,e);
 return Math.hypot(a.x-b.x,a.y-b.y)
}
function route(w,a,j){
 const h=w.homes[a.home],near=(x,y)=>Math.abs(x.x-y.x)<9&&Math.abs(x.y-y.y)<9;
 let p;
 if(near(j.from,h))p=j.to;else if(near(j.to,h))p=j.from;else return -1;
 for(let k=0;k<3;k++)if(near(p,h.spots[k]))return 5*h.i+k+1;
 if(near(p,h.remote)&&Math.hypot(p.x-h.x,p.y-h.y)>28)return 5*h.i+4;
 for(const d of w.homes)if(d.i!==h.i&&(d.i<4)===(h.i<4)&&near(p,d))return 5*d.i;
 return -1
}
const jobs=['gather','egoTest','storeWater','community','field','city600','trade','aid','move','repair','build','inspect','learnJob'];
function match(p,i,e){return p.i===i&&p.e===e||e%5===0&&p.i*5===e&&p.e===i*5}
function track(w,i,e){
 const b=w.ego.discovery;
 let t=b.tracks.find(x=>match(x,i,e));
 if(t)return t;
 if(b.tracks.length>=56)return;
 t={i,e,days:[],last:w.day,after:0,loss:0,check:null};
 b.tracks.push(t);return t
}
// Day, traversals, time, loaded effort, missed sunsets, empty returns, loaded legs.
function record(w,a,j,cost){
 const b=w.ego.discovery;
 if(!b||!awake(w)||!jobs.includes(j.kind))return;
 const e=route(w,a,j);if(e<0)return;
 const t=track(w,a.home,e);if(!t)return;
 let r=t.days.at(-1);
 if(!r||r[0]!==w.day){r=[w.day,0,0,0,0,0,0];t.days.push(r);if(t.days.length>6)t.days.shift()}
 t.last=w.day;if(t.check)t.check.n++;
 r[1]++;r[2]+=j.end-j.begin;
 if(j.load?.length){r[3]+=cost;r[6]++}
 if(j.load?.length&&Math.floor((j.end-1)/120)>Math.floor(j.begin/120))r[4]++;
 if(j.kind==='gather'&&j.returning&&!j.load?.length)r[5]++
}
function summary(w,t){
 const hist=t.days.filter(r=>w.day-r[0]<=6),sum=k=>hist.reduce((z,r)=>z+r[k],0);
 const n=sum(1),days=hist.length,loads=sum(6),miss=sum(4),empty=sum(5),effort=sum(3),duration=sum(2);
 const h=w.homes[t.i],pop=w.people.filter(a=>a.home===t.i).length;
 const x=[n/12,days/6,loads/10,miss/3,empty/3,effort/600,duration/240,(w.day-t.last-1)/5,
  between(w,t.i,t.e)/280,pop/10,Math.min(h.bin[0].length,h.bin[1].length)/16,...vec(4,i=>+(t.e%5===i))]
  .map(v=>round(clip(v)));
 return {x,n,days,loads,miss,empty,effort,duration,hist}
}
function label(w,p){
 const k=p.e%5;
 return w.homes[p.i].name+' → '+(k?['','сад','родник','мастерская','дальний источник'][k]:point(w,p.e).name)
}
const titles=['Настил','Грузовая колея','Скоростная тропа','Пост у развилки'];
function goal(p){
 return ['Сократить время в пути на '+p.target+' такт.','Снизить нагрузку на '+p.target+' ед.',
  'Доставить до заката · рейсов '+p.target,'Избежать пустых рейсов · '+p.target][p.k]
}
function log(w,b,p,event,v){
 b.log.unshift({day:w.day,i:p.i,e:p.e,k:p.k,mat:p.mat,n:p.n,target:p.target,event,also:p.also,second:v&&p.also?v.gain[p.also[0]]:0,
  done:v?v.gain[p.k]:0,uses:v?.uses||0,changed:p.changed});
 if(b.log.length>12)b.log.pop()
}
function spec(k,mat){
 // Tensile strength, carrying ability, weather resistance.
 const [st,carry,res]=[[2,3,1],[2,2,3],[1,3,2],[5,5,3],[3,2,5],[2,4,1]][mat];
 return {speed:[16+st*4,5+st,20+res*4,0][k],relief:[6+carry,17+carry*6,4+carry,0][k],life:22+res*5+st*2}
}
// Mine a second objective only if the two losses keep occurring together.
// Neither the combination nor its numerical target is attached to a town.
function combine(s,z,k,travel){
 if(k===3||s.days<3)return null;
 const days=r=>[r[2]>=15,r[3]>0,r[4]>0];
 const amounts=[Math.floor(travel*z.speed/350),Math.floor(s.effort*z.relief/350),1];
 let best=null,rate=0;
 for(let j=0;j<3;j++){
  if(j===k||amounts[j]<[3,12,1][j])continue;
  const both=s.hist.filter(r=>days(r)[k]&&days(r)[j]).length;
  if(both>=3&&both/s.days>=.65&&both>rate){best=[j,amounts[j]];rate=both}
 }
 return best
}
function lesson(b,p){
 // Share results across settlements with similar destinations and ambitions.
 return b.memory[(p.e%5)*16+p.k*4+(p.also?p.also[0]:3)]
}
function assess(w,b,t,s,offer){
 if(s.n<3||s.days<2||w.day-t.last>2||w.day<t.after||b.roads.some(z=>match(z.p,t.i,t.e)))return;
 const h=w.homes[t.i],people=w.people.filter(a=>a.home===h.i);
 if(!h.active||!people.some(a=>a.age>=5&&a.energy>=34)||h.bin[2].length<4||
  Math.min(h.bin[0].length,h.bin[1].length)+w.commons.towns[h.i].meals.length<=people.length+1||
  b.roads.filter(v=>v.p.i===t.i).length>=3||t.e%5===0&&!point(w,t.e).active)return;
 const prediction=predict(b,s.x);
 for(const mat of new Set(h.bin[2].filter(u=>!u.special).map(u=>u.mat))){
  // Forecast a measurable target for a six-day trial using this route's own history.
  const travel=Math.min(s.duration,s.n*Math.ceil(between(w,t.i,t.e)/4));
  for(let k=0;k<4;k++){
   const z=spec(k,mat),volume=[travel,s.effort,s.miss,s.empty][k];
   const target=Math.floor([volume*z.speed/185,volume*z.relief/195,Math.ceil(volume*.5),Math.ceil(volume*.5)][k]);
   if(target<[4,17,1,1][k]||k===3&&(t.e%5===0||volume<2||s.hist.filter(x=>x[5]>0).length<2)||k===1&&s.loads<2)continue;
   const need=[Math.log1p(target/6),Math.log1p(target/34),1.72+volume/s.n,2.38+volume/s.n][k];
   const extra=combine(s,z,k,travel);
   for(const also of extra?[extra,null]:[null]){
    const p={i:t.i,e:t.e,k,mat,n:s.n,volume,target,day:w.day,prediction,also};
    const [yes,no]=lesson(b,p);
    const experience=.95*(yes-no)/(yes+no+2);
    p.base=round(need+experience+(also?.[1] ? .13:0)+.18*s.days+.02*z.life+.008*(k===1?z.relief:z.speed)-.21*t.loss);
    offer(p)
   }
  }
 }
}
function choose(w,b){
 let best=null,plain=null,options=0;
 const use=trust(b).ok;
 for(const t of b.tracks){
  const s=summary(w,t);
  assess(w,b,t,s,p=>{
   const merit=p.base+(use?2.45*(p.prediction-.5):0);
   if(!plain||p.base>plain.base)plain=p;
   if(!best||merit>best.merit)best={...p,merit};
   options++
  })
 }
 if(!best)return null;
 const changed=!match(plain,best.i,best.e)||best.k!==plain.k||best.mat!==plain.mat;
 return {...best,options,use,changed,other:[plain.i,plain.e,plain.k,plain.mat]}
}
function daily(w,note){
 if(!awake(w))return;
 const b=w.ego.discovery;
 for(const t of b.tracks){
  if(t.check&&w.day>=t.check.until){
   learn(b,t.check,+(t.check.n>=3));t.check=null
  }
 }
 b.tracks=b.tracks.filter(t=>t.check||w.day<=t.last+12||t.after>=w.day);
 for(const t of b.tracks){
  if(t.check||t.last<w.day-2)continue;
  const s=summary(w,t);if(s.n<2)continue;
  t.check={until:w.day+6,n:0,x:s.x,forecast:predict(b,s.x),base:round((b.hits+1)/(b.seen+2))}
 }
 for(const v of b.roads.slice()){
  const p=v.p,h=w.homes[p.i],age=w.day-v.born;
  const busy=w.people.some(a=>a.work?.paving?.id===v.id);
  if(!v.kept&&age>=6){
   if(v.gain[p.k]>=p.target&&(!p.also||v.gain[p.also[0]]>=p.also[1])&&v.uses>=(p.k===3?1:2)){
    lesson(b,p)[0]++;if(p.also)b.adopted++;
    v.kept=true;b.kept++;log(w,b,p,1,v);
    note(w,'craft',label(w,p)+' · цель достигнута. '+titles[p.k]+' остаётся.',v.by,p.i)
   }else if(!busy){
    h.bin[2].push(v.unit);b.removed++;lesson(b,p)[1]++;log(w,b,p,2,v);
    const t=b.tracks.find(t=>match(t,p.i,p.e));
    if(t){t.loss=Math.min(5,t.loss+1);t.after=w.day+4+t.loss*2}
    b.roads.splice(b.roads.indexOf(v),1);
    note(w,'work',label(w,p)+' · цель не достигнута. Деталь вернули.',v.by,p.i);continue
   }
  }
  if(v.kept&&!busy&&(v.uses>=spec(p.k,p.mat).life||w.day-v.last>15)){
   w.spent++;log(w,b,p,3,v);b.roads.splice(b.roads.indexOf(v),1)
  }
 }
 if(b.plan){
  if(w.day-b.plan.day<=2&&w.homes[b.plan.i].active)return;
  log(w,b,b.plan,4);b.plan=null
 }
 if(w.day<b.next||w.people.some(a=>a.work?.kind==='way')||b.roads.length>=16)return;
 const p=choose(w,b);if(!p)return;
 b.plan=p;b.started++;b.next=w.day+3;b.kinds[p.k]++;if(p.also)b.combo++;
 if(p.use)b.judged++;if(p.changed)b.changed++;
 note(w,'idea',label(w,p)+' · EGO заметила повторение. '+goal(p)+'.','',p.i)
}
function start(w,h,a,n,act){
 const b=w.ego.discovery,p=b.plan;
 if(!p||!awake(w)||p.i!==h.i||a.age<5||a.energy<34||h.projects.length||h.bin[2].length<4||
  Math.min(h.bin[0].length,h.bin[1].length)+w.commons.towns[h.i].meals.length<=n+1)return false;
 const idx=h.bin[2].findIndex(x=>!x.special&&x.mat===p.mat);if(idx<0)return false;
 const load=h.bin[2].splice(idx,1);b.plan=null;
 act(w,a,'way',center(w,p),'Строит · '+titles[p.k],goal(p),{load,project:p});
 return true
}
function arrive(w,a,finish,remember){
 const b=w.ego.discovery,j=a.work,p=j.project,h=w.homes[a.home];
 if(!awake(w)||b.roads.some(v=>match(v.p,p.i,p.e))){h.bin[2].push(...j.load);finish(w,a,'Отложил стройку');return}
 const v={id:++b.serial,p,unit:j.load[0],by:a.id,born:w.day,last:w.day,kept:false,uses:0,gain:vec(4)};
 b.roads.unshift(v);b.built++;log(w,b,p,0);remember(a,2);
 finish(w,a,'Начал проверку пути · '+label(w,p))
}
function account(b,v,k,q){b.gain[k]+=q;v.gain[k]+=q}
function used(w,b,v){b.uses++;v.uses++;v.last=w.day}
function begin(w,a,j,finish){
 if(!awake(w)||!jobs.includes(j.kind))return false;
 const b=w.ego.discovery;
 if(!b.roads.length)return false;
 const e=route(w,a,j);if(e<0)return false;
 const v=b.roads.find(r=>match(r.p,a.home,e));
 if(!v||v.uses>=spec(v.p.k,v.p.mat).life||!v.kept&&w.day>=v.born+6)return false;
 const p=v.p,z=spec(p.k,p.mat),h=w.homes[a.home];
 if(p.k===3){
  if(j.kind!=='gather'||j.returning||!(j.remote?e%5===4:j.k===e%5-1)||Math.hypot(a.x-h.x,a.y-h.y)>13)return false;
  // A post shares existing outbound claims before two workers compete for the last units.
  // Count cancellations, not guessed stock or hypothetical savings.
  const k=j.k,arrival=j.end;
  const reserved=w.people.reduce((n,q)=>n+(q.home===a.home&&q.work?.kind==='gather'&&q.work.k===k&&q.work.returning?q.work.load.length:0),0);
  if(Math.floor((arrival-1)/120)!==Math.floor((w.tick-1)/120))return false;
  let claimed=0;
  for(const q of w.people){
   const r=q.work;
   if(q===a||q.home!==a.home||r?.kind!=='gather'||r.returning||!!r.remote!==!!j.remote||!j.remote&&r.k!==k)continue;
   if(r.end<arrival||r.end===arrival&&w.people.indexOf(q)<w.people.indexOf(a))claimed+=r.tool?1:3
  }
  if((j.remote?h.remoteStock:h.wild[k])>claimed&&h.bin[k].length+reserved<h.limit)return false;
  for(const t of h.tools)if(t.held===a.id)t.held='';
  used(w,b,v);account(b,v,3,1);finish(w,a,'Проверил пост · отменил выход без свободного запаса');return true
 }
 const duration=j.end-j.begin,cut=Math.min(duration-2,Math.floor(Math.min(duration,Math.ceil(between(w,p.i,p.e)/4))*z.speed/100));
 if(cut<0)return false;
 j.paving={id:v.id,cut};j.end-=cut;
 return false
}
function complete(w,a,j,cost){
 const link=j.paving;
 if(link){
  delete j.paving;
  const b=w.ego.discovery,v=b.roads.find(r=>r.id===link.id);
  if(v){
   const z=spec(v.p.k,v.p.mat),relief=Math.floor(cost*z.relief/100);
   const late=+(!!j.load?.length&&Math.floor((j.end+link.cut-1)/120)>Math.floor((j.end-1)/120));
   used(w,b,v);account(b,v,0,link.cut);if(j.load?.length)account(b,v,1,relief);account(b,v,2,late);
   cost-=relief
  }
 }
 record(w,a,j,cost);
 return cost
}
// Protect old snapshots and enforce a single owner for every construction unit.
function valid(w,check,units){
 const b=w.ego?.discovery;
 const num=(x,cap=1e12)=>Number.isSafeInteger(x)&&x>=0&&x<=cap;
 const prob=x=>Number.isFinite(x)&&x>=0&&x<=1;
 const day=x=>num(x,w.day);
 const list=(x,n,fn)=>Array.isArray(x)&&x.length<=n&&x.every(fn);
 const vector=(x,n,fn)=>list(x,n,fn)&&x.length===n;
 const endpoint=(i,e)=>num(i,w.homes.length-1)&&num(e,w.homes.length*5-1)&&e!==5*i&&
   (e%5!==0?Math.floor(e/5)===i:Math.floor(e/20)===Math.floor(i/4));
 const path=p=>p&&endpoint(p.i,p.e);
 const shape=p=>path(p)&&(p.also===null||p.k!==3&&vector(p.also,2,(x,i)=>i?num(x,1e6)&&x>0:num(x,2)&&x!==p.k))&&day(p.day)&&num(p.k,3)&&num(p.mat,5)&&num(p.n,2000)&&p.n>=3&&num(p.target,1e6)&&p.target>0&&typeof p.changed==='boolean';
 const plan=p=>shape(p)&&num(p.volume,1e7)&&typeof p.use==='boolean'&&(!p.changed||p.use)&&prob(p.prediction)&&
  num(p.options,2000)&&p.options>0&&Number.isFinite(p.base)&&Math.abs(p.base)<40&&Number.isFinite(p.merit)&&Math.abs(p.merit)<40&&
  vector(p.other,4,v=>num(v,39))&&endpoint(p.other[0],p.other[1])&&p.other[2]<4&&p.other[3]<6;
 const part=(u,p)=>u&&u.k===2&&u.mat===p.mat&&u.owner===p.i&&!u.special;
 const jobs=w.people.filter(a=>a.work?.kind==='way');
 if(!b){check(b===undefined&&!jobs.length&&!w.people.some(a=>a.work?.paving!==undefined),'missing paths');return}
 check(w.v===600&&b.v===1&&vector(b.weights,L,x=>Number.isFinite(x)&&Math.abs(x)<=3)&&
  list(b.err,72,row=>vector(row,2,prob))&&num(b.seen)&&num(b.hits,b.seen)&&b.err.length===Math.min(72,b.seen),'path weights');
 check(vector(b.memory,80,x=>vector(x,2,n=>num(n)))&&b.memory.reduce((s,x)=>s+x[0],0)===b.kept&&
  b.memory.reduce((s,x)=>s+x[1],0)===b.removed&&num(b.combo,b.started)&&num(b.adopted,b.combo)&&b.adopted<=b.kept,'path lessons');
 check(['serial','started','built','kept','removed','changed','judged','uses'].every(k=>num(b[k]))&&
  b.serial===b.built&&b.kept+b.removed<=b.built&&b.built<=b.started&&b.changed<=b.judged&&b.judged<=b.started&&num(b.next,w.day+3)&&
  vector(b.gain,4,x=>num(x))&&vector(b.kinds,4,x=>num(x))&&b.kinds.reduce((n,x)=>n+x,0)===b.started&&
  list(b.log,12,r=>shape(r)&&num(r.event,4)&&num(r.second)&&num(r.done)&&num(r.uses)),'path counters');
 const unique=(arr,t,i)=>arr.findIndex(x=>match(x,t.i,t.e))===i;
 check(list(b.tracks,56,(t,i,all)=>path(t)&&unique(all,t,i)&&day(t.last)&&num(t.after,w.day+14)&&num(t.loss,5)&&
  list(t.days,6,(r,k,arr)=>vector(r,7,x=>num(x))&&day(r[0])&&r[1]>0&&r[1]<=200&&r.slice(2).every(y=>y<=1e6)&&(!k||r[0]>arr[k-1][0]))&&
  (t.check===null||t.check&&num(t.check.until,w.day+6)&&num(t.check.n)&&prob(t.check.forecast)&&prob(t.check.base)&&vector(t.check.x,N,prob))),'path history');
 const seen=new Set();
 check(list(b.roads,16,(v,i,all)=>{
  if(!v||!plan(v.p)||!num(v.id,b.serial)||v.id<1||seen.has(v.id)||!part(v.unit,v.p)||
   !day(v.born)||!day(v.last)||v.last<v.born||v.born<v.p.day||typeof v.kept!=='boolean'||
   !num(v.uses,200)||!vector(v.gain,4,x=>num(x,1e6))||typeof v.by!=='string'||! /^(A|B|[UCI]\d{1,7}|P[012])$/.test(v.by)||
   all.findIndex(x=>match(x.p,v.p.i,v.p.e))!==i)return false;
  units([v.unit],2);seen.add(v.id);return true
 }),'path works');
 const available=p=>plan(p)&&!b.roads.some(r=>match(r.p,p.i,p.e));
 check(jobs.length<=1&&(b.plan===null||!jobs.length&&available(b.plan)),'path plan');
 for(const a of jobs){
  const j=a.work,p=j.project;
  check(available(p)&&a.home===p.i&&vector(j.load,1,x=>part(x,p))&&j.to.x===center(w,p).x&&j.to.y===center(w,p).y&&!j.returning,'path parts')
 }
 for(const a of w.people){
  const j=a.work,u=j?.paving;if(u===undefined)continue;
  const v=b.roads.find(r=>r.id===u?.id);
  check(v&&match(v.p,a.home,route(w,a,j))&&num(u.cut,200)&&j.end-j.begin>=2&&u.cut<=Math.floor((u.cut+j.end-j.begin)*.4),'traveller')
 }
}
const api={enable,record,begin,complete,daily,start,arrive,valid,choose,trust,from,to,center,goal,label,titles,spec,predict};
g.EgoDiscovery=api;
if(typeof module!=='undefined')module.exports=api
})(globalThis);
