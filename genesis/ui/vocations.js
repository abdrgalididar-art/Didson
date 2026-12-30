/* Genesis 16.0: adaptable vocations learned from actual completed actions. */
(function(root){
'use strict';
const skills=['cooking','gardening','crafting','research','hauling','building'];
const ids=members=>new Set(['A','B',...(Array.isArray(members)?members:[]).map(x=>x.id).filter(valid)]);
const valid=id=>id==='A'||id==='B'||typeof id==='string'&&/^C[1-9][0-9]{0,5}$/.test(id);
const cap=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const count=x=>Number.isSafeInteger(x)&&x>=0?Math.min(1000000,x):0;
const validTick=(n,t)=>Number.isSafeInteger(n)&&n>=0&&n<=t;
const tracks=['haul','farm','repair','research','prototype','plant','water','harvest','cook'];
const freshSkill=t=>({experience:0,practice:0,evaluated:t,last:null});
function empty(t){
  return {role:null,since:t,changes:0,skills:Object.fromEntries(skills.map(k=>[k,freshSkill(t)])),baseline:null};
}
function restore(old,tick,members){
  const out={profiles:{},log:[],changes:count(old?.changes),tick};
  for(const id of ids(members)){
    const raw=old?.profiles?.[id],p=empty(tick);
    if(raw){
      p.role=skills.includes(raw.role)?raw.role:null;
      p.since=validTick(raw.since,tick)?raw.since:tick;p.changes=count(raw.changes);
      for(const k of skills){
        const s=raw.skills?.[k];if(!s)continue;
        p.skills[k]={experience:count(s.experience),practice:Number.isFinite(s.practice)?cap(s.practice,0,30):0,
          evaluated:validTick(s.evaluated,tick)?s.evaluated:tick,last:validTick(s.last,tick)?s.last:null};
        // An unsupported imported practice score cannot exceed recorded experience.
        p.skills[k].practice=Math.min(p.skills[k].practice,p.skills[k].experience);
        if(p.skills[k].experience===0)p.skills[k].last=null;
      }
      if(raw.baseline&&tracks.every(k=>Number.isSafeInteger(raw.baseline[k])&&raw.baseline[k]>=0))
        p.baseline=Object.fromEntries(tracks.map(k=>[k,count(raw.baseline[k])]));
      if(p.role&&!p.skills[p.role].experience)p.role=null;
    }
    out.profiles[id]=p;
  }
  for(const e of (Array.isArray(old?.log)?old.log.slice(0,24):[])){
    if(!e||!valid(e.id)||!validTick(e.tick,tick)||!skills.includes(e.skill)&&e.skill!==null)continue;
    out.log.push({id:e.id,tick:e.tick,skill:e.skill});
  }
  return out;
}
function practice(s,tick){
  // A half-life of 1,800 world ticks gradually weakens a long unused preference.
  return s.practice*Math.pow(.5,Math.max(0,tick-s.evaluated)/1800);
}
function updateRole(v,id,p,tick){
  const ranked=skills.map(k=>[k,practice(p.skills[k],tick)]).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
  let next=ranked[0][1]>=1.8?ranked[0][0]:null;
  // A developing specialty survives pauses and isolated work in another field.
  // Repeated practice elsewhere or sustained disuse can still change it.
  if(p.role&&next!==p.role){
    const current=practice(p.skills[p.role],tick);
    const margin=tick-p.since<600?2.5:1.15;
    if(current>=.95&&(!next||ranked[0][1]-current<margin))next=p.role;
  }
  if(next===p.role)return;
  p.role=next;p.since=tick;p.changes=Math.min(1000000,p.changes+1);v.changes=Math.min(1000000,v.changes+1);
  v.log.unshift({id,tick,skill:next});v.log.length=Math.min(24,v.log.length);
}
function get(v,id,tick){return v.profiles[id]||(v.profiles[id]=empty(tick))}
function record(w,p,id,skill,units=1){
  if(!p?.vocations||!ids(p.members).has(id)||!skills.includes(skill)||!Number.isSafeInteger(units)||units<1)return false;
  const v=p.vocations,tick=w.tick,profile=get(v,id,tick),s=profile.skills[skill];
  const n=Math.min(10,units);
  if(!validTick(tick,tick)||tick<s.evaluated)return false;
  s.practice=Math.min(30,practice(s,tick)+n);s.evaluated=tick;s.last=tick;
  s.experience=Math.min(1000000,s.experience+n);v.tick=tick;
  updateRole(v,id,profile,tick);
  root.GenesisLegacy?.practiced(w,id,skill);
  root.GenesisCharacter?.practice(w,id,skill);
  const a=agent(w,p,id),nearHearth=skill!=='cooking'||w.town?.sites?.some(h=>h.kind==='hearth'&&Math.hypot(a.x-h.x,a.y-h.y)<=15);
  if(nearHearth)root.GenesisApprentice?.demonstrate(w,p,id,skill);return true;
}
function evidence(w,p,id){
  const founder=id==='A'||id==='B',l=w.life?.labor?.[id]||{},a=p.community?.accounts?.[id]||{},r=p.invention?.books?.[id]||{},f=w.life?.foodSystem?.skills?.[id]||{};
  return {haul:Math.min(1000000,count(founder?l.food:a.food)+count(founder?l.water:a.water)),
    farm:founder?count(l.farm):0,repair:founder?count(l.repair):0,
    research:count(r.completed),prototype:count(r.improved),
    plant:count(f.plant),water:count(f.water),harvest:count(f.harvest),cook:count(f.cook)};
}
const maps={haul:'hauling',farm:'gardening',repair:'crafting',research:'research',prototype:'crafting',
  plant:'gardening',water:'gardening',harvest:'gardening',cook:'cooking'};
function after(w,p){
  if(!p)return;
  const v=p.vocations||(p.vocations=restore(null,w.tick,p.members));
  const living=ids(p.members);v.tick=w.tick;
  for(const id of Object.keys(v.profiles))if(!living.has(id))delete v.profiles[id];
  for(const id of living){
    const profile=get(v,id,w.tick),now=evidence(w,p,id),prev=profile.baseline;
    // Establish a baseline on old-world import, never invent previous completed work.
    if(prev)for(const k of tracks){
      const difference=now[k]-prev[k];
      if(difference>0&&difference<=20)record(w,p,id,maps[k],difference);
    }
    profile.baseline=now;
    if(w.tick%120===0)updateRole(v,id,profile,w.tick);
  }
}
function agent(w,p,id){return id==='A'?w:id==='B'?w.peer:p?.members?.find(c=>c.id===id)}
function score(w,p,id,skill){
  const v=p?.vocations,pr=v?.profiles[id],a=agent(w,p,id);
  if(!pr||!skills.includes(skill)||!a||Math.max(a.hunger||0,a.thirst||0,a.fatigue||0)>=48)return 0;
  // A skilled inhabitant receives a modest preference, never an exclusive job.
  return cap(practice(pr.skills[skill],w.tick)*.23+(root.GenesisApprentice?.score(w,p,id,skill)||0),0,6);
}
function profile(p,id,tick=p?.vocations?.tick||0){
  const pr=p?.vocations?.profiles[id];if(!pr)return null;
  const values=Object.fromEntries(skills.map(k=>{const r=pr.skills[k];return [k,{experience:r.experience,
    practice:Math.round(practice(r,tick)*10)/10,last:r.last}]}));
  return {role:pr.role,since:pr.since,changes:pr.changes,skills:values,
    motivation:pr.role?Math.round(cap(practice(pr.skills[pr.role],tick)/30*100,0,100)):0};
}
const api={restore,record,after,score,profile,skills};root.GenesisVocations=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
