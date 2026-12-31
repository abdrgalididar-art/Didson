// Genesis 700. A small neural program synthesizer shared by Node, Android and the offline lab.
// The only leaves are scalar measurements or constants. There is no text input or dynamic eval.
(function(root){
'use strict';
const fields=['нехватка','излишек','жители','желательный запас','в наличии','путь','источник','дней с дефицитом','люди у отправителя','груз','закрыто пайков','второй ресурс','склад донора','готовая еда','вода','место на складе'];
const vec=(n,f=()=>0)=>Array.from({length:n},(_,i)=>f(i));
const next=s=>(s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0)/4294967296;
const pick=(s,n)=>Math.floor(next(s)*n),cap=(v,low,high)=>Math.max(low,Math.min(v,high));
const int=(n,max=999999)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const copy=a=>JSON.parse(JSON.stringify(a));
function check(tape){
 if(!Array.isArray(tape)||tape.length===0||tape.length>67)throw Error('Размер программы');
 let depth=0;
 for(const op of tape){
  if(!int(op,28))throw Error('Недопустимая команда');
  depth+=op<24?1:op===28?-2:-1;
  if(depth<1)throw Error('Где операнды?')
 }
 if(depth!==1)throw Error('Нет одного результата');
 return tape
}
function run(tape,x){
 const s=[];let i=0;
 for(const t of tape){
  if(t<24){s[i++]=t<16?x[t]:t-16;continue}
  const c=t===28?s[--i]:0,b=s[--i],a=s[--i];
  s[i++]=t===24?a+b:t===25?a-b:t===26?Math.min(a,b):t===27?Math.max(a,b):a>0?b:c
 }
 return s[0]
}
function statements(tape,java){
 const s=[],out=[];
 check(tape).forEach((t,i)=>{
  let expr;
  if(t<24)expr=t<16?'x['+t+']':String(t-16);
  else{
   const c=t===28?s.pop():'',b=s.pop(),a=s.pop();
   expr=t===24?a+' + '+b:t===25?a+' - '+b:t===26?'Math.min('+a+', '+b+')':t===27?'Math.max('+a+', '+b+')':a+' > 0 ? '+b+' : '+c
  }
  s.push('v'+i);out.push('  '+(java?'int':'const')+' v'+i+' = '+expr+';')
 });
 out.push('  return '+s[0]+';');return out.join('\n')
}
function source({revision,tape},java=false){
 if(!int(revision))throw Error('Номер программы');
 const body=statements(tape,java);
 if(java)return 'package org.didson.genesis;\n\npublic final class EgoDispatch {\n public static final int REVISION = '+revision+';\n public static int score(int[] x) {\n'+body+'\n }\n}\n';
 return "(function(g){\n'use strict';\nfunction score(x){\n"+body+"\n}\nconst program={revision:"+revision+",tape:["+tape.join(',')+"],score};\ng.GenesisDispatch=program;\nif(typeof module!=='undefined')module.exports=program;\n})(globalThis);\n"
}
function describe(tape){
 const s=[];
 for(const t of check(tape)){
  if(t<24){s.push(t<16?fields[t]:String(t-16));continue}
  const c=t===28?s.pop():'',b=s.pop(),a=s.pop();
  s.push(t===24?'('+a+' + '+b+')':t===25?'('+a+' − '+b+')':t===26?'мин('+a+', '+b+')':t===27?'макс('+a+', '+b+')':'(если '+a+' > 0, то '+b+', иначе '+c+')')
 }
 return s[0]
}
// Candidate generation is the same in the live world and in the compressed training arenas.
function routes(towns,connect=()=>true){
 const choices=[];
 for(const a of towns)if(a.n)for(const b of towns)if(b.n&&a!==b&&connect(a.i,b.i)){
  for(let k=0;k<2;k++){
   const x=a.bin[k],y=b.bin[k],supply=x-a.n-1,room=b.limit-y;
   const target=b.n+Math.ceil(b.n/2),wish=target-y-b.ready;
   if(supply<1||wish<1||room<1)continue;
   const lack=Math.max(0,b.n-y-b.ready),count=Math.min(supply,room,wish,3);
   const distance=Math.ceil(Math.hypot(a.x-b.x,a.y-b.y)/36);
   choices.push({a:a.i,b:b.i,k,count,x:[lack,supply,b.n,wish,y,distance,b.wild[k],b.debt[k],a.n,count,Math.min(count,lack),b.bin[1-k],x,b.ready,k,room]})
  }
 }
 return choices
}
function choose(list,score){
 let best=null,value=-Infinity;
 for(const item of list){const v=score(item.x);if(v>value){value=v;best=item}}
 return best?{...best,value}:null
}
function towns(w){
 const count=vec(8);for(const a of w.people)count[a.home]++;
 return w.homes.map(h=>({i:h.i,n:h.active?count[h.i]:0,x:h.x,y:h.y,bin:h.bin.slice(0,2).map(b=>b.length),ready:w.commons.towns[h.i].meals.length,
    debt:h.deficit.slice(0,2),wild:h.wild.slice(0,2),limit:h.limit}))
}
function profile(w){
 if(!w)return [6,5,7,4,3,8,5,6,5,4,8,2];
 const a=towns(w).filter(x=>x.n);
 if(a.length<2)return profile();
 const p=[];
 for(let i=0;i<4;i++){const h=a[i%a.length];p.push(cap(h.n,3,10),cap(h.bin[0],0,16),cap(h.bin[1],0,16))}
 return p
}
const ports=['Роща','Ключ','Исток','Остров'];
function arena(seed,p){
 const r={seed:seed>>>0};
 const cities=vec(4,i=>{
  const n=cap(p[i*3]+pick(r,5)-2,3,10);
  return {i,n,x:[87,273,177,312][i],y:[98,99,221,239][i],bin:[p[i*3+1],p[i*3+2]],ready:0,debt:[0,0],wild:[0,0],limit:26}
 });
 return {cities,r,seed,day:0,miss:0,debt:0,need:0,trips:0,freight:0,road:0,latest:null}
}
function turn(a,score){
 const {cities,r}=a;
 const storm=(a.seed+(a.day>>2))%4;
 for(const b of cities){
  b.ready=pick(r,3);
  for(let k=0;k<2;k++){
   const base=(b.i+k)%2?3:-2;
   const gain=Math.max(0,b.n-1+base+pick(r,5)-2-(b.i===storm?2:0));
   b.wild[k]=gain;
   b.bin[k]=Math.min(b.limit,b.bin[k]+gain)
  }
 }
 const ship=choose(routes(cities),score);a.latest=ship;
 if(ship){
  const {a:i,b:j,k,count}=ship;
  cities[i].bin[k]-=count;cities[j].bin[k]+=count;a.trips++;a.freight+=count;a.road+=ship.x[5]
 }
 for(const b of cities){
  const used=Math.min(...b.bin,b.n-b.ready),short=b.n-b.ready-used;
  a.miss+=short;a.need+=b.n;
  for(let k=0;k<2;k++){
   b.debt[k]=b.bin[k]+b.ready<b.n?b.debt[k]+1:0;
   a.debt+=Math.max(0,b.debt[k]-1);
   b.bin[k]-=used
  }
 }
 a.day++;return a
}
function evaluate(tape,seeds,p,days=16,compiled=null){
 check(tape);
 const score=compiled||((x)=>run(tape,x)),keys=['miss','debt','need','trips','freight','road'],result=Object.fromEntries(keys.map(k=>[k,0]));
 const cases=[];
 for(const seed of seeds){
  const a=arena(seed,p);
  for(let day=0;day<days;day++)turn(a,score);
  for(const k of keys)result[k]+=a[k];
  cases.push(a.miss)
 }
 return {...result,cases,cost:100*result.miss+4*result.debt+result.road}
}
function network(seed){
 const net={seed:seed>>>0,steps:0};
 const row=n=>vec(n,()=>Math.round((next(net)-.5)*600000)/1e6);
 net.a=vec(12,()=>row(11));net.b=vec(29,()=>row(13));return net
}
function validNet(n){
 return n&&int(n.seed,4294967295)&&int(n.steps,1e9)&&[[n.a,12,11],[n.b,29,13]].every(([a,m,k])=>Array.isArray(a)&&a.length===m&&a.every(x=>Array.isArray(x)&&x.length===k&&x.every(v=>Number.isFinite(v)&&Math.abs(v)<=4)))
}
function dot(row,x){let a=row[0];for(let i=0;i<x.length;i++)a+=row[i+1]*x[i];return a}
function sample(net,p,parent,trace){
 const tape=[];
 function walk(depth,slot,prev){
  const x=[p[1]/16,p[2]/16,p[4]/16,p[5]/16,p[6]/10,p[9]/10,depth/3,slot/2,prev/28,parent.length/67];
  const h=net.a.map(row=>Math.tanh(dot(row,x)));
  const logits=net.b.map((row,t)=>{
   if(depth===0&&t<24||depth>=3&&t>=24)return -Infinity;
   return dot(row,h)+(t>=24?depth===1?1.55:.25:t>=16?-1.45:0)
  });
  const max=Math.max(...logits),a=logits.map(v=>Math.exp(v-max)),z=a.reduce((v,q)=>v+q,0);
  let u=next(net)*z,i=0;while(i<a.length-1&&(u-=a[i])>=0)i++;
  trace.push({h,x,d:a.map((v,k)=>Number(k===i)-v/z)});
  if(i>=24)for(let j=0;j<(i===28?3:2);j++)walk(depth+1,j,i);
  tape.push(i)
 }
 walk(0,0,0);return tape
}
function train(net,t,gain){
 const rate=.066*cap(gain,-1,1)/Math.sqrt(1+net.steps*.0009);
 function apply(row,x,d){for(let i=0;i<row.length;i++)row[i]=Math.round(cap(row[i]+rate*d*(i?x[i-1]:1),-4,4)*1e6)/1e6}
 const grad=vec(12);
 for(let i=0;i<t.d.length;i++)if(t.d[i]){
  for(let j=0;j<12;j++)grad[j]+=t.d[i]*net.b[i][j+1];
  apply(net.b[i],t.h,t.d[i])
 }
 for(let j=0;j<12;j++)apply(net.a[j],t.x,grad[j]*(1-t.h[j]*t.h[j]));
 net.steps++
}
function trial(current,p=profile(),seed=700,learned=null,options={}){
 check(current.tape);if(!int(current.revision,999998)||!int(seed,4294967295)||!Array.isArray(p)||p.length!==12||p.some((v,i)=>!int(v,16)||i%3===0&&(v<3||v>10)))throw Error('Параметры опыта');
 const start=net=>({a:copy(net.a),b:copy(net.b)});
 const net=learned&&validNet(learned)?copy(learned):network(seed^0x7517ab);
 const before=start(net),initial=net.steps;
 const group=(code,n)=>vec(n,i=>(Math.imul(seed,37)+code+i)>>>0);
 const fit=group(1,7),hold=group(16,18),base=evaluate(current.tape,fit,p);
 let best=null,count=0,epoch=0;
 function batch(){
  if(epoch>=6)throw Error('Опыт окончен');
  const pool=[];
  for(let i=0;i<10;i++){
   const trace=[],t=sample(net,p,current.tape,trace);
   // Generate both wholly new functions and edits that retain the previous expression.
   const tape=i%3===0&&t.length+current.tape.length<=66?[...current.tape,...t,24]:t;
   const stats=evaluate(tape,fit,p);count++;
   pool.push({trace,tape,stats});
   if(!best||stats.cost<best.stats.cost||stats.cost===best.stats.cost&&tape.length<best.tape.length)best={tape,stats}
  }
  const mean=pool.reduce((s,r)=>s+r.stats.cost,0)/pool.length;
  if(options.train!==false)for(const y of pool)for(const record of y.trace)train(net,record,Math.tanh((mean-y.stats.cost)/1600)/Math.sqrt(y.trace.length));
  return {count,epoch:++epoch,base:base.miss,best:best.stats.miss}
 }
 function finish(){
  if(epoch!==6)throw Error('Слишком рано');
  const v0=evaluate(current.tape,hold,p,24),v1=evaluate(best.tape,hold,p,24);
  const accepted=gate(base,best.stats,v0,v1)&&!same(best.tape,current.tape);
  const next={revision:current.revision+1,tape:best.tape};
  const changes=Object.keys(before).reduce((n,k)=>n+net[k].flat().filter((v,i)=>before[k].flat()[i]!==v).length,0);
  const report={seed,profile:p,count,previous:{revision:current.revision,tape:current.tape},next,accepted,fit,hold,training:[base,best.stats],validation:[v0,v1],updates:net.steps-initial,changes};
  return {report,net}
 }
 return {batch,finish}
}
function gate(a,b,c,d){
 return b.cost<a.cost&&b.miss<=a.miss&&d.cost<c.cost&&d.miss<c.miss&&d.need===c.need
}
function evolve(current,p,seed,n,options){
 const t=trial(current,p,seed,n,options);for(let i=0;i<6;i++)t.batch();return t.finish()
}
const api={sample,train,check,run,source,describe,routes,choose,towns,profile,arena,turn,ports,fields,evaluate,network,validNet,gate,trial,evolve};
root.GenesisYard=api;if(typeof module!=='undefined')module.exports=api
})(globalThis);
