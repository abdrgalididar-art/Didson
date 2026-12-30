/* Genesis 18.0: local apprenticeship; witnessed practice is not completed work. */
(function(root){
'use strict';
const skills=['cooking','gardening','crafting','research','hauling','building'];
const cap=(x,a,b)=>Math.min(b,Math.max(a,x));
const count=x=>Number.isSafeInteger(x)&&x>=0?Math.min(1000000,x):0;
const valid=id=>id==='A'||id==='B'||typeof id==='string'&&/^C[1-9][0-9]{0,5}$/.test(id);
const living=members=>new Set(['A','B',...(Array.isArray(members)?members:[]).map(x=>x.id).filter(valid)]);
const tickOK=(n,t)=>Number.isSafeInteger(n)&&n>=0&&n<=t;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const ready=a=>a&&[a.x,a.y,a.hunger,a.thirst,a.fatigue].every(Number.isFinite)&&Math.max(a.hunger,a.thirst,a.fatigue)<48&&(a.health??100)>0;
const agent=(w,p,id)=>id==='A'?w:id==='B'?w.peer:p?.members?.find(c=>c.id===id);
const actual=(p,id,k)=>p.vocations?.profiles?.[id]?.skills?.[k];
const empty=t=>({skills:Object.fromEntries(skills.map(k=>[k,{lessons:0,retained:0,evaluated:t,last:null,mentor:null,family:0,fromGenerations:0}])),next:t,plan:null});
function restore(old,tick,members){
 const ids=living(members),v={profiles:{},demos:[],log:[],lessons:count(old?.lessons),family:count(old?.family),generations:count(old?.generations),tick};
 for(const id of ids){
  const raw=old?.profiles?.[id],p=empty(tick);
  if(raw){
   for(const k of skills){
    const s=raw.skills?.[k];if(!s)continue;
    const lessons=count(s.lessons);
    p.skills[k]={lessons,retained:Number.isFinite(s.retained)?cap(s.retained,0,Math.min(12,lessons)):0,
      evaluated:tickOK(s.evaluated,tick)?s.evaluated:tick,last:lessons&&tickOK(s.last,tick)?s.last:null,
      mentor:lessons&&valid(s.mentor)&&s.mentor!==id?s.mentor:null,family:Math.min(lessons,count(s.family)),
      fromGenerations:Math.min(lessons,count(s.fromGenerations))};
   }
   p.next=Number.isSafeInteger(raw.next)?cap(raw.next,tick-600,tick+600):tick;
   const q=raw.plan;
   if(q&&ids.has(q.mentor)&&q.mentor!==id&&skills.includes(q.skill)&&tickOK(q.start,tick)&&tick-q.start<90)
    p.plan={mentor:q.mentor,skill:q.skill,start:q.start};
  }
  v.profiles[id]=p;
 }
 for(const d of (Array.isArray(old?.demos)?old.demos.slice(0,48):[])){
  if(d&&ids.has(d.teacher)&&skills.includes(d.skill)&&tickOK(d.tick,tick)&&tick-d.tick<=360&&
    Number.isFinite(d.x)&&Number.isFinite(d.y)&&d.x>=0&&d.x<=360&&d.y>=0&&d.y<=280)
   v.demos.push({teacher:d.teacher,skill:d.skill,tick:d.tick,x:d.x,y:d.y});
 }
 for(const e of (Array.isArray(old?.log)?old.log.slice(0,48):[])){
  if(!e||!valid(e.learner)||!valid(e.teacher)||e.learner===e.teacher||!skills.includes(e.skill)||!tickOK(e.tick,tick))continue;
  v.log.push({learner:e.learner,teacher:e.teacher,skill:e.skill,tick:e.tick,family:e.family===true,across:e.across===true});
 }
 return v;
}
const get=(v,id,t)=>v.profiles[id]||(v.profiles[id]=empty(t));
const memory=(s,t)=>s.retained*Math.pow(.5,Math.max(0,t-s.evaluated)/2400);
function demonstrate(w,p,teacher,skill){
 const v=p?.apprentice,tick=w.tick;
 if(!v||!valid(teacher)||!skills.includes(skill)||!living(p.members).has(teacher)||!tickOK(tick,tick))return false;
 const master=agent(w,p,teacher),physical=actual(p,teacher,skill);
 // This hook belongs only after an actual Vocation.record. A lesson cannot trigger itself.
 if(!master||![master.x,master.y].every(Number.isFinite)||master.x<0||master.x>360||master.y<0||master.y>280||
   (master.health??100)<=0||!physical||physical.experience<2||physical.last!==tick)return false;
 // Completed civic projects may credit earlier contributors; absent workers cannot demonstrate remotely.
 if(skill==='building'&&w.life?.camp&&distance(master,w.life.camp)>24)return false;
 if(v.demos.some(d=>d.teacher===teacher&&d.skill===skill&&d.tick===tick))return false;
 v.demos.unshift({teacher,skill,tick,x:master.x,y:master.y});v.demos.length=Math.min(48,v.demos.length);
 v.tick=tick;
 const candidates=[];
 for(const id of living(p.members)){
  if(id===teacher)continue;
  const a=agent(w,p,id);if(!ready(a)||distance(a,master)>15)continue;
  const pr=get(v,id,tick),s=pr.skills[skill],own=actual(p,id,skill);
  if(s.last!==null&&tick-s.last<18)continue;
  // Teacher must be more experienced in mastered physical practice, not just hearsay.
  if((own?.experience||0)+memory(s,tick)*.25>=physical.experience||s.lessons>=1000000)continue;
  const family=a.parent===teacher,plan=pr.plan?.mentor===teacher&&pr.plan.skill===skill;
  candidates.push({id,a,pr,s,family,rank:(root.GenesisCharacter?.audience(w,teacher,id,skill,own?.experience||0)||0)+(plan?20:0)+(family?10:0)-distance(a,master)-memory(s,tick)});
 }
 if(!candidates.length)return false;
 candidates.sort((a,b)=>b.rank-a.rank||a.id.localeCompare(b.id));
 const q=candidates[0],{s,a,id,pr,family}=q;
 s.retained=Math.min(12,memory(s,tick)+1);s.evaluated=tick;s.last=tick;s.mentor=teacher;
 s.lessons=Math.min(1000000,s.lessons+1);if(family)s.family=Math.min(s.lessons,s.family+1);
 const across=(a.generation||0)>(master.generation||0);
 if(across)s.fromGenerations=Math.min(s.lessons,s.fromGenerations+1);
 v.lessons=Math.min(1000000,v.lessons+1);if(family)v.family=Math.min(1000000,v.family+1);if(across)v.generations=Math.min(1000000,v.generations+1);
 root.GenesisCharacter?.lesson(w,teacher,id,skill);
 v.log.unshift({learner:id,teacher,skill,tick,family,across});v.log.length=Math.min(48,v.log.length);
 // One exposure ended this voluntary pursuit; future actual work remains a free choice.
 if(pr.plan?.mentor===teacher&&pr.plan.skill===skill){pr.plan=null;pr.next=tick+90;}
 return true;
}
function eligible(w,p,c,d){
 const master=agent(w,p,d.teacher),own=actual(p,c.id,d.skill),teacher=actual(p,d.teacher,d.skill);
 if(!ready(master)||!teacher||teacher.experience<2||d.teacher===c.id||w.tick-d.tick>360||distance(c,master)>110)return false;
 const learner=p.apprentice.profiles[c.id]?.skills[d.skill];
 return (own?.experience||0)+(learner?memory(learner,w.tick)*.25:0)<teacher.experience;
}
function action(w,p,c,walk){
 const v=p?.apprentice;
 if(!v||!ready(c)||!valid(c.id)||typeof walk!=='function')return false;
 if(p.community?.jobs?.[c.id]||p.invention?.jobs?.[c.id]||p.culture?.jobs?.[c.id])return false;
 const pr=get(v,c.id,w.tick);
 if(pr.plan){
  const q=pr.plan,teacher=agent(w,p,q.mentor),demo=v.demos.find(x=>x.teacher===q.mentor&&x.skill===q.skill);
  if(!teacher||!demo||!eligible(w,p,c,demo)||w.tick-q.start>=90){pr.plan=null;pr.next=w.tick+60;return false}
  c.goal='explore';
  if(distance(c,teacher)<=15){
   // Never wait indefinitely; return control to another activity, and observe only actual future work.
   if(w.tick-q.start>24){pr.plan=null;pr.next=w.tick+45;}
   return false;
  }
  walk(c,teacher);return true;
 }
 if(w.tick<pr.next||(w.tick+c.born)%12!==0)return false;
 pr.next=w.tick+90;
 const available=v.demos.filter(d=>eligible(w,p,c,d));
 const best=available.map(d=>{const m=agent(w,p,d.teacher),s=pr.skills[d.skill],family=c.parent===d.teacher;
  return {d,rank:(root.GenesisCharacter?.interest(w,c.id,d.skill)||0)+(family?20:0)+Math.min(15,actual(p,d.teacher,d.skill).experience)-distance(c,m)*.12-memory(s,w.tick)+(w.tick-d.tick<90?5:0)};
 }).sort((a,b)=>b.rank-a.rank)[0]?.d;
 if(!best)return false;
 pr.plan={mentor:best.teacher,skill:best.skill,start:w.tick};
 return action(w,p,c,walk);
}
function after(w,p){
 const v=p?.apprentice;if(!v)return;v.tick=w.tick;
 const ids=living(p.members);
 for(const id of Object.keys(v.profiles))if(!ids.has(id))delete v.profiles[id];
 for(const id of ids){
  const pr=get(v,id,w.tick),q=pr.plan;
  if(q&&(!ids.has(q.mentor)||w.tick-q.start>=90)){pr.plan=null;pr.next=w.tick+60;}
 }
 if(w.tick%30===0)v.demos=v.demos.filter(d=>ids.has(d.teacher)&&w.tick-d.tick<=360).slice(0,48);
}
function score(w,p,id,skill){
 const a=agent(w,p,id),s=p?.apprentice?.profiles[id]?.skills[skill];
 if(!ready(a)||!s||!skills.includes(skill))return 0;
 return cap(memory(s,w.tick)*.2,0,2.4);
}
function profile(p,id,tick=p?.apprentice?.tick||0){
 const pr=p?.apprentice?.profiles[id];if(!pr)return null;
 return {skills:Object.fromEntries(skills.map(k=>{const s=pr.skills[k];return [k,{lessons:s.lessons,practice:Math.round(memory(s,tick)*10)/10,last:s.last,mentor:s.mentor,family:s.family,fromGenerations:s.fromGenerations}]})),
  plan:pr.plan?{...pr.plan}:null};
}
const api={restore,demonstrate,action,after,score,profile};root.GenesisApprentice=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
