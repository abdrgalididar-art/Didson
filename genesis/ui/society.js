/* Genesis 13.0: a finite social model grounded in shared-store transactions. */
(function(root){
'use strict';
const kinds=['food','water'],rules=['need','contribution','rotation'];
const maxCount=1000000,cap=(x,min,max)=>Math.min(max,Math.max(min,x));
const count=x=>Number.isSafeInteger(x)&&x>=0?Math.min(maxCount,x):0;
const valid=id=>id==='A'||id==='B'||typeof id==='string'&&/^C[1-9][0-9]{0,5}$/.test(id);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const living=members=>new Set(['A','B',...members.map(c=>c.id).filter(valid)]);
const level=(c,k)=>k==='food'?c.hunger:c.thirst;
const inc=x=>Math.min(maxCount,count(x)+1);
const saneTick=(x,t)=>Number.isSafeInteger(x)&&x>=0&&x<=t;
const idKey=(a,b)=>a+'.'+b;
function restore(old,tick,members){
  const ids=living(members);
  const out={since:saneTick(old?.since,tick)?old.since:tick,
    // Start after existing 10.2 ledger at migration; never replay old transfers as new relations.
    cursor:saneTick(old?.cursor,tick)?old.cursor:tick,
    seen:[],relations:{},log:[],contests:count(old?.contests),agreements:count(old?.agreements),
    exchanges:count(old?.exchanges),rule:{kind:'need',since:tick},lastContest:null,lastMeeting:null};
  if(rules.includes(old?.rule?.kind)&&saneTick(old.rule.since,tick))out.rule={kind:old.rule.kind,since:old.rule.since};
  for(const key of Object.keys(old?.relations||{}).slice(0,56)){
    const [from,to,...extra]=key.split('.');
    if(extra.length||!ids.has(from)||!ids.has(to)||from===to)continue;
    const r=old.relations[key];if(!r||!Number.isFinite(r.trust))continue;
    out.relations[key]={trust:cap(r.trust,-100,100),help:count(r.help),lessons:count(r.lessons),conflicts:count(r.conflicts)};
  }
  if(Array.isArray(old?.seen))out.seen=old.seen.filter(x=>typeof x==='string'&&x.length<=120).slice(0,96);
  for(const e of (Array.isArray(old?.log)?old.log.slice(0,48):[])){
    if(!e||!saneTick(e.tick,tick)||!['contest','transfer','lesson','agreement'].includes(e.kind))continue;
    if(e.kind==='agreement'){
      if(!rules.includes(e.rule)||!Array.isArray(e.voters))continue;
      const voters=[...new Set(e.voters.filter(valid))].slice(0,10);
      if(voters.length<2)continue;
      out.log.push({tick:e.tick,kind:e.kind,rule:e.rule,voters});
    }else{
      if(!valid(e.actor)||!valid(e.peer)||e.actor===e.peer||!kinds.includes(e.resource))continue;
      out.log.push({tick:e.tick,kind:e.kind,actor:e.actor,peer:e.peer,resource:e.resource});
    }
  }
  if(saneTick(old?.lastMeeting,tick))out.lastMeeting=old.lastMeeting;
  const c=old?.lastContest;
  if(c&&saneTick(c.tick,tick)&&valid(c.actor)&&valid(c.peer)&&c.actor!==c.peer&&kinds.includes(c.resource))
    out.lastContest={tick:c.tick,actor:c.actor,peer:c.peer,resource:c.resource};
  return out;
}
function relation(s,from,to){
  if(!valid(from)||!valid(to)||from===to)return null;
  const key=idKey(from,to);
  return s.relations[key]||(s.relations[key]={trust:0,help:0,lessons:0,conflicts:0});
}
function update(s,from,to,change,field){
  const r=relation(s,from,to);if(!r)return;
  r.trust=cap(r.trust+change,-100,100);r[field]=inc(r[field]);
}
function record(s,event){s.log.unshift(event);s.log.length=Math.min(48,s.log.length)}
function contributions(p,c){const a=p.community?.accounts?.[c.id];return count(a?.food)+count(a?.water)}
function received(p,c){return count(p.community?.accounts?.[c.id]?.received)}
function contenders(w,p,c,kind){
  const camp=w.life?.camp;
  if(!camp||dist(c,camp)>9||level(c,kind)<48)return [];
  return p.members.filter(x=>x.id===c.id||(
    dist(x,camp)<=9&&level(x,kind)>=48&&level(x,kind)>=Math.max(level(x,kind==='food'?'water':'food'),x.fatigue)));
}
function winner(p,list,kind){
  const score=c=>{
    const need=level(c,kind);
    if(need>=75)return 1000+need;
    if(p.social.rule.kind==='contribution')return cap(contributions(p,c),0,30)*1.1+need;
    if(p.social.rule.kind==='rotation')return need-cap(received(p,c),0,30)*1.5;
    return need;
  };
  return [...list].sort((a,b)=>score(b)-score(a)||a.id.localeCompare(b.id))[0];
}
function canWithdraw(w,p,c,kind){
  const s=p.social;
  if(!s||!kinds.includes(kind)||(p.community?.stock?.[kind]?.length||0)!==1)return true;
  const list=contenders(w,p,c,kind);
  if(list.length<2)return true;
  const first=winner(p,list,kind);
  if(!first||first.id===c.id)return true;
  // Needs above safety threshold are never deferred, even if the rule would prefer another.
  if(level(c,kind)>=75)return true;
  const key=[c.id,first.id].sort().join('.');
  const recent=s.log.some(e=>e.kind==='contest'&&e.resource===kind&&w.tick-e.tick<30&&
    [e.actor,e.peer].sort().join('.')===key);
  if(!recent){
    const e={kind:'contest',tick:w.tick,actor:c.id,peer:first.id,resource:kind};
    s.contests=inc(s.contests);s.lastContest={tick:w.tick,actor:c.id,peer:first.id,resource:kind};
    update(s,c.id,first.id,-3,'conflicts');record(s,e);
  }
  return false;
}
// Contribution history only biases a job choice; no permanent caste, no mandatory work.
function priority(w,p,c,kind){
  if(!p.social||!kinds.includes(kind))return 0;
  const a=p.community?.accounts?.[c.id]||{},other=kind==='food'?'water':'food';
  return cap((count(a[kind])-count(a[other]))*.04,-.6,.6);
}
function action(w,p,c,walk){return false}
function chooseVote(p,c,kind){
  // Individuals respond to their own shortage, contribution and aid histories.
  if(Math.max(c.hunger,c.thirst)>=55)return 'need';
  const contribution=contributions(p,c),aid=received(p,c);
  if(contribution>=4&&contribution>aid*1.5)return 'contribution';
  if(aid>=2&&aid>contribution)return 'rotation';
  return 'need';
}
function meeting(w,p){
  const s=p.social,c=s.lastContest,camp=w.life?.camp;
  if(!c||!camp||w.tick-c.tick>240||w.tick%30!==0||s.lastMeeting!==null&&w.tick-s.lastMeeting<90)return;
  const members=p.members.filter(x=>w.tick-x.born>=360&&dist(x,camp)<=24&&Math.max(x.hunger,x.thirst,x.fatigue)<75);
  // The vote is only a local meeting with at least two distinct adults.
  if(members.length<2)return;
  const votes=members.map(x=>({id:x.id,rule:chooseVote(p,x,c.resource)}));
  const elected=rules.find(k=>votes.filter(v=>v.rule===k).length>members.length/2);
  s.lastMeeting=w.tick;
  if(!elected)return;
  s.rule={kind:elected,since:w.tick};s.agreements=inc(s.agreements);
  record(s,{kind:'agreement',tick:w.tick,rule:elected,voters:votes.filter(v=>v.rule===elected).map(v=>v.id)});
  s.lastContest=null;
}
function after(w,p){
  const s=p.social,e=p.community;if(!s||!e)return;
  const ids=living(p.members);
  for(const key of Object.keys(s.relations)){
    const [from,to]=key.split('.');if(!ids.has(from)||!ids.has(to))delete s.relations[key];
  }
  // A ledger can contain identical transfers in one tick. Ordinal keys distinguish them.
  const latest=[];
  // The economy ledger is newest-first. Skip its old prefix in O(new events), not O(history) every tick.
  if(Array.isArray(e.log))for(const item of e.log.slice(0,96)){if(item?.tick<s.cursor)break;latest.push(item)}
  const ordinal=new Map(),keys=new Set(s.seen),observed=[];
  for(const event of [...latest].reverse()){
    if(!event||!saneTick(event.tick,w.tick)||event.tick<s.cursor||event.tick<=s.since)continue;
    if(!['take','teach'].includes(event.kind)||!kinds.includes(event.resource)||!ids.has(event.actor)||!ids.has(event.source)||event.actor===event.source)continue;
    const prefix=JSON.stringify([event.tick,event.kind,event.actor,event.source,event.resource]);
    const n=(ordinal.get(prefix)||0)+1;ordinal.set(prefix,n);
    const key=prefix+'#'+n;if(keys.has(key))continue;
    keys.add(key);observed.push(key);
    if(event.kind==='take'){
      update(s,event.actor,event.source,8,'help');s.exchanges=inc(s.exchanges);
      record(s,{kind:'transfer',tick:event.tick,actor:event.actor,peer:event.source,resource:event.resource});
    }else{
      update(s,event.actor,event.source,5,'lessons');
      record(s,{kind:'lesson',tick:event.tick,actor:event.actor,peer:event.source,resource:event.resource});
    }
  }
  if(w.tick>s.cursor){
    s.cursor=w.tick;s.seen=observed.filter(k=>k.startsWith('['+w.tick+',')).slice(-96);
  }else s.seen=[...keys].slice(-96);
  meeting(w,p);
}
function summary(p,c){
  const s=p.social;if(!s||!c)return [];
  return Object.entries(s.relations).filter(([k])=>k.startsWith(c.id+'.'))
    .map(([k,v])=>({id:k.split('.')[1],...v})).sort((a,b)=>b.trust-a.trust);
}
const api={restore,action,after,canWithdraw,priority,summary};root.GenesisSociety=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
