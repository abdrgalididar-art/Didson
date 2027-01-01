// Genesis 1200.2. Shared settlement policy. No clocks, network, source execution
// or extra draws from the world's RNG. Only observed work trains the policy.
(function(g){
'use strict';
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i)),zeros=n=>seq(n,()=>0);
const clip=(x,low=0,high=1)=>Math.min(high,Math.max(low,x)),rnd=x=>Math.round(x*1e6)/1e6;
const goals=['сберечь еду','создать запас воды','добыть сырьё','вернуть силы','передать ремесло'];
const names=['Сборщик','Водосборник','Пильня','Навес','Учебный стол'];
const extras=['для припасов','с желобом','с резаком','со скамьёй','с доской'];
const output=['еды','воды','сырья','сил','уроков'];
const joints=['лоток','рычаг','колесо'];
const title=d=>names[d[0]]+' '+extras[d[1]];
const same=(x,y)=>!!x&&!!y&&x.every((v,i)=>v===y[i]);
const point=h=>({x:h.x+(h.i%4===3?-48:48),y:h.y+2});
const N=24,H=9,O=(N+1)*H,L=O+H+1;
function fresh(){
 let s=91033;
 const weights=seq(L,i=>{
  s=(Math.imul(s,1664525)+1013904223)>>>0;
  return i<O?rnd(.62*(s/4294967296-.5)):0
 });
 return {v:1,weights,replay:[],steps:0,seen:zeros(5),errors:zeros(5),benefit:zeros(5),
  starts:0,built:0,kept:0,discarded:0,copied:0,changed:0,redirected:0,output:zeros(5),
  sites:seq(8,()=>({days:[],active:null,last:null,closed:0})),plan:null,archive:[],log:[],next:0,
  refs:[],questions:zeros(5)}
}
function enabled(w){return w.v===600&&w.ego?.on&&w.ego.learn&&w.tech&&!w.ended}
function enable(w){if(enabled(w))return w.ego.purpose??=fresh()}
function score(weights,x,mid){
 let z=weights[L-1];
 for(let i=0;i<H;i++){
  let u=i*(N+1),a=weights[u+N];
  for(let j=0;j<N;j++)a+=weights[u+j]*(2*x[j]-1);
  const v=Math.tanh(a);if(mid)mid[i]=v;z+=v*weights[O+i]
 }
 return 1/(1+Math.exp(-clip(z,-18,18)))
}
function teach(b,row){
 const {x,y}=row,h=[],v=b.weights;
 const step=.058*(y-score(v,x,h));
 for(let i=0;i<H;i++){
  const dl=step*v[O+i]*(1-h[i]*h[i]);
  for(let j=0;j<=N;j++){
   const q=i*(N+1)+j;
   v[q]=rnd(clip(v[q]+dl*(j===N?1:2*x[j]-1),-3,3))
  }
  v[O+i]=rnd(clip(v[O+i]+step*h[i],-3,3))
 }
 v[L-1]=rnd(clip(v[L-1]+step,-3,3));b.steps++
}
function train(b,p,y){
 const k=p.d[0],error=Math.abs(y-p.expect);
 b.seen[k]++;b.errors[k]=rnd(.7*b.errors[k]+.3*error);
 b.benefit[k]=rnd(.7*b.benefit[k]+.3*y);
 const row={x:p.x,y:rnd(y)};
 b.replay.push(row);if(b.replay.length>36)b.replay.shift();
 teach(b,row);
 for(let i=0;i<Math.min(5,b.replay.length-1);i++)teach(b,b.replay[(b.steps*7+i*6)%b.replay.length])
}
// A daily snapshot contains gaps to a local reserve, what can actually
// be worked with, and a separate urgency for each need. No future state.
function observe(w,h,group){
 const z=w.commons.towns[h.i],n=group.length,storage=z.meals.length;
 const gap=[],urg=[],supply=h.wild.slice();
 for(let k=0;k<2;k++){
  const have=h.bin[k].length+storage;
  const target=Math.min(h.limit,2*n+2+Math.min(4,z.outlook[k]));
  gap.push(Math.max(0,target-have));
  urg.push(rnd(clip(gap[k]/target+.25*Number(have<n)+.12*Number(!!h.deficit[k])+.13*Number(h.wild[k]<n))))
 }
 const raw=h.bin[2].filter(a=>!a.special).length;
 const workers=group.filter(a=>a.age>=3);
 const tired=workers.reduce((a,x)=>Math.max(a,Math.floor((94-x.energy)/4)),0);
 const expert=Math.max(0,...workers.map(a=>a.skill[2]));
 const learners=w.teach?workers.filter(a=>a.skill[2]+1<expert).length:0;
 gap.push(Math.max(0,(z.lot||h.projects.length?7:5)-raw),tired,learners);
 supply.push(tired,learners);
 urg.push(rnd(clip(gap[2]/7)),rnd(clip(tired/12)),rnd(clip(learners/Math.max(2,workers.length))));
 return {gap,supply,urg}
}
// A frame, a moving part and a joint determine rate and wear. Each design
// has a primary operation and a fallback using the same physical parts.
function spec(d){
 const [, ,a,c,j]=d,[ma,sa,wa,va]=matter[a],[mb,sb,wb,vb]=matter[c];
 const carry=va+vb+sa+(j===0?4:0),seal=wa*2+wb+(j===0?4:0);
 const work=sa+sb*2+(j===1?5:j===2?3:0),load=ma+mb;
 const rates=[carry,seal,work,va+sb+vb+(j===2?4:0),1].map((v,i)=>i===4?1:clip(Math.floor((v+1)/5),1,4));
 return {rates,wait:1+Number(load>6&&j!==2),life:6+Math.floor((sa+sb+wa)/2),load}
}
const matter=[[1,3,1,3],[2,3,4,3],[1,2,2,5],[4,6,2,4],[6,4,6,6],[1,2,3,4]];
function action(s,d,t){
 // An imminent food/water shortage takes precedence if either end can help.
 let order=[d[0],d[1]];
 if(d[1]<2&&s.urg[d[1]]>=.91&&s.urg[d[1]]>s.urg[d[0]])order.reverse();
 for(const k of order){
  const q=Math.min(s.gap[k],s.supply[k],Math.max(1,t.rates[k]-Number(k!==d[0])));
  if(q>0)return {k,q,value:rnd(clip(.55*q/Math.max(1,s.gap[k])+.45*s.urg[k]))}
 }
 return null
}
function samples(days,d,t){
 let gain=0,hits=0;
 for(let j=0;j<days.length;j++){
  const a=action(days[j],d,t);
  if(a){gain+=a.value*(a.k===d[0]?1:.58);hits++;j+=t.wait-1}
 }
 return [rnd(gain/days.length),hits]
}
function features(s,d,t,fit){
 return [...s.urg,...seq(5,i=>+(i===d[0])),...seq(5,i=>+(i===d[1])),
  ...seq(3,i=>+(i===d[4])),t.rates[d[0]]/4,t.rates[d[1]]/4,t.load/12,t.life/16,t.wait-1,fit].map(rnd)
}
function log(w,b,event,p,extra=0){
 b.log.unshift({event,day:w.day,i:p.i,d:p.d.slice(),extra});
 if(b.log.length>18)b.log.pop()
}
function match(h,d){
 const raw=h.bin[2].filter(u=>!u.special),a=raw.find(u=>u.mat===d[2]),c=raw.find(u=>u!==a&&u.mat===d[3]);
 return a&&c?[a,c]:null
}
function plans(w,h,b,offer){
 const site=b.sites[h.i],days=site.days,s=days.at(-1);
 if(!s||site.active||w.day<site.closed||!h.active||h.projects.length)return;
 const raw=h.bin[2].filter(u=>!u.special);
 if(raw.length<3||!w.people.some(a=>a.home===h.i&&a.age>=5&&a.energy>=32))return;
 const distinct=new Set(),pairs=[];
 for(const a of raw)for(const c of raw){
  const key=a.mat*6+c.mat;
  if(a===c||distinct.has(key))continue;
  distinct.add(key);pairs.push([a.mat,c.mat])
 }
 const options=new Set();
 function propose(d,origin=-1){
  const [k,l,a,c,m]=d,id=d.join('');
  if(s.urg[k]<.055||options.has(id)||!w.teach&&(k===4||l===4))return;
  options.add(id);
  const t=spec(d),[fit,hits]=samples(days,d,t);
  if(!hits)return;
  const x=features(s,d,t,fit),expect=score(b.weights,x);
  const novelty=.18/Math.sqrt(1+b.seen[k])+.17*b.errors[k];
  const repeated=same(d,site.last);
  const source=b.refs.find(row=>row.hits>0&&row.k===k&&(row.mat===a||row.mat===c));
  const basic=k<2&&s.urg[k]>.86?1.4:0;
  const base=basic+.95*s.urg[k]+.28*s.urg[l]+.75*fit+novelty+.025*t.life-.045*t.load
   +(origin>=0&&w.teach ? .15:0)+(source ? .09:0)-(repeated ? .46:0);
  const weight=.98*Math.min(1,b.steps/24);
  offer({i:h.i,d,day:w.day,x,fit,hits,days:days.length,expect:rnd(expect),base:rnd(base),
   rank:rnd(base+weight*(expect-.5)),origin,reason:s.gap[k],ref:source?.mat??-1})
 }
 // Share only designs demonstrated in another settlement. Re-test locally.
 if(w.teach&&!w.isolated)for(const record of b.archive){
  if(record.i!==h.i&&match(h,record.d))propose(record.d.slice(),record.i)
 }
 // Synthesize new assemblies from locally distinct physical pairs. Rotate
 // a bounded sample independently of the random stream used by residents.
 for(let k=0;k<5;k++){
  if(s.urg[k]<.055)continue;
  const rival=seq(5,i=>i).filter(i=>i!==k&&(i!==4||w.teach)).sort((x,y)=>s.urg[y]-s.urg[x]);
  for(let n=0;n<Math.min(5,pairs.length);n++){
   const [a,c]=pairs[(n+w.day+b.starts+k)%pairs.length];
   for(let m=0;m<3;m++){
    propose([k,rival[0],a,c,m]);propose([k,rival[1+(m+n)%(rival.length-1)],a,c,m])
   }
  }
 }
}
function propose(w,b){
 let winner=null,baseline=null,count=0;
 for(const h of w.homes)plans(w,h,b,p=>{
  count++;
  if(!winner||p.rank>winner.rank)winner=p;
  if(!baseline||p.base>baseline.base)baseline=p
 });
 if(!winner)return null;
 const changed=winner.i!==baseline.i||!same(winner.d,baseline.d);
 return {...winner,count,changed,original:baseline.d.slice(),town:baseline.i}
}
function decide(w,note){
 const b=w.ego.purpose;
 if(!enabled(w))return;
 if(b.plan){
  const p=b.plan,h=w.homes[p.i];
  if(h.active&&w.day-p.day<=2&&match(h,p.d))return;
  b.sites[p.i].closed=w.day+1;log(w,b,4,p);b.plan=null
 }
 if(w.day<b.next||w.people.some(a=>a.work?.kind==='prototype'))return;
 const p=propose(w,b);if(!p)return;
 b.plan=p;b.starts++;b.next=w.day+2;
 if(p.changed)b.changed++;
 if(p.original[0]!==p.d[0])b.redirected++;
 log(w,b,0,p);
 note(w,'idea',w.homes[p.i].name+' · EGO хочет '+goals[p.d[0]]+'. Замысел — '+title(p.d)+'.','',p.i)
}
function start(w,h,a,n,act){
 const b=w.ego.purpose,p=b.plan;
 if(!p||p.i!==h.i||!enabled(w)||a.age<5||a.energy<32||a.health<4||h.projects.length||h.bin[2].length<3)return false;
 if(Math.min(h.bin[0].length,h.bin[1].length)+w.commons.towns[h.i].meals.length<=n)return false;
 const load=match(h,p.d);if(!load)return false;
 for(const u of load)h.bin[2].splice(h.bin[2].indexOf(u),1);
 b.plan=null;
 act(w,a,'prototype',point(h),'Собирает · '+title(p.d),'Цель — '+goals[p.d[0]],{load,project:p});
 return true
}
function arrive(w,h,a,j,finish,note,remember){
 const b=w.ego.purpose,p=j.project,s=b.sites[h.i];
 if(!enabled(w)||s.active){h.bin[2].push(...j.load);finish(w,a,'Вернул детали');return}
 s.active={p,parts:j.load,by:a.id,day:w.day,last:w.day,ready:w.day+1,kept:false,uses:0,rounds:0,primary:0,credit:0,output:zeros(5)};
 b.built++;s.last=p.d.slice();log(w,b,1,p);
 remember(a,2);finish(w,a,'Начинаю испытания');
 note(w,'craft',h.name+' · '+a.id+' собрал «'+title(p.d)+'». Проверю на деле.',a.id,h.i)
}
function serve(w,h,group,unit,remember,note){
 const b=w.ego.purpose;if(!enabled(w))return;
 const site=b.sites[h.i],s=observe(w,h,group);
 site.days.push(s);if(site.days.length>6)site.days.shift();
 const v=site.active;if(!v||w.day<v.ready)return;
 const p=v.p,d=p.d,t=spec(d),a=action(s,d,t);
 const workers=group.filter(x=>x.age>=3);
 if(!workers.length)return;
 const actor=workers.find(x=>x.id===v.by)||workers[0];
 v.rounds++;v.ready=w.day+t.wait;
 if(a){
  const k=a.k,q=a.q;
  if(k<3){
   h.wild[k]-=q;
   for(let j=0;j<q;j++)h.bin[k].push(unit(w,k,h.i,actor.id,k===2?(w.day+j+d[2])%6:0,'prototype'));
   h.harvest+=q;w.totals.harvest+=q
  }else if(k===3){
   const tired=workers.reduce((l,r)=>l.energy<r.energy?l:r);tired.energy+=q*4
  }else{
   const student=workers.reduce((l,r)=>l.skill[2]<r.skill[2]?l:r);remember(student,2)
  }
  const amount=k===3?4*q:q;
  v.uses++;v.primary+=+(k===d[0]);v.last=w.day;
  b.output[k]+=amount;v.output[k]+=amount;
  v.credit=rnd(v.credit+a.value*(k===d[0]?1:.55));
 }
 if(v.rounds===4){
  const value=v.credit/v.rounds;
  train(b,p,value);
  if(v.primary>=1&&v.uses>=2&&value>=.22){
   v.kept=true;b.kept++;if(p.origin>=0)b.copied++;
   b.archive=b.archive.filter(x=>!same(x.d,d));
   b.archive.unshift({i:h.i,d:d.slice(),day:w.day});b.archive.length=Math.min(12,b.archive.length);
   log(w,b,2,p,v.uses);
   note(w,'craft',h.name+' · оставили «'+title(d)+'» после испытаний. Сработало '+v.uses+' из 4 раз.',actor.id,h.i)
  }
 }
 if(v.rounds===4&&!v.kept||v.rounds>=t.life||w.day-v.last>=5&&v.rounds>=4){
  if(!v.kept)b.discarded++;
  else if(v.rounds>4)train(b,p,v.credit/v.rounds);
  // Recover both pieces after a failed trial. Extended use wears out one part.
  if(v.kept){v.parts.pop();w.spent++}
  h.bin[2].push(...v.parts);site.active=null;site.closed=w.day+1;
  log(w,b,v.kept?5:3,p,v.uses);
  note(w,'craft',h.name+' · '+title(d)+(v.kept?' · работа завершена. Сохранили чертёж.':' · проверка не пройдена. Обе детали вернули.'),actor.id,h.i)
 }
}
function focus(w){
 const b=w.ego?.purpose;if(!b)return null;
 const working=w.people.find(a=>a.work?.kind==='prototype')?.work?.project;
 const device=b.sites.map((s,i)=>w.homes[i]?.active&&s.active).filter(Boolean).sort((x,y)=>y.day-x.day)[0];
 return working||b.plan||device?.p||null
}
function valid(w,check,units){
 const b=w.ego?.purpose;
 const num=(n,cap=1e12)=>Number.isSafeInteger(n)&&n>=0&&n<=cap;
 const range=(x,limit=1)=>Number.isFinite(x)&&x>=0&&x<=limit;
 const list=(a,n,test)=>Array.isArray(a)&&a.length<=n&&a.every(test);
 const vec=(a,n,test)=>list(a,n,test)&&a.length===n;
 const who=id=>typeof id==='string'&&/^(A|B|[UCI]\d{1,7}|P[012])$/.test(id);
 const d=q=>vec(q,5,(x,i)=>num(x,[4,4,5,5,2][i]))&&q[0]!==q[1];
 const day=x=>num(x,w.day),home=i=>num(i,7)&&!!w.homes[i];
 const signal=x=>vec(x,N,y=>range(y));
 const record=p=>p&&home(p.i)&&day(p.day)&&d(p.d);
 const plan=p=>record(p)&&signal(p.x)&&num(p.days,6)&&p.days>0&&num(p.hits,p.days)&&p.hits>0&&range(p.fit)&&range(p.expect)&&
  Number.isFinite(p.rank)&&Math.abs(p.rank)<8&&Number.isFinite(p.base)&&Math.abs(p.base)<8&&num(p.reason,100)&&num(p.ref+1,6)&&Number.isInteger(p.ref)&&
  num(p.count,2000)&&p.count>0&&(p.origin===-1||home(p.origin)&&p.origin!==p.i)&&d(p.original)&&home(p.town)&&typeof p.changed==='boolean';
 const pair=(a,p)=>vec(a,2,(u,j)=>u&&u.k===2&&!u.special&&u.mat===p.d[2+j]&&u.owner===p.i);
 const snapshot=r=>r&&vec(r.gap,5,x=>num(x,100))&&vec(r.supply,5,x=>num(x,100))&&vec(r.urg,5,x=>range(x));
 const moving=w.people.filter(a=>a.work?.kind==='prototype');
 if(!b){check(b===undefined&&!moving.length,'project without policy');return}
 check(w.v===600&&b.v===1&&vec(b.weights,L,x=>Number.isFinite(x)&&Math.abs(x)<=3)&&
  list(b.replay,36,r=>r&&signal(r.x)&&range(r.y))&&vec(b.seen,5,x=>num(x))&&vec(b.errors,5,x=>range(x))&&vec(b.benefit,5,x=>range(x))&&
  vec(b.output,5,x=>num(x))&&vec(b.questions,5,x=>num(x))&&num(b.next,w.day+2),'purpose weights');
 check(['steps','starts','built','kept','discarded','copied','changed','redirected'].every(k=>num(b[k]))&&b.built<=b.starts&&b.kept+b.discarded<=b.built&&
  b.copied<=b.kept&&b.changed<=b.starts&&b.redirected<=b.changed&&list(b.archive,12,record)&&
  list(b.log,18,r=>record(r)&&num(r.event,5)&&num(r.extra,20))&&
  list(b.refs,12,r=>r&&day(r.day)&&num(r.k,4)&&num(r.mat,5)&&typeof r.source==='string'&&/^[а-яёА-ЯЁ0-9A-Za-z ()«».,–—-]{1,85}$/.test(r.source)&&typeof r.live==='boolean'&&num(r.variant,2)&&num(r.hits,6)&&num(r.days,6)&&r.hits<=r.days&&num(r.at,7)&&['disabled','offline','online','empty','limit'].includes(r.mode)&&r.live===(r.mode==='online')),'purpose history');
 check(vec(b.sites,8,s=>s&&num(s.closed,w.day+1)&&list(s.days,6,snapshot)&&(s.last===null||d(s.last)))&&
  moving.length<=1&&(b.plan===null||!moving.length&&plan(b.plan)&&!b.sites[b.plan.i].active),'purpose sites');
 for(const a of moving){
  const j=a.work,p=j.project;
  check(plan(p)&&p.i===a.home&&!b.sites[a.home].active&&!j.returning&&pair(j.load,p)&&j.to.x===point(w.homes[p.i]).x&&j.to.y===point(w.homes[p.i]).y,'project cargo')
 }
 for(const [i,s] of b.sites.entries()){
  const v=s.active;if(v===null)continue;
  check(v&&plan(v.p)&&v.p.i===i&&pair(v.parts,v.p)&&same(v.p.d,s.last)&&who(v.by)&&day(v.day)&&day(v.last)&&num(v.ready,w.day+2)&&
   num(v.rounds,spec(v.p.d).life-1)&&num(v.uses,v.rounds)&&num(v.primary,v.uses)&&range(v.credit,v.rounds+.001)&&
   vec(v.output,5,x=>num(x,256))&&v.kept===(v.rounds>=4),'prototype state');
  units(v.parts,2)
 }
}
const api={enable,propose,observe,action,spec,samples,score,focus,start,arrive,decide,serve,valid,goals,names,title,output,joints,point};
g.EgoPurpose=api;
if(typeof module!=='undefined')module.exports=api
})(globalThis);
