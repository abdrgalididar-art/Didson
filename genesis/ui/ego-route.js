// The village network uses only observations made before departure. The
// projection is learned in the development lab. Each game's readout starts at
// zero and learns from all its own returns, including empty-handed trips.
(function(root){
'use strict';
const sensor=root.GenesisSensor||(typeof require==='function'&&require('./ego-sensor.js'));
const clamp=(x,l,h)=>Math.min(h,Math.max(l,x)),round=x=>Math.round(x*1e6)/1e6;
const sigmoid=x=>1/(1+Math.exp(-x));
function init(e,opts={}){
 if(!e.on||opts.classic400)return null;
 const net=JSON.parse(JSON.stringify(sensor));
 return {net,coordinate:opts.coordinate!==false,signals:0,rerouted:0,weights:Array(net.hidden.length+1).fill(0),freeze:!!opts.freezeRoute,
  n:0,wins:0,empty:0,collisions:0,changes:0,goodChanges:0,loss:0,meanLoss:0,fixedLoss:0,trained:0,last:null}
}
// An announced delivery changes a peer's plan only. Nothing is put
// in storage until arrival. Ignore promises during an immediate shortage.
function coordinate(w,peers,h,available,value,primary){
 const r=w.ego?.route;
 if(!r?.coordinate)return primary;
 const b=peers.find(p=>p.work?.kind==='egoTest'&&p.work.k===primary);
 if(!b)return primary;
 const j=b.work;
 const estimate=j.returning?j.got:Math.min(j.capacity,h.wild[primary],h.limit-h.bin[primary].length);
 if(!estimate)return primary;
 available[primary]+=estimate;r.signals++;
 if(value(1-primary)<value(primary)&&h.wild[1-primary]>0&&h.bin[1-primary].length<h.limit){
  r.rerouted++;return 1-primary
 }
 return primary
}
function context(h,k,a,peers,range){
 let booked=0;
 for(const b of peers){
  const j=b.work;
  if(b===a||b.home!==h.i||!j||j.k!==k||j.kind!=='gather')continue;
  booked+=j.returning?j.load.length:3
 }
 const normal=p=>Math.max(2,Math.ceil(range(p,h.spots[k])/4));
 return [booked,h.limit-h.bin[k].length,h.wild[k],normal(a)+normal(h)]
}
function signal(m,k,ctx,repeat=false){
 const [booked,space,stock,time]=ctx;
 return [...m.f,k,Math.min(10,space)/10,Math.min(10,stock)/10,+repeat,
    Math.min(booked,12)/12,clamp(Math.min(space,stock)-booked,0,10)/10,
    m.power/10,round(Math.min(time,50)/50)]
}
function project(net,x){
 const z=[1];
 for(let j=0;j<net.hidden.length;j++){
  const w=net.hidden[j];let v=w[0];
  for(let k=0;k<15;k++)v+=w[k+1]*(2*x[k]-1);
  z.push(Math.tanh(v))
 }
 return z
}
function predict(w,z){
 let v=0;for(let i=0;i<z.length;i++)v+=w[i]*z[i];
 return round(sigmoid(v))
}
function chance(r,x){return predict(r.weights,project(r.net,x))}
function record(w,j,d,x){
 const r=w.ego.route;
 if(!r)return;
 const input=signal({f:d.f,power:j.capacity},d.k,x.ctx,d.repeat);
 const p=chance(r,input);
 j.route={p,extra:input.slice(11),prior:round((1+r.wins)/(2+r.n)),booked:x.ctx[0],
  alt:x.alt||'',other:x.other??p,otherBooked:x.otherBooked??x.ctx[0]}
}
function observe(w,j,d){
 const r=w.ego.route,b=j.route;
 if(!b||!r)return; // An in-flight 400.0 job has no 401.0 prediction.
 const input=[...d.inputs,...b.extra],z=project(r.net,input),y=+d.ok;
 r.n++;r.wins+=y;
 if(d.got===0)r.empty++;
 if(b.booked>0)r.collisions++;
 r.loss=round(r.loss+(y-b.p)**2);
 r.meanLoss=round(r.meanLoss+(y-b.prior)**2);
 r.fixedLoss=round(r.fixedLoss+(y-predict(r.net.head,z))**2);
 if(b.alt){
  r.changes++;r.goodChanges+=y;
  r.last={id:d.by,day:d.when,i:d.i,at:d.at,key:d.key,alt:b.alt,p:b.p,other:b.other,booked:b.booked,otherBooked:b.otherBooked,got:d.got,plain:d.plain,ok:d.ok}
 }
 if(!r.freeze&&w.ego.learn){
  // Re-evaluate after any updates from people who returned during this trip.
  const rate=.13/(1+r.trained/3600)**.5;
  const err=y-predict(r.weights,z);
  for(let i=0;i<z.length;i++)r.weights[i]=round(clamp(r.weights[i]+rate*err*z[i],-8,8));
  r.trained++
 }
 d.route=b
}
function validate(e,check,key,id,day){
 const r=e.route;if(r===null)return;
 const nat=x=>Number.isSafeInteger(x)&&x>=0,num=x=>Number.isFinite(x)&&Math.abs(x)<=8;
 const row=(x,n)=>Array.isArray(x)&&x.length===n&&x.every(num);
 const net=r?.net;
 check(net&&nat(net.generation)&&Array.isArray(net.hidden)&&net.hidden.length<=12&&
   net.hidden.every(u=>row(u,16))&&row(net.head,net.hidden.length+1)&&row(r.weights,net.hidden.length+1),'route network');
 check(typeof r.coordinate==='boolean'&&nat(r.signals)&&nat(r.rerouted)&&r.rerouted<=r.signals,'route notices');
 check(typeof r.freeze==='boolean'&&[r.n,r.wins,r.empty,r.changes,r.collisions,r.goodChanges,r.trained].every(nat)&&
    r.n<=e.stats.tried&&r.wins<=r.n&&r.empty+r.wins<=r.n&&r.changes<=r.n&&r.collisions<=r.n&&r.goodChanges<=r.changes&&r.goodChanges<=r.wins&&
    r.trained<=r.n&&(!r.freeze||!r.trained)&&[r.loss,r.meanLoss,r.fixedLoss].every(v=>Number.isFinite(v)&&v>=0&&v<=r.n),'route ledger');
 const b=r.last;
 check(r.changes===0?b===null:!!b&&id(b.id)&&day(b.day)&&nat(b.i)&&b.i<=e.serial&&nat(b.at)&&b.at<8&&key(b.key)&&key(b.alt)&&b.key!==b.alt&&
  prob(b.p)&&prob(b.other)&&b.p>b.other&&nat(b.booked)&&nat(b.otherBooked)&&nat(b.got)&&nat(b.plain)&&typeof b.ok==='boolean','route choice')
}
const prob=x=>Number.isFinite(x)&&x>=0&&x<=1;
function trace(b,d,key){
 return !!b&&prob(b.p)&&prob(b.prior)&&prob(b.other)&&Number.isSafeInteger(b.booked)&&b.booked>=0&&Number.isSafeInteger(b.otherBooked)&&b.otherBooked>=0&&
  (b.alt===''||key(b.alt)&&d.key!==b.alt&&b.p>b.other)&&Array.isArray(b.extra)&&b.extra.length===4&&b.extra.every(prob)&&b.extra[0]===Math.min(b.booked,12)/12
}
const api={init,coordinate,context,signal,project,predict,chance,record,observe,validate,trace,sensor};
root.GenesisRoute=api;if(typeof module!=='undefined')module.exports=api
})(globalThis);
