/* Genesis 16.0. Bounded affordance-based civil technology. All coefficients are fictional game rules. */
(function(root){
'use strict';
const classes=Object.freeze(['support','cushion','insulate','carrier','fastener']);
const labels=Object.freeze({support:'Опора',cushion:'Мягкая подкладка',insulate:'Тепловой экран',carrier:'Переноска',fastener:'Крепление'});
const MAX_ITEMS=10,MAX_HISTORY=192;
const clamp=(x,min=0,max=1)=>Math.max(min,Math.min(max,x));
const validId=x=>Number.isSafeInteger(x)&&x>0;
const finite=(x,min=0,max=10000)=>Number.isFinite(x)&&x>=min&&x<=max;
const compareIds=(a,b)=>a-b;
const validIds=ids=>Array.isArray(ids)&&ids.length>=2&&ids.length<=3&&ids.every(validId)&&new Set(ids).size===ids.length;
const signature=(kind,ids)=>classes.includes(kind)&&validIds(ids)?kind+'|'+ids.slice().sort(compareIds).join(','):'';
function material(raw){
  if(!raw||!finite(raw.mass,.0001,1000)||!finite(raw.hardness,0,10)||!finite(raw.length,.0001,100)||!finite(raw.flexibility,0,100)||!finite(raw.tensile,0,1000))throw new TypeError('Invalid simulated material');
  const extra={};
  if(raw.family&&raw.family!=='classic'){
    for(const k of ['elasticity','conductivity','mobility','join','capacity'])
      if(finite(raw[k],0,k==='capacity'?50:1))extra[k]=raw[k];
  }
  return {...extra,mass:raw.mass,hardness:raw.hardness,length:raw.length,flexibility:raw.flexibility,tensile:raw.tensile,
    material:typeof raw.material==='string'?raw.material.slice(0,30):'',temperature:finite(raw.temperature,-100,100)?raw.temperature:null};
}
function average(xs){return xs.reduce((a,b)=>a+b,0)/xs.length}
function rigid(p){return clamp(p.hardness/10/(1+p.flexibility*.5)*Math.min(1.2,.8+p.length*.12))}
function softness(p){return clamp((1-p.hardness/10)*(.6+Math.min(1,p.flexibility/3)*.4)*(p.elasticity==null?1:.8+.3*p.elasticity))}
function layer(p){if(p.conductivity!=null)return clamp(1-p.conductivity-.12/(1+p.mass));return ({'дерево':.58,'ткань':.65,'пена':.85,'волокно':.65,'бумага':.48,'резина':.55,'смола':.43,'органика':.35,'камень':.10,'металл':.03,'стекло':.08,'кристалл':.08,'песок':.18,'глина':.20,'лёд':.05,'снег':.30,'минерал':.12})[p.material]??null}
function grip(p){return clamp(p.tensile/20)*clamp(p.flexibility/2)*(p.join==null?1:.62+.38*p.join)}
function base(p){
 const solid=rigid(p)*clamp(p.length/2)*clamp(1-p.mass/40);
 return p.capacity==null?solid:Math.max(solid,clamp(p.capacity/6)*(.36+p.mobility*.46)*clamp(p.tensile/10));
}
const bond=p=>Math.max(grip(p),p.material==='смола'?clamp(p.tensile/20)*.7:0,
 p.join==null?0:clamp(p.tensile/20)*clamp((p.join-.68)*2.4));
function roles(kind,p){
 switch(kind){
  case 'support':return [rigid(p),rigid(p)];
  case 'insulate':return [layer(p)||0,layer(p)||0];
  case 'cushion':return [softness(p),rigid(p)];
  case 'fastener':return [bond(p),rigid(p)];
  case 'carrier':return [base(p),grip(p)];
  default:return [0,0];
 }
}
// Score only remembered material traits. Preserve complementary roles, leave
// space for a new measurement and bound enumeration to 45 pairs + 120 triples.
function shortlist(candidates,wanted){
 const ranked=candidates.filter(c=>c.estimate).map(c=>({c,s:roles(wanted,c.estimate)}));
 const slots=new Set(),fresh=candidates.find(c=>!c.estimate);
 if(fresh)slots.add(fresh);
 for(let role=0;role<2;role++){
  ranked.sort((a,b)=>b.s[role]-a.s[role]||a.c.id-b.c.id);
  for(const row of ranked.slice(0,4))slots.add(row.c);
 }
 ranked.sort((a,b)=>Math.max(...b.s)-Math.max(...a.s)||a.c.id-b.c.id);
 for(const row of ranked)if(slots.size<MAX_ITEMS)slots.add(row.c);
 for(const c of candidates)if(slots.size<MAX_ITEMS)slots.add(c);
 return [...slots];
}
function hints(raw){
 const p=material(raw),out=[];
 if(rigid(p)>=.28)out.push('support');
 if(softness(p)>=.48)out.push('cushion');
 if(layer(p)>=.3)out.push('insulate');
 if(base(p)>=.16||grip(p)>=.38)out.push('carrier');
 if(bond(p)>=.38)out.push('fastener');
 return out;
}
// Each class is a generic functional assessment, not a named combination of item types.
// Every successful assembly must improve on the strongest individual component.
function score(kind,parts){
  const n=parts.length, max=xs=>Math.max(...xs), r=parts.map(rigid), soft=parts.map(softness), mass=parts.reduce((s,p)=>s+p.mass,0);
  let measurement=0,baseline=0,capacity=0,possible=false;
  if(kind==='support'){
    const strong=r.filter(x=>x>=.28).sort((a,b)=>b-a);
    baseline=max(r);
    possible=strong.length>=2;
    if(possible)measurement=clamp(baseline+.32*strong[1]+.10*(strong[2]||0)-.07*(n-strong.length));
    capacity=measurement*18;
  }else if(kind==='cushion'){
    baseline=max(soft)*.72;
    let best=0;
    for(let a=0;a<n;a++)for(let b=0;b<n;b++)if(a!==b&&soft[a]>=.48&&r[b]>=.28)best=Math.max(best,soft[a]*.74+r[b]*.24);
    possible=best>0;measurement=clamp(best);capacity=measurement*12;
  }else if(kind==='insulate'){
    const layers=parts.map(layer);
    if(layers.some(x=>x===null))return {measurement:0,baseline:0,gain:0,capacity:0,qualified:false};
    const good=layers.filter(x=>x>=.30).sort((a,b)=>b-a);
    baseline=max(layers)*.78;possible=good.length>=2;
    if(possible)measurement=clamp(baseline+.30*good[1]+.12*(good[2]||0)-.06*(n-good.length));
    capacity=measurement*25;
  }else if(kind==='carrier'){
    const bases=parts.map(base), grips=parts.map(grip);
    baseline=max(bases)*.48;
    let best=0;
    for(let a=0;a<n;a++)for(let b=0;b<n;b++)if(a!==b&&bases[a]>=.16&&grips[b]>=.38)
      best=Math.max(best,bases[a]*.62+grips[b]*.32);
    possible=best>0;measurement=clamp(best-clamp((mass-18)/45)*.15);capacity=measurement*14;
  }else if(kind==='fastener'){
    // Abstract in-world fixing: a cohesive or flexible connector plus a separate
    // stable component. This is a gameplay affordance, not an engineering recipe.
    const joints=parts.map(bond);
    baseline=max(joints)*.42;
    let best=0;
    for(let a=0;a<n;a++)for(let b=0;b<n;b++)if(a!==b&&joints[a]>=.38&&r[b]>=.25)
      best=Math.max(best,joints[a]*.62+r[b]*.27);
    possible=best>0;measurement=clamp(best);capacity=measurement*10;
  }else throw new TypeError('Unknown civil affordance');
  const gain=measurement-baseline;
  return {measurement,baseline,gain,capacity,qualified:possible&&measurement>=.32&&gain>=.055};
}
function resolve(items,ids,field){
  if(!validIds(ids)||!Array.isArray(items))throw new TypeError('Invalid unique components');
  const parts=ids.map(id=>{
    const matches=items.filter(o=>o&&o.id===id);
    if(matches.length!==1)throw new TypeError('Missing or duplicate component');
    return material(matches[0][field]);
  });
  return parts;
}
function combinations(items){
  const out=[];
  for(let a=0;a<items.length;a++)for(let b=a+1;b<items.length;b++){
    out.push([items[a],items[b]]);
    for(let c=b+1;c<items.length;c++)out.push([items[a],items[b],items[c]]);
  }
  return out;
}
function propose(items,history=[],curiosity=.5,wanted=null,feedback=null){
  if(!Array.isArray(items))throw new TypeError('Expected components');
  if(wanted!==null&&!classes.includes(wanted))throw new TypeError('Unknown civil affordance');
  const used=new Set((Array.isArray(history)?history.slice(0,MAX_HISTORY):[]).map(e=>signature(e.kind,e.ids)));
  // Only existing observations influence estimates; never access item.physical during search.
  const seen=new Set();let short=[];
  for(const item of items.slice(0,64)){
    if(!item||!validId(item.id)||seen.has(item.id))continue;
    seen.add(item.id);
    let estimate=null;try{estimate=material(item.estimate)}catch{}
    short.push({id:item.id,estimate});
  }
  short.sort((a,b)=>(b.estimate!==null)-(a.estimate!==null)||compareIds(a.id,b.id));
  if(short.length>MAX_ITEMS&&wanted&&short.some(x=>x.estimate?.join!=null))short=shortlist(short,wanted);
  short.length=Math.min(MAX_ITEMS,short.length);
  const kinds=wanted?[wanted]:classes;let best=null,unaided=null;
  for(const pair of combinations(short))for(const kind of kinds){
    const ids=pair.map(o=>o.id).sort(compareIds);if(used.has(signature(kind,ids)))continue;
    const unknown=pair.filter(x=>x.estimate===null).length;
    let prediction=null,rank;
    if(!unknown){
      const e=score(kind,pair.map(x=>x.estimate));
      prediction=e.measurement;rank=e.qualified?e.gain+.25:e.gain-.3;
    }else rank=.1+clamp(Number(curiosity)||0)*unknown*.045;
    // All else equal, fewer components win; deterministic given same observations.
    rank-=.03*(pair.length-2);
    if(feedback){
      if(!unaided||rank>unaided.score+1e-9)unaided={kind,ids,score:rank};
      if(!unknown)rank+=feedback(ids);
    }
    if(!best||rank>best.score+1e-9)
      best={kind,ids,prediction,score:rank};
  }
  if(best&&unaided)best.unaided=unaided;
  return best;
}
function trial(proposal,items,tick){
  if(!proposal||!classes.includes(proposal.kind)||!validIds(proposal.ids)||!Number.isSafeInteger(tick)||tick<0)throw new TypeError('Invalid trial');
  const ids=proposal.ids.slice().sort(compareIds),result=score(proposal.kind,resolve(items,ids,'physical'));
  return {kind:proposal.kind,ids,tick,prediction:finite(proposal.prediction,0,1)?proposal.prediction:null,...result,stage:'trial'};
}
function use(device,items,context,tick){
  // Re-measure actual components at the time of use; do not trust saved qualification.
  const evaluated=trial(device,items,tick),{kind,measurement,baseline,capacity,gain}=evaluated;
  let load=finite(context?.load,0,1000)?context.load:0;
  const need=finite(context?.need,0,100)?context.need:0;
  const temperature=finite(context?.temperature,-100,100)?context.temperature:null;
  let targetIds=[];
  if(kind==='fastener'){
    // Targets must be separate physical objects in this very call. The saved
    // load estimate is not evidence: compute the load directly from their mass.
    if(validIds(context?.targetIds)&&!context.targetIds.some(id=>evaluated.ids.includes(id))){
      try{
        const targets=resolve(items,context.targetIds,'physical');
        const total=targets.reduce((s,p)=>s+p.mass,0);
        if(finite(total,0,1000)){targetIds=context.targetIds.slice().sort(compareIds);load=total}else load=0;
      }catch{load=0}
    }else load=0;
  }
  let actualContext=need>0&&load>0&&load<=capacity;
  if(kind==='insulate')actualContext=actualContext&&temperature!==null&&Math.abs(temperature-20)>=5;
  if(kind==='fastener')actualContext=actualContext&&targetIds.length>=2;
  const qualified=evaluated.qualified&&actualContext;
  // These are abstract gameplay relief units; the caller applies them only during
  // an actual resource haul/rest/support task and stores the evidence of application.
  const benefit=qualified?Math.min(need,8,Math.max(0,gain)*18):0;
  return {...evaluated,stage:'use',qualified,benefit,context:{load,need,temperature,...(kind==='fastener'?{targetIds}:{})}};
}
function sanitized(e,tick){
  if(!e||!classes.includes(e.kind)||!validIds(e.ids)||!['trial','use'].includes(e.stage)||!Number.isSafeInteger(e.tick)||e.tick<0||e.tick>tick||!finite(e.measurement,0,1)||!finite(e.baseline,0,1)||!finite(e.gain,-1,1)||Math.abs(e.measurement-e.baseline-e.gain)>1e-8||!finite(e.capacity,0,25)||typeof e.qualified!=='boolean')return null;
  if(e.qualified&&(e.gain<.055||e.measurement<.32))return null;
  const out={kind:e.kind,ids:e.ids.slice().sort(compareIds),tick:e.tick,prediction:finite(e.prediction,0,1)?e.prediction:null,measurement:e.measurement,baseline:e.baseline,gain:e.gain,capacity:e.capacity,qualified:e.qualified,stage:e.stage};
  if(e.stage==='use'){
    const c=e.context;if(!c||!finite(c.load,0,1000)||!finite(c.need,0,100)||!(c.temperature===null||finite(c.temperature,-100,100))||!finite(e.benefit,0,8))return null;
    const targets=e.kind==='fastener'&&validIds(c.targetIds)&&!c.targetIds.some(id=>out.ids.includes(id));
    if(e.kind==='fastener'&&!(targets||(!e.qualified&&Array.isArray(c.targetIds)&&c.targetIds.length===0)))return null;
    const possible=e.qualified&&c.load>0&&c.load<=e.capacity&&c.need>0&&(e.kind!=='insulate'||(c.temperature!==null&&Math.abs(c.temperature-20)>=5))&&(e.kind!=='fastener'||targets);
    const expected=possible?Math.min(c.need,8,Math.max(0,e.gain)*18):0;
    if(e.qualified!==possible||Math.abs(e.benefit-expected)>1e-8)return null;
    out.benefit=e.benefit;out.context={load:c.load,need:c.need,temperature:c.temperature,...(e.kind==='fastener'?{targetIds:targets?c.targetIds.slice().sort(compareIds):[]}: {})};
  }
  return out;
}
function restore(history=[],tick=Number.MAX_SAFE_INTEGER){
  if(!Array.isArray(history))return [];
  const seen=new Set(),out=[];
  for(const e of history.slice(0,MAX_HISTORY)){
    const value=sanitized(e,tick);if(!value)continue;
    const key=value.stage+'|'+value.tick+'|'+signature(value.kind,value.ids);
    if(!seen.has(key)){seen.add(key);out.push(value)}
  }
  return out;
}
function record(history,entry){
  const e=sanitized(entry,Number.MAX_SAFE_INTEGER);if(!e)throw new TypeError('Invalid evidence');
  return restore([e,...(Array.isArray(history)?history:[])]);
}
const api=Object.freeze({classes,labels,material,hints,propose,trial,use,record,restore,signature,MAX_ITEMS,MAX_HISTORY});
root.GenesisTechnology=api;
if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis==='object'?globalThis:this);
