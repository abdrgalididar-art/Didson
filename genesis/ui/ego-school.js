// The child's actual selection functions are emitted separately by the phone.
// This module holds the apprenticeship rules and the parent's neural search.
(function(g){
'use strict';
const Y=g.GenesisYard||(typeof require==='function'&&require('./ego-shipyard.js'));
const cap=(x,max=16)=>Math.min(max,Math.max(0,Math.floor(x))),copy=x=>JSON.parse(JSON.stringify(x));
const range=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const skills=['Сбор пищи','Поиск воды','Заготовка сырья'],goods=['еды','воды','сырья'];
const fields=['нехватка','разрыв навыков','запас сил','молодость','опыт мастера','срочность','приёмы наставника','доверие','ученик без опыта','есть пища','есть вода','ремесло','возраст мастера','созрел для практики','ученик из семьи','сила наставника'];
const valid=p=>{try{return Array.isArray(p)&&p.length===2&&p.every(t=>Y.check(t))}catch{return false}};
const active=()=>g.World800?.plan.school||g.GenesisGenome?.current?.school;
function source(p){
 if(!valid(p))throw Error('Школа');
 const body=p.map((t,i)=>{
  const js=Y.source({tape:t,revision:1});
  return js.slice(js.indexOf('function score'),js.indexOf('\nconst program')).replace('score',i?'shortage':'ordinary')
 });
 return "'use strict';\n"+body.join('\n\n')+"\nglobalThis.SchoolRules1000=[ordinary,shortage];\n"
}
function formula(t){
 const stack=[];
 for(const k of Y.check(t)){
  if(k<24){stack.push(k<16?fields[k]:String(k-16));continue}
  const c=k===28?stack.pop():null,b=stack.pop(),a=stack.pop();
  stack.push(k===24?'('+a+' + '+b+')':k===25?'('+a+' − '+b+')':k===26?'мин('+a+', '+b+')':k===27?'макс('+a+', '+b+')':'(если '+a+' > 0, то '+b+', иначе '+c+')')
 }
 return stack[0]
}
function score(t,x){return Y.run(t,x)}
function choose(pool,fn){
 let best=null,top=-Infinity;
 for(const r of pool){const v=fn(r.x);if(v>top){best=r;top=v}}
 return best
}
// Only settled outcomes, never predictions, enter the experience pool.
function invent(w,prior,net,learn=true){
 const profile=Y.profile(w),start=net.steps;
 let seed=(w.seed^net.seed^0x215774)>>>0;
 const rnd=n=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return Math.floor(seed*n/4294967296)};
 const memory=w.school1000?.outcomes||[];
 const report={updates:0,examples:memory.length,loss:[],candidates:0};
 const program=range(2,mode=>{
  const original=prior?.[mode]||[1];
  const recent=memory.filter(r=>r.mode===mode);
  // The prior selector competes on a disjoint validation set.
  const cases=(n,training)=>range(n,()=>range(5,()=>{
   const real=training&&recent.length&&rnd(3)===0?recent[rnd(recent.length)]:null;
   const x=real?.x||[rnd(mode?11:4),1+rnd(12),3+rnd(14),rnd(15),3+rnd(14),mode*rnd(10),rnd(4),rnd(10),rnd(2),rnd(11),rnd(11),rnd(2),rnd(14),rnd(2),rnd(2),3+rnd(14)];
   const reward=(mode?3*x[0]+2*x[5]+x[2]:2*x[6]+x[3]+x[8]*4+x[11])+x[1]+x[13]*4+x[7]*.5+(real?(real.ok?15:-15):0);
   return {x,reward}
  }));
  const fit=cases(22,true),hold=cases(26,false);
  const loss=(t,b)=>b.reduce((sum,row)=>sum+Math.max(...row.map(r=>r.reward))-choose(row,x=>score(t,x)).reward,0);
  let best=prior?original:null,low=prior?loss(original,fit):Infinity;
  for(let epoch=0;epoch<5;epoch++){
   const proposals=range(10,i=>{
    const trace=[],sample=Y.sample(net,profile,original,trace);
    const tape=i%3===0&&sample.length+original.length<=66?[...original,...sample,24]:sample;
    const cost=loss(tape,fit);
    if(cost<low){best=tape;low=cost}
    return {trace,cost}
   });
   report.candidates+=proposals.length;
   const mean=proposals.reduce((s,a)=>s+a.cost,0)/proposals.length;
   if(learn)for(const {trace,cost} of proposals)for(const t of trace)Y.train(net,t,Math.tanh((mean-cost)/115)/Math.sqrt(trace.length))
  }
  const a=loss(original,hold),b=loss(best,hold);
  const keep=!!prior&&b>=a;
  report.loss.push([a,b,keep?a:b]);
  return keep?original.slice():best
 });
 report.updates=net.steps-start;
 report.changed=program.map((t,k)=>JSON.stringify(t)!==JSON.stringify(prior?.[k]));
 return {program,report}
}
function fresh(){return {lessons:0,proofs:0,relays:0,expired:0,extra:[0,0,0],log:[],waiting:[],trained:[],outcomes:[],longest:null}}
const certificate=(b,id,k)=>b?.trained.find(c=>c.to===id&&c.k===k);
function engine({note,remember,label}){
 function settle(w,b,r,ok){
  b.waiting.splice(b.waiting.indexOf(r),1);
  b.outcomes.unshift({x:r.x,mode:r.mode,ok});if(b.outcomes.length>40)b.outcomes.pop();
  if(!ok){b.expired++;return}
  const a=w.people.find(x=>x.id===r.to);
  const c={k:r.k,to:r.to,from:r.from,line:r.line,day:w.day,home:a.home,mode:r.mode,lesson:r.day};
  b.proofs++;b.trained.push(c);b.log.unshift(c);if(b.log.length>28)b.log.pop();
  if(c.line.length>2)b.relays++;
  if(!b.longest||c.line.length>b.longest.line.length)b.longest=c;
  remember(a,r.k);a.trust+=.25;
  note(w,'lesson',w.homes[a.home].name+' · '+label(a)+' применил навык «'+skills[r.k]+'». Наставник — '+label({id:r.from})+'.',a.id,a.home)
 }
 function daily(w){
  const b=w.school1000;
  if(!b)return;
  const alive=new Set(w.people.map(a=>a.id));
  b.trained=b.trained.filter(c=>alive.has(c.to));
  for(const t of b.waiting.slice())if(!alive.has(t.to)||w.day-t.day>9)settle(w,b,t,false)
 }
 function dinner(w,h,live){
  const p=active();
  if(!p||!w.teach||!w.tech||w.ended||w.v!==600||live.length<2)return;
  const b=w.school1000||(w.school1000=fresh());
  const people=live.filter(a=>a.age>=3&&a.health>=4&&a.energy>=15&&Math.hypot(a.x-h.x,a.y-h.y)<=62);
  const mode=Number(h.scarce>0||Math.min(h.bin[0].length,h.bin[1].length)<live.length);
  // Limit pair comparisons to one experienced candidate per skill and pupil.
  const pool=[];
  for(let k=0;k<3;k++){
   const teachers=people.filter(a=>a.age>=5&&a.skill[k]>=2&&a.energy>=25)
    .sort((a,z)=>z.skill[k]-a.skill[k]);
   if(!teachers.length)continue;
   const need=cap((k===2?3:live.length*2)-h.bin[k].length);
   for(const a of people){
    if(certificate(b,a.id,k)||b.waiting.some(t=>t.to===a.id))continue;
    let t,cert;
    for(const mentor of teachers){
     if(mentor===a||mentor.skill[k]<=a.skill[k])continue;
     const prev=certificate(b,mentor.id,k);
     if(prev?.line.includes(a.id))continue;
     if(!t||prev){t=mentor;cert=prev}
     if(prev)break
    }
    if(!t)continue;
    const x=[need,cap(t.skill[k]-a.skill[k]),cap(a.energy/6),cap(18-a.age),cap(t.skill[k]),k===2?0:cap(h.deficit[k]*2),
     cert?cert.line.length:0,cap(t.trust),+(a.skill[k]===0),cap(h.bin[0].length),cap(h.bin[1].length),+(k===2),cap(t.age/3),
     +(!a.work||a.work.kind==='gather'&&a.work.k===k),+(a.parent===t.id),cap(t.energy/6)];
    pool.push({x,mode,k,from:t.id,to:a.id,day:w.day,home:h.i,line:[...(cert?.line||[t.id]),a.id].slice(-6)})
   }
  }
  const r=choose(pool,g.World800?g.SchoolRules1000[mode]:x=>score(p[mode],x));
  if(!r)return;
  b.lessons++;b.waiting.push(r);
  const t=people.find(v=>v.id===r.from);t.energy-=1;remember(t,4);
  if(b.lessons<5||r.line.length>2)note(w,'lesson',h.name+' · '+label(t)+' показал приём. '+label({id:r.to})+' должен сам принести груз.',r.to,h.i)
 }
 function delivered(w,a,j){
  const b=w.school1000;
  if(!b||!w.teach||!w.tech||!active()||j.kind!=='gather'||j.cancelled||!j.load?.length)return;
  const r=b.waiting.find(t=>t.to===a.id&&t.k===j.k);
  // A load already in flight at the time of the lesson does not count.
  if(r&&j.begin>=r.day*120&&j.load.some(item=>item.k===r.k&&item.by===a.id))settle(w,b,r,true)
 }
 function boost(w,a,k,limit){
  if(limit<=3||!w.teach||!w.tech||!active()||!certificate(w.school1000,a.id,k))return 0;
  w.school1000.extra[k]++;return 1
 }
 return {daily,dinner,delivered,boost}
}
function validate(w,check){
 const b=w.school1000;
 const num=(x,m=1e9)=>Number.isSafeInteger(x)&&x>=0&&x<=m;
 const list=(v,n)=>Array.isArray(v)&&v.length<=n;
 const actor=id=>typeof id==='string'&&/^(A|B|[UCI][0-9]{1,7}|P[012])$/.test(id);
 const features=x=>list(x,16)&&x.length===16&&x.every(a=>num(a,16));
 const validRow=r=>r&&num(r.day,w.day)&&num(r.home,w.homes.length-1)&&num(r.k,2)&&num(r.mode,1)&&list(r.line,6)&&r.line.length>=2&&r.line.every(actor)&&new Set(r.line).size===r.line.length&&r.line.at(-1)===r.to&&r.line.at(-2)===r.from;
 const proof=r=>validRow(r)&&num(r.lesson,r.day);
 check(w.v===600&&b&&num(b.lessons)&&num(b.proofs,b.lessons)&&num(b.relays,b.proofs)&&num(b.expired,b.lessons)&&list(b.extra,3)&&b.extra.length===3&&b.extra.every(x=>num(x)),'school totals');
 check(list(b.log,28)&&b.log.length===Math.min(28,b.proofs)&&b.log.every(proof)&&(b.proofs?proof(b.longest):b.longest===null),'school log');
 check(list(b.outcomes,40)&&b.outcomes.length===Math.min(40,b.proofs+b.expired)&&b.outcomes.every(t=>t&&features(t.x)&&num(t.mode,1)&&typeof t.ok==='boolean'),'school outcomes');
 check(list(b.waiting,128)&&b.waiting.every(t=>validRow(t)&&features(t.x))&&new Set(b.waiting.map(t=>t.to)).size===b.waiting.length&&b.waiting.length+b.expired+b.proofs===b.lessons,'school waiting');
 check(list(b.trained,384)&&b.trained.length<=b.proofs&&b.trained.every(proof)&&new Set(b.trained.concat(b.waiting).map(t=>t.to+'/'+t.k)).size===b.trained.length+b.waiting.length,'school credentials')
}
const api={active,skills,goods,fields,valid,validate,source,formula,choose,score,invent,engine};
g.School1000=api;if(typeof module!=='undefined')module.exports=api
})(globalThis);
