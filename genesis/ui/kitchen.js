/* Shared practice. A plan owns its equipment only while its members belong
   to the same group. Every item remains on the meadow until the shared meal. */
(function(root){
'use strict';
const actor=(w,id)=>id==='A'?w:id==='B'?w.peer:w.life.population.members.find(c=>c.id===id&&c.health>0);
const social=w=>w.life.origin||w.life.community;
const distance=(a,b)=>a&&b?Math.hypot(a.x-b.x,a.y-b.y):Infinity;
const at=(a,b)=>distance(a,b)<=7;
const need=a=>Math.max(a.hunger,a.thirst,a.fatigue);
const idOK=id=>typeof id==='string'&&/^(?:A|B|C[1-9][0-9]{0,5})$/.test(id);
const uid=n=>Number.isSafeInteger(n)&&n>0&&n<=1000000000;
const time=(n,t)=>Number.isSafeInteger(n)&&n>=0&&n<=t;
const pair=(w,x,y)=>social(w)?.groups.find(g=>g.members.includes(x)&&g.members.includes(y))||root.GenesisPacts?.linked(w,x,y);
const hearth=w=>w.town.sites.find(t=>t.kind==='hearth');
const tool=(w,i,key)=>w.objects.find(o=>o.i===i&&o.uid===key);
const input=(w,i,key)=>w.objects.find(o=>o.i===i&&o.foodUid===key&&!o.foodPrepared);
const stages=['read','show','gather','stir'];
const kinds=[...stages,'share','teach','study','apart','missing','later'];
const lesson=new WeakMap(),turns=new WeakMap();
const isMember=(w,id)=>{const j=w.life?.kitchen?.job;return !!j&&(id===j.cook||id===j.reader)};
function reserved(w,o){
 const j=w.life?.kitchen?.job;
 return !!j&&!!o&&!!(o.foodUid&&(o.foodUid===j.apple||o.foodUid===j.water)||o.uid&&(o.uid===j.book||o.uid===j.pan));
}
function addTools(w,set){
 const j=w.life?.kitchen?.job;
 if(j){if(j.book)set.add(j.book);set.add(j.pan)}
}
// Keep the last usable copy out of permanent inventions. The player can
// still move, offer or inspect it until a pair has actually claimed it.
function keep(w,set){
 const k=w.life?.kitchen,s=social(w);
 if(!k||!s||s.joined===null||!s.groups.length&&w.tick-s.joined>1500)return;
 for(const i of k.meals?[49]:[5,49]){
  const o=w.objects.find(x=>x.i===i&&x.uid&&!set.has(x.uid));
  if(o&&!k.job)set.add(o.uid);
 }
}
function valid(w,j){
 if(!j||!idOK(j.cook)||!idOK(j.reader)||j.cook===j.reader||!actor(w,j.cook)||!actor(w,j.reader)||
   !pair(w,j.reader,j.cook)||!hearth(w)||!stages.includes(j.phase)||!time(j.start,w.tick)||!time(j.since,w.tick)||
   j.since<j.start||w.tick-j.start>780||!uid(j.pan)||!tool(w,49,j.pan))return false;
 if(j.book===null){if(!w.life.kitchen?.known[j.reader]||j.phase==='read'&&!j.read)return false}
 else if(!uid(j.book)||!tool(w,5,j.book))return false;
 if(!j.read&&j.phase!=='read'||!j.placed&&j.phase!=='read')return false;
 if(j.placed&&!at(hearth(w),tool(w,49,j.pan)))return false;
 const locks=root.lifeReserved(w,true);
 if(locks.has(j.pan)||locks.has(j.book))return false;
 for(const [i,key] of [[0,j.apple],[1,j.water]]){
  if(key===null){if(j.phase==='stir')return false;continue}
  const o=input(w,i,key);
  if(!uid(key)||!o||root.aidResource(w)===o||Object.values(w.life.foodSystem.jobs).some(x=>x.ids?.includes(key)||x.water===key))return false;
  if(!['gather','stir'].includes(j.phase)||j.phase==='stir'&&!at(o,hearth(w)))return false;
 }
 return true;
}
function restore(w,old){
 const k={job:null,next:0,meals:0,known:{},history:[],first:null};
 if(!old||social(w)?.joined==null)return k;
 const okTime=t=>time(t,w.tick)&&t>=social(w).joined;
 const clean=e=>e&&okTime(e.tick)&&kinds.includes(e.kind)&&idOK(e.reader)&&idOK(e.cook)&&e.reader!==e.cook?
   {tick:e.tick,kind:e.kind,reader:e.reader,cook:e.cook,memory:e.memory===true}:null;
 const first=clean(old.first);
 if(first?.kind==='share'){
   k.first=first;k.meals=uid(old.meals)?Math.min(1000000,old.meals):1;
   for(const [id,t] of Object.entries(old.known||{}).slice(0,12))
    if(idOK(id)&&actor(w,id)&&okTime(t)&&t>=first.tick)k.known[id]=t;
 }
 k.history=(Array.isArray(old.history)?old.history:[]).slice(0,24).map(clean).filter(Boolean);
 if(time(old.next,w.tick+2400))k.next=old.next;
 const j=old.job;
 if(j&&okTime(j.start)){
  const copy={reader:j.reader,cook:j.cook,pan:j.pan,book:j.book,apple:j.apple,water:j.water,start:j.start,since:j.since,
    phase:j.phase,read:j.read===true,placed:j.placed===true,beats:time(j.beats,24)?j.beats:0};
  const v=w.life;v.kitchen=k;
  if(valid(w,copy))k.job=copy;
 }
 return k;
}
function record(w,j,kind){
 const k=w.life.kitchen,e={tick:w.tick,kind,reader:j.reader,cook:j.cook,memory:j.book===null};
 k.history.unshift(e);k.history.length=Math.min(24,k.history.length);return e;
}
function stage(w,j,name){
 j.phase=name;j.since=w.tick;j.beats=0;record(w,j,name);
}
function end(w,why){
 const k=w.life.kitchen;
 if(why)record(w,k.job,why);
 k.job=null;k.next=w.tick+(why?90:1920);
}
// Groups and alliances can change after the participants' turns. Release any
// outstanding reservations on that same tick, before the world can be saved.
function cancelIfApart(w){
 const j=w.life?.kitchen?.job;
 if(!j||actor(w,j.reader)&&actor(w,j.cook)&&pair(w,j.reader,j.cook))return false;
 end(w,'apart');return true;
}
function willing(w,id){
 if(root.GenesisPacts?.active(w,id))return false;
 if(root.GenesisConflict?.active(w,id)||root.GenesisConflict?.held(w,id))return false;
 const a=actor(w,id),v=w.life,p=v.population;
 if(!a||need(a)>=65)return false;
 if(id.startsWith('C'))return w.tick-a.born>=360&&!p.territories?.jobs[id]&&!p.regional?.routes[id]&&
   !['deliveries','regionalVisits','inspection','outposts'].includes(root.GenesisLifePlans?.metric(p,id));
 return a.trust>=0;
}
function before(w){
 const v=w.life,k=v?.kitchen;
 if(!k||!v.foodSystem||social(w)?.joined==null)return;
 if(k.job){
  const j=k.job;
  if(cancelIfApart(w))return;
  if(w.tick-j.start>=780)end(w,'later');
  else if(!valid(w,j))end(w,'missing');
  return;
 }
 if(w.tick%6||w.tick<k.next||!hearth(w)||!social(w).groups.length||w.town.active||w.aid.active||w.norms.active||v.active)return;
 const locks=root.meadowOwners(w),free=i=>w.objects.find(o=>o.i===i&&o.uid&&!locks.has(o));
 const pan=free(49),book=free(5);
 if(!pan)return;
 if(!v.population.members.length&&w.tick-social(w).joined<1030&&!v.behavior?.offers.some(of=>w.tick-of.tick<100)&&
   (!v.stock.water.length||!v.stock.food.length))return;
 // After the first recipe, take on another meal when there is a spare fruit.
 if(k.meals&&(!w.objects.some(o=>o.i===0&&!o.foodPrepared&&!locks.has(o))||
    v.foodSystem.trees.length<2&&!v.behavior?.offers.some(of=>w.tick-of.tick<100)))return;
 let roles=null;
 for(const g of [...social(w).groups,...(root.GenesisPacts?.allies(w)||[])]){
  const list=g.members.filter(id=>willing(w,id));
  for(const reader of list)for(const cook of list){
   if(reader===cook||root.GenesisConflict?.avoids(w,reader,cook)||!book&&!k.known[reader])continue;
   const r=actor(w,reader),c=actor(w,cook),practice=v.behavior?.practice||{};
   const remembered=!!k.known[reader],apprentice=!!k.known[cook]&&cook.startsWith('C');
   const score=(root.GenesisPacts?.linked(w,reader,cook)?5:0)+(remembered?8:0)+(apprentice?10:0)+(practice[reader]?.copy||0)+(practice[cook]?.stir||0)
    +Math.min(3,v.foodSystem.skills[cook]?.cook||0)-(distance(c,pan)+distance(r,remembered?hearth(w):book))/180
    -(need(r)+need(c))/90-(reader.startsWith('C')?1:0)-(cook.startsWith('C')?2:0);
   if(!roles||score>roles.score)roles={reader,cook,score};
  }
 }
 if(!roles)return;
 const {reader,cook}=roles,read=!!k.known[reader];
 k.job={reader,cook,pan:pan.uid,book:read?null:book.uid,apple:null,water:null,start:w.tick,since:w.tick,phase:'read',read,placed:false,beats:0};
 record(w,k.job,'read');
}
function walk(a,to){
 if(!to)return false;
 if(!at(a,to)){
  const d=distance(a,to),f=Math.min(a.id?.startsWith('C')?3.2:5,d)/d;
  a.x=Math.max(15,Math.min(345,a.x+(to.x-a.x)*f));a.y=Math.max(15,Math.min(265,a.y+(to.y-a.y)*f));
 }
 return at(a,to);
}
function carry(w,a,id,o,to){
 if(!at(a,o)){walk(a,o);return false}
 if(!walk(a,to)){o.x=a.x;o.y=a.y;return false}
 o.x=to.x;o.y=to.y;
 root.GenesisProvenance?.transfer(w,o,id,'workshop');return true;
}
function ingredient(w,a,j,reader){
 const key=reader?'apple':'water',i=reader?0:1,id=reader?j.reader:j.cook;
 const spot=hearth(w);
 if(!j[key]){
   const free=w.objects.filter(o=>o.i===i&&!o.foodPrepared&&!root.GenesisFood.reserved(w,o)&&root.aidResource(w)!==o)
     .sort((a1,a2)=>distance(a1,a)-distance(a2,a))[0];
   if(free)j[key]=free.foodUid;
   else{
    const src=reader?w.life.grove:w.life.spring;
    if(!walk(a,src))return;
    // On an actual visit take a drink or a bite before the return trip.
    const meter=reader?'hunger':'thirst';
    if(a[meter]>=32&&src.supply>=3){
     const before=src.supply;src.supply--;a[meter]=Math.max(0,a[meter]-55);
     const resource=reader?'food':'water';
     if(id.startsWith('C'))a[resource]++;
     root.GenesisGovernance?.recordAllocation(w,w.life.population,a,id,resource,'direct',before,src.supply);
     return;
    }
    const o=root.GenesisFood.collect(w,a,id,i);
    if(o)j[key]=o.foodUid;
    return;
   }
 }
 const o=input(w,i,j[key]);
 if(o){if(at(o,spot))walk(a,spot);else carry(w,a,id,o,spot)}
}
// Called by each resident's normal turn after survival and previously accepted work.
function gathering(w,j){
 const v=w.life;
 return !v.population.members.length&&w.tick-j.start<95&&v.stock.water.length&&v.stock.food.length&&j.phase==='read';
}
function action(w,a,id){
 if(!isMember(w,id)||actor(w,id)!==a)return false;
 const j=w.life.kitchen.job,reader=id===j.reader,fire=hearth(w);
 if(!fire)return false;
 if(id.startsWith('C'))a.goal='gather';
 if(gathering(w,j)){
    walk(a,w.life.camp);return true
 }
 let present=turns.get(j);
 if(!present){present={};turns.set(j,present)}
 present[id]=w.tick;
 if(j.phase==='read'){
  if(reader&&!j.read){
   const book=tool(w,5,j.book);
   if(walk(a,book))j.read=true;
  }else if(!reader&&!j.placed){
   const pan=tool(w,49,j.pan);
   if(pan&&carry(w,a,id,pan,fire))j.placed=true;
  }else walk(a,fire);
 }else if(j.phase==='gather')ingredient(w,a,j,reader);
 else walk(a,fire);
 return true;
}
function teach(w){
 const k=w.life.kitchen;
 if(!k.meals||w.tick%3||w.tick-(k.history[0]?.tick||0)<24||k.job)return;
 for(const g of [...social(w).groups,...(root.GenesisPacts?.allies(w)||[])]){
  for(const reader of g.members){
   const a=actor(w,reader);
   if(!a||!k.known[reader]||need(a)>=55||
      ![k.first,...k.history].some(e=>e?.kind==='share'&&(e.reader===reader||e.cook===reader)))continue;
   for(const cook of g.members){
    const b=actor(w,cook),relation=social(w).pairs[[reader,cook].sort().join('.')];
    if(!b||k.known[cook]||root.GenesisConflict?.avoids(w,reader,cook)||need(b)>=55||distance(a,b)>20||!(relation?.dwell>=3))continue;
    k.known[cook]=w.tick;
    const e=record(w,{reader,cook},'teach');lesson.set(w,e);return;
   }
  }
 }
}
function after(w){
 const k=w.life?.kitchen;
 if(!k||social(w)?.joined==null)return;
 for(const id of Object.keys(k.known))if(!actor(w,id))delete k.known[id];
 const j=k.job;
 if(!j){teach(w);return}
 if(cancelIfApart(w))return;
 const r=actor(w,j.reader),c=actor(w,j.cook),fire=hearth(w);
 const present=turns.get(j);
 if(present?.[j.reader]!==w.tick||present?.[j.cook]!==w.tick)return;
 if(!fire||!at(r,fire)||!at(c,fire)||need(r)>=62||need(c)>=62)return;
 if(j.phase==='read'){
  if(j.read&&j.placed)stage(w,j,'show');
 }else if(j.phase==='show'){
  if(++j.beats>=6)stage(w,j,'gather');
 }else if(j.phase==='gather'){
  if(at(input(w,0,j.apple),fire)&&at(input(w,1,j.water),fire))stage(w,j,'stir');
 }else if(j.phase==='stir'&&++j.beats>=(k.known[j.cook]?9:16)){
  if(!valid(w,j)||!root.GenesisFood.share(w,j,r,c,fire)){end(w,'missing');return}
  const e=record(w,j,'share');k.meals=Math.min(1000000,k.meals+1);k.first??=e;
  root.GenesisDiscoveries?.recipe(w,j,fire);
  for(const id of [j.reader,j.cook]){
   k.known[id]??=w.tick;
   const a=actor(w,id);
   if(!id.startsWith('C')){
    a.trust=Math.min(100,a.trust+4);root.affect(a,'pleasure',5);
    root.rememberEpisode(a,w.tick,'social','Приготовили яблоко вдвоём и разделили поровну');
   }
  }
  end(w);
 }
}
root.GenesisKitchen={gathering,readBook(w,id){
 const d=root.GenesisDiscoveries.find(w,'family');
 if(d)record(w,{reader:d.by.find(x=>x!==id),cook:id,book:1},'study');
},restore,keep,before,action,after,cancelIfApart,reserved,addTools,isMember,
 lesson:w=>lesson.get(w)?.tick===w.tick?lesson.get(w):null};
})(globalThis);
