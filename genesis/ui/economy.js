/* Genesis 9.0: physical shared stores, contribution accounting, and transmitted skills. */
(function(root){
'use strict';
const kinds=['food','water'], capacity=p=>root.GenesisCivilization?root.GenesisCivilization.capacity(p):4, valid=id=>id==='A'||id==='B'||typeof id==='string'&&/^C[1-9][0-9]{0,5}$/.test(id);
const count=v=>Number.isSafeInteger(v)&&v>=0?Math.min(v,1000000):0;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function restore(old,tick,members,limit=4){
  const ids=new Set(members.map(c=>c.id));
  const out={stock:{food:[],water:[]},jobs:{},accounts:{},culture:{},log:[],stored:count(old?.stored),received:count(old?.received),lessons:count(old?.lessons),lost:count(old?.lost)};
  for(const k of kinds)out.stock[k]=(Array.isArray(old?.stock?.[k])?old.stock[k]:[]).filter(valid).slice(0,limit);
  for(const id of ids){
    const j=old?.jobs?.[id];
    if(j&&kinds.includes(j.kind)&&['get','bring'].includes(j.phase))out.jobs[id]={kind:j.kind,phase:j.phase};
    const a=old?.accounts?.[id];out.accounts[id]={food:count(a?.food),water:count(a?.water),received:count(a?.received)};
    const c=old?.culture?.[id];out.culture[id]={};
    for(const k of kinds)if(valid(c?.[k]?.source)&&c[k].source!==id&&Number.isSafeInteger(c[k].tick)&&c[k].tick>=0&&c[k].tick<=tick)out.culture[id][k]={source:c[k].source,tick:c[k].tick};
  }
  for(const e of (Array.isArray(old?.log)?old.log.slice(0,96):[])){
    if(e&&['store','take','teach','loss'].includes(e.kind)&&valid(e.actor)&&kinds.includes(e.resource)&&Number.isSafeInteger(e.tick)&&e.tick>=0&&e.tick<=tick)out.log.push({kind:e.kind,actor:e.actor,resource:e.resource,tick:e.tick,source:valid(e.source)?e.source:null});
  }
  return out;
}
function account(e,id){return e.accounts[id]||(e.accounts[id]={food:0,water:0,received:0})}
function record(e,kind,actor,resource,tick,source=null){
  e.log.unshift({kind,actor,resource,tick,source});e.log.length=Math.min(96,e.log.length);
}
function take(w,p,c,kind){
  const e=p.community, stock=e.stock[kind];if(!stock.length)return false;
  if(root.GenesisSociety&&p.social&&!root.GenesisSociety.canWithdraw(w,p,c,kind))return false;
  const donor=stock.shift();c[kind==='food'?'hunger':'thirst']=Math.max(0,c[kind==='food'?'hunger':'thirst']-55);c[kind]++;
  if(donor!==c.id){account(e,c.id).received++;e.received++;record(e,'take',c.id,kind,w.tick,donor)}
  else record(e,'take',c.id,kind,w.tick,donor);
  return true;
}
function takeFounder(w,p,a,id,kind){
  const e=p.community,stock=e.stock[kind];if(!stock.length)return false;
  const donor=stock.shift();a[kind==='food'?'hunger':'thirst']=Math.max(0,a[kind==='food'?'hunger':'thirst']-55);
  e.received++;record(e,'take',id,kind,w.tick,donor);return true;
}
function action(w,p,c,walk){
  const e=p.community,v=w.life;
  let j=e.jobs[c.id],max=Math.max(c.hunger,c.thirst,c.fatigue);
  const kind=c.thirst>=c.hunger?'water':'food', need=kind==='water'?c.thirst:c.hunger;
  const source=kind==='water'?v.spring:v.grove;
  if(j?.phase==='bring'&&need>=75&&j.kind===kind){
    c[kind==='food'?'hunger':'thirst']=Math.max(0,need-55);c[kind]++;delete e.jobs[c.id];return true;
  }
  if(need>=48&&need>=c.fatigue&&e.stock[kind].length&&distance(c,v.camp)<=distance(c,source)+15){
    c.goal=kind;if(walk(c,v.camp))take(w,p,c,kind);return true;
  }
  if(max>=48)return false;
  if(!j){
    const metric=root.GenesisLifePlans?.metric(p,c.id);
    const request=metric==='storeWater'?'water':metric==='storeFood'?'food':null;
    if(w.tick-c.born<360||max>=36||(!request&&metric!=='shared'&&(w.tick+c.born)%24!==0))return false;
    const options=kinds.filter(k=>e.stock[k].length<capacity(p)&&(k==='food'?v.grove:v.spring).supply>1);
    options.sort((a,b)=>e.stock[a].length-e.stock[b].length+((e.culture[c.id]?.[b]?1:0)-(e.culture[c.id]?.[a]?1:0))+(root.GenesisSociety&&p.social?root.GenesisSociety.priority(w,p,c,b)-root.GenesisSociety.priority(w,p,c,a):0));
    if(!options.length)return false;
    j=e.jobs[c.id]={kind:options.includes(request)?request:options[0],phase:'get'};
  }
  c.goal='gather';
  if(j.phase==='get'){
    const point=j.kind==='food'?v.grove:v.spring;
    if(walk(c,point)){
      if(point.supply<=1||root.GenesisGovernance&&!root.GenesisGovernance.canHarvest(w,p,c,c.id,j.kind,'reserve')){delete e.jobs[c.id];return false}
      const before=point.supply;point.supply--;root.GenesisGovernance?.recordAllocation(w,p,c,c.id,j.kind,'reserve',before,point.supply);j.phase='bring';
    }
  }else if(walk(c,v.camp)){
    if(e.stock[j.kind].length>=capacity(p))return false;
    e.stock[j.kind].push(c.id);account(e,c.id)[j.kind]++;e.stored++;record(e,'store',c.id,j.kind,w.tick);delete e.jobs[c.id];
  }
  return true;
}
function after(w,p){
  const e=p.community,ids=new Set(p.members.map(c=>c.id));
  for(const [id,j] of Object.entries(e.jobs))if(!ids.has(id)){
    if(j.phase==='bring'){e.lost++;record(e,'loss',id,j.kind,w.tick)}delete e.jobs[id];
  }
  for(const id of Object.keys(e.accounts))if(!ids.has(id))delete e.accounts[id];
  for(const id of Object.keys(e.culture))if(!ids.has(id))delete e.culture[id];
  if(w.tick%30!==0)return;
  const teachers=[{id:'A',x:w.x,y:w.y,work:w.life.labor?.A},{id:'B',x:w.peer.x,y:w.peer.y,work:w.life.labor?.B},...p.members.map(c=>({...c,work:account(e,c.id)}))];
  for(const learner of p.members){
    if(Math.max(learner.hunger,learner.thirst,learner.fatigue)>=55)continue;
    const book=e.culture[learner.id]||(e.culture[learner.id]={});
    const teacher=teachers.find(t=>t.id!==learner.id&&distance(t,learner)<=14&&kinds.some(k=>!book[k]&&(t.work?.[k]||0)>=2));
    if(!teacher)continue;
    const k=kinds.find(k=>!book[k]&&teacher.work[k]>=2);
    book[k]={source:teacher.id,tick:w.tick};e.lessons++;record(e,'teach',learner.id,k,w.tick,teacher.id);
  }
}
const api={restore,action,after,take,takeFounder};root.GenesisEconomy=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
