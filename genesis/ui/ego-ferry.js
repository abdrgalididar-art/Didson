(function(root){
'use strict';
const Y=root.GenesisYard||(typeof require==='function'&&require('./ego-shipyard.js'));
const policy=root.GenesisDispatch||(typeof require==='function'&&require('./ego-dispatch.js'));
function enable(w){
 if(w.v!==600)throw Error('Нужен единый мир');
 w.ferry??={start:w.tick,trips:0,arrivals:0,returns:0,carried:0,ship:null,log:[]};
 return w
}
function scorer(x){return root.GenesisGenome?.active?root.GenesisGenome.ferry(x):policy.score(x)}
function best(list){
 // Java and JS are compiled from the same expression. The native app checks both.
 const web=Y.choose(list,scorer);
 if(!web||root.GenesisGenome?.active||!root.GenesisAI?.route700)return web;
 try{
  const index=root.GenesisAI.route700(JSON.stringify(list.map(t=>t.x)));
  if(Number.isInteger(index)&&list[index]&&list[index].x===web.x)return {...list[index],value:web.value,native:true}
 }catch(e){}
 return web
}
function move(w,open,note,shadow){
 const c=w.ferry;if(!c)return;
 const ship=c.ship;
 if(ship&&w.tick>=ship.end){
  const a=w.homes[ship.a],b=w.homes[ship.b],k=ship.k;
  const ok=b.active&&open(w,a.i,b.i)&&b.bin[k].length+ship.load.length<=b.limit;
  const home=ok?b:a;
  for(const u of ship.load){u.owner=home.i;home.bin[k].push(u)}
  if(ok){c.arrivals++;c.carried+=ship.load.length}else c.returns++;
  c.log.unshift({at:w.tick,from:a.i,to:b.i,k,count:ship.load.length,ids:ship.load.map(t=>t.n),ok,revision:ship.revision,native:ship.native});
  c.log.length=Math.min(8,c.log.length);c.ship=null;
  if(c.trips<=3||c.trips%10===0)note(w,'ego',ok?'Переправа · '+a.name+' → '+b.name+' · '+(k?'вода':'еда')+' ×'+ship.load.length:'Переправа · груз вернулся в '+a.name,'',home.i)
 }
 if(!w.aid||!w.tech||w.isolated||c.ship||w.tick%120!==61||!w.horizon)return;
 const stations=Y.towns(w);
 const list=Y.routes(stations,(i,j)=>open(w,i,j));
 const r=(shadow||root.GenesisGenome?.testing)?Y.choose(list,scorer):best(list);
 if(!r)return;
 const from=w.homes[r.a],load=from.bin[r.k].splice(-r.count);
 for(const u of load)u.owner=r.a;
 c.ship={a:r.a,b:r.b,k:r.k,begin:w.tick,end:w.tick+Math.min(54,18+r.x[5]*3),load,revision:root.GenesisGenome?.active?2+root.GenesisGenome.current.edition:policy.revision,native:!!r.native};c.trips++
}
function validate(w,check,units){
 if(w.ferry===undefined)return;
 const c=w.ferry,nat=t=>Number.isSafeInteger(t)&&t>=0,port=i=>nat(i)&&!!w.homes[i],score=v=>nat(v)&&v<=999999;
 check(w.v===600&&c&&nat(c.start)&&c.start<=w.tick&&['trips','arrivals','returns','carried'].every(k=>nat(c[k]))&&c.trips===c.arrivals+c.returns+(c.ship?1:0)&&c.carried>=c.arrivals&&c.carried<=c.arrivals*3,'ferry totals');
 check(Array.isArray(c.log)&&c.log.length===Math.min(c.arrivals+c.returns,8)&&c.log.every(l=>nat(l.at)&&l.at<=w.tick&&port(l.from)&&port(l.to)&&l.from!==l.to&&[0,1].includes(l.k)&&nat(l.count)&&l.count>=1&&l.count<=3&&Array.isArray(l.ids)&&l.ids.length===l.count&&l.ids.every(i=>nat(i)&&i>0&&i<=w.issued)&&typeof l.ok==='boolean'&&typeof l.native==='boolean'&&score(l.revision)),'ferry log');
 if(c.ship!==null){
  const q=c.ship;
  check(q&&port(q.a)&&port(q.b)&&q.a!==q.b&&[0,1].includes(q.k)&&nat(q.begin)&&q.begin>=c.start&&q.begin%120===61&&q.begin<=w.tick&&nat(q.end)&&q.end>w.tick&&q.end-q.begin<=54&&score(q.revision)&&typeof q.native==='boolean'&&Array.isArray(q.load)&&q.load.length>0&&q.load.length<=3&&q.load.every(u=>u.owner===q.a),'ferry at sea');
  units(q.load,q.k)
 }
}
const api={enable,move,validate,best,policy};
root.GenesisFerry=api;if(typeof module!=='undefined')module.exports=api
})(globalThis);
