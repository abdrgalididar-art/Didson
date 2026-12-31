// Genesis 900. An event program has a trigger, preferred raw material, charge,
// recovery in days and 2–4 ordered effects. No strings from saves become code.
(function(g){
'use strict';
const rows=(n,f)=>Array.from({length:n},(_,i)=>f(i)),copy=x=>JSON.parse(JSON.stringify(x));
const names=['Ловушка','Водосборник','Навес','Верстак','Школа','Сушильня','Лазарет'];
const parts=['для припасов','с желобом','с лежанкой','с тисками','с доской','со стеллажом','с аптечкой'];
const actions=['Добыть пищу','Набрать воду','Вернуть силы','Починить инструмент','Научить соседа','Заготовить сырьё','Лечить жителя'];
const results=['еда','вода','силы','прочность','опыт ученика','сырьё','здоровье'];
const triggers=['Начало дня','Возвращение с грузом','День или доставка','После работы другого изобретения'];
const codes=['forage','collectWater','rest','repair','teach','gather','treat'];
const materials=['лоза','кора','тростник','дерево','глина','ткань'];
const title=r=>names[r[4]]+' '+parts[r[5]],key=r=>r.join('');
const int=(n,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
const valid=r=>Array.isArray(r)&&r.length>=6&&r.length<=8&&r.every((v,i)=>int(v,[3,5,3,4][i]??6))&&r[2]>0&&r[3]>0&&new Set(r.slice(4)).size===r.length-4;
const validSet=p=>Array.isArray(p)&&p.length<=4&&p.every(valid)&&(!p.length||p.some(r=>r[0]!==3))&&new Set(p.map(key)).size===p.length;
function program(){
 return g.World800?.plan?.crafts||g.GenesisGenome?.current?.crafts||[]
}
// This source is also emitted independently by the Android compiler.
// Only the interpreter runs in the parent. No eval or downloaded JavaScript.
function source(p){
 if(!validSet(p))throw Error('Некорректная программа');
 const functions=p.map((r,i)=>{
  const test=['event===0','event===1','event<2','event===2'][r[0]];
  return 'function device'+(i+1)+'(event, cell, tools) {\n'+
   '  if (!('+test+') || !cell.charge('+r[2]+')) return false;\n'+
   '  if (!cell.material('+r[1]+')) return false;\n'+
   r.slice(4).map(k=>'  if (tools.'+codes[k]+'()) return cell.commit('+r[3]+', '+k+');').join('\n')+'\n  return false;\n}'
 });
 return "'use strict';\n"+functions.join('\n\n')+'\nglobalThis.Devices900=['+p.map((_,i)=>'device'+(i+1)).join(',')+'];\n'
}
function interpret(r,e,c,t){
 if(!(r[0]===2?e<2:e===(r[0]===3?2:r[0]))||!c.charge(r[2])||!c.material(r[1]))return false;
 for(const k of r.slice(4))if(t[codes[k]]())return c.commit(r[3],k);
 return false
}
function state(w,p){
 const book=w.crafts900||(w.crafts900={total:0,spent:0,linked:0,modules:[],log:[]});
 if(p.length!==book.modules.length||p.some((r,j)=>book.modules[j].id!==key(r))){
  book.modules=p.map(r=>book.modules.find(m=>m.id===key(r))||{
   id:key(r),since:w.day,uses:0,parts:0,visits:0,output:rows(7,()=>0),sites:rows(8,()=>null)
  })
 }
 return book
}
function validate(w,check){
 const b=w.crafts900;
 const counter=n=>int(n,1000000000),good=id=>typeof id==='string'&&/^[0-9]{6,8}$/.test(id)&&valid(id.split('').map(Number));
 const actor=s=>typeof s==='string'&&/^(A|B|[UCI][0-9]{1,7}|P[012])$/.test(s);
 const index=n=>int(n,w.homes.length-1);
 check(w.v===600&&b&&counter(b.total)&&counter(b.spent)&&b.spent<=w.spent&&counter(b.linked)&&b.linked<=b.total&&Array.isArray(b.modules)&&b.modules.length<=4&&Array.isArray(b.log)&&b.log.length<=32,'craft ledger');
 const seen=new Set();
 for(const a of b.modules){
  check(a&&good(a.id)&&!seen.has(a.id)&&int(a.since,w.day)&&int(a.uses,b.total)&&int(a.parts,b.spent)&&counter(a.visits)&&a.uses<=a.visits,'craft module');
  seen.add(a.id);
  check(Array.isArray(a.output)&&a.output.length===7&&a.output.every(counter)&&Array.isArray(a.sites)&&a.sites.length===8,'craft output');
  let count=0;
  for(const v of a.sites)if(v!==null){
   check(v&&int(v.power,3)&&int(v.ready,w.day+4)&&int(v.life,9)&&counter(v.uses)&&int(v.mat,5)&&actor(v.by)&&int(v.last,w.day),'craft cell');count+=v.uses
  }
  check(count===a.uses,'craft counter')
 }
 for(const t of b.log)check(t&&good(t.id)&&actor(t.by)&&actor(t.target)&&index(t.home)&&int(t.day,w.day)&&int(t.mat,5)&&int(t.op,6)&&int(t.event,2)&&int(t.amount,12)&&int(t.item,w.issued)&&typeof t.gift==='boolean','craft event')
}
function engine({unit,remember,note,label,physical}){
 function fire(w,h,e,carrier){
  if(!w.tech||w.v!==600||w.ended||!h.active)return;
  const p=program();if(!p.length)return;
  const group=w.people.filter(x=>x.home===h.i&&x.age>=3&&x.health>0);
  if(!group.length)return;
  const b=state(w,p);
  function run(r,j,event){
   const m=b.modules[j],i=h.i;
   if(event===2&&r[0]!==3||event<2&&r[0]===3)return false;
   const a=carrier&&group.includes(carrier)?carrier:group.reduce((x,y)=>x.skill[2]>=y.skill[2]?x:y);
   const v=m.sites[i]||(m.sites[i]={power:0,ready:0,life:0,uses:0,mat:r[1],by:a.id,last:w.day});
   if(w.day<v.ready)return false;
   let raw=null,amount=1,who=a;
   const cell={
    charge(n){m.visits++;v.power=Math.min(n,v.power+1);return v.power===n},
    material(k){
     if(v.life)return true;
     const units=h.bin[2].filter(u=>!u.special);
     raw=units.find(u=>u.by==='игрок')||units.find(u=>u.mat===k)||units[0];
     return !!raw&&(raw.by==='игрок'||units.length>1&&!h.projects.length)
    },
    commit(delay,k){
     if(raw){
      h.bin[2].splice(h.bin[2].indexOf(raw),1);w.spent++;b.spent++;m.parts++;
      v.by=a.id;v.mat=raw.mat;v.life=raw.mat===r[1]?9:6;remember(a,2)
     }
     v.life--;v.uses++;v.power=0;v.ready=w.day+delay;v.last=w.day;m.uses++;m.output[k]+=amount;b.total++;
     if(event===2)b.linked++;
     b.log.unshift({id:m.id,by:a.id,target:who.id,home:i,day:w.day,mat:v.mat,op:k,event,amount,item:raw?.n||0,gift:raw?.by==='игрок'});
     if(b.log.length>32)b.log.pop();
     if(v.uses===1||raw||event===2)note(w,'craft',h.name+' · '+label(a)+' · '+title(r)+' · '+results[k]+' +'+amount,a.id,i);
     return true
    }
   };
   function extract(k){
    if(!h.wild[k]||h.bin[k].length>=Math.min(h.limit,k===2?5:group.length*2+3))return false;
    h.wild[k]--;h.bin[k].push(unit(w,k,i,a.id,k===2?(w.day+h.i+r[1])%6:0,'device-'+m.id));return true
   }
   const tools={
    forage(){return extract(0)},collectWater(){return extract(1)},gather(){return extract(2)},
    rest(){
     const tired=group.reduce((x,y)=>x.energy<y.energy?x:y);if(tired.energy>88)return false;
     who=tired;who.energy+=12;amount=12;return true
    },
    repair(){
     const t=h.tools.find(o=>o.proved&&!o.held&&o.hp>0&&o.hp<physical(o.parts).life);
     if(!t)return false;t.hp++;return true
    },
    teach(){
     if(!w.teach)return false;
     const student=group.find(o=>o.id!==a.id&&o.skill[2]<a.skill[2]);
     if(!student)return false;who=student;remember(who,2);return true
    },
    treat(){
     const sick=group.find(o=>o.health<7);if(!sick||h.bin[0].length<=group.length+1)return false;
     const at=h.bin[0].findIndex(x=>!x.special);if(at<0)return false;
     h.bin[0].splice(at,1);w.spent++;who=sick;who.health++;return true
    }
   };
   return g.World800?g.Devices900[j](event,cell,tools):interpret(r,event,cell,tools)
  }
  // The second pass only accepts a pulse, so a machine cannot recursively fire itself.
  let pulse=false;
  for(let j=0;j<p.length;j++)if(run(p[j],j,e))pulse=true;
  if(pulse)for(let j=0;j<p.length;j++)if(p[j][0]===3)run(p[j],j,2)
 }
 return {fire,validate}
}

// A small learned value model. Input is the current settlement and a variable
// program. Predicted usefulness selects finalists from fresh, unseen proposals.
const width=26,hidden=12;
const sigmoid=x=>Math.tanh(x),cap=x=>Math.max(-4,Math.min(4,x));
function net(seed){
 let k=seed;
 const weight=()=>{k=(Math.imul(k,1664525)+1013904223)>>>0;return (k/4294967296-.5)*.48};
 return {a:rows(hidden,()=>rows(width+1,weight)),b:rows(hidden+1,weight),steps:0}
}
function validNet(n){
 const ok=(a,len)=>Array.isArray(a)&&a.length===len&&a.every(x=>Number.isFinite(x)&&Math.abs(x)<=4);
 return n&&int(n.steps)&&Array.isArray(n.a)&&n.a.length===hidden&&n.a.every(a=>ok(a,width+1))&&ok(n.b,hidden+1)
}
function features(r,ctx){
 const q=rows(7,i=>{const j=r.slice(4).indexOf(i);return j<0?0:1/(j+1)});
 return [r[2]/3,r[3]/4,ctx.mats[r[1]],...rows(4,i=>+(r[0]===i)),...q,...ctx.need,...rows(5,i=>q[i]*ctx.need[i])]
}
function value(n,x,goal){
 const dot=(row,xx)=>row.slice(1).reduce((s,t,j)=>s+t*xx[j],row[0]);
 const h=n.a.map(row=>sigmoid(dot(row,x))),y=sigmoid(dot(n.b,h));
 if(goal!==undefined){
  const gain=.042*(goal-y)*(1-y*y);
  for(let i=0;i<hidden;i++){
   const dh=gain*n.b[i+1]*(1-h[i]*h[i]);
   n.a[i][0]=cap(n.a[i][0]+dh);
   for(let j=0;j<width;j++)n.a[i][j+1]=cap(n.a[i][j+1]+dh*x[j]);
   n.b[i+1]=cap(n.b[i+1]+gain*h[i])
  }
  n.b[0]=cap(n.b[0]+gain);n.steps++
 }
 return y
}
function context(w){
 const mats=rows(6,()=>0),need=rows(7,()=>0);
 let count=0;
 for(const h of w.homes)if(h.active){
  const list=w.people.filter(o=>o.home===h.i);
  if(!list.length)continue;
  count++;
  for(const t of h.bin[2])if(!t.special)mats[t.mat]+=t.by==='игрок'?4:1;
  for(const i of [0,1])need[i]+=Math.max(.08,1-h.bin[i].length/(list.length*3+2))*(h.wild[i]?1:.3);
  need[2]+=list.filter(x=>x.energy<72).length/list.length;
  need[3]+=h.tools.some(t=>t.used&&t.hp>0)?.95:.12;
  need[4]+=list.length>1?.66:.18;
  need[5]+=Math.max(.1,1-h.bin[2].length/7);
  need[6]+=list.some(x=>x.health<7)?1:.06
 }
 for(const t of w.loose)if(t.item.k===2&&!t.item.special)mats[t.item.mat]+=3;
 return {mats:mats.map(n=>n/Math.max(1,...mats)),need:need.map(n=>n/Math.max(count,1))}
}
// A compact workbench, not a substitute for the paired full-game trial.
// Simulate charge, material wear and fallback actions on common event streams.
function bench(r,ctx,data){
 let score=0,power=0,life=0,wait=0;
 for(const row of data){
  if(row.day<wait)continue;
  const cell={
   charge(n){power=Math.min(n,power+1);return power===n},
   material(){return life>0||row.raw<.48+ctx.mats[r[1]]*.33},
   commit(d,k){
    if(!life){life=6;score-=1.4}
    life--;power=0;wait=row.day+d;
    score+=.24+ctx.need[k];return true
   }
  };
  interpret(r,row.event,cell,row.ops)
 }
 return Math.tanh((score-4)/10)
}
function invent(w,parent=[],counter=0,prior=null,learning=true){
 if(!validSet(parent)||!int(counter))throw Error('Недопустимая линия');
 const ctx=context(w);
 let seed=(w.seed^Math.imul(counter+1,528371))>>>0;
 const random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
 const pick=n=>Math.floor(random()*n);
 const n=validNet(prior)?copy(prior):net(seed^30591),before=n.steps;
 const stream=()=>rows(16*3,i=>{
  const ops={};
  for(let j=0;j<7;j++){const ok=random()<.13+.76*ctx.need[j];ops[codes[j]]=()=>ok}
  return {event:i%3,day:Math.floor(i/3),ops,raw:random()}
 });
 const samples=[stream(),stream()],hold=stream();
 let previous=parent.slice();
 if(previous.length===4){
  // Retire one program; keep at least one independent pulse source.
  const efficiency=r=>{
   const a=w.crafts900?.modules.find(x=>x.id===key(r));
   return a?a.uses/Math.max(1,a.visits):0
  };
  const out=previous.filter(r=>validSet(previous.filter(x=>x!==r))).sort((a,b)=>efficiency(a)-efficiency(b))[0];
  previous=previous.filter(r=>r!==out)
 }
 const ids=new Set(parent.map(key));
 function create(){
  const actions=[],count=2+pick(3);
  while(actions.length<count){const k=pick(7);if(!actions.includes(k))actions.push(k)}
  const r=[pick(previous.some(x=>x[0]!==3)?4:3),pick(6),1+pick(3),1+pick(4),...actions];
  if(parent.length&&random()<.4){
   const base=parent[pick(parent.length)];
   r[1]=base[1];r[2]=base[2];
   if(!actions.includes(base[4]))r[5]=base[4]
  }
  return r
 }
 const candidates=[];
 for(let guard=0;candidates.length<96&&guard<1500;guard++){
  const r=create();
  if(ids.has(key(r))||parent.some(x=>x[4]===r[4]&&x[5]===r[5]))continue;
  ids.add(key(r));candidates.push(r)
 }
 const examples=candidates.slice(0,48).map(r=>[features(r,ctx),samples.reduce((s,v)=>s+bench(r,ctx,v),0)/2]);
 let feedback=0;
 for(const a of w.crafts900?.modules||[]){
  if(a.visits<2)continue;
  const r=a.id.split('').map(Number),reward=Math.tanh(2.3*a.uses/a.visits-.7);
  for(let j=0;j<4;j++)examples.push([features(r,ctx),reward]);
  feedback++
 }
 if(learning)for(let k=0;k<5;k++)for(const [x,y] of examples)value(n,x,y);
 const pool=candidates.slice(48).map(r=>({r,predicted:value(n,features(r,ctx))})).sort((a,b)=>b.predicted-a.predicted).slice(0,10);
 for(const q of pool){
  q.test=bench(q.r,ctx,hold);
  const novelty=previous.some(x=>x[4]===q.r[4])?-.4:0;
  q.score=q.test+.22*q.predicted+novelty+(q.r[0]===3?.33:0)
 }
 pool.sort((a,b)=>b.score-a.score);
 if(!pool.length)throw Error('Пустой отбор');
 const choices=pool.map(q=>previous.concat([q.r]));
 return {net:n,choices,report:{count:candidates.length,finalists:pool.length,training:n.steps-before,feedback,seen:w.tick,needs:ctx.need,estimates:pool.map(q=>[q.predicted,q.test])}}
}
// Reorder the actual failed design once, keeping its material and at most
// two secondary operations. Every repair is subject to the same four gates.
function revise(set,trial,parent){
 const old=set.at(-1),a=trial.before,b=trial.after;
 if(trial.ok||!valid(old)||trial.cause===6)return null;
 const loss=(k,s)=>b[k]-a[k]+25*(a[s]/Math.max(1,a.people)-b[s]/Math.max(1,b.people));
 const k=trial.cause===7?1:trial.cause===8?0:+(loss('dry','water')>=loss('lean','food'));
 const ops=[k,1-k,...old.slice(4).filter(x=>x>1)].slice(0,4);
 for(const wait of [1,2,3]){
  const patch=[2,old[1],1,wait,...ops],next=set.slice(0,-1).concat([patch]);
  if(key(patch)!==key(old)&&!parent.some(r=>key(patch)===key(r))&&validSet(next))return next
 }
 return null
}
// Feed the actual paired world trial back into the next round, even after a rejection.
// The target concerns the whole trial. It cannot attribute all gains to one module.
function feedback(n,w,r,trial){
 if(!validNet(n)||!valid(r))throw Error('Нет обучаемой программы');
 const a=trial.before,b=trial.after;
 const safety=trial.cause===undefined?0:Math.tanh((a.dry-b.dry+a.lean-b.lean)/200);
 const gain=trial.ok?Math.tanh(.2+.35*safety+.28*(b.people-a.people)+.25*(a.miss-b.miss)+.1*Math.log1p(trial.fired)+.04*(b.taught-a.taught)+.018*(b.goods-a.goods)):-.8+.16*Math.min(0,safety);
 const x=features(r,context(w));
 const start=value(n,x);
 for(let i=0;i<6;i++)value(n,x,gain);
 return {gain,start,end:value(n,x),used:trial.fired,passed:trial.ok}
}
const api={revise,feedback,names,actions,results,materials,triggers,title,key,valid,validSet,program,source,interpret,engine,context,validNet,invent,net};
g.Crafts900=api;
if(typeof module!=='undefined')module.exports=api
})(globalThis);
