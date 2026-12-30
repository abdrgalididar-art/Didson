/* Genesis 12.0. Independent descendants' scientific notebooks, bounded and grounded in contact. */
(function(root){
'use strict';
const dims=['mass','hardness','temperature'],MAX_RECORDS=32,MAX_ARCHIVE=64,MAX_TYPES=1000,TIMEOUT=180;
const validId=id=>typeof id==='string'&&/^C[1-9][0-9]{0,5}$/.test(id);
const validUID=x=>Number.isSafeInteger(x)&&x>0;
const validType=x=>Number.isInteger(x)&&x>=0&&x<MAX_TYPES;
const num=(x,max=1000000)=>Number.isSafeInteger(x)&&x>=0?Math.min(max,x):0;
const finite=x=>Number.isFinite(x)&&Math.abs(x)<=100000;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const own=(obj,k)=>Object.prototype.hasOwnProperty.call(obj,k);
const defaultPhysics={
  available:w=>w.objects.filter(o=>validUID(o.uid)&&validType(o.i)&&(o.i<40||root.GenesisAtlas)&&lifeTool(o.i)),
  reserved:w=>lifeReserved(w),
  measure:o=>{const p=properties[o.i];return {mass:p.mass,hardness:p.hardness,temperature:p.temperature,material:p.material}},
  combine:items=>root.GenesisCraft.combine(...items.map(o=>craftMaterial(o.i)))
};
function sanitizeMeasurement(m){return m&&dims.every(k=>finite(m[k]))&&typeof m.material==='string'&&m.material.length<=30?{mass:m.mass,hardness:m.hardness,temperature:m.temperature,material:m.material}:null}
function validPair(x){return Array.isArray(x)&&x.length===2&&x.every(validUID)&&new Set(x).size===2}
function validTriple(x){return Array.isArray(x)&&x.length===3&&x.every(validUID)&&new Set(x).size===3}
function trialKey(mode,types,dimension){return mode+'|'+types.join(',')+'|'+(dimension||'')}
function validResult(e,tick){
  if(!e||!Number.isSafeInteger(e.tick)||e.tick<0||e.tick>tick||!validId(e.actor))return null;
  if(e.mode==='compare'&&validPair(e.ids)&&Array.isArray(e.types)&&e.types.length===2&&e.types.every(validType)&&dims.includes(e.dimension)&&[true,false].includes(e.prediction)&&[true,false].includes(e.actual)&&finite(e.values?.[0])&&finite(e.values?.[1])&&e.actual===(e.values[1]>e.values[0])){
    return {mode:e.mode,actor:e.actor,tick:e.tick,ids:e.ids.slice(),types:e.types.slice(),dimension:e.dimension,prediction:e.prediction,actual:e.actual,values:e.values.slice(0,2),correct:e.prediction===e.actual};
  }
  if(e.mode==='prototype'&&validTriple(e.ids)&&Array.isArray(e.types)&&e.types.length===3&&e.types.every(validType)&&finite(e.stability)&&e.stability>=0&&e.stability<=1&&finite(e.prediction)&&e.prediction>=0&&e.prediction<=1){
    return {mode:e.mode,actor:e.actor,tick:e.tick,ids:e.ids.slice(),types:e.types.slice(),prediction:e.prediction,stability:e.stability,correct:Math.abs(e.stability-e.prediction)<=.200000001};
  }
  return null;
}
function emptyBook(){return {next:0,observed:{},trials:[],completed:0,correct:0,incorrect:0,improved:0,bestStability:0}}
function restore(old,tick,members){
  const p={books:{},jobs:{},archive:[],completed:num(old?.completed),correct:num(old?.correct),incorrect:num(old?.incorrect),improved:num(old?.improved),cancelled:num(old?.cancelled)};
  const ids=new Set(members.map(c=>c.id).filter(validId));
  for(const id of ids){
    const src=old?.books?.[id],b=emptyBook();
    b.next=Math.min(tick+TIMEOUT,num(src?.next,Number.MAX_SAFE_INTEGER));b.completed=num(src?.completed);b.correct=num(src?.correct);b.incorrect=num(src?.incorrect);b.improved=num(src?.improved);
    for(const k of Object.keys(src?.observed||{}))if(validType(Number(k))&&String(Number(k))===k){const m=sanitizeMeasurement(src.observed[k]);if(m)b.observed[k]=m}
    b.trials=(Array.isArray(src?.trials)?src.trials.slice(0,MAX_RECORDS):[]).map(e=>validResult(e,tick)).filter(e=>e&&e.actor===id);
    b.bestStability=b.trials.reduce((max,e)=>e.mode==='prototype'?Math.max(max,e.stability):max,0);
    p.books[id]=b;
    const j=old?.jobs?.[id];
    if(!j||!Number.isSafeInteger(j.started)||j.started<0||j.started>tick||tick-j.started>TIMEOUT||!Array.isArray(j.types)||!j.types.every(validType))continue;
    if(j.mode==='compare'&&validPair(j.ids)&&j.types.length===2&&dims.includes(j.dimension)&&typeof j.prediction==='boolean'&&(j.stage===0||j.stage===1)){
      const first=j.stage===1?sanitizeMeasurement(j.first):null;
      if(j.stage===1&&!first)continue;
      p.jobs[id]={mode:'compare',started:j.started,ids:j.ids.slice(),types:j.types.slice(),dimension:j.dimension,prediction:j.prediction,stage:j.stage,first};
    }else if(j.mode==='prototype'&&validTriple(j.ids)&&j.types.length===3&&Number.isFinite(j.prediction)&&j.prediction>=0&&j.prediction<=1){
      p.jobs[id]={mode:'prototype',started:j.started,ids:j.ids.slice(),types:j.types.slice(),prediction:j.prediction};
    }
  }
  p.archive=(Array.isArray(old?.archive)?old.archive.slice(0,MAX_ARCHIVE):[]).map(e=>validResult(e,tick)).filter(Boolean);
  return p;
}
function create(physics=defaultPhysics){
  function book(p,id){return p.books[id]||(p.books[id]=emptyBook())}
  function complete(p,id,e){
    const b=book(p,id);
    const validated=validResult(e,e.tick);if(!validated)return false;
    if(e.mode==='prototype'&&e.stability>b.bestStability+.001){
      if(b.trials.some(x=>x.mode==='prototype')){b.improved=Math.min(1000000,b.improved+1);p.improved=Math.min(1000000,p.improved+1);}
      b.bestStability=e.stability;
    }
    b.trials.unshift(validated);if(b.trials.length>MAX_RECORDS)b.trials.length=MAX_RECORDS;
    p.archive.unshift(validated);if(p.archive.length>MAX_ARCHIVE)p.archive.length=MAX_ARCHIVE;
    for(const x of [b,p]){x.completed=Math.min(1000000,x.completed+1);const key=validated.correct?'correct':'incorrect';x[key]=Math.min(1000000,x[key]+1)}
    return true;
  }
  function cancel(p,id,tick){
    if(p.jobs[id]){delete p.jobs[id];p.cancelled=Math.min(1000000,p.cancelled+1)}
    book(p,id).next=tick+60;
  }
  function candidates(w,p,c){
    // Read available geometry/types, never physical properties for hypothesis selection.
    const reserved=physics.reserved(w);
    const used=new Set(Object.entries(p.jobs).filter(([id])=>id!==c.id).flatMap(([,j])=>j.ids));
    return physics.available(w).filter(o=>!reserved.has(o.uid)&&!used.has(o.uid)&&Number.isFinite(o.x)&&Number.isFinite(o.y)).sort((a,b)=>dist(c,a)-dist(c,b)||a.uid-b.uid).slice(0,10);
  }
  function propose(w,p,c,b,items){
    // Compare previously seen types or form a tentative unknown hypothesis. Rotate
    // dimensions and ties by personal life history, then use actual contact to confirm.
    const curiosity=Math.max(.5,Math.min(1.5,Number(c.traits?.curiosity)||1));
    const caution=Math.max(.5,Math.min(1.5,Number(c.traits?.caution)||1));
    const serial=Number(c.id.slice(1)),known=new Set(b.trials.map(e=>trialKey(e.mode,e.types,e.dimension)));
    let best=null;
    const preferPrototype=b.completed>=2&&b.completed%3===2;
    if(preferPrototype){
      for(const a of items)for(const d of items)for(const f of items){
        const triple=[a,d,f];if(new Set(triple.map(o=>o.uid)).size!==3||dist(a,d)>11||dist(a,f)>11)continue;
        const types=triple.map(o=>o.i),key=trialKey('prototype',types);
        if(known.has(key))continue;
        // Estimate only from previously contacted material. Neutral .5 otherwise.
        const observations=types.map(i=>b.observed[i]);
        let prediction=.5;
        if(observations.every(Boolean)){
          const [h,s,bind]=observations;
          // A generic estimate of supportive materials, not an oracle for craft physics.
          prediction=Math.max(0,Math.min(1,(s.hardness+bind.hardness)/(h.mass+12)));
        }
        const score=prediction*12-dist(c,a)*.10+curiosity*observations.filter(x=>!x).length;
        if(!best||score>best.score)best={mode:'prototype',started:w.tick,ids:triple.map(o=>o.uid),types,prediction,score};
      }
    }
    if(best){delete best.score;return best}
    for(const a of items)for(const d of items){
      if(a.uid===d.uid||a.i===d.i)continue;
      for(let n=0;n<dims.length;n++){
        const dimension=dims[(n+b.completed+serial)%dims.length],types=[a.i,d.i],key=trialKey('compare',types,dimension);
        if(known.has(key))continue;
        const aa=b.observed[a.i],bb=b.observed[d.i],prediction=aa&&bb?bb[dimension]>aa[dimension]:!!((b.completed+serial+n)%2);
        const score=curiosity*(!aa+!bb)*8-dist(c,a)*.12*caution-dist(a,d)*.08*caution-n*.1;
        if(!best||score>best.score)best={mode:'compare',started:w.tick,ids:[a.uid,d.uid],types,dimension,prediction,stage:0,first:null,score};
      }
    }
    if(best)delete best.score;return best;
  }
  function action(w,p,c,walk){
    const m=p.invention;if(!m||!validId(c.id)||w.tick-c.born<360)return false;
    const max=Math.max(c.hunger,c.thirst,c.fatigue);
    // Never delay a carried resource or basic needs, including a suspended trial.
    if(max>=43||p.community?.jobs?.[c.id])return false;
    const b=book(m,c.id);let j=m.jobs[c.id];
    if(j&&w.tick-j.started>TIMEOUT){cancel(m,c.id,w.tick);return false}
    if(!j){
      if(max>=30||w.tick<b.next||(root.GenesisLifePlans?.metric(p,c.id)!=='study'&&(w.tick+Number(c.id.slice(1)))%19!==0))return false;
      j=propose(w,m,c,b,candidates(w,m,c));if(!j){b.next=w.tick+60;return false}
      m.jobs[c.id]=j;
    }
    // Do not physically reserve, move, or consume any objects: if founders start
    // using one during travel, the descendant yields rather than stealing cargo.
    const reserved=physics.reserved(w),all=physics.available(w);
    const items=j.ids.map((id,i)=>all.find(o=>o.uid===id&&o.i===j.types[i]));
    if(items.some(o=>!o||reserved.has(o.uid))){cancel(m,c.id,w.tick);return false}
    c.goal='explore';
    if(j.mode==='compare'){
      const o=items[j.stage];
      if(!walk(c,o)||dist(c,o)>8)return true;
      const measurement=sanitizeMeasurement(physics.measure(o));if(!measurement){cancel(m,c.id,w.tick);return false}
      b.observed[o.i]=measurement;
      if(j.stage===0){j.first=measurement;j.stage=1;return true}
      const values=[j.first[j.dimension],measurement[j.dimension]],e={...j,actor:c.id,tick:w.tick,actual:values[1]>values[0],values};
      if(!complete(m,c.id,e)){cancel(m,c.id,w.tick);return false}
    }else{
      const base=items[0];if(items.some(o=>dist(base,o)>11)){cancel(m,c.id,w.tick);return false}
      if(!walk(c,base)||dist(c,base)>8)return true;
      // The components must all be within reach when physically compared.
      if(items.some(o=>dist(c,o)>19)){cancel(m,c.id,w.tick);return false}
      let measured;
      try{measured=physics.combine(items)}catch{cancel(m,c.id,w.tick);return false}
      const e={...j,actor:c.id,tick:w.tick,stability:measured?.stability};
      if(!complete(m,c.id,e)){cancel(m,c.id,w.tick);return false}
      for(const o of items){const sample=sanitizeMeasurement(physics.measure(o));if(sample)b.observed[o.i]=sample}
    }
    c.observations=Math.min(1000000,num(c.observations)+1);c.fatigue=Math.min(100,c.fatigue+2);
    delete m.jobs[c.id];b.next=w.tick+90;return true;
  }
  function after(w,p){
    const m=p.invention;if(!m)return;
    const alive=new Set(p.members.map(c=>c.id));
    // Another resident may consume a sample for construction after this
    // researcher moved, or while their own needs suspend the experiment.
    for(const [id,j] of Object.entries(m.jobs)){
      const missing=j.ids.some((uid,k)=>!w.objects.some(o=>o.uid===uid&&o.i===j.types[k]));
      if(missing||!alive.has(id)||w.tick-j.started>TIMEOUT)cancel(m,id,w.tick);
    }
    for(const id of Object.keys(m.books))if(!alive.has(id))delete m.books[id];
  }
  return {restore,action,after};
}
const api={...create(),create};
root.GenesisInvention=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
