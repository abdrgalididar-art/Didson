// Personal routines and observed outcomes. Only physical contact and the food
// ledger can record results. Previewing a choice never advances the world.
(function(root){
'use strict';
const limit=40,fields=['leaf','copy','look','clink','stir','bounce','roll','sit','spoon','toss'];
const actions=new Set([...fields,'eat','drink','plant','water','harvest','bake','simmer','pie','stew','stone','rope','probe','bend','weigh','vessel']);
const objectTypes=new Set([0,1,3,5,7,20,21,22,23,30,47,48,49]);
const recognized=i=>objectTypes.has(i)||i>=50&&!!root.GenesisAtlas?.at(i);
const point=o=>o&&Number.isFinite(o.x)&&o.x>=0&&o.x<=360&&Number.isFinite(o.y)&&o.y>=0&&o.y<=280;
const ref=id=>typeof id==='string'&&/^p[1-9][0-9]{0,11}$/.test(id);
const valid=id=>typeof id==='string'&&/^(?:A|B|C[1-9][0-9]{0,5})$/.test(id);
const count=n=>Number.isSafeInteger(n)&&n>0?Math.min(n,1000000):0;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const incoming=new WeakMap();
function meal(kind,i,recipe){
  return kind==='eat'&&((i===0&&recipe==='stew')||(i===21&&recipe==='pie'))?{recipe}:{};
}
const blank=()=>Object.fromEntries(fields.map(k=>[k,0]));
function restore(old,tick){
  const out={practice:{},recent:[],offers:[]};
  for(const [id,row] of Object.entries(old?.practice||{}).slice(0,12)){
    if(valid(id))out.practice[id]=Object.fromEntries(fields.map(k=>[k,count(row?.[k])]));
  }
  for(const e of (Array.isArray(old?.recent)?old.recent:[]).slice(0,limit)){
    if(!valid(e?.actor)||!Number.isSafeInteger(e.tick)||e.tick<0||e.tick>tick||!point(e)||!actions.has(e.kind)||!recognized(e.i))continue;
    out.recent.push({actor:e.actor,tick:e.tick,kind:e.kind,i:e.i,x:e.x,y:e.y,...meal(e.kind,e.i,e.recipe)});
  }
  for(const e of (Array.isArray(old?.offers)?old.offers:[]).slice(0,4)){
    if(ref(e?.ref)&&Number.isSafeInteger(e.tick)&&e.tick>=0&&e.tick<=tick&&tick-e.tick<=100&&!out.offers.some(x=>x.ref===e.ref))
      out.offers.push({ref:e.ref,tick:e.tick});
  }
  return out;
}
function offer(w,o){
  const v=w.life?.behavior;
  if(!v||!ref(o?.provenanceId)||!recognized(o.i)||o.foodPrepared)return;
  v.offers=[{ref:o.provenanceId,tick:w.tick},...v.offers.filter(q=>q.ref!==o.provenanceId&&w.tick-q.tick<=100)].slice(0,4);
}
function interested(w,a,id,busy){
  const v=w.life?.behavior;
  if(!v?.offers.length||Math.max(a.hunger,a.thirst,a.fatigue)>=48)return null;
  const radius=64+Math.min(24,Math.max(0,Number(a.traits?.curiosity||1)*16));
  for(const q of v.offers){
    if(w.tick-q.tick>100)continue;
    const o=w.objects.find(item=>item.provenanceId===q.ref);
    if(!o||distance(a,o)>radius||busy(o)||o.foodPrepared||(![0,5,7,47,48,49].includes(o.i)&&!(o.i>=50&&root.GenesisAtlas?.at(o.i)?.group==='explore')))continue;
    if(o.i===47&&a.fatigue<10||o.i===0&&a.hunger>=30)continue;
    // After the second arrival, ordinary food routes decide what to do with fruit.
    if(o.i===0&&(!w.life.origin||w.life.origin.joined!==null||w.objects.filter(x=>x.i===0&&!x.foodPrepared).length>1))continue;
    return o;
  }
  return null;
}
function predict(w,a,id,o){
  const p=w.life?.behavior?.practice[id]||{};
  const seen=id==='B'?w.life?.meeting?.learned:null;
  if(o.i>=50){
    const r=root.GenesisAtlas?.at(o.i);
    if(!r)return null;
    if(r.group!=='explore')return r.group==='food'?'eat':'drink';
    if(distance(a,o)>7)return 'probe';
    return r.capacity>0?'vessel':r.flexibility>=1.2?'bend':'weigh';
  }
  switch(o.i){
    case 0:return a.hunger<30&&!o.foodPrepared?'toss':'eat';
    case 1:case 23:return 'drink';
    case 3:return 'stone';
    case 5:return p.leaf||seen==='leaf'?'copy':'leaf';
    case 7:return p.bounce||seen==='bounce'||seen==='roll'?'roll':'bounce';
    case 20:case 21:case 22:return 'eat';
    case 30:return 'rope';
    case 47:return 'sit';
    case 48:return 'spoon';
    case 49:{
      if(!p.look&&seen!=='look'&&seen!=='stir')return 'look';
      if(seen==='stir')return 'stir';
      // Clumsiness is a one-off possibility on the first attempt. Looking
      // twice, an illustration or a cautious temperament can avert the slip.
      const caution=a.traits?.caution??1,risk=a.temperament?.risk??1;
      const chance=Math.min(.9,Math.max(.08,.58+(risk-caution)*.55-(p.copy ? .3 : 0)));
      const sample=Math.abs(Math.sin((risk+2*caution)*174.13))*100;
      return !p.stir&&!p.clink&&(sample%1)<chance?'clink':'stir';
    }
    default:return null;
  }
}
function intend(w,id,kind,o,i=o?.i){
  if(!w.life?.behavior||!valid(id)||!point(o)||!kind||!actions.has(kind)||!recognized(i))return;
  let flow=incoming.get(w);
  if(!flow||flow.tick!==w.tick){flow={tick:w.tick,byId:{}};incoming.set(w,flow)}
  flow.byId[id]={actor:id,tick:w.tick,kind,i,x:o.x,y:o.y,aim:true,...meal(kind,i,o.foodPrepared)};
}
function intent(w,id){
  const flow=incoming.get(w);
  return flow?.tick===w.tick?flow.byId[id]||null:null;
}
function result(w,id,kind,o,i=o?.i,recipe=o?.foodPrepared){
  const v=w.life?.behavior;
  if(!v||!valid(id)||!point(o)||!actions.has(kind)||!recognized(i))return;
  const event={actor:id,tick:w.tick,kind,i,x:o.x,y:o.y,...meal(kind,i,recipe)};
  v.recent.unshift(event);if(v.recent.length>limit)v.recent.length=limit;
  if(fields.includes(kind)){
    const p=v.practice[id]||(v.practice[id]=blank());
    p[kind]=Math.min(1000000,p[kind]+1);
  }
  if(o.provenanceId)v.offers=v.offers.filter(q=>q.ref!==o.provenanceId);
}
function contact(w,a,id,o,kind){
  if(!w.life?.behavior||!point(o)||distance(a,o)>7||!w.objects.includes(o))return;
  kind=kind||predict(w,a,id,o);
  if(kind==='roll'){
    // Only a free, loose ball moves. Never disassemble a tool to play with it.
    const locked=o.uid&&root.lifeReserved?.(w).has(o.uid);
    if(locked)return;
    const angle=Math.atan2(o.y-a.y,o.x-a.x);
    for(const turn of [0,.85,-.85,Math.PI]){
      const dest={x:o.x+28*Math.cos(angle+turn),y:o.y+28*Math.sin(angle+turn)};
      if(dest.x<18||dest.y<19||dest.x>342||dest.y>260||w.objects.some(x=>x!==o&&distance(dest,x)<17))continue;
      o.x=dest.x;o.y=dest.y;break;
    }
    if(distance(a,o)<9)kind='bounce';
  }
  result(w,id,kind,o);
}
// Work preferences complement the existing vocation profile. A lesson changes
// which job is chosen. It never grants a finished dish, a seed or career credit.
function expertise(w,id){
  const v=w.life?.behavior,f=w.life?.foodSystem;
  const personal=v?.practice[id],previous=f?.skills[id]||{};
  const score=k=>Number(root.GenesisVocations?.score(w,w.life.population,id,k))||0;
  const cook=score('cooking')+Math.min(1.2,count(previous.cook)*.35)+(personal?.stir&&personal?.copy&&f?.stats.harvest>0 ? .46 : 0);
  const garden=score('gardening')+Math.min(1.2,count(previous.plant)*.18+count(previous.harvest)*.24);
  return {cook,garden,prefer:cook>.32&&cook>garden+.13?'cook':garden>.32&&garden>cook+.13?'plant':null};
}
function foodEvent(w,id,kind,e){
  if(!w.life?.behavior)return;
  const a=id==='A'?w:id==='B'?w.peer:w.life.population?.members?.find(m=>m.id===id);
  if(!a&&kind!=='cook')return;
  const recipe=e.recipe==='pie';
  const end=kind==='cook'?w.objects.find(o=>o.foodUid===e.output):a;
  const what={eat:['eat',e.type??(recipe?21:0)],drink:['drink',e.type??1],plant:['plant',e.type??0],water:['water',1],harvest:['harvest',e.type??0],
    'cook-start':[recipe?'bake':'simmer',0],cook:[recipe?'pie':'stew',recipe?21:0]}[kind];
  if(what)result(w,id,what[0],end,what[1],e.recipe);
}
function foodRoute(w,id,j){
  if(!w.life?.behavior)return;
  const f=w.life.foodSystem,find=uid=>w.objects.find(o=>o.foodUid===uid);
  const tree=f.trees.find(t=>t.id===j.tree);
  if(j.kind==='source'&&j.cook)intend(w,id,find(j.cook.ids[1])?.i===21?'bake':'simmer',w.life.spring,1);
  if(j.kind==='harvest')intend(w,id,'harvest',tree,tree?.fruit??0);
  if(j.kind==='water')intend(w,id,'water',j.stage==='carry'?tree:j.source==='spring'?w.life.spring:find(j.water),1);
  if(j.kind==='plant'||j.kind==='cook'){
    const item=j.stage==='fetch'&&find(j.ids[j.index]);
    intend(w,id,j.kind==='plant'?'plant':j.recipe==='pie'?'bake':'simmer',item||j.target,item?.i??(j.kind==='plant'?find(j.ids[0])?.i:0)??0);
  }
}
const api={restore,offer,interested,predict,intend,intent,result,contact,expertise,foodEvent,foodRoute};
root.GenesisBehavior=api;
if(typeof module!=='undefined')module.exports=api;
})(globalThis);
