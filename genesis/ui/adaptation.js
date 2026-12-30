/* Genesis 15.0: evidence-driven territorial exploration and adaptive resource choices.
 * The module never creates resources or objects. Visits and work consume the existing simulation's time.
 */
(function(root){
'use strict';
const cols=6,rows=4,cells=cols*rows,kinds=['food','water'],ttl=240;
const valid=id=>typeof id==='string'&&/^C[1-9][0-9]{0,5}$/.test(id);
const n=v=>Number.isSafeInteger(v)&&v>=0?Math.min(v,1000000):0;
const clamp=(v,lo,hi,d=lo)=>Number.isFinite(v)?Math.max(lo,Math.min(hi,v)):d;
const tickOK=(v,t)=>Number.isSafeInteger(v)&&v>=0&&v<=t;
const cellOK=v=>Number.isInteger(v)&&v>=0&&v<cells;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const point=i=>({x:15+((i%cols)+.5)*330/cols,y:15+(Math.floor(i/cols)+.5)*250/rows});
const cell=a=>Math.min(cols-1,Math.max(0,Math.floor((a.x-15)/330*cols)))+cols*Math.min(rows-1,Math.max(0,Math.floor((a.y-15)/250*rows)));
const source=(v,k)=>k==='food'?v.grove:v.spring;
const needKey=k=>k==='food'?'hunger':'thirst';
function person(old,tick){
 const o={visited:[],sources:{},goal:null,next:Math.round(clamp(old?.next,0,tick+600,tick+60)),lastWork:Math.round(clamp(old?.lastWork,0,tick)),strategy:'normal',redirect:null,surveys:n(old?.surveys),switches:n(old?.switches),failed:n(old?.failed)};
 o.visited=[...new Set((Array.isArray(old?.visited)?old.visited.slice(0,cells):[]).filter(cellOK))];
 for(const k of kinds){const x=old?.sources?.[k];if(x&&tickOK(x.tick,tick)&&Number.isInteger(x.supply)&&x.supply>=0&&x.supply<=100)o.sources[k]={tick:x.tick,supply:x.supply}}
 const g=old?.goal;
 if(g&&g.kind==='survey'&&cellOK(g.cell)&&tickOK(g.start,tick)&&tick-g.start<=720)o.goal={kind:'survey',cell:g.cell,start:g.start};
 if(['normal','survey','shared','diversify'].includes(old?.strategy))o.strategy=old.strategy;
 const r=old?.redirect;if(r&&kinds.includes(r.kind)&&tickOK(r.start,tick)&&tick-r.start<=ttl)o.redirect={kind:r.kind,start:r.start};
 return o;
}
function restore(old,tick,members=[]){
 const p={people:{},covered:[],stats:{surveys:n(old?.stats?.surveys),switches:n(old?.stats?.switches),failed:n(old?.stats?.failed),redirects:n(old?.stats?.redirects),alternates:n(old?.stats?.alternates)},log:[]};
 for(const c of members.slice(0,10))if(valid(c.id))p.people[c.id]=person(old?.people?.[c.id],tick);
 const seen=new Set();
 for(const v of (Array.isArray(old?.covered)?old.covered.slice(0,cells):[])){
  if(v&&cellOK(v.cell)&&!seen.has(v.cell)&&valid(v.id)&&tickOK(v.tick,tick)){seen.add(v.cell);p.covered.push({cell:v.cell,id:v.id,tick:v.tick})}
 }
 for(const e of (Array.isArray(old?.log)?old.log.slice(0,48):[])){
  if(!e||!valid(e.id)||!tickOK(e.tick,tick)||!['discover','survey','failed','shared','diversify'].includes(e.kind))continue;
  if(['discover','survey','failed'].includes(e.kind)&&cellOK(e.cell))p.log.push({kind:e.kind,id:e.id,tick:e.tick,cell:e.cell});
  else if(['shared','diversify'].includes(e.kind)&&kinds.includes(e.resource))p.log.push({kind:e.kind,id:e.id,tick:e.tick,resource:e.resource});
 }
 return p;
}
function rec(a,id,tick,kind,extra){
 a.log.unshift({kind,id,tick,...extra});a.log.length=Math.min(48,a.log.length);
}
function state(w,p,c){
 const a=p.adaptation;if(!a)return null;
 return a.people[c.id]||(a.people[c.id]=person(null,w.tick));
}
function mark(w,p,c,mem){
 const a=p.adaptation,i=cell(c);
 if(!mem.visited.includes(i))mem.visited.push(i);
 if(!a.covered.some(x=>x.cell===i)){a.covered.push({cell:i,id:c.id,tick:w.tick});rec(a,c.id,w.tick,'discover',{cell:i})}
 // Only nearby sources are observed. The remote supply is not copied into personal memory.
 for(const k of kinds){
  const s=source(w.life,k);
  if(s&&dist(c,s)<=14&&Number.isFinite(s.supply))mem.sources[k]={tick:w.tick,supply:Math.floor(clamp(s.supply,0,100))};
 }
}
function known(mem,k,tick,available){
 const x=mem.sources[k];return !!x&&tick-x.tick<=ttl&&(available?x.supply>1:x.supply<=1);
}
function switchRole(a,m,c,w,strategy,resource){
 m.strategy=strategy;m.switches++;a.stats.switches++;
 rec(a,c.id,w.tick,strategy,{resource});
}
function maxNeed(c){return Math.max(c.hunger,c.thirst,c.fatigue)}
function choose(w,p,c,m){
 const covered=new Set(p.adaptation.covered.map(x=>x.cell)),visited=new Set(m.visited);
 const active=new Set(Object.entries(p.adaptation.people).filter(([id])=>id!==c.id).map(([,x])=>x.goal?.cell));
 let best=null,min=Infinity;
 for(let i=0;i<cells;i++){
  if(visited.has(i)||active.has(i))continue;
  const d=dist(c,point(i));if(d===0)continue;
  // Prefer collectively unknown territory, then accessible unvisited cells.
  const score=d+(covered.has(i)?140:0);
  if(score<min){min=score;best=i}
 }
 return best;
}
function action(w,p,c,walk){
 const a=p.adaptation,m=state(w,p,c);if(!a||!m||!w.life?.camp)return false;
 mark(w,p,c,m);
 const e=p.community,job=e?.jobs?.[c.id],max=maxNeed(c);
 // Cargo or work already committed stays under the existing economy's control.
 if(job){m.redirect=null;return false}
 const k=c.thirst>=c.hunger?'water':'food',need=c[needKey(k)];
 if(m.redirect&&(m.redirect.kind!==k||need<48||w.tick-m.redirect.start>ttl||!e?.stock?.[k]?.length))m.redirect=null;
 // If a personally observed source is depleted, change route to legitimate shared reserves.
 // Use the same take function as ordinary economy, so a portion is removed and the ledger is updated.
 if(need>=48&&need>=c.fatigue&&e?.stock?.[k]?.length&&(m.redirect||known(m,k,w.tick,false))&&typeof root.GenesisEconomy?.take==='function'){
  if(!m.redirect){m.redirect={kind:k,start:w.tick};switchRole(a,m,c,w,'shared',k)}
  c.goal=k;
  if(walk(c,w.life.camp)){
   if(root.GenesisEconomy.take(w,p,c,k)){a.stats.redirects++;m.redirect=null;m.strategy='normal'}
   else{m.redirect=null;m.strategy='normal';return false}
  }
  return true;
 }
 // Urgent needs always supersede surveying; no task pulls a hungry or tired agent away from survival.
 if(max>=38||c.health<70){if(m.goal&&w.tick-m.goal.start>720){m.failed++;a.stats.failed++;rec(a,c.id,w.tick,'failed',{cell:m.goal.cell});m.goal=null;m.next=w.tick+60}return false}
 // Adapt contribution choice using recent first-hand evidence. The economy itself performs collection,
 // checks actual supply, carries cargo, and records delivery; assigning a job does not award any stock.
 if(!m.goal&&e&&w.tick-c.born>=360&&max<36&&w.tick-m.lastWork>=240&&w.tick%24===0){
  const scarce=kinds.find(x=>known(m,x,w.tick,false));
  const alt=kinds.find(x=>x!==scarce&&known(m,x,w.tick,true));
  const cap=typeof root.GenesisCivilization?.capacity==='function'?root.GenesisCivilization.capacity(p):4;
  if(scarce&&alt&&Array.isArray(e.stock?.[alt])&&e.stock[alt].length<cap&&source(w.life,alt)?.supply>1){
   e.jobs[c.id]={kind:alt,phase:'get'};m.lastWork=w.tick;a.stats.alternates++;
   switchRole(a,m,c,w,'diversify',alt);return false;
  }
 }
 if(m.goal&&w.tick-m.goal.start>720){
  m.failed++;a.stats.failed++;rec(a,c.id,w.tick,'failed',{cell:m.goal.cell});m.goal=null;m.next=w.tick+60;
 }
 if(!m.goal){
  if(w.tick<m.next||w.tick-c.born<120)return false;
  const i=choose(w,p,c,m);if(i===null){m.next=w.tick+240;return false}
  m.goal={kind:'survey',cell:i,start:w.tick};m.strategy='survey';
 }
 c.goal='explore';
 const target=point(m.goal.cell);
 if(walk(c,target)){
  const i=m.goal.cell;mark(w,p,c,m);
  // Survey completion is tied to physical arrival; simply importing a goal cannot yield credit.
  if(dist(c,target)<=7){m.surveys++;a.stats.surveys++;rec(a,c.id,w.tick,'survey',{cell:i});m.goal=null;m.next=w.tick+180;m.strategy='normal'}
 }
 return true;
}
function after(w,p){
 const a=p.adaptation;if(!a)return;
 const ids=new Set(p.members.map(c=>c.id));
 for(const id of Object.keys(a.people))if(!ids.has(id))delete a.people[id];
 // Sampling is small and bounded; visits through any normal action contribute to the real territory map.
 if(w.tick%12===0)for(const c of p.members)mark(w,p,c,state(w,p,c));
}
const api={restore,action,after,point,cell};root.GenesisAdaptation=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
