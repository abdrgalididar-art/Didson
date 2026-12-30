/* Genesis 19.0: finite physical private reserves and voluntary barter.
 * Tokens are actual portions removed from natural supply, with stable UID,
 * coordinates and custody. Not currency, not created by accounting.
 */
(function(root){
'use strict';
const KINDS=['food','water'], source={food:'grove',water:'spring'}, labels={food:'еда',water:'вода'};
const MAX_TOKENS=12, MAX_OWNER=2, MAX_LOG=72, MAX_AGE=180, MAX_COUNT=1000000;
const validId=id=>typeof id==='string'&&/^C[1-9][0-9]{0,5}$/.test(id);
const tokenId=id=>typeof id==='string'&&/^E[1-9][0-9]{0,11}$/.test(id);
const validKind=k=>KINDS.includes(k);
const time=(v,t)=>Number.isSafeInteger(v)&&v>=0&&v<=t;
const count=v=>Number.isSafeInteger(v)&&v>=0?Math.min(v,MAX_COUNT):0;
const inc=v=>Math.min(MAX_COUNT,count(v)+1);
const amount=v=>Number.isFinite(v)&&v>=0?Math.min(MAX_COUNT,v):0;
const point=o=>o&&Number.isFinite(o.x)&&Number.isFinite(o.y)&&o.x>=0&&o.x<=360&&o.y>=0&&o.y<=280;
const dist=(a,b)=>point(a)&&point(b)?Math.hypot(a.x-b.x,a.y-b.y):Infinity;
const need=(c,k)=>k==='food'?c.hunger:c.thirst;
const other=k=>k==='food'?'water':'food';
const maxNeed=c=>Math.max(c.hunger,c.thirst,c.fatigue);
const adult=(w,c)=>w.tick-c.born>=360;
const fields=['gathered','gave','received','consumed','recovered','abandoned','relief','tradeRelief'];
const blank=()=>Object.fromEntries(fields.map(k=>[k,0]));
function account(e,id){return e.accounts[id]||(e.accounts[id]=blank())}
function living(p,id){return p.members.find(c=>c.id===id)}
function owns(e,id,kind=null){return e.tokens.filter(t=>t.owner===id&&(!kind||kind===t.kind))}
function find(e,id){return e.tokens.find(t=>t.id===id)}
function atCamp(w,t){return dist(t,w.life?.camp)<=12}
function record(e,kind,tick,extra={}){e.log.unshift({kind,tick,...extra});e.log.length=Math.min(MAX_LOG,e.log.length)}
function reserve(e,id){return owns(e,id).length<MAX_OWNER}
function saneToken(old,tick,ids){
  if(!old||!tokenId(old.id)||!validKind(old.kind)||!point(old)||!time(old.acquired,tick)||!validId(old.gatherer)||
     !['stored','carried','abandoned'].includes(old.state)||!validId(old.owner)&&old.owner!==null||!Number.isSafeInteger(old.before)||old.before<2||old.before>MAX_COUNT||old.after!==old.before-1)return null;
  const owner=old.state!=='abandoned'&&ids.has(old.owner)?old.owner:null;
  const t={id:old.id,kind:old.kind,x:old.x,y:old.y,owner,state:owner?old.state==='abandoned'?'carried':old.state:'abandoned',gatherer:old.gatherer,acquired:old.acquired,before:old.before,after:old.after};
  if(validId(old.lastTrade?.from)&&validId(old.lastTrade?.to)&&old.lastTrade.from!==old.lastTrade.to&&t.owner===old.lastTrade.to&&time(old.lastTrade.tick,tick)&&old.lastTrade.tick>=old.acquired)t.lastTrade={from:old.lastTrade.from,to:old.lastTrade.to,tick:old.lastTrade.tick};
  return t;
}
function restore(old,tick,members){
  const ids=new Set((members||[]).filter(c=>validId(c.id)).slice(0,10).map(c=>c.id));
  const e={version:1,serial:Number.isSafeInteger(old?.serial)&&old.serial>=0&&old.serial<=999999999999?old.serial:0,tokens:[],jobs:{},accounts:{},next:{},tradeNext:{},offer:null,log:[],
    gathered:count(old?.gathered),trades:count(old?.trades),consumed:count(old?.consumed),relief:amount(old?.relief),tradeRelief:amount(old?.tradeRelief),recovered:count(old?.recovered)};
  const seen=new Set(),ownerCount=new Map();
  for(const raw of (Array.isArray(old?.tokens)?old.tokens:[]).slice(0,MAX_TOKENS)){
    const t=saneToken(raw,tick,ids);if(!t||seen.has(t.id))continue;
    seen.add(t.id);e.serial=Math.max(e.serial,Number(t.id.slice(1)));
    if(t.owner){const n=ownerCount.get(t.owner)||0;if(n>=MAX_OWNER){t.owner=null;t.state='abandoned';delete t.lastTrade}else ownerCount.set(t.owner,n+1)}
    e.tokens.push(t);
  }
  for(const id of ids){
    const a=old?.accounts?.[id];e.accounts[id]=Object.fromEntries(fields.map(k=>[k,k==='relief'||k==='tradeRelief'?amount(a?.[k]):count(a?.[k])]));
    const tn=old?.tradeNext?.[id];if(Number.isSafeInteger(tn)&&tn>=0&&tn<=tick+MAX_AGE)e.tradeNext[id]=tn;
    const n=old?.next?.[id];if(time(n,tick)||Number.isSafeInteger(n)&&n>tick&&n<=tick+MAX_AGE)e.next[id]=n;
    const j=old?.jobs?.[id];
    if(!j||!time(j.start,tick)||tick-j.start>=MAX_AGE)continue;
    if(j.kind==='gather'&&validKind(j.resource)&&reserve(e,id))e.jobs[id]={kind:j.kind,resource:j.resource,start:j.start};
    else if(j.kind==='deliver'&&find(e,j.token)?.owner===id&&find(e,j.token)?.state==='carried')e.jobs[id]={kind:j.kind,token:j.token,start:j.start};
    else if(j.kind==='recover'&&find(e,j.token)?.state==='abandoned'&&reserve(e,id))e.jobs[id]={kind:j.kind,token:j.token,start:j.start};
  }
  // A legacy save can contain a carried portion whose courier timed out
  // during a survival detour. Keep the actual portion at the last location.
  for(const t of e.tokens)if(t.state==='carried'){
    const j=e.jobs[t.owner];
    if(j?.kind!=='deliver'||j.token!==t.id){t.owner=null;t.state='abandoned';delete t.lastTrade}
  }
  const o=old?.offer;
  if(o&&ids.has(o.a)&&ids.has(o.b)&&o.a!==o.b&&time(o.start,tick)&&tick-o.start<MAX_AGE){
    const a=find(e,o.giveA),b=find(e,o.giveB);
    if(a?.owner===o.a&&b?.owner===o.b&&a.state==='stored'&&b.state==='stored'&&a.kind!==b.kind)e.offer={a:o.a,b:o.b,giveA:a.id,giveB:b.id,start:o.start};
  }
  for(const x of (Array.isArray(old?.log)?old.log:[]).slice(0,MAX_LOG)){
    if(!x||!time(x.tick,tick)||!['gather','store','offer','trade','consume','abandon','recover','cancel'].includes(x.kind))continue;
    const v={kind:x.kind,tick:x.tick};
    for(const k of ['actor','peer'])if(validId(x[k]))v[k]=x[k];
    for(const k of ['token','otherToken'])if(tokenId(x[k]))v[k]=x[k];
    if(validKind(x.resource))v.resource=x.resource;
    if(validKind(x.otherResource))v.otherResource=x.otherResource;
    if(Number.isFinite(x.relief)&&x.relief>=0&&x.relief<=55)v.relief=x.relief;
    e.log.push(v);
  }
  return e;
}
function newId(e){
  do{e.serial=e.serial<999999999999?e.serial+1:1}while(find(e,'E'+e.serial));
  return 'E'+e.serial;
}
function busy(w,p,c){
  const id=c.id;
  return !!(w.life?.foodSystem?.jobs?.[id]||w.life?.chainRoutes?.[id]||w.life?.chains?.jobs?.[id]||w.life?.logistics?.jobs?.[id]||w.life?.workshopRoutes?.[id]||w.life?.workshopEvolution?.jobs?.[id]||w.life?.materialRoutes?.[id]||w.life?.materials?.jobs?.[id]||w.life?.technology?.job?.actor===id||p.territories?.jobs?.[id]||p.community?.jobs?.[id]||p.invention?.jobs?.[id]||p.culture?.routes?.[id]||p.adaptation?.jobs?.[id]||p.adaptation?.routes?.[id]);
}
function cancelOffer(w,p,c){
  const e=p.exchange,o=e.offer;if(!o)return;
  e.tradeNext[o.a]=Math.max(e.tradeNext[o.a]||0,w.tick+36);e.tradeNext[o.b]=Math.max(e.tradeNext[o.b]||0,w.tick+36);
  record(e,'cancel',w.tick,{actor:c?.id||o.a,peer:c?.id===o.b?o.a:o.b,token:o.giveA,otherToken:o.giveB});e.offer=null;
}
function abandon(w,p,t){
  const e=p.exchange,id=t.owner;
  if(id)account(e,id).abandoned=inc(account(e,id).abandoned);
  t.owner=null;t.state='abandoned';delete t.lastTrade;
  record(e,'abandon',w.tick,{actor:id,token:t.id,resource:t.kind});
}
function stopJob(w,p,c){
  const e=p.exchange,j=e.jobs[c.id];
  // A physical carried reserve stays where it was last carried.
  // It is not assigned again or teleported by cancelling a trip.
  if(j?.kind==='deliver'){const t=find(e,j.token);if(t?.owner===c.id&&t.state==='carried')abandon(w,p,t)}
  delete e.jobs[c.id];e.next[c.id]=w.tick+36;
}
function consume(w,p,c,t){
  const e=p.exchange;
  if(t.owner!==c.id||!e.tokens.includes(t)||dist(c,t)>7)return false;
  const key=t.kind==='food'?'hunger':'thirst',before=c[key];
  if(!Number.isFinite(before)||before<=0)return false;
  c[key]=Math.max(0,before-55);const relief=before-c[key];
  c[t.kind]=inc(c[t.kind]);
  e.tokens=e.tokens.filter(x=>x!==t);if(e.jobs[c.id]?.token===t.id)delete e.jobs[c.id];
  e.consumed=inc(e.consumed);e.relief=Math.min(MAX_COUNT,e.relief+relief);
  const a=account(e,c.id);a.consumed=inc(a.consumed);a.relief=Math.min(MAX_COUNT,a.relief+relief);
  if(t.lastTrade?.to===c.id){e.tradeRelief=Math.min(MAX_COUNT,e.tradeRelief+relief);a.tradeRelief=Math.min(MAX_COUNT,a.tradeRelief+relief)}
  record(e,'consume',w.tick,{actor:c.id,peer:t.lastTrade?.from,token:t.id,resource:t.kind,relief});
  return true;
}
function move(c,target,walk){walk(c,target);return dist(c,target)<=7}
function carry(c,t,target,walk){
  if(dist(c,t)>7){move(c,t,walk);return false}
  const before={x:c.x,y:c.y};walk(c,target);
  // A token follows actual walking, never a discontinuous jump.
  if(dist(before,c)<=7&&point(c)){t.x=c.x;t.y=c.y}
  return dist(c,target)<=7&&dist(t,target)<=7;
}
function wantTrade(c,give,want,e){
  const surplus=!!c&&e&&owns(e,c.id,give).filter(t=>t.state==='stored').length>=2&&!owns(e,c.id,want).length;
  return !!c&&c.health>55&&maxNeed(c)<48&&need(c,give)<50&&(need(c,want)>=16&&need(c,want)>=need(c,give)+3||surplus&&need(c,want)>=10);
}
function offerValid(w,p,o){
  const e=p.exchange;
  if(!o||w.tick-o.start>=MAX_AGE)return false;
  const a=living(p,o.a),b=living(p,o.b),ta=find(e,o.giveA),tb=find(e,o.giveB);
  return !!(a&&b&&adult(w,a)&&adult(w,b)&&ta?.owner===a.id&&tb?.owner===b.id&&ta.state==='stored'&&tb.state==='stored'&&ta.kind!==tb.kind&&
    atCamp(w,ta)&&atCamp(w,tb)&&wantTrade(a,ta.kind,tb.kind,e)&&wantTrade(b,tb.kind,ta.kind,e)&&
    !e.jobs[a.id]&&!e.jobs[b.id]&&!busy(w,p,a)&&!busy(w,p,b));
}
function settle(w,p){
  const e=p.exchange,o=e.offer;if(!o)return;
  if(!offerValid(w,p,o)){cancelOffer(w,p);return}
  const a=living(p,o.a),b=living(p,o.b),ta=find(e,o.giveA),tb=find(e,o.giveB),camp=w.life.camp;
  if(dist(a,camp)>7||dist(b,camp)>7||dist(a,ta)>12||dist(b,tb)>12)return;
  swap(w,p,a,b,ta,tb);
}
function swap(w,p,a,b,ta,tb){
  const e=p.exchange;
  // A one-for-one exchange of custody at the same physical place.
  // The exact two UIDs and coordinates remain unchanged.
  ta.owner=b.id;tb.owner=a.id;
  ta.lastTrade={from:a.id,to:b.id,tick:w.tick};tb.lastTrade={from:b.id,to:a.id,tick:w.tick};
  for(const id of [a.id,b.id]){const ac=account(e,id);ac.gave=inc(ac.gave);ac.received=inc(ac.received)}
  e.trades=inc(e.trades);record(e,'trade',w.tick,{actor:a.id,peer:b.id,token:ta.id,otherToken:tb.id,resource:ta.kind,otherResource:tb.kind});
  e.tradeNext[a.id]=w.tick+30;e.tradeNext[b.id]=w.tick+30;e.offer=null;
}
function stopTrip(w,p,i,when,...tokens){
  const job=p.exchange.jobs[i];
  if(job&&(job.kind==='gather'&&job.start===when||job.kind==='deliver'&&tokens.includes(job.token)))stopJob(w,p,{id:i});
}
function completeTrip(w,p,j){
  const e=p.exchange,a=living(p,j.a),b=living(p,j.b),ta=find(e,j.food.id),tb=find(e,j.water.id),camp=w.life.camp;
  if(e.offer||!a||!b||!adult(w,a)||!adult(w,b)||a===b||ta?.owner!==a.id||tb?.owner!==b.id||
     ta.state!=='stored'||tb.state!=='stored'||ta.kind!=='food'||tb.kind!=='water'||ta.lastTrade||tb.lastTrade||
     !atCamp(w,ta)||!atCamp(w,tb)||dist(a,camp)>7||dist(b,camp)>7||dist(a,ta)>12||dist(b,tb)>12||
     e.jobs[a.id]||e.jobs[b.id]||maxNeed(a)>=61||maxNeed(b)>=61)return false;
  swap(w,p,a,b,ta,tb);return true;
}
function startOffer(w,p){
  const e=p.exchange,camp=w.life?.camp;
  if(w.life?.pacts?.job||e.offer||!point(camp)||w.tick%3!==0)return;
  const eligible=p.members.filter(c=>adult(w,c)&&!e.jobs[c.id]&&!busy(w,p,c)&&(e.tradeNext[c.id]||0)<=w.tick&&dist(c,camp)<110);
  const candidates=[];
  for(let i=0;i<eligible.length;i++)for(let j=i+1;j<eligible.length;j++){
    const a=eligible[i],b=eligible[j];
    if(root.GenesisConflict?.avoids(w,a.id,b.id)||root.GenesisConflict?.active(w,a.id)||root.GenesisConflict?.active(w,b.id))continue;
    for(const ta of owns(e,a.id).filter(t=>t.state==='stored'&&atCamp(w,t)))for(const tb of owns(e,b.id).filter(t=>t.state==='stored'&&atCamp(w,t))){
      if(ta.kind===tb.kind||!wantTrade(a,ta.kind,tb.kind,e)||!wantTrade(b,tb.kind,ta.kind,e))continue;
      const trust=(p.social?.relations?.[a.id+'.'+b.id]?.trust||0)+(p.social?.relations?.[b.id+'.'+a.id]?.trust||0);
      candidates.push({a:a.id,b:b.id,giveA:ta.id,giveB:tb.id,start:w.tick,score:need(a,tb.kind)-need(a,ta.kind)+need(b,ta.kind)-need(b,tb.kind)-.08*(dist(a,camp)+dist(b,camp))+.02*trust});
    }
  }
  candidates.sort((a,b)=>b.score-a.score||a.a.localeCompare(b.a)||a.b.localeCompare(b.b));
  if(!candidates.length)return;
  const {score,...offer}=candidates[0];e.offer=offer;
  const ta=find(e,offer.giveA),tb=find(e,offer.giveB);
  record(e,'offer',w.tick,{actor:offer.a,peer:offer.b,token:ta.id,otherToken:tb.id,resource:ta.kind,otherResource:tb.kind});
}
function startJob(w,p,c){
  const e=p.exchange;
  if(!adult(w,c)||c.health<=65||maxNeed(c)>=38||busy(w,p,c)||!reserve(e,c.id)||(e.next[c.id]||0)>w.tick||(w.tick+c.born)%12!==0)return null;
  const lost=e.tokens.filter(t=>t.state==='abandoned'&&dist(c,t)<70&&!Object.values(e.jobs).some(j=>j.token===t.id)).sort((a,b)=>dist(c,a)-dist(c,b))[0];
  if(lost)return {kind:'recover',token:lost.id,start:w.tick};
  if(p.community?.stock&&KINDS.some(k=>!(p.community.stock[k]?.length)))return null; // shared survival reserve precedes extracting private reserve
  if(e.tokens.length>=MAX_TOKENS)return null;
  const options=KINDS.filter(k=>(w.life?.[source[k]]?.supply||0)>1&&owns(e,c.id,k).length<2);
  if(!options.length)return null;
  const preference=Number(c.id.slice(1))%2?'food':'water';
  const score=k=>-(e.tokens.filter(t=>t.kind===k).length)*14-(dist(c,w.life[source[k]])*.10)+(k===preference?6:0)+(owns(e,c.id,k).length?7:0)-need(c,k)*.12;
  options.sort((a,b)=>score(b)-score(a)||a.localeCompare(b));
  return {kind:'gather',resource:options[0],start:w.tick};
}
function action(w,p,c,walk){
  const e=p.exchange;if(!e||!validId(c?.id)||typeof walk!=='function')return false;
  const camp=w.life?.camp;if(!point(camp))return false;
  const own=owns(e,c.id),j=e.jobs[c.id],o=e.offer;
  // Consume an owned physical portion only when it is actually reached.
  // At very urgent needs, take a closer private reserve or fall through to survival.
  const onTrip=root.GenesisPacts?.active(w,c.id);
  const choices=own.filter(t=>need(c,t.kind)>=(t.lastTrade?.to===c.id?20:onTrip?61:48)&&need(c,t.kind)>=c.fatigue)
    .sort((a,b)=>need(c,b.kind)-need(c,a.kind)||dist(c,a)-dist(c,b));
  const t=choices[0];
  if(t&&(dist(c,t)<=7||dist(c,t)<=dist(c,w.life[source[t.kind]])+8&&maxNeed(c)<78)){
    if(o&&(o.a===c.id||o.b===c.id))cancelOffer(w,p,c);
    c.goal=t.kind;if(move(c,t,walk))consume(w,p,c,t);return true;
  }
  if(maxNeed(c)>=(onTrip?61:48)||c.health<=55){
    if(o&&(o.a===c.id||o.b===c.id))cancelOffer(w,p,c);
    if(j&&(maxNeed(c)>=85||c.health<=55))stopJob(w,p,c);
    return false;
  }
  if(o&&(o.a===c.id||o.b===c.id)){
    if(!offerValid(w,p,o)){cancelOffer(w,p,c);return false}
    c.goal='gather';move(c,camp,walk);return true;
  }
  let job=j;
  if(job&&(w.tick-job.start>=MAX_AGE||busy(w,p,c))){stopJob(w,p,c);return false}
  if(!job){job=startJob(w,p,c);if(!job)return false;e.jobs[c.id]=job}
  c.goal='gather';
  if(job.kind==='gather'){
    const src=w.life[source[job.resource]];
    if(!point(src)||!Number.isSafeInteger(src.supply)||src.supply<=1||e.tokens.length>=MAX_TOKENS||!reserve(e,c.id)){stopJob(w,p,c);return false}
    if(!move(c,src,walk))return true;
    if(!Number.isSafeInteger(src.supply)||src.supply<=1||e.tokens.length>=MAX_TOKENS){stopJob(w,p,c);return false}
    if(root.GenesisGovernance&&!root.GenesisGovernance.canHarvest(w,p,c,c.id,job.resource,'private')){stopJob(w,p,c);return false;}
    const before=src.supply;src.supply--;root.GenesisGovernance?.recordAllocation(w,p,c,c.id,job.resource,'private',before,src.supply);
    const token={id:newId(e),kind:job.resource,x:c.x,y:c.y,owner:c.id,state:'carried',gatherer:c.id,acquired:w.tick,before,after:src.supply};
    e.tokens.push(token);account(e,c.id).gathered=inc(account(e,c.id).gathered);e.gathered=inc(e.gathered);
    e.jobs[c.id]={kind:'deliver',token:token.id,start:w.tick};record(e,'gather',w.tick,{actor:c.id,token:token.id,resource:token.kind});return true;
  }
  const token=find(e,job.token);
  if(job.kind==='recover'){
    if(!token||token.state!=='abandoned'||!reserve(e,c.id)){stopJob(w,p,c);return false}
    if(!move(c,token,walk))return true;
    token.owner=c.id;token.state='carried';account(e,c.id).recovered=inc(account(e,c.id).recovered);e.recovered=inc(e.recovered);
    e.jobs[c.id]={kind:'deliver',token:token.id,start:w.tick};record(e,'recover',w.tick,{actor:c.id,token:token.id,resource:token.kind});return true;
  }
  if(!token||token.owner!==c.id||token.state!=='carried'){stopJob(w,p,c);return false}
  if(carry(c,token,camp,walk)){
    token.state='stored';delete e.jobs[c.id];e.next[c.id]=w.tick+12;
    record(e,'store',w.tick,{actor:c.id,token:token.id,resource:token.kind});
  }
  return true;
}
function after(w,p){
  const e=p.exchange;if(!e)return;
  const ids=new Set(p.members.map(c=>c.id));
  for(const token of e.tokens){
    if(token.owner&&!ids.has(token.owner))abandon(w,p,token);
    else if(token.state==='stored'&&!atCamp(w,token))abandon(w,p,token);
  }
  // Urgent food, water, sleep and conflict can skip the normal work turn.
  // Apply the same timeout even then. Only exchange can release real cargo.
  for(const id of Object.keys(e.jobs)){
    if(!ids.has(id)){delete e.jobs[id];continue}
    const j=e.jobs[id];
    if(w.tick-j.start>=MAX_AGE){
      stopJob(w,p,{id});
      root.GenesisHealthcheck?.exchangeTimeout(w,id,j.start);
    }
  }
  for(const id of Object.keys(e.accounts))if(!ids.has(id))delete e.accounts[id];
  for(const id of Object.keys(e.next))if(!ids.has(id))delete e.next[id];
  for(const id of Object.keys(e.tradeNext))if(!ids.has(id))delete e.tradeNext[id];
  root.GenesisPacts?.receive(w);
  if(e.offer)settle(w,p);
  else startOffer(w,p);
}
function summary(p,c){
  const e=p?.exchange;if(!e||!c)return null;
  const a=e.accounts[c.id]||blank();
  return {...a,food:owns(e,c.id,'food').length,water:owns(e,c.id,'water').length};
}
function tokenLines(t){
  return ['Личный запас · '+labels[t.kind]+' · UID '+t.id,t.owner?'Владелец: '+t.owner:'Найденный бесхозный запас',t.state==='stored'?'Хранится в лагере':t.state==='carried'?'Переносится / лежит в точке последнего переноса':'Оставлен на местности','Добыт: '+t.gatherer+' · такт '+t.acquired+' · природный запас '+t.before+' → '+t.after,...(t.lastTrade?['Обмен: '+t.lastTrade.from+' → '+t.lastTrade.to+' · такт '+t.lastTrade.tick]:[])];
}
const api={restore,action,after,summary,tokenLines,busy,completeTrip,stopTrip};root.GenesisExchange=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
