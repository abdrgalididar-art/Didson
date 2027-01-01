// Prediction, replay and conditional tool ranking. No I/O, including in simulation copies.
// Inputs: seven observable properties, goal, free room, expected supply,
// ordinary journey time, repeat. No item names, winning action or engine power.
(function(root){
'use strict';
const N=12,H=12,W=H*(N+1),P=W+2*(H+1);
const clip=(x,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x));
const round=x=>Math.round(1e6*x)/1e6;
function fresh(){
 let seed=5731;
 // Equal initial predictions for every tool, initially no policy adjustment.
 const weights=Array.from({length:P},(_,i)=>{
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return i<W?round(.76*(seed/4294967296-.5)):0
 });
 return {v:1,weights,rows:[],knowledge:[],history:[[],[]],totals:[0,0],actual:0,sim:0,updates:0,counts:[0,0],asked:[0,0],surprise:[0,0],miss:[0,0],
  candidates:0,changes:0,totalError:0,baseError:0,last:null,previous:null,tests:[],learn:true}
}
const ensure=e=>e.experience??=fresh();
function features(f,k,ctx,repeat=false){
 const [booked,space,stock,time]=ctx;
 return [...f,k,clip((space-booked)/10),clip((stock-booked)/10),clip(time/72),+repeat].map(round)
}
function forward(weights,x){
 const offset=W+x[7]*(H+1),h=new Array(H);let y=weights[offset+H];
 for(let i=0;i<H;i++){
  let j=i*(N+1),z=weights[j+N];
  for(let f=0;f<N;f++)z+=weights[j+f]*(2*x[f]-1);
  h[i]=Math.tanh(z);
  y+=weights[offset+i]*h[i]
 }
 return {h,offset,y}
}
const prediction=(b,x)=>clip(5+3*forward(b.weights,x).y,0,10);
function train(b,sample){
 const {x,y}=sample,weights=b.weights;
 const {h,offset,y:guess}=forward(weights,x);
 const g=.042*(sample.real?1:.64)*clip((y-5)/3-guess,-1.6,1.6);
 for(let i=0;i<H;i++){
  const m=i*(N+1),d=g*weights[offset+i]*(1-h[i]*h[i]);
  for(let f=0;f<=N;f++)weights[m+f]=round(clip(weights[m+f]+d*(f===N?1:2*x[f]-1),-4,4));
  weights[offset+i]=round(clip(weights[offset+i]+g*h[i],-4,4))
 }
 weights[offset+H]=round(clip(weights[offset+H]+g,-4,4));b.updates++
}
function remember(b,x,y,real){
 const row={x,y,real};
 b.rows.push(row);
 if(b.rows.length>96)b.rows.shift();
 if(b.learn){
  train(b,row);
  // Replay includes failures. Sampling does not consume the world's RNG.
  for(let j=0;j<Math.min(real?7:3,b.rows.length);j++){
   train(b,b.rows[((b.actual+b.sim)*37+17*j)%b.rows.length])
  }
 }
}
function before(w,a,j,ctx,repeat){
 const b=ensure(w.ego),x=features(j.design.inputs.slice(0,7),j.k,ctx,repeat);
 j.inquiry={x,guess:round(prediction(b,x)),reference:b.counts[j.k]?round(b.totals[j.k]/b.counts[j.k]):5}
}
function after(w,a,j,result){
 if(!j.inquiry)return;
 const b=ensure(w.ego),{x,guess}=j.inquiry,y=result.got,k=result.k;
 const error=Math.abs(y-guess);b.actual++;b.counts[k]++;b.totals[k]+=y;
 b.history[k].push([round(error),round(Math.abs(j.inquiry.reference-y))]);
 if(b.history[k].length>24)b.history[k].shift();
 b.totalError=round(b.totalError+error);b.baseError+=Math.abs(y-5);
 b.surprise[k]=round(b.surprise[k]*.73+error*.27);
 b.miss[k]=result.ok?Math.max(0,b.miss[k]-1):b.miss[k]+1;
 remember(b,x,y,true);
 b.last={id:a.id,day:w.day,at:a.home,k,x,guess,y,key:result.key,ok:result.ok,
  time:result.time,after:round(prediction(b,x))};
}
function trusted(b,k){
 const rows=b.history[k];
 return b.learn&&rows.length>=6&&rows.reduce((v,r)=>v+r[0]-.95*r[1],0)<-0.00001
}
function choose(w,a,top,items){
 const b=ensure(w.ego);
 if(!b.updates||!top.ctx||top.liked||!trusted(b,top.k)||a.energy<45||w.homes[a.home].deficit.some(Boolean))return top;
 let best=top,high=-Infinity;
 const score=item=>{
  const x=features(item.model.f,item.k,item.ctx);
  return prediction(b,x)
 };
 const initial=score(top);
 for(const item of items){
  // Preserve urgency, target and advice. Correct only the ranking within
  // the chosen task. A frozen/zero head yields exactly the original choice.
  if(item.k!==top.k||item.liked||!item.ctx)continue;
  // Do not extend a trip relative to the ordinary choice.
  if(item.model.drag>top.model.drag)continue;
  const gain=(score(item)-initial)*Math.min(1,(b.actual+b.sim)/18);
  const v=item.score+.62*gain;
  if(v>high){high=v;best=item}
 }
 b.candidates++;
 if(best.key!==top.key){
  b.changes++;b.previous={day:w.day,id:a.id,k:top.k,from:top.key,to:best.key,
   before:round(initial),guess:round(score(best)),at:a.home}
 }
 return best
}
// Counterfactuals in the instrument simulator only. Same companion, fastening,
// travel, supply and free space for both bodies. No edits to people or inventory.
function compare(b,measure,mat,k,ctx,demand,source){
 let plus=0,minus=0,reported=0,ref=0;
 const results=[];
 for(let other=0;other<6;other++){
  if(other===mat)continue;
  for(let op=0;op<3;op++){
   const companion=(other+1+op)%6;
   if(companion===mat||companion===other)continue;
   const pair=[mat,other].map(m=>{
    const tool=measure({mat:m},{mat:companion},op,k,demand);
    const x=features(tool.f,k,ctx),got=Math.max(0,Math.min(tool.power,ctx[1]-ctx[0],ctx[2]-ctx[0]));
    const rate=got*ctx[3]/(ctx[3]+4+tool.drag);
    return {x,got,rate}
   });
   const d=pair[0].rate-pair[1].rate;
   reported+=pair[0].rate;ref+=pair[1].rate;
   if(d>.00001)plus++;else if(d<-.00001)minus++;
   results.push(pair)
  }
 }
 // The text itself never becomes a label. A negative finding teaches too.
 for(const pair of results)for(const t of pair){b.sim++;remember(b,t.x,t.got,false)}
 const n=results.length;
 const item={mat,k,n,plus,minus,reported:round(reported/n),ref:round(ref/n),source};
 const fact=b.knowledge.find(t=>t.mat===mat&&t.k===k)||{mat,k,n:0,plus:0,minus:0};
 if(!fact.n)b.knowledge.push(fact);
 fact.n+=n;fact.plus+=plus;fact.minus+=minus;
 b.tests.unshift(item);b.tests.length=Math.min(b.tests.length,12);
 return item
}
const range=(x,hi)=>Number.isFinite(x)&&x>=0&&x<=hi;
const integer=x=>Number.isSafeInteger(x)&&x>=0;
const sample=x=>Array.isArray(x)&&x.length===N&&x.every(v=>range(v,1))&&[0,1].includes(x[7]);
function tripOK(a,k){return a&&sample(a.x)&&a.x[7]===k&&range(a.guess,10)&&range(a.reference,10)}
function valid(b,w){
 const day=d=>integer(d)&&d<=w.day, count=x=>integer(x)&&x<=1e12;
 const pair=k=>typeof k==='string'&&/^(?:[0-5]|chair|rope|book|pan|jar|spoon|hoe)\.(?:[0-5]|chair|rope|book|pan|jar|spoon|hoe)\.[0-2]\.[01]$/.test(k);
 const journey=a=>a&&day(a.day)&&[0,1].includes(a.k)&&typeof a.id==='string'&&/^(A|B|[UCI]\d{1,7}|P[012])$/.test(a.id)&&integer(a.at)&&!!w.homes[a.at];
 const fact=t=>t&&integer(t.mat)&&t.mat<6&&[0,1].includes(t.k)&&count(t.plus)&&count(t.minus)&&count(t.n)&&t.n>0&&t.plus+t.minus<=t.n;
 const text=(s,n)=>typeof s==='string'&&s.length>0&&s.length<=n;
 const a=b?.last,p=b?.previous;
 return !!b&&b.v===1&&b.learn===true&&Array.isArray(b.weights)&&b.weights.length===P&&b.weights.every(x=>Number.isFinite(x)&&Math.abs(x)<=4)
 &&['actual','sim','updates','candidates','changes','baseError'].every(k=>count(b[k]))&&b.changes<=b.candidates&&range(b.totalError,10*b.actual+1)
 &&Array.isArray(b.history)&&b.history.length===2&&b.history.every(rows=>Array.isArray(rows)&&rows.length<=24&&rows.every(r=>Array.isArray(r)&&r.length===2&&r.every(v=>range(v,10))))
 &&['miss','asked','counts','totals'].every(k=>Array.isArray(b[k])&&b[k].length===2&&b[k].every(count))
 &&Array.isArray(b.surprise)&&b.surprise.length===2&&b.surprise.every(v=>range(v,10))
 &&b.counts[0]+b.counts[1]===b.actual&&Array.isArray(b.rows)&&b.rows.length<=96&&b.rows.every(a=>a&&sample(a.x)&&integer(a.y)&&a.y<=10&&typeof a.real==='boolean')
 &&Array.isArray(b.knowledge)&&b.knowledge.length<=12&&b.knowledge.every(fact)&&new Set(b.knowledge.map(t=>t.mat*2+t.k)).size===b.knowledge.length
 &&b.knowledge.reduce((sum,t)=>sum+2*t.n,0)===b.sim
 &&(b.revisit===undefined||integer(b.revisit)&&b.revisit<=w.day+14)
 &&Array.isArray(b.tests)&&b.tests.length<=12&&b.tests.every(t=>fact(t)&&t.n<=15&&range(t.reported,10)&&range(t.ref,10)&&text(t.source,90)&&text(t.query,100)&&text(t.why,90)&&day(t.day)&&typeof t.live==='boolean'&&
 ['disabled','limit','empty','online','offline'].includes(t.mode)&&t.live===(t.mode==='online'))
 &&(a===null||journey(a)&&sample(a.x)&&a.x[7]===a.k&&range(a.guess,10)&&range(a.after,10)&&integer(a.y)&&a.y<=10&&pair(a.key)&&integer(a.time)&&a.time>0&&typeof a.ok==='boolean')
 &&(p===null||journey(p)&&pair(p.from)&&pair(p.to)&&range(p.before,10)&&range(p.guess,10))
}
root.EgoExperience={trusted,fresh,ensure,prediction,before,after,compare,choose,valid,features,remember,tripOK};
if(typeof module!=='undefined')module.exports=root.EgoExperience;
})(globalThis);
