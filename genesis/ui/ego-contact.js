// The resident gets positions, clocks and visible item numbers. Neither the
// internal owner of an item nor the scheduler's identity enters this model.
(function(g){
'use strict';
const radius=18,windowTicks=480,cycle=60,near=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const sameBank=(a,b)=>(a.x>=360)===(b.x>=360);
const sees=(a,b)=>sameBank(a,b)&&near(a,b)<=76;
const point=v=>({x:Math.round(v.x),y:Math.round(v.y)});
const initial=()=>({seen:0,last:-1,place:null,results:[],heard:0,retold:0,wait:0,aim:0});
function belief(p){
 if(!p)return 0;
 const list=p.results;
 if(!list.length)return p.seen?1:0;
 const last=list.at(-1),prior=list.at(-2);
 if(last===1&&prior===1)return 3;
 if(last===1)return 2;
 if(last===2&&prior===2)return 5;
 return prior&&prior!==1?6:4
}
const thoughts=[
 'Пока я не видел, как здесь появляются вещи.',
 'Я заметил находку. Случилось бы это снова на том же месте?',
 'У нового знака появилась вещь. Совпадение? Попробую в другом месте.',
 'Я дважды менял место, и находки следовали за знаком. Кто-то меня видит?',
 'Моя догадка не сработала. Хочу проверить ещё раз.',
 'Вещи возвращаются к прежнему месту. Похоже, знак тут ни при чём.',
 'Две проверки подряд не дали ответа. Больше не буду ждать.'
];
function thought(a){
 const p=a?.inquiry;
 if(!p?.seen&&p?.heard)return 'Сосед заметил совпадение. Я хочу увидеть это сам.';
 return thoughts[belief(p)]
}
// Values are ordinal, not probabilities. Danger, dependants, skills and prior
// failed predictions can change which of three real actions wins the next turn.
function motives(w,a){
 const h=w.homes[a.home],z=w.commons.towns[h.i],p=a.inquiry;
 let family=0,n=0;
 for(const x of w.people)if(x.home===h.i){n++;if(x.parent===a.id&&x.age<9)family++}
 const food=h.bin[0].length+z.meals.length,water=h.bin[1].length+z.meals.length+z.water.length;
 const low=Math.min(food,water),need=Number(water<food);
 const doubt=(p?.results.slice(-3)||[]).filter(u=>u!==1).length;
 const seek=16+5*a.resolve+Math.min(12,a.skill[3])+Math.min(8,p?.heard||0)+Math.min(9,(p?.seen||0)*4)-doubt*4;
 const care=11+family*6+Math.min(10,Math.max(0,a.trust))+Math.max(0,2*n-low)*5+(low<n?52:0);
 const safe=8+Math.max(0,55-Math.floor(a.energy))+Math.max(0,6-a.health)*10+Math.min(9,a.failure[0]+a.failure[1]);
 const choice=a.energy<25||a.health<4?2:low<n?1:safe>Math.max(care,seek)?2:care>seek?1:0;
 return {seek,care,safe,need,choice,low,n}
}
function engine({act,finish,note,label,gather}){
 function write(w,a,event,where,serial=0){
  const c=w.contact1200;
  c.log.unshift({at:w.tick,id:a.id,event,where:point(where),serial});
  if(c.log.length>40)c.log.pop()
 }
 function end(w,a){
  const c=w.contact1200;
  if(c?.host===a.id){c.sign=null;c.host='';c.attempt=0;c.until=0;c.moved=false;
   a.inquiry.last=-1;a.inquiry.place=null;a.inquiry.aim=0}
 }
 function settle(w,code,item){
  const c=w.contact1200,s=c.sign,a=w.people.find(v=>v.id===c.host);
  if(!a||!s||!s.lit)return;
  const p=a.inquiry;
  p.results.push(code);if(p.results.length>6)p.results.shift();
  // Another witness can remember a positive observation as hearsay, never
  // as a successful personal prediction or a reason to skip the first trial.
  if(code===1){
   const b=w.people.find(x=>x!==a&&x.home===a.home&&sees(x,s)&&x.age>=3);
   if(b){
    const peer=b.inquiry??=initial();
    peer.heard=Math.min(20,peer.heard+1);p.retold++;
    write(w,b,8,s)
   }
  }
  write(w,a,code===1?3:code===2?4:5,item||s,item?.serial||0);
  note(w,'contact',label(a)+' · '+thought(a),a.id,a.home);
  c.sign=null;p.aim=0;p.wait=w.tick+cycle;
  if(c.attempt>=4||belief(p)>=5){
   write(w,a,9,s);end(w,a);
  }
 }
 function see(w,obj){
  if(w.v!==600||w.ended)return;
  const v=point(obj),serial=obj.item.n,c=w.contact1200,s=c?.sign;
  if(c?.host){
   const a=w.people.find(x=>x.id===c.host);
   // An old item, a gesture during construction, or a distant delivery is
   // not evidence. One observed event can resolve only one open prediction.
   if(a&&s?.lit&&w.tick>=s.lit&&w.tick<s.end&&serial>s.after&&sees(a,v)){
    if(near(s,v)<=radius)settle(w,1,{...v,serial});
    else if(near(s.old,v)<=radius)settle(w,2,{...v,serial})
   }
   return
  }
  const witnesses=w.people.filter(a=>a.age>=3&&sees(a,v));
  if(!witnesses.length)return;
  const ledger=w.contact1200??={host:'',attempt:0,until:0,moved:false,sign:null,log:[]};
  const ready=[];
  for(const a of witnesses){
   const p=a.inquiry??=initial();
   if(p.last>=0&&w.tick-p.last<cycle)continue;
   const repeat=p.place&&sameBank(v,p.place)&&w.tick-p.last<=960&&near(p.place,v)<=26;
   p.seen++;p.last=w.tick;p.place=v;
   if(repeat)ready.push(a)
  }
  const lead=ready.sort((a,b)=>{
   const x=motives(w,a),y=motives(w,b);
   return (y.seek-Math.max(y.care,y.safe))-(x.seek-Math.max(x.care,x.safe))
  })[0];
  if(lead){
   const p=lead.inquiry;
   ledger.host=lead.id;ledger.until=w.tick+960;ledger.attempt=0;p.wait=w.tick;p.aim=0;
   write(w,lead,1,v,serial);
   note(w,'contact',label(lead)+' · Дважды в одном месте. Что будет, если я оставлю знак подальше?',lead.id,lead.home)
  }else{
   const a=witnesses.find(x=>x.inquiry.last===w.tick);
   if(a&&!ledger.log.some(r=>r.at===w.tick&&r.event===0))write(w,a,0,v,serial)
  }
 }
 // A relocation interrupts an observation. Absence from the old village
 // cannot refute a prediction. Two witnessed replies justify trying in a
 // new settlement with the house as the new comparison point.
 function relocate(w,a,h){
  const c=w.contact1200;if(c?.host!==a.id)return;
  if(c.sign?.lit)c.attempt--;
  c.sign=null;
  const p=a.inquiry;
  if(c.attempt<2||p.results.slice(-c.attempt).filter(t=>t===1).length<2){
   write(w,a,13,h);end(w,a);return
  }
  c.moved=true;c.until=w.tick+960;p.wait=w.tick;p.aim=0;
  write(w,a,12,h);
  note(w,'contact',label(a)+' · Теперь мой дом — '+h.name+'. Если меня видят, откликнутся ли здесь?',a.id,h.i)
 }
 const anchor=(w,a,c)=>c.moved?w.homes[a.home]:a.inquiry.place;
 function location(w,a,c){
  const v=anchor(w,a,c),h=w.homes[a.home],offset=v.x>=360?360:0;
  const sites=[],past=c.log.filter(x=>x.event===2&&x.id===a.id).slice(0,3);
  for(let i=0;i<16;i++){
   const angle=(i*2+c.attempt*3+a.resolve)*Math.PI/16;
   const b=point({x:v.x+55*Math.cos(angle),y:v.y+55*Math.sin(angle)});
   if(b.x<offset+22||b.x>offset+338||b.y<23||b.y>255)continue;
   const apart=Math.min(70,...past.map(r=>near(b,r.where)));
   const value=apart+Math.min(48,near(h,b))-.66*near(h,b)-.15*near(b,a);
   sites.push({...b,value})
  }
  return sites.length?point(sites.sort((p,q)=>q.value-p.value)[0]):null
 }
 function plan(w,a,h,urgent){
  const c=w.contact1200;if(!c||c.host!==a.id||c.sign)return false;
  const p=a.inquiry;if(!p||w.tick<p.wait)return false;
  const origin=anchor(w,a,c);
  if(!sameBank(h,origin)||near(h,origin)>125){write(w,a,13,h);end(w,a);return false}
  const m=motives(w,a);
  if(urgent||m.choice===1){
   if(p.aim!==1)write(w,a,6,h);p.aim=1;
   // If a trip is already organised, preserve the normal allocation logic.
   if(!urgent&&m.low<2*m.n&&h.wild[m.need]&&h.bin[m.need].length<h.limit){
    gather(w,h,a,m.need,'Сначала пополню запас дома. Проверка знака подождёт.');return true
   }
   if(urgent||m.low<2*m.n)return false
  }
  if(m.choice===2){
   if(p.aim!==2)write(w,a,7,a);p.aim=2;
   if(a.energy<65){act(w,a,'rest',h,'Набирается сил','Мне нужен отдых перед выходом к знаку');return true}
   return false
  }
  if(m.choice===1&&p.aim===1&&w.tick-p.wait<120)return false;
  const b=location(w,a,c);if(!b){end(w,a);return false}
  c.sign={...b,old:point(origin),lit:0,end:0,after:0,watched:0};p.aim=3;
  act(w,a,'inquiry1200',b,'Выкладывает знак',c.moved?'Если меня видят, меня найдут и в новом доме.':'Хочу узнать, появится ли вещь возле меня или вернётся на прежнее место.');
  return true
 }
 function arrive(w,a){
  const c=w.contact1200,s=c.sign;
  s.lit=w.tick;s.end=w.tick+windowTicks;s.after=w.issued;
  c.attempt++;c.until=s.end+960;
  write(w,a,2,s);
  note(w,'contact',label(a)+' оставляет знак. Ждёт отклика четыре дня.',a.id,a.home);
  finish(w,a,'Я выбрал новое место. Посмотрим, что произойдёт.')
 }
 function tick(w){
  const c=w.contact1200;
  if(!c?.host)return;
  const s=c.sign;
  if(s?.lit){
   const a=w.people.find(x=>x.id===c.host);
   if(a&&sees(a,s)&&sees(a,s.old))s.watched++;
   if(w.tick>=s.end){
    if(a&&s.watched<cycle){write(w,a,14,s);end(w,a);return}
    settle(w,3,null)
   }
  }
  if(c.host&&!c.sign&&w.tick>=c.until){
   const a=w.people.find(x=>x.id===c.host);
   if(a){write(w,a,10,a);end(w,a)}
  }
 }
 function death(w,a){if(w.contact1200?.host===a.id){write(w,a,11,a);end(w,a)}}
 function validate(w,check){
  const c=w.contact1200,num=(v,m=1e12)=>Number.isSafeInteger(v)&&v>=0&&v<=m;
  const validPoint=p=>p&&num(p.x,720)&&num(p.y,280);
  const id=v=>typeof v==='string'&&/^(A|B|[UCI]\d{1,7}|P[012])$/.test(v);
  const fields=(obj,names)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).sort().join(',')===names.split(' ').sort().join(',');
  const xy=p=>fields(p,'x y')&&validPoint(p);
  let moving=0;
  for(const a of w.people){
   if(a.work?.kind==='inquiry1200'){
    moving++;
    check(c?.host===a.id&&c.sign?.lit===0&&a.work.to.x===c.sign.x&&a.work.to.y===c.sign.y&&!a.work.returning&&!a.work.load,'walk to sign')
   }
   if(a.inquiry===undefined)continue;
   const p=a.inquiry;
   check(c&&fields(p,'seen last place results heard retold wait aim')&&num(p.seen,w.totals.gifts)&&num(p.heard,20)&&num(p.retold,w.totals.gifts)&&num(p.wait,w.tick+60)&&num(p.aim,3)&&
    (p.last===-1?p.place===null:num(p.last,w.tick)&&xy(p.place)&&p.seen>0)&&Array.isArray(p.results)&&p.results.length<=6&&p.results.every(x=>[1,2,3].includes(x)),'personal evidence')
  }
  if(c===undefined)return;
  check(w.v===600&&fields(c,'host attempt until moved sign log')&&typeof c.moved==='boolean'&&num(c.attempt,4)&&num(c.until,w.tick+1440)&&Array.isArray(c.log)&&c.log.length<=40&&
   c.log.every((x,i)=>fields(x,'at id event where serial')&&num(x.at,w.tick)&&(!i||x.at<=c.log[i-1].at)&&id(x.id)&&num(x.event,14)&&xy(x.where)&&num(x.serial,w.issued)),'contact history');
  if(c.host===''){check(!moving&&!c.attempt&&!c.until&&!c.moved&&c.sign===null,'idle sign');return}
  const a=w.people.find(b=>b.id===c.host);
  check(a&&a.inquiry?.seen>=2&&a.inquiry.place&&id(c.host)&&c.until>0,'witness');
  const s=c.sign;
  if(c.moved)check(c.attempt>=2&&a.inquiry.results.slice(-c.attempt).filter(t=>t===1).length>=2,'remembered move');
  if(s===null){check(!moving&&c.attempt<4,'pending sign');return}
  check(fields(s,'x y old lit end after watched')&&num(s.watched,s.lit?w.tick-s.lit:0)&&validPoint(s)&&xy(s.old)&&near(s.old,point(anchor(w,a,c)))===0&&sameBank(s,s.old)&&near(s.old,s)>2*radius&&
   num(s.after,w.issued)&&num(s.lit,w.tick)&&num(s.end,w.tick+windowTicks)&&
   (s.lit?(!moving&&c.attempt>0&&s.end===s.lit+windowTicks&&s.end>w.tick&&c.until===s.end+960):(moving===1&&!s.end&&!s.after)),'test window')
 }
 return {see,plan,arrive,tick,death,relocate,validate}
}
const api={engine,belief,thought,motives,windowTicks,radius,sees};
g.GenesisContact=api;
if(typeof module!=='undefined')module.exports=api
})(globalThis);
