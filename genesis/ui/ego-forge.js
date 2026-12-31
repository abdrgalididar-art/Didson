// World-local program synthesis, verified transfers and live feature installation.
(function(root){
'use strict';
const S=root.GenesisSynth||(typeof require==='function'&&require('./ego-synth.js'));
const Born=root.GenesisBorn||(typeof require==='function'&&require('./ego-born.js'));
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b),copy=x=>JSON.parse(JSON.stringify(x));
const ids='manual built moved taken fed runs empty drafts accepted rejected steps rolled compiled'.split(' ');
const blank=()=>({part:null,by:'',day:0,stock:[],runs:0,meters:[],log:[],fed:0});
const meter=()=>[0,0,0];
const pos=h=>({x:h.x+27,y:h.y-17});
function create({city,act,finish,note,remember,unit,step,validateImport,push}){
function init(w,opts){
 const e=w.ego;
 if(!e.on||opts.classic401||!e.route||opts.freezeRoute||opts.learn===false||opts.auto===false)return null;
 const net=opts.teacher?copy(opts.teacher):Born.net?copy(Born.net):S.start(500);
 net.seed=(w.seed^0x345d1f)>>>0;net.steps=0;
 return {net,auto:true,mode:opts.forgeMode||'learn',since:w.tick,next:w.day+(w.day?3:10),epoch:0,
  proto:opts.noKit?null:copy(Born.code),generation:Born.generation,code:null,prior:null,canUndo:false,
  food:0,water:0,total:0,exposed:0,stats:Object.fromEntries(ids.map(k=>[k,0])),
  sites:Array.from({length:8},blank),history:[],installed:[],log:[],revision:0}
}
function build(w,h,a,peers){
 const f=w.ego?.forge;
 if(!f?.code||!w.tech||a.age<5||a.health<4||a.energy<29||h.projects.length||f.sites[h.i].part||
  h.bin[2].length<5||peers.some(b=>b.work?.kind==='assemble500'))return false;
 const i=h.bin[2].findIndex(u=>!u.special);
 if(i<0)return false;
 act(w,a,'assemble500',pos(h),'Строит · '+S.label(f.code),'По проекту EGO №'+f.revision,{load:h.bin[2].splice(i,1)});
 a.work.end+=9;return true
}
function assemble(w,h,a,j){
 const f=w.ego.forge,z=f.sites[h.i],part=j.load.shift();
 if(z.part||!f.code){h.bin[2].push(part);finish(w,a,'Вернул материал');return}
 z.day=w.day;z.part=part;z.by=a.id;f.stats.built++;remember(a,2);
 const message=h.name+' · '+a.id+' построил «'+S.label(f.code)+'» из детали №'+part.n;
 note(w,'ego',message,a.id,h.i);finish(w,a,message)
}
function capacity(z){return z.part?6+z.part.mat:0}
function install(f,code){
 if(code!==null&&!S.valid(code))throw Error('Invalid feature');
 f.code=copy(code);
 for(const s of f.sites)s.meters=code?code.map(meter):[]
}
function undo(w){
 const f=w.ego?.forge;if(!f?.canUndo)return false;
 install(f,f.prior);f.prior=null;f.canUndo=false;f.stats.rolled++;f.auto=false;f.revision++;
 note(w,'ego','EGO · вернули прошлую программу. Постройки и запасы сохранены.');return true
}
function view(f,z){
 if(!f.code)return [];
 if(Born.code&&equal(Born.code,f.code))return Born.dashboard(z,S.draw);
 return S.panels(f.code).map(p=>S.draw(p,z))
}
// Once per local day. Natural supply is debited at collection, sealed objects
// keep their serial numbers until a real release. Capacity is shared by rules.
function pulse(w,h,n){
 const f=w.ego?.forge;if(!f)return;
 const z=f.sites[h.i],F=f.stats,meals=w.commons.towns[h.i].meals.length;
 const have=k=>h.bin[k].length+meals;
 const before=Math.min(n,have(0),have(1)),lack=n-before;
 f.food+=Math.max(0,n-have(0));f.water+=Math.max(0,n-have(1));f.exposed+=lack;f.total+=n;
 if(!f.code||!z.part||!w.tech)return;
 const cap=capacity(z);let harvest=2+(z.part.mat%2),flow=5;
 z.runs++;F.runs++;
 function move(i,op,which,test,level,q){
  if(!flow)return;
  const k=which<2?which:which===2?Number(have(1)<have(0)):Number(h.wild[1]>h.wild[0]);
  const atHome=have(k),stored=z.stock.filter(u=>u.k===k).length,m=z.meters[i];
  if(test===0&&atHome>=n+level||test===1&&h.wild[k]<4+level*4||
    test===2&&stored>=2+level*2||test===3&&Math.abs(have(0)-have(1))<=level)return;
  const collect=op===0||op===3,release=op>=2;
  const free=release?Math.min(h.limit-h.bin[k].length,n+1+level*(Math.floor(n/2)+2)-atHome):cap-z.stock.length;
  const available=collect?Math.min(harvest,h.wild[k]):op===1?h.bin[k].length-2*n-3:stored;
  const amount=Math.min(q+1,free,available,flow);
  m[2]+=q+1;
  if(amount<=0){F.empty++;return}
  const target=release?h.bin[k]:z.stock;
  const numbers=[];
  for(let j=0;j<amount;j++){
   let item;
   if(collect){
    h.wild[k]--;harvest--;w.totals.harvest++;h.harvest++;F.taken++;
    item=unit(w,k,h.i,z.by,0,'forge-'+z.part.n);
   }else if(op===1)item=h.bin[k].shift();
   else item=z.stock.splice(z.stock.findIndex(u=>u.k===k),1)[0];
   numbers.push(item.n);target.push(item)
  }
  flow-=amount;F.moved+=amount;m[0]++;m[1]+=amount;
  const event={day:w.day,site:h.i,rev:f.revision,i,k,op,numbers};
  push(z.log,event,5);push(f.log,event,18)
 }
 if(Born.code&&equal(f.code,Born.code)){Born.cycle(move);F.compiled++}
 else f.code.forEach((r,i)=>move(i,...r));
 // Households can open a sealed compartment at supper.
 for(let k=0;k<2;k++){
  while(have(k)<n){
   const j=z.stock.findIndex(u=>u.k===k);
   if(j<0)break;
   h.bin[k].push(z.stock.splice(j,1)[0]);F.manual++;F.moved++
  }
 }
 const added=Math.max(0,Math.min(n,have(0),have(1))-before);
 if(added){
  F.fed+=added;z.fed+=added;
  if(z.fed===added||w.day%9===0)note(w,'ego',h.name+' · проект EGO закрыл нехватку перед ужином · '+added,z.by,h.i)
 }
}
function measurements(w){
 const f=w.ego.forge,c=w.commons.stats,e=w.ego.stats;
 return {miss:c.shortMeals,people:w.people.length,dead:w.totals.hunger,won:e.won,
  sites:f.stats.built,moved:f.stats.moved,fed:f.stats.fed,stress:0,buffer:0,discover:0}
}
function branch(raw,code,days){
 const w=JSON.parse(raw),f=w.ego.forge;
 if(!equal(f.code,code))install(f,code);
 const base=measurements(w),keys=new Set();
 let stress=0,buffer=0,seen=w.ego.stats.tried;
 for(let i=0;i<days*120;i++){
  step(w,true);
  const newTrips=w.ego.stats.tried-seen;
  if(newTrips){for(const d of w.ego.diary.slice(0,newTrips))if(d.ok)keys.add(d.key);seen+=newTrips}
  if((i+1)%120===0){
   for(const h of w.homes)if(h.active){
    const n=w.people.filter(a=>a.home===h.i).length;
    const z=f.sites[h.i],c=w.commons.towns[h.i],m=c.meals.length;
    for(const k of [0,1]){
     const sealed=z.stock.filter(u=>u.k===k).length;
     const q=h.bin[k].length+m+sealed;
     stress+=Math.max(0,n-q);
     buffer+=Math.min(n+2,q)+Math.min(2,sealed)*.25
    }
   }
  }
 }
 validateImport(w);
 const r=measurements(w);
 for(const k of ['miss','dead','sites','moved','fed','won'])r[k]-=base[k];
 r.stress=stress;r.buffer=buffer;r.discover=keys.size;
 return r
}
function score(a,b){
 return Math.round(100*(48*(a.miss-b.miss)+300*(a.dead-b.dead)+10*(b.people-a.people)+
  1.8*(a.stress-b.stress)+.22*(b.buffer-a.buffer)+2*(b.discover-a.discover)+.28*(b.won-a.won)))/100
}
function better(a,b){
 return b.people>0&&b.people>=a.people&&b.miss<=a.miss&&b.dead<=a.dead&&
  b.discover+1>=a.discover&&b.moved>0&&score(a,b)>.05
}
function trial(w,days=10){
 const f=w.ego?.forge;if(!f?.code||w.ended||!Number.isInteger(days)||days<1||days>15)return null;
 const raw=JSON.stringify(w);
 return {day:w.day,days,a:branch(raw,null,days),b:branch(raw,f.code,days)}
}
function round(w,count=3){
 const f=w.ego.forge,net=f.net,stats=f.stats;
 const x=S.state(w),raw=JSON.stringify(w),days=5,baseline=branch(raw,f.code,days);
 const pool=[];
 if(!f.epoch&&f.proto)pool.push({code:f.proto,tape:null});
 for(let i=0;i<count;i++)pool.push(S.sample(net,x,f.mode==='random'));
 for(const c of pool){
  c.b=branch(raw,c.code,days);c.score=score(baseline,c.b);
  c.reward=Math.tanh(c.score/5)-(c.b.moved?0:.5)
 }
 const mean=pool.reduce((a,p)=>a+p.reward,0)/pool.length;
 if(f.mode==='learn')for(const c of pool)if(c.tape)S.teach(net,c.tape,c.reward-mean);
 stats.steps=net.steps;
 pool.sort((a,b)=>Number(better(baseline,b.b))-Number(better(baseline,a.b))||b.score-a.score);
 const best=pool[0],stage=better(baseline,best.b);
 let a=baseline,b=best.b;
 const span=w.isolated?45:10;
 if(stage){a=branch(raw,f.code,span);b=branch(raw,best.code,span)}
 let ok=stage&&better(a,b)&&!equal(best.code,f.code);
 const archive=f.city?city().recall(w,raw,stage?a:null,best,stage?span:0,ok):null;
 if(archive){a=archive.a;b=archive.b;ok=true}
 const chosen=archive?.code||best.code;
 const report={day:w.day,ok,a,b,code:copy(chosen),old:copy(f.code),days:archive?.days??(stage?span:5),
  n:pool.length,kit:!archive&&!best.tape,...(archive?{recalled:archive.when}:{}),score:score(a,b),predicted:pool.map(p=>p.score),steps:net.steps};
 f.epoch++;stats.drafts+=pool.length;
 if(ok){
  f.prior=copy(f.code);f.canUndo=true;f.revision++;
  install(f,chosen);stats.accepted++;push(f.installed,report,5);
  note(w,'ego','EGO · установил проект №'+f.revision+' «'+S.label(f.code)+'». На карте появилась панель проекта.')
 }
 stats.rejected+=pool.length-Number(ok);
 push(f.history,report,6);
 f.next=w.day+(f.code?26:7);
 return {report,pool}
}
function day(w,shadow){
 const f=w.ego?.forge;
 if(shadow||!f||!f.auto||w.ended||!w.tech||w.day<f.next)return;
 round(w)
}
function validate(w,check,units){
 const f=w.ego.forge;if(f===null){check(!w.people.some(p=>p.work?.kind==='assemble500'),'missing site');return}
 const nat=x=>Number.isSafeInteger(x)&&x>=0,day=d=>nat(d)&&d<=w.day,program=x=>x===null||S.valid(x);
 const list=(a,n,t)=>Array.isArray(a)&&a.length<=n&&a.every(t);
 check(f&&S.check(f.net)&&typeof f.auto==='boolean'&&['learn','random','fixed'].includes(f.mode)&&nat(f.since)&&f.since<=w.tick&&
  [f.next,f.epoch,f.generation,f.revision,f.total,f.exposed,f.food,f.water].every(nat)&&
  program(f.code)&&program(f.prior)&&program(f.proto)&&typeof f.canUndo==='boolean','neural program');
 const F=f.stats;
 check(ids.every(k=>nat(F[k]))&&F.steps===f.net.steps&&F.accepted+F.rejected===F.drafts&&F.accepted<=f.epoch&&
  F.rolled<=F.accepted&&f.revision===F.accepted+F.rolled&&F.compiled<=F.runs&&F.taken+F.manual<=F.moved&&F.fed<=F.moved,'neural program stats');
 const event=d=>day(d.day)&&nat(d.site)&&d.site<8&&nat(d.rev)&&d.rev<=f.revision&&nat(d.i)&&d.i<6&&[0,1].includes(d.k)&&
  nat(d.op)&&d.op<4&&list(d.numbers,3,n=>nat(n)&&n>0&&n<=w.issued)&&d.numbers.length>0;
 const metric=r=>r&&['miss','people','dead','won','sites','moved','fed','stress','discover'].every(k=>nat(r[k]))&&Number.isFinite(r.buffer)&&r.buffer>=0;
 const report=r=>day(r.day)&&S.valid(r.code)&&program(r.old)&&metric(r.a)&&metric(r.b)&&[5,10,30,45].includes(r.days)&&
  nat(r.n)&&r.n>=2&&r.n<=9&&nat(r.steps)&&r.steps<=F.steps&&typeof r.kit==='boolean'&&r.score===score(r.a,r.b)&&
  list(r.predicted,9,Number.isFinite)&&r.predicted.length===r.n&&typeof r.ok==='boolean'&&
  (!r.ok||r.days>=10&&better(r.a,r.b));
 check(list(f.log,18,event)&&list(f.history,6,report)&&list(f.installed,5,r=>report(r)&&r.ok)&&
  Array.isArray(f.sites)&&f.sites.length===8,'neural journal');
 let built=0,ran=0,fed=0;
 for(const [i,z] of f.sites.entries()){
  const jobs=w.people.filter(p=>p.home===i&&p.work?.kind==='assemble500');
  check(jobs.length<=1&&(!jobs.length||!z.part&&jobs[0].work.load?.length===1&&jobs[0].work.load[0].k===2),'site construction');
  if(z.part){units([z.part],2);built++;check(/^(A|B|[UCI]\d{1,7}|P[012])$/.test(z.by)&&z.part.owner===i,'site owner')}
  check(day(z.day)&&nat(z.runs)&&nat(z.fed)&&list(z.stock,capacity(z),u=>u.k<2&&u.owner===i)&&
   list(z.log,5,d=>event(d)&&d.site===i)&&list(z.meters,6,m=>list(m,3,nat)&&m.length===3&&m[0]<=m[1]&&m[1]<=m[2])&&
   z.meters.length===(f.code?.length||0),'site storage');
  units(z.stock);ran+=z.runs;fed+=z.fed
 }
 check(built===F.built&&ran===F.runs&&fed===F.fed,'site totals')
}
return {S,Born,init,build,assemble,day,validate,pos,capacity,undo,install,pulse,round,trial,branch,view,better,score}
}
root.GenesisForge=create;if(typeof module!=='undefined')module.exports=create
})(globalThis);
