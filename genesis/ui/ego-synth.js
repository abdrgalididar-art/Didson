// A small conditional program generator. A token is an instruction, not a blueprint.
// Both layers learn by policy gradient from paired rollouts. No text is executed.
(function(root){
'use strict';
const axes=[5,4,5,3,3,3],X=18,H=12,Y=axes.reduce((a,b)=>a+b,0);
const matrix=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const round=x=>Math.round(x*1e6)/1e6,cap=(x,n=1)=>Math.min(n,Math.max(-n,x));
// Every potential store path must have a matching outlet, including both
// branches of a variable selector. No pump can draw an unreachable resource.
function connected(code){
 for(const k of [0,1]){
  const path=code.filter(r=>r[1]===k||r[1]>1);
  if(path.some(r=>r[0]<2)!==path.some(r=>r[0]===2))return false
 }
 return true
}
const valid=(code)=>Array.isArray(code)&&code.length>=2&&code.length<=6&&code.every(a=>
 Array.isArray(a)&&a.length===6&&a.every((n,j)=>Number.isInteger(n)&&n>=0&&n<(j?axes[j]:4)))&&connected(code);
function random(p){
 p.seed=(Math.imul(p.seed,1664525)+1013904223)>>>0;
 return p.seed/4294967296
}
function start(seed){
 const b={seed:seed>>>0,steps:0};
 b.a=matrix(H,()=>matrix(X+1,()=>round(.54*(random(b)-.5))));
 b.b=matrix(Y,()=>matrix(H+1,()=>round(.54*(random(b)-.5))));
 return b
}
function check(b){
 const grid=(x,m,n)=>Array.isArray(x)&&x.length===m&&x.every(v=>Array.isArray(v)&&v.length===n&&v.every(y=>Number.isFinite(y)&&Math.abs(y)<=4));
 return b&&Number.isSafeInteger(b.steps)&&b.steps>=0&&Number.isInteger(b.seed)&&b.seed>=0&&b.seed<=4294967295&&grid(b.a,H,X+1)&&grid(b.b,Y,H+1)
}
function state(w){
 const e=w.ego,f=e.forge;
 let n=0,t=0,a=0,b=0,u=0,v=0,raw=0,res=0;
 for(const h of w.homes)if(h.active){
  n++;t+=w.people.filter(x=>x.home===h.i).length;
  const z=w.commons.towns[h.i].meals.length;
  a+=h.bin[0].length+z;b+=h.bin[1].length+z;u+=h.wild[0];v+=h.wild[1];raw+=h.bin[2].length;
  res+=f.sites[h.i].stock.length
 }
 const m=Math.max(1,n),p=Math.max(1,t);
 return [n/8,t/(8*m),a/(2*p),b/(2*p),u/(16*m),v/(16*m),raw/(5*m),res/(6*m),
  ((w.day%80)/40)-1,(f.food-f.water)/Math.max(1,f.food+f.water),
  f.exposed/Math.max(1,f.total),e.stats.failed/Math.max(1,e.stats.tried)].map(x=>round(cap(x)))
}
function dot(w,x){
 let z=w[0];for(let i=0;i<x.length;i++)z+=x[i]*w[i+1];return z
}
function sample(net,inputs,uniform=false,attempt=0){
 const code=[],tape=[];let prev=null;
 for(let i=0;i<6;i++){
  const x=inputs.concat(i/5,prev?(prev[1]-1.5)/2:0,...matrix(4,k=>+(prev?.[0]===k)));
  const h=net.a.map(a=>Math.tanh(dot(a,x))),y=net.b.map(b=>uniform?0:dot(b,h));
  const grad=Array(Y).fill(0),row=[];
  let at=0;
  for(let c=0;c<axes.length;c++){
   const size=axes[c]-(c===0&&i<2?1:0);
   const logits=y.slice(at,at+size);
   if(c===0&&attempt>=24)logits.fill(-Infinity,0,3);
   const top=Math.max(...logits);
   const prob=logits.map(v=>Math.exp(v-top)),sum=prob.reduce((a,b)=>a+b,0);
   let draw=random(net)*sum,pick=size-1;
   for(let j=0;j<size;j++){draw-=prob[j];if(draw<=0){pick=j;break}}
   for(let j=0;j<size;j++)grad[at+j]=Number(j===pick)-prob[j]/sum;
   row.push(pick);at+=axes[c];
   if(!c&&pick===4)break
  }
  tape.push({x,h,grad});
  if(row[0]===4)break;
  code.push(row);prev=row
 }
 // A reservoir needs an outlet. Reject a program with a disconnected store.
 if(!connected(code))return sample(net,inputs,uniform,attempt+1);
 return {code,tape}
}
// Center the reward on the batch. Rejected candidates can provide a gradient too.
function teach(net,tape,advantage){
 const rate=.16*cap(advantage)/Math.sqrt(tape.length)/(1+net.steps/1500)**.4;
 if(!rate)return;
 const bump=(row,x,d)=>{
  row[0]=round(cap(row[0]+d,4));
  for(let j=0;j<x.length;j++)row[j+1]=round(cap(row[j+1]+d*x[j],4))
 };
 for(const {x,h,grad} of tape){
  const d=Array(H).fill(0);
  for(let j=0;j<Y;j++)if(grad[j]){
   for(let i=0;i<H;i++)d[i]+=net.b[j][i+1]*grad[j];
   bump(net.b[j],h,grad[j]*rate)
  }
  for(let i=0;i<H;i++)bump(net.a[i],x,rate*d[i]*(1-h[i]*h[i]))
 }
 net.steps++
}
const targets=['еда','вода','меньший запас','больше в природе'];
const ops=['источник → запас','склад → запас','запас → дом','источник → дом'];
const tests=['мало дома','источник полон','мало в запасе','разрыв запасов','всегда'];
const widget=['загрузка','выдача','частота'];
function line([op,k,test,d,q],short=false){
 const bound=test===4?'':[' +'+d,' ≥'+(4+d*4),' <'+(2+d*2),' >'+d][test];
 return (short?'':tests[test]+bound+' · ')+targets[k]+' · '+ops[op]+' ×'+(q+1)
}
function label(code){
 if(!valid(code))return 'Нет проекта';
 const usesVault=code.some(r=>r[0]!==3),sources=code.some(r=>r[0]===0||r[0]===3);
 const first=usesVault?(sources?'Сборник':'Кладовая'):'Жёлоб';
 const suffix=code.some(r=>r[1]>1)||new Set(code.map(r=>r[1])).size===2?'двух потоков':code[0][1]?'воды':'урожая';
 return first+' '+suffix
}
// A derived view has its own controls and metrics for the actual emitted instructions.
function panels(code){
 if(!valid(code))throw Error('invalid view program');
 return code.map((row,i)=>({i,op:row[0],mode:row[5],title:line(row,true),metric:widget[row[5]]}))
}
function draw(entry,z){
 const m=z.meters[entry.i]||[0,0,0];
 const value=entry.mode===0?Math.round(100*m[1]/Math.max(1,m[2]))+'%':entry.mode===1?m[1]+' ед.':m[0]+' раз';
 return {...entry,value,count:m[1]}
}
const api={start,check,state,valid,sample,teach,targets,ops,tests,widget,line,label,panels,draw,params:(X+1)*H+(H+1)*Y};
root.GenesisSynth=api;if(typeof module!=='undefined')module.exports=api
})(globalThis);
