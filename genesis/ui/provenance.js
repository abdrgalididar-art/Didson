/* Genesis 16.0: physical provenance. Metadata and evidence only; never moves,
   creates or consumes an object. Call hooks only at actual engine events. */
(function(root){
'use strict';
const MAX_ITEMS=128, MAX_PRODUCTS=64, MAX_LOG=96, MAX_EVENTS=8;
const ID=/^p[1-9][0-9]{0,14}$/, ACTOR=/^(?:[AB]|C[1-9][0-9]{0,5})$/;
const sourceLabels={spring:'родник',grove:'роща',habitat:'среда',deposit:'месторождение',tree:'плодовое дерево'};
const modeLabels={regenerative:'возобновляемый запас',finite:'конечный запас',sample:'найденный природный образец'};
const destinations={camp:'лагерь',workshop:'мастерская',tool:'инструмент',experiment:'опыт',resident:'житель',outpost:'аванпост',store:'склад'};
const reasonLabels={food:'съеден',water:'выпит',building:'израсходован при строительстве',material:'израсходован как материал',removed:'удалён'};
const buildingLabels={store:'общественный склад',water:'водосборник',grove:'уход за рощей'};
const recipes={store:[25,30],water:[3,25],grove:[25,30]};
const cookLabels={pie:'пирог',stew:'приготовленное яблоко',bread:'хлеб из муки и воды'}, cookTypes={pie:[0,1,21],stew:[0,1],bread:[41,46]};
const technologyLabels={support:'Опора',cushion:'Мягкая подкладка',insulate:'Тепловой экран',carrier:'Переноска',fastener:'Крепление'};
const has=(o,k)=>!!o&&Object.prototype.hasOwnProperty.call(o,k);
const isId=x=>typeof x==='string'&&ID.test(x);
const actor=x=>typeof x==='string'&&ACTOR.test(x)?x:null;
const integer=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
const time=(x,t)=>integer(x,0,t);
const uid=x=>integer(x,1,Number.MAX_SAFE_INTEGER)?x:null;
const foodUid=x=>uid(x)!==null?x:typeof x==='string'&&/^f[1-9][0-9]{0,14}$/.test(x)?x:null;
const type=x=>integer(x,0,999)?x:null;
const point=o=>o&&Number.isFinite(o.x)&&Number.isFinite(o.y)?{x:Math.round(o.x*10)/10,y:Math.round(o.y*10)/10}:null;
const dist=(a,b)=>a&&b&&[a.x,a.y,b.x,b.y].every(Number.isFinite)?Math.hypot(a.x-b.x,a.y-b.y):Infinity;
function origin(v,tick){
  if(v?.kind==='gift'&&time(v.tick,tick))return {kind:'gift',tick:v.tick};
  if(v?.kind==='natural'&&has(sourceLabels,v.source)&&has(modeLabels,v.mode)&&actor(v.actor)&&time(v.tick,tick)){
    const o={kind:'natural',tick:v.tick,source:v.source,mode:v.mode,actor:v.actor};
    if(integer(v.before,1,1000000)&&v.after===v.before-1){o.before=v.before;o.after=v.after}
    else if(v.mode!=='sample')return {kind:'unknown'}; // no resource-accounting proof
    if(v.source==='tree'&&integer(v.treeId,1,1000000000)&&integer(v.harvest,1,1000000)&&foodUid(v.seedUid)!==null){o.treeId=v.treeId;o.harvest=v.harvest;o.seedUid=v.seedUid;if(isId(v.seedId))o.seedId=v.seedId;}
    return o;
  }
  if(v?.kind==='manufactured'&&has(cookLabels,v.recipe)&&time(v.tick,tick)&&actor(v.actor)&&Array.isArray(v.inputs)&&v.inputs.length>=2&&v.inputs.length<=4&&v.inputs.every(isId)&&new Set(v.inputs).size===v.inputs.length)return {kind:'manufactured',tick:v.tick,actor:v.actor,recipe:v.recipe,inputs:v.inputs.slice()};
  return {kind:'unknown'};
}
function event(e,tick){
  if(!e||!time(e.tick,tick))return null;
  if(e.kind==='transfer'&&actor(e.actor)&&has(destinations,e.to))return {kind:'transfer',tick:e.tick,actor:e.actor,to:e.to,...(point(e)?point(e):{})};
  if(e.kind==='consume'&&has(reasonLabels,e.reason))return {kind:'consume',tick:e.tick,actor:actor(e.actor),reason:e.reason};
  if(e.kind==='assemble'&&actor(e.actor))return {kind:'assemble',tick:e.tick,actor:e.actor};
  if(e.kind==='transform'&&actor(e.actor)&&type(e.from)!==null&&type(e.to)!==null&&e.from!==e.to&&typeof e.recipe==='string'&&e.recipe.length<=30)return {kind:'transform',tick:e.tick,actor:e.actor,from:e.from,to:e.to,recipe:e.recipe};
  return null;
}
function normalizedItem(key,r,tick){
  if(!isId(key)||!r||type(r.type)===null||!time(r.observed,tick))return null;
  const o=origin(r.origin,tick);
  const events=(Array.isArray(r.events)?r.events:[]).slice(0,MAX_EVENTS).map(e=>event(e,tick)).filter(Boolean)
    .filter(e=>e.tick>=r.observed).sort((a,b)=>b.tick-a.tick);
  const consumed=events.find(e=>e.kind==='consume');
  return {id:key,uid:uid(r.uid),foodUid:foodUid(r.foodUid),type:r.type,observed:r.observed,last:time(r.last,tick)?Math.max(r.observed,r.last):r.observed,
    state:r.state==='consumed'&&consumed?'consumed':r.state==='absent'?'absent':'present',
    origin:o.kind!=='unknown'&&o.tick<r.observed?{kind:'unknown'}:o,events,...(typeof r.product==='string'&&r.product.length<=100?{product:r.product}:{})};
}
function productKey(x){
  if(/^W[1-9][0-9]{0,5}$/.test(x?.id)&&integer(x.tick,0,Number.MAX_SAFE_INTEGER))return 'fixture:'+x.id+':'+x.tick;
  if(/^O[1-9][0-9]{0,5}$/.test(x?.id)&&integer(x.built,0,Number.MAX_SAFE_INTEGER))return 'outpost:'+x.id+':'+x.built;
  if(Array.isArray(x?.ids)&&x.ids.length>=2&&x.ids.length<=3&&new Set(x.ids).size===x.ids.length&&x.ids.every(n=>uid(n)!==null)&&actor(x.creator)&&integer(x.tick,0,Number.MAX_SAFE_INTEGER)){
    if(has(technologyLabels,x.kind))return 'tech:'+x.kind+':'+x.creator+':'+x.tick+':'+x.ids.join(',');
    if(x.ids.length===3)return 'tool:'+x.creator+':'+x.tick+':'+x.ids.join(',');
  }
  if(has(buildingLabels,x?.kind)&&integer(x.tick,0,Number.MAX_SAFE_INTEGER))return 'building:'+x.kind+':'+x.tick;
  return null;
}
function part(r,tick){return {id:r.id,uid:r.uid,foodUid:r.foodUid,type:r.type,origin:origin(r.origin,tick)}}
function normalizedProduct(key,r,tick){
  if(typeof key!=='string'||key.length>100||!r||!time(r.tick,tick)||!Array.isArray(r.parts))return null;
  if(r.kind==='food'&&has(cookLabels,r.recipe)&&actor(r.creator)&&isId(r.output)&&key==='food:'+r.output&&r.parts.length>=2&&r.parts.length<=4){
    const parts=r.parts.map(x=>x&&isId(x.id)&&type(x.type)!==null?{id:x.id,uid:uid(x.uid),foodUid:foodUid(x.foodUid),type:x.type,origin:origin(x.origin,tick)}:null);
    if(parts.every(Boolean)&&new Set(parts.map(x=>x.id)).size===parts.length&&parts.map(x=>x.type).sort((a,b)=>a-b).join(',')===cookTypes[r.recipe].join(','))return {kind:'food',tick:r.tick,creator:r.creator,recipe:r.recipe,output:r.output,parts};
    return null;
  }
  const parts=r.parts.slice(0,3).map(x=>x&&isId(x.id)&&type(x.type)!==null&&uid(x.uid)!==null?{id:x.id,uid:x.uid,type:x.type,origin:origin(x.origin,tick)}:null);
  if(parts.some(p=>!p)||new Set(parts.map(x=>x.id)).size!==parts.length||new Set(parts.map(x=>x.uid)).size!==parts.length)return null;
  if(r.kind==='composite'&&parts.length===3&&actor(r.creator)&&key===productKey({ids:parts.map(x=>x.uid),creator:r.creator,tick:r.tick}))return {kind:'composite',tick:r.tick,creator:r.creator,parts};
  if(r.kind==='technology'&&parts.length>=2&&parts.length<=3&&has(technologyLabels,r.toolKind)&&actor(r.creator)&&key===productKey({kind:r.toolKind,ids:parts.map(x=>x.uid),creator:r.creator,tick:r.tick}))return {kind:'technology',toolKind:r.toolKind,tick:r.tick,creator:r.creator,parts};
  if(r.kind==='fixture'&&parts.length===2&&/^W[1-9][0-9]{0,5}$/.test(r.site)&&actor(r.creator)&&key==='fixture:'+r.site+':'+r.tick&&parts[0].type===44&&parts[1].type===45)return {kind:'fixture',tick:r.tick,creator:r.creator,site:r.site,parts};
  if(r.kind==='outpost'&&parts.length===2&&/^O[1-9][0-9]{0,5}$/.test(r.site)&&actor(r.creator)&&key==='outpost:'+r.site+':'+r.tick&&[3,33,43,45].includes(parts[0].type)&&[8,25,34,42,44].includes(parts[1].type))return {kind:'outpost',tick:r.tick,creator:r.creator,site:r.site,parts};
  if(r.kind==='building'&&parts.length===2&&has(recipes,r.site)&&recipes[r.site].every((n,i)=>n===parts[i].type)&&key===productKey({kind:r.site,tick:r.tick}))return {kind:'building',tick:r.tick,creator:actor(r.creator),site:r.site,parts};
  return null;
}
function empty(){return {version:1,serial:0,items:{},products:{},harvested:{},log:[]}}
function ledger(w){return w?.life?.provenance||null}
function newId(v){
  do{
    v.serial=v.serial<999999999999999?v.serial+1:1;
  }while(has(v.items,'p'+v.serial));
  return 'p'+v.serial;
}
function identity(r,o){return r&&r.type===type(o.i)&&(r.uid===null||r.uid===uid(o.uid))&&(r.foodUid===null||r.foodUid===undefined||r.foodUid===foodUid(o.foodUid))}
function match(r,o){return identity(r,o)&&r.state==='present'}
function bind(r,o){if(r.uid===null)r.uid=uid(o.uid);if(r.foodUid===null||r.foodUid===undefined)r.foodUid=foodUid(o.foodUid);o.provenanceId=r.id;return r}
function fresh(v,o,tick){
  const id=newId(v),r={id,uid:uid(o.uid),foodUid:foodUid(o.foodUid),type:o.i,observed:tick,last:tick,state:'present',origin:{kind:'unknown'},events:[]};
  o.provenanceId=id;v.items[id]=r;return r;
}
function active(v,objects,tick,allowUidFallback=false){
  const used=new Set();
  const byUid=new Map();
  if(allowUidFallback){
    for(const r of Object.values(v.items))if(r.state==='present'&&r.uid!==null)byUid.set(r.uid,byUid.has(r.uid)?null:r);
  }
  for(const o of objects||[]){
    if(!o||type(o.i)===null)continue;
    let r=isId(o.provenanceId)?v.items[o.provenanceId]:null;
    if(!match(r,o)||used.has(r.id)){
      const candidate=allowUidFallback&&!isId(o.provenanceId)&&uid(o.uid)!==null?byUid.get(o.uid):null;
      r=match(candidate,o)&&!used.has(candidate.id)?candidate:null;
    }
    if(!r)r=fresh(v,o,tick);
    else bind(r,o);
    used.add(r.id);
  }
  // Disappearance is not evidence that the object was eaten, built or destroyed.
  for(const r of Object.values(v.items))if(r.state==='present'&&!used.has(r.id)){r.state='absent';r.last=tick}
  prune(v);
}
function prune(v){
  const ids=Object.keys(v.items);
  if(ids.length>MAX_ITEMS){
    const expired=ids.filter(id=>v.items[id].state!=='present').sort((a,b)=>v.items[a].last-v.items[b].last||Number(a.slice(1))-Number(b.slice(1)));
    for(let i=0;i<expired.length&&Object.keys(v.items).length>MAX_ITEMS;i++)delete v.items[expired[i]];
  }
  const keys=Object.keys(v.products);
  if(keys.length>MAX_PRODUCTS){
    keys.sort((a,b)=>v.products[a].tick-v.products[b].tick||a.localeCompare(b));
    for(let i=0;i<keys.length-MAX_PRODUCTS;i++)delete v.products[keys[i]];
  }
}
function restore(old,tick,objects){
  const v=empty();
  if(old?.version===1){
    v.serial=integer(old.serial,0,999999999999999)?old.serial:0;
    for(const [k,r] of Object.entries(old.items||{}).slice(0,MAX_ITEMS*2)){
      const n=normalizedItem(k,r,tick);if(n){v.items[k]=n;v.serial=Math.max(v.serial,Number(k.slice(1)))}
    }
    for(const [k,r] of Object.entries(old.products||{}).slice(0,MAX_PRODUCTS*2)){
      const n=normalizedProduct(k,r,tick);if(n)v.products[k]=n;
    }
    for(const [k,n] of Object.entries(old.harvested||{}).slice(0,4))if(/^[1-9][0-9]{0,9}$/.test(k)&&integer(+k,1,1000000000)&&integer(n,1,1000000))v.harvested[k]=n;
    for(const e of (Array.isArray(old.log)?old.log:[]).slice(0,MAX_LOG)){
      if(!e||!time(e.tick,tick)||!isId(e.id)||!['gift','natural','manufactured','transfer','consume','assemble','transform'].includes(e.kind))continue;
      v.log.push({kind:e.kind,id:e.id,tick:e.tick});
    }
  }
  for(const r of Object.values(v.items))if(r.origin.kind==='manufactured'){
    const product=v.products['food:'+r.id];
    if(!product||product.recipe!==r.origin.recipe||product.tick!==r.origin.tick||product.creator!==r.origin.actor||product.parts.map(p=>p.id).join(',')!==r.origin.inputs.join(','))r.origin={kind:'unknown'};
  }
  active(v,objects,tick,true);return v;
}
function sync(w){
  const v=ledger(w);if(v&&Array.isArray(w.objects))active(v,w.objects,w.tick);
}
function present(w,o){
  const v=ledger(w);
  if(!v||!o||!w.objects?.includes(o)||type(o.i)===null)return null;
  let r=v.items[o.provenanceId];
  if(identity(r,o)&&r.state!=='present')return null;
  if(!match(r,o)){r=fresh(v,o,w.tick);prune(v)}else bind(r,o);
  return r;
}
function record(v,r,e){
  if(r.events.some(x=>x.kind===e.kind&&x.tick===e.tick&&x.reason===e.reason&&x.to===e.to&&x.actor===e.actor))return false;
  r.events.unshift(e);r.events.length=Math.min(MAX_EVENTS,r.events.length);r.last=e.tick;
  v.log.unshift({kind:e.kind,id:r.id,tick:e.tick});v.log.length=Math.min(MAX_LOG,v.log.length);return true;
}
function setOrigin(v,r,o,tick){
  if(!r||r.origin.kind!=='unknown'||r.observed!==tick)return false;
  r.origin=o;r.last=tick;v.log.unshift({kind:o.kind,id:r.id,tick});v.log.length=Math.min(MAX_LOG,v.log.length);return true;
}
function gift(w,o){
  const v=ledger(w);if(!v)return false;
  return setOrigin(v,present(w,o),{kind:'gift',tick:w.tick},w.tick);
}
function who(w,id){return id==='A'?w:id==='B'?w.peer:w.life?.population?.members?.find(c=>c.id===id)}
function natural(w,o,id,source,mode='sample',evidence=null){
  const v=ledger(w);if(!v||!o||!actor(id)||!has(sourceLabels,source)||!has(modeLabels,mode))return false;
  const location=w.life?.[source];
  if(location&&dist(who(w,id),location)>16)return false;
  const oOrigin={kind:'natural',tick:w.tick,source,mode,actor:id};
  if(mode!=='sample'){
    const before=evidence?.before,after=evidence?.after;
    if(!integer(before,1,1000000)||after!==before-1)return false;
    if(mode==='regenerative'&&has(w.life?.production?.stock,o.i)&&w.life.production.stock[o.i]!==after)return false;
    oOrigin.before=before;oOrigin.after=after;
  }
  return setOrigin(v,present(w,o),oOrigin,w.tick);
}
function transfer(w,o,id,to){
  const v=ledger(w);if(!v||!actor(id)||!has(destinations,to))return false;
  if(dist(who(w,id),o)>16)return false;
  if((to==='camp'||to==='workshop')&&dist(w.life.camp,o)>16)return false;
  if(to==='outpost'&&!w.life.population?.territories?.outposts.some(b=>dist(b,o)<=16))return false;
  if(to==='store'&&!w.life.population?.civic?.buildings.some(b=>b.kind==='store'&&dist(b,o)<=16))return false;
  const r=present(w,o);if(!r)return false;
  return record(v,r,{kind:'transfer',tick:w.tick,actor:id,to,...point(o)});
}
function consume(w,o,id,reason){
  const v=ledger(w);if(!v||!has(reasonLabels,reason))return false;
  const r=present(w,o);if(!r)return false;
  r.state='consumed';record(v,r,{kind:'consume',tick:w.tick,actor:actor(id),reason});prune(v);return true;
}
function assemble(w,tool){
  const v=ledger(w),key=productKey(tool),tech=has(technologyLabels,tool?.kind);
  const tools=tech?w.life?.technology?.tools:w.craftTools;
  if(!v||!key||!(key.startsWith('tool:')||key.startsWith('tech:'))||tool.tick!==w.tick||!tools?.includes(tool)||has(v.products,key))return false;
  const items=tool.ids.map(n=>w.objects.find(o=>o.uid===n));
  if(items.some(x=>!x)||new Set(items).size!==tool.ids.length)return false;
  const all=[...(w.craftTools||[]),...(w.life?.technology?.tools||[])];if(all.some(t=>t!==tool&&t.ids?.some(n=>tool.ids.includes(n))))return false;
  const parts=items.map(o=>present(w,o));
  if(parts.some(x=>!x))return false;
  v.products[key]={kind:tech?'technology':'composite',...(tech?{toolKind:tool.kind}:{}),tick:w.tick,creator:tool.creator,parts:parts.map(r=>part(r,w.tick))};
  for(const r of parts)record(v,r,{kind:'assemble',tick:w.tick,actor:tool.creator});
  prune(v);return true;
}
function build(w,building,objects,id=null){
  const v=ledger(w),key=productKey(building),recipe=recipes[building?.kind];
  if(!v||!key||!key.startsWith('building:')||building.tick!==w.tick||!w.life?.population?.civic?.buildings?.includes(building)||has(v.products,key)||
    !Array.isArray(objects)||objects.length!==2||new Set(objects).size!==2||!recipe?.every((n,i)=>objects[i]?.i===n)||objects.some(o=>w.objects?.includes(o)))return false;
  const rows=objects.map(o=>v.items[o.provenanceId]);
  if(rows.some((r,i)=>!r||r.product||r.uid!==uid(objects[i].uid)||r.type!==type(objects[i].i)||
    (r.state!=='present'&&!(r.state==='consumed'&&r.events.some(e=>e.kind==='consume'&&e.reason==='building'&&e.tick===w.tick)))))return false;
  v.products[key]={kind:'building',tick:w.tick,creator:actor(id),site:building.kind,parts:rows.map(r=>part(r,w.tick))};
  for(const r of rows){r.product=key;if(r.state==='present'){r.state='consumed';record(v,r,{kind:'consume',tick:w.tick,actor:actor(id),reason:'building'})}}
  prune(v);return true;
}
function produce(w,output,ingredientRefs,id,recipe){
  const v=ledger(w);
  if(!v||!actor(id)||!has(cookLabels,recipe)||!output||output.foodPrepared!==recipe||output.i!==(recipe==='pie'?21:0)||
     !w.objects?.includes(output)||!Array.isArray(ingredientRefs)||ingredientRefs.length<2||ingredientRefs.length>4)return false;
  const rows=ingredientRefs.map(ref=>{
    const rid=typeof ref==='object'&&ref?ref.provenanceId:ref;
    if(isId(rid))return v.items[rid];
    const f=foodUid(typeof ref==='object'&&ref?ref.foodUid:ref);
    if(f===null)return null;
    const matches=Object.values(v.items).filter(r=>r.foodUid===f&&r.state==='consumed');
    return matches.length===1?matches[0]:null;
  });
  // A legacy cooking job with no ledger cannot establish product lineage retroactively.
  if(rows.some(r=>!r||r.product||r.state!=='consumed'||!r.events.some(e=>e.kind==='consume'&&e.reason==='material'))||
    new Set(rows.map(r=>r.id)).size!==rows.length||rows.map(r=>r.type).sort((a,b)=>a-b).join(',')!==cookTypes[recipe].join(','))return false;
  const r=present(w,output);
  if(!r||r.origin.kind!=='unknown'||r.observed!==w.tick||has(v.products,'food:'+r.id))return false;
  const o={kind:'manufactured',tick:w.tick,actor:id,recipe,inputs:rows.map(x=>x.id)};
  if(!setOrigin(v,r,o,w.tick))return false;
  v.products['food:'+r.id]={kind:'food',tick:w.tick,creator:id,recipe,output:r.id,parts:rows.map(x=>part(x,w.tick))};
  for(const x of rows)x.product='food:'+r.id;
  prune(v);return true;
}
function harvest(w,o,id,tree){
  const v=ledger(w),f=w.life?.foodSystem;
  if(!v||!actor(id)||!tree||!f?.trees?.includes(tree)||o?.i!==(tree.fruit??0)||(o.i!==0&&!root.GenesisAtlas?.isCrop(o.i))||o.foodPrepared||!w.objects.includes(o)||dist(o,tree)>1||dist(who(w,id),tree)>12||
    !integer(tree.id,1,1000000000)||!integer(tree.harvests,1,1000000)||!tree.mature||tree.ripe||tree.watered!==null||foodUid(tree.seed)===null||
    (v.harvested[tree.id]||0)>=tree.harvests)return false;
  const seed=Object.values(v.items).find(r=>r.foodUid===tree.seed&&r.type===o.i&&r.state==='consumed'&&r.events.some(e=>e.kind==='consume'&&e.reason==='material'));
  const oOrigin={kind:'natural',tick:w.tick,source:'tree',mode:'regenerative',actor:id,before:1,after:0,treeId:tree.id,harvest:tree.harvests,seedUid:tree.seed,...(seed?{seedId:seed.id}:{})};
  if(!setOrigin(v,present(w,o),oOrigin,w.tick))return false;
  v.harvested[tree.id]=tree.harvests;
  for(const k of Object.keys(v.harvested))if(!f.trees.some(t=>String(t.id)===k))delete v.harvested[k];
  return true;
}
function outpost(w,b,objects,id){const v=ledger(w),key=productKey(b);if(!v||!key?.startsWith('outpost:')||b.built!==w.tick||!w.life.population?.territories?.outposts.includes(b)||!actor(id)||!Array.isArray(objects)||objects.length!==2||objects.some(o=>w.objects.includes(o))||has(v.products,key))return false;const rows=objects.map(o=>v.items[o.provenanceId]);if(rows.some((r,i)=>!r||r.uid!==objects[i].uid||r.state!=='consumed'||!r.events.some(e=>e.tick===w.tick&&e.kind==='consume'&&e.reason==='building')))return false;v.products[key]={kind:'outpost',tick:w.tick,creator:id,site:b.id,parts:rows.map(r=>part(r,w.tick))};prune(v);return true;}
function chainBread(w,output,e){
 const v=ledger(w);if(!v||!e||e.event!=='bread'||!w.life.chains?.events.includes(e)||e.tick!==w.tick||!actor(e.actor)||output.i!==21||output.uid!==e.flourUid||output.foodUid!==e.foodUid||!w.objects.includes(output)||w.objects.some(o=>o.uid===e.waterUid))return false;
 const f=v.items[e.inputRefs?.[0]?.provenanceId],water=v.items[e.inputRefs?.[1]?.provenanceId];if(!f||!water||f===water||f.state!=='present'||water.state!=='present'||f.uid!==e.flourUid||water.uid!==e.waterUid||f.type!==41||water.type!==46||water.product)return false;
 const parts=[part(f,w.tick),part(water,w.tick)],key='food:'+f.id;
 if(has(v.products,key))return false;
 water.state='consumed';water.product=key;record(v,water,{kind:'consume',tick:w.tick,actor:e.actor,reason:'material'});
 f.type=21;f.uid=null;f.foodUid=e.foodUid;f.origin={kind:'manufactured',tick:w.tick,actor:e.actor,recipe:'bread',inputs:[f.id,water.id]};record(v,f,{kind:'transform',tick:w.tick,actor:e.actor,from:41,to:21,recipe:'bread'});v.products[key]={kind:'food',tick:w.tick,creator:e.actor,recipe:'bread',output:f.id,parts};prune(v);return true;
}
function fixture(w,b){const v=ledger(w),key=productKey(b);if(!v||!key?.startsWith('fixture:')||b.tick!==w.tick||!w.life.chains?.fixtures.includes(b)||has(v.products,key))return false;const items=b.ids.map(uid=>w.objects.find(o=>o.uid===uid));if(items.some(o=>!o)||items[0].i!==44||items[1].i!==45)return false;const rows=items.map(o=>present(w,o));if(rows.some(r=>!r))return false;v.products[key]={kind:'fixture',tick:w.tick,creator:b.creator,site:b.id,parts:rows.map(r=>part(r,w.tick))};for(const r of rows)record(v,r,{kind:'assemble',tick:w.tick,actor:b.creator});prune(v);return true;}
function transform(w,o,id,from,recipe){
 const v=ledger(w),r=v?.items[o?.provenanceId];if(!v||!r||r.state!=='present'||r.uid!==uid(o.uid)||r.type!==from||!w.objects.includes(o)||!actor(id)||typeof recipe!=='string'||type(o.i)===null||from===o.i)return false;
 const prior=[...(w.life.materials?.events||[]),...(w.life.workshopEvolution?.events||[])].find(e=>['transform','complete'].includes(e.event)&&e.actor===id&&e.tick===w.tick&&e.uid===o.uid&&e.inputType===from&&e.outputType===o.i&&e.kind===recipe);if(!prior)return false;
 r.type=o.i;return record(v,r,{kind:'transform',tick:w.tick,actor:id,from,to:o.i,recipe});
}
function originText(o){
  if(o?.kind==='gift')return 'Подарок наблюдателя · такт '+o.tick;
  if(o?.kind==='manufactured')return 'Приготовлено: '+cookLabels[o.recipe]+' · '+o.actor+' · такт '+o.tick;
  if(o?.kind==='natural')return modeLabels[o.mode]+' · '+sourceLabels[o.source]+' · '+o.actor+' · такт '+o.tick+(integer(o.before,1,1000000)?' · запас '+o.before+' → '+o.after:'')+(o.treeId?' · дерево №'+o.treeId+' · сбор №'+o.harvest+' · семя '+(o.seedId?o.seedId:'пищевой UID '+o.seedUid+' (история неизвестна)'):'');
  return 'Происхождение неизвестно (нет подтверждённой записи)';
}
function lines(w,o){
  const v=ledger(w),r=v?.items[o?.provenanceId];
  if(!r||!match(r,o))return ['Происхождение неизвестно (нет подтверждённой записи)'];
  const result=['Происхождение: '+originText(r.origin),'Учётный ID '+r.id+(r.uid!==null?' · физический UID '+r.uid:r.foodUid!==null&&r.foodUid!==undefined?' · пищевой UID '+r.foodUid:' · отдельного физического UID нет')];
  for(const e of r.events.slice(0,4)){
    if(e.kind==='transfer')result.push('Такт '+e.tick+' · '+e.actor+' доставил: '+destinations[e.to]);
    else if(e.kind==='assemble')result.push('Такт '+e.tick+' · '+e.actor+' включил в составной инструмент');
    else if(e.kind==='transform')result.push('Такт '+e.tick+' · '+e.actor+' переработал материал '+e.from+' → '+e.to+' · '+e.recipe);
    else if(e.kind==='consume')result.push('Такт '+e.tick+' · '+reasonLabels[e.reason]);
  }
  if(r.origin.kind==='manufactured')result.push(...productLines(w,o));
  return result;
}
function productLines(w,product){
  const v=ledger(w),r=v?.products[productKey(product)||('food:'+product?.provenanceId)];
  if(!r)return ['Происхождение изделия неизвестно (нет подтверждённой записи)'];
  const result=[(r.kind==='composite'?'Составной инструмент · детали сохранены':r.kind==='technology'?technologyLabels[r.toolKind]+' · детали сохранены':r.kind==='food'?'Приготовленная еда · ингредиенты израсходованы':r.kind==='outpost'?'Аванпост · материалы израсходованы':r.kind==='fixture'?'Рабочий верстак · детали сохранены':'Постройка · материалы израсходованы')+' · такт '+r.tick+(r.creator?' · '+r.creator:'')];
  for(const p of r.parts)result.push('Материал '+(p.uid!==null&&p.uid!==undefined?'UID '+p.uid:p.foodUid!==null&&p.foodUid!==undefined?'пищевой UID '+p.foodUid:p.id)+' · тип '+p.type+' · '+originText(p.origin));
  return result;
}
const api={restore,sync,gift,natural,transfer,consume,assemble,build,produce,harvest,outpost,chainBread,fixture,transform,lines,productLines,originText};
root.GenesisProvenance=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
