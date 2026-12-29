/* Genesis 11.0: independent bounded minds. No shared neural model or fabricated experiences. */
(function(root){
'use strict';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const finite=(n,a,b,d=a)=>Number.isFinite(n)?clamp(n,a,b):d;
const integer=(n,max=1000000)=>Number.isSafeInteger(n)&&n>=0?Math.min(n,max):0;
const categories=['nature','objects','camp','social'];
const states=['food','water','rest','explore','gather'];
const hash=s=>[...String(s)].reduce((a,ch)=>(a*31+ch.charCodeAt(0))>>>0,2166136261);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const bounded=(n)=>finite(n,.5,1.5,1);
const trait=(id,k)=>.7+(hash(id+':'+k)%61)/100;
function restore(old,c,tick){
 const m={temperament:{curiosity:bounded(old?.temperament?.curiosity??c.traits?.curiosity),caution:bounded(old?.temperament?.caution??c.traits?.caution),sociability:bounded(old?.temperament?.sociability??trait(c.id,'soc')),persistence:bounded(old?.temperament?.persistence??trait(c.id,'persist'))},
  interests:Object.fromEntries(categories.map(k=>[k,finite(old?.interests?.[k],0,100,30+hash(c.id+k)%31)])),memory:[],facts:[],plan:null,completed:integer(old?.completed),failed:integer(old?.failed),relief:integer(old?.relief),learned:integer(old?.learned),goalSince:integer(old?.goalSince,tick),lastGoal:states.includes(old?.lastGoal)?old.lastGoal:'explore',wait:integer(old?.wait,200)};
 for(const x of (Array.isArray(old?.memory)?old.memory.slice(0,48):[])){if(!x||!['observe','relief','blocked','complete','work','meet'].includes(x.kind)||!Number.isSafeInteger(x.tick)||x.tick<0||x.tick>tick||typeof x.key!=='string'||x.key.length>64)continue;m.memory.push({kind:x.kind,tick:x.tick,key:x.key});}
 for(const x of (Array.isArray(old?.facts)?old.facts.slice(0,24):[])){if(!x||typeof x.key!=='string'||x.key.length>64||!categories.includes(x.category)||!Number.isFinite(x.x)||!Number.isFinite(x.y)||!Number.isSafeInteger(x.tick)||x.tick<0||x.tick>tick||m.facts.some(f=>f.key===x.key))continue;m.facts.push({key:x.key,category:x.category,x:finite(x.x,15,345),y:finite(x.y,15,265),tick:x.tick,visits:integer(x.visits,10000)});}
 const p=old?.plan;
 if(p&&typeof p.key==='string'&&p.key.length<=64&&categories.includes(p.category)&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isSafeInteger(p.start)&&p.start>=0&&p.start<=tick&&tick-p.start<=300)m.plan={key:p.key,category:p.category,x:finite(p.x,15,345),y:finite(p.y,15,265),start:p.start};
 return m;
}
function note(m,tick,kind,key){m.memory.unshift({kind,tick,key});m.memory.length=Math.min(48,m.memory.length)}
function learn(m,category,delta){m.interests[category]=clamp(m.interests[category]+delta,0,100)}
function visit(m,tick,target){
 let f=m.facts.find(x=>x.key===target.key);
 if(!f){f={key:target.key,category:target.category,x:target.x,y:target.y,tick,visits:0};m.facts.unshift(f);m.learned++;note(m,tick,'observe',target.key);}
 f.visits=Math.min(10000,f.visits+1);f.tick=tick;f.x=target.x;f.y=target.y;m.facts.sort((a,b)=>b.tick-a.tick);m.facts.length=Math.min(24,m.facts.length);
 learn(m,target.category, f.visits===1?5:1);
}
function interestTargets(w,p,c){
 const v=w.life,near=(o)=>distance(c,o)<=95;
 const targets=[{key:'grove',category:'nature',x:v.grove.x,y:v.grove.y},{key:'spring',category:'nature',x:v.spring.x,y:v.spring.y},{key:'camp',category:'camp',x:v.camp.x,y:v.camp.y}];
 // Unknown objects are only visible locally; remembered locations are hypotheses until revisited.
 for(const o of w.objects||[])if(near(o)&&Number.isInteger(o.i)){targets.push({key:'object:'+o.i+':'+(o.uid||Math.round(o.x)+'/'+Math.round(o.y)),category:'objects',x:o.x,y:o.y});}
 for(const other of p.members)if(other.id!==c.id&&near(other))targets.push({key:'meet:'+other.id,category:'social',x:other.x,y:other.y});
 return targets;
}
function choose(w,p,c){
 const m=c.mind,candidates=interestTargets(w,p,c);
 let best=null;
 for(const t of candidates){
  const f=m.facts.find(x=>x.key===t.key),novel=f?Math.min(18,(w.tick-f.tick)/30):30;
  const score=m.interests[t.category]+novel*m.temperament.curiosity-distance(c,t)*.17*m.temperament.caution-(f?.visits||0)*1.5+(t.category==='social'?m.temperament.sociability*12:0);
  if(!best||score>best.score)best={...t,score};
 }
 if(best){const {score,...target}=best;m.plan={...target,start:w.tick};}
}
function action(w,p,c,walk){
 const m=c.mind;if(!m||Math.max(c.hunger,c.thirst,c.fatigue)>=48)return false;
 if(m.plan&&w.tick-m.plan.start>Math.round(120*m.temperament.persistence)){note(m,w.tick,'blocked',m.plan.key);learn(m,m.plan.category,-4);m.failed++;m.plan=null;}
 if(!m.plan)choose(w,p,c);
 if(!m.plan)return false;
 const t=m.plan;
 // Object/social goals must still physically exist at the selected location.
 if(t.category==='objects'||t.category==='social'){
   const live=interestTargets(w,p,c).find(x=>x.key===t.key);
   if(!live){note(m,w.tick,'blocked',t.key);m.failed++;learn(m,t.category,-3);m.plan=null;return false}
   t.x=live.x;t.y=live.y;
 }
 c.goal='explore';
 if(walk(c,t)){
   visit(m,w.tick,t);note(m,w.tick,t.category==='social'?'meet':'complete',t.key);m.completed++;m.plan=null;c.observations=integer(c.observations)+1;
   c.fatigue=clamp(c.fatigue+.8,0,100);
 }
 return true;
}
function begin(c){return {hunger:c.hunger,thirst:c.thirst,fatigue:c.fatigue,food:c.food,water:c.water,goal:c.goal}}
function after(w,p,c,before){
 const m=c.mind;if(!m)return;
 if(c.goal!==m.lastGoal){m.lastGoal=c.goal;m.goalSince=w.tick;m.wait=0;}
 if(c.food>before.food||c.water>before.water||before.fatigue-c.fatigue>20){const k=c.food>before.food?'food':c.water>before.water?'water':'rest';note(m,w.tick,'relief',k);m.relief++;learn(m,k==='rest'?'camp':'nature',2);m.temperament.persistence=bounded(m.temperament.persistence+.002);m.wait=0;}
 else if(['food','water'].includes(c.goal)&&Math.max(c.hunger,c.thirst)>=70){m.wait++;if(m.wait===60){note(m,w.tick,'blocked',c.goal);learn(m,'nature',-2);m.failed++;}}
 else m.wait=0;
}
const api={restore,action,begin,after};root.GenesisPersonality=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);

