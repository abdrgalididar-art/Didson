// One foreground controller. Neither simulated futures nor downloaded branches
// start requests. A pending answer belongs to the exact object that requested it.
(function(g){
'use strict';
const B=g.EgoExperience,Q=g.EgoResearch;
const api=g.GenesisAI,native=!!api?.materialSearch,web=!!g.document?.documentElement?.dataset?.browser;
const supported=!g.World800&&(native||web);
const pref='genesis.research.enabled',requests='genesis.research.times';
const get=k=>{try{return g.localStorage.getItem(k)}catch{return null}};
const set=(k,v)=>{try{g.localStorage.setItem(k,v)}catch{}};
let enabled=get(pref)!=='off',recent=[],next=0,job=null;
try{const x=JSON.parse(get(requests));if(Array.isArray(x))recent=x.filter(Number.isFinite).slice(-10)}catch{}
function cancel(){
 const prev=job;job=null;
 if(!prev)return;
 clearTimeout(prev.timer);
 prev.controller?.abort();
 if(native)try{api.cancelMaterialSearch()}catch{}
}
function toggle(){
 enabled=!enabled;set(pref,enabled?'on':'off');
 if(!enabled)cancel();
 return enabled
}
function validWorld(w){return !!(supported&&w&&w.v===600&&w.ego?.on&&w.ego.learn&&!w.ended&&!g.document?.hidden)}
function receive(id,payload){
 const j=job;if(!j||j.id!==id||j.done||!native)return;
 try{
  if(typeof payload!=='string'||payload.length>133340)throw Error('length');
  const bytes=Uint8Array.from(atob(payload),c=>c.charCodeAt(0));
  const pages=JSON.parse(new TextDecoder().decode(bytes)).query.pages;
  if(!Array.isArray(pages))throw Error('result');
  finish(j,pages.slice(0,5),'online')
 }catch{finish(j,null,'offline')}
}
function finish(j,pages,mode){
 if(j!==job||j.done)return;
 clearTimeout(j.timer);j.done=true;j.pages=pages;j.mode=mode
}
function request(w,q){
 const now=Date.now(),id=++next;
 const j=job={id,w,q};
 recent=recent.filter(t=>now-t>=0&&now-t<86400000);
 if(!enabled)return finish(j,null,'disabled');
 if(recent.length>=10||now-(recent.at(-1)||0)<30000)return finish(j,null,'limit');
 if(!native&&g.navigator?.onLine===false)return finish(j,null,'offline');
 recent.push(now);set(requests,JSON.stringify(recent));
 j.timer=setTimeout(()=>{
  if(j!==job)return;
  if(native)try{api.cancelMaterialSearch()}catch{}
  j.controller?.abort();finish(j,null,'offline')
 },9800);
 try{
  if(native){
   if(!api.materialSearch(id,q.k,q.variant,q.missing??-1))finish(j,null,'offline');
  }else{
   j.controller=new AbortController();
   Q.request(q,j.controller.signal).then(p=>finish(j,p,'online'),()=>finish(j,null,'offline'))
  }
 }catch{finish(j,null,'offline')}
}
function pulse(w){
 if(job&&job.w!==w)cancel();
 if(!validWorld(w)){cancel();return}
 const b=B.ensure(w.ego);
 g.EgoPurpose?.enable(w);
 g.EgoDiscovery?.enable(w);
 g.EgoForaging?.enable(w);
 if(!job&&w.day>=(b.revisit||0)){
  const q=Q.question(w);
  if(q)request(w,q)
 }
 if(job?.done&&job.w===w){
  const {q,pages,mode}=job;job=null;
  Q.resolve(w,q,pages,g.GenesisUnited.ego.measure,mode);
  g.persistWorld?.()
 }
}
const active=w=>job?.w===w?job.q:null;
g.EgoField={supported,active,receive,pulse,cancel,toggle,get enabled(){return enabled}};
})(globalThis);
// Scene renderer for the existing experiments screen. No second world clock.
globalThis.EgoField.paint=function(w,node){
 const b=w.ego.experience||{},ctx=node.getContext('2d');
 ctx.save();ctx.setTransform(2,0,0,2,0,0);
function selected(){
 const f=globalThis.EgoField,r=f.link?.(w);
 const focus=r&&f.selected==null&&(f.road!=null||w.day-r.born<=1)?r.p:(f.focus?.(w)||r?.p);
 if(focus){
  const person=w.people.find(a=>a.home===focus.i&&a.work?.kind==='prototype')||w.people.find(a=>a.home===focus.i);
  if(person)return person
 }
 const a=w.people.find(p=>p.work?.kind==='egoTest');
 return a||w.people.find(p=>p.id===b.last?.id)||w.people[0]
}
function oval(x,y,r,s,color){ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,r,s,0,0,Math.PI*2);ctx.fill()}
function path(pts,co,width=0){
 ctx.beginPath();for(const [x,y] of pts)ctx.lineTo(x,y);
 if(width){ctx.lineWidth=width;ctx.strokeStyle=co;ctx.stroke()}else{ctx.fillStyle=co;ctx.fill()}
}
function fir(x,y,h){
 oval(x,y,h*.31,h*.083,'#557b50');
 path([[x,y],[x,y-h*.7]],'#755a36',h*.077);
 for(let i=0;i<3;i++){
  const s=(.32-i*.056)*h,t=y-i*h*.207-.12*h;
  path([[x-s,t],[x,t-.58*h],[x+s,t]],['#235648','#286857','#438867'][i]);
  path([[x-s,t],[x,t-.58*h],[x,t-s*.22]],['#337458','#3e8766','#589966'][i])
 }
}
function body(x,y,z,t,main){
 ctx.save();ctx.translate(x,y);ctx.scale(z,z);
 oval(0,0,13,3,'#3a674a');
 const j=t.work,walk=j&&j.kind!=='rest',motion=walk?Math.sin(w.tick*.7):0;
 if(main){ctx.lineWidth=1.7;ctx.strokeStyle='#ffefa7';ctx.beginPath();ctx.ellipse(0,-1,17,6,0,0,2*Math.PI);ctx.stroke()}
 if(walk&&j.to.x<j.from.x)ctx.scale(-1,1);
 path([[-5-motion*3,-1],[-3,-9],[3,-9],[6+motion*3,-1]],'#203735',4);
 ctx.translate(0,-Math.abs(motion)*1.35);
 const coat=main?'#ffbb42':['#ff9163','#d1d987','#91e2d2','#ffcb74','#e7d0a5'][t.id.charCodeAt(t.id.length-1)%5];
 path([[-8,-6],[-4,-22],[5,-21],[9,-6]],coat);
 path([[-6,-17],[-15,-14+motion]],'#db5b2e',3);path([[-6,-17],[5,-17]],'#ae4533',3);
 oval(0,-26,11,11,coat);oval(2,-25,7.8,7.1,'#1d3839');
 oval(-.6,-26,1,1.55,'#fffde1');oval(6,-26,1,1.55,'#fffde1');
 if(j?.load?.length){
  const water=j.k===1,amount=Math.min(7,j.load.length);
  path([[6,-16],[20,-16],[18,-8],[8,-8]],'#8d532e');
  oval(13,-16,7.5,2.5,'#ffcf72');oval(13,-16,6,2,j.returning&&water?'#6fdaee':'#9f542a');
  if(j.returning&&water)for(let i=0;i<amount/2;i++)oval(11+(i%3)*2,-16-Math.sin(i+w.tick*.4)*1.6,1,1,'#baf5ff');
  path([[0,-14],[8,-12]],'#5d3923',3)
 }
 ctx.restore()
}
function draw(){
 const p=selected(),h=w.homes[p?.home??0],X=o=>282+(o.x-h.x)*2.7,Y=o=>169+(o.y-h.y)*2.43;
 const anim=w.tick/34,water=X(h.spots[1]),wx=water>282?1:-1;
 const g=ctx.createLinearGradient(0,0,0,112);g.addColorStop(0,'#9ed3cb');g.addColorStop(.8,'#fae4a9');
 ctx.fillStyle=g;ctx.fillRect(0,0,580,300);oval(405,46,30,30,'#ffdb81');
 for(const [x,y] of [[67,33],[327,25],[493,39],[142,48]]){
  const a=x+Math.sin(anim*.25)*8;oval(a,y,29,4,'#fff1ce');oval(a+5,y-3,14,6,'#fff1ce')
 }
 path([[0,78],[58,33],[122,74],[195,42],[256,65],[325,29],[406,81],[485,34],[580,65],[580,120],[0,120]],'#79a59a');
 path([[296,47],[325,29],[352,46],[326,39],[319,44],[313,41]],'#f5eecb');
 path([[0,65],[109,76],[181,56],[261,76],[381,60],[490,72],[555,55],[580,64],[580,110],[0,107]],'#497e70');
 for(let i=0;i<70;i++){
  const x=i*8.5,y=79+Math.cos(i*.38)*5;
  path([[x-10,y+10],[x,y-8-(i%6)*3],[x+10,y+10]],'#376d60')
 }
 ctx.fillStyle='#96b85e';ctx.fillRect(0,86,580,220);
 path([[0,87],[109,103],[189,108],[302,86],[420,93],[497,80],[580,82],[580,152],[0,149]],'#abc368');
 path([[0,148],[91,189],[183,158],[252,183],[359,159],[480,147],[580,118],[580,300],[0,300]],'#73a05a');
 path([[0,238],[162,252],[297,211],[440,246],[580,201],[580,305],[0,305]],'#548d55');
 for(let i=0;i<113;i++){
  const x=(i*163)%581,y=96+(i*i*71+i*11)%205;
  path([[x,y],[x+2,y-4]],i%2?'#bfd071':'#669f50',1.7);
  if(i%3===0)oval(x+2,y-4,2,2,i%2?'#fff6b7':'#efbe59')
 }
 const river=[[water+wx*52,87],[water+wx*37,98],[water+wx*46,112],[water+wx*66,126],[water+wx*51,146],[water+wx*25,171],[water+wx*35,193],[water+wx*79,216],[water+wx*63,236],[water,254],[water-wx*37,276],[water+wx*17,321]];
 for(const [colour,extra] of [['#3b816e',10],['#65c5c6',4]]){
  for(let i=1;i<river.length;i++)path(river.slice(i-1,i+1),colour,i*3.8+extra)
 }
 for(const [i,[x,y]] of river.entries())if(i>1){
  const a=Math.sin(anim+i)*5;path([[x-6+a,y],[x+4+a,y-2]],'#d6eee0',1.7)
 }
 for(const spot of h.spots){
  const x=X(spot),y=Y(spot);path([[282,169],[(x+282)/2+6,(y+169)/2-3],[x,y]],'#d4ba77',13)
 }
 const roads=w.ego?.discovery?.roads?.filter(v=>v.p.i===h.i)||[];
 for(const r of roads)globalThis.EgoField.paintLink(w,r,ctx,X,Y,2.4);
 for(const [x,y,z] of [[25,137,79],[69,112,45],[92,155,67],[34,184,56],[498,117,51],[547,148,87],[470,167,46],[519,204,61],[547,263,95],[75,257,57],[28,282,82]])fir(x,y,z);
 for(let i=0;i<3;i++){
  const x=X(h.spots[0])+i*13-10,y=Y(h.spots[0])+i*6;
  oval(x,y,17,6,'#4c8045');oval(x,y-9,15,14,'#39754b');
  for(let j=0;j<Math.min(4,h.wild[0]);j++)oval(x+(j-2)*5,y-10+Math.sin(j*5)*6,3,3,'#f77d43')
 }
 const mx=X(h.spots[2]),my=Y(h.spots[2]);
 for(let i=0;i<3;i++){
  const x=mx+i*5,y=my+2*i;path([[x,y],[x+19,y-8]],'#965e39',7);
  oval(x,y,4,4,'#f0c079')
 }
 oval(282,168,54,13,'#4c7943');ctx.fillStyle='#a46241';ctx.fillRect(248,131,44,37);
 path([[292,168],[292,133],[313,103],[332,133],[332,168]],'#e69b59');
 path([[238,135],[262,101],[315,101],[290,135]],'#c2633e');
 path([[238,131],[262,97],[315,97],[290,131]],'#ea904a');
 for(let i=0;i<4;i++)path([[247+i*11,129],[267+i*11,101]],'#be6638',2);
 path([[289,134],[314,99],[339,134]],'#743d2d',5);
 ctx.fillStyle='#874631';ctx.fillRect(301,142,15,26);ctx.fillStyle='#ffda79';ctx.fillRect(258,142,16,14);
 ctx.fillStyle='#8d5432';ctx.fillRect(268,88,9,21);
 for(let i=0;i<3;i++){const phase=(anim*.5+i/3)%1;ctx.globalAlpha=.9*(1-phase);oval(272+phase*12,88-phase*29,4+phase*7,4+phase*4,'#fffae1')}ctx.globalAlpha=1;
 for(let i=0;i<Math.min(6,Math.ceil(h.bin[1].length/4));i++){const x=340+i*5;path([[x,165],[x,153]],'#815434',5);oval(x,153,3,2,'#76dbd2')}
 for(const r of roads){
  const q=globalThis.EgoDiscovery.center(w,r.p);
  if(X(q)>6&&X(q)<574&&Y(q)>45&&Y(q)<302)globalThis.EgoField.marker(r,ctx,X(q),Y(q),2.6)
 }
 const project=globalThis.EgoField.planAt?.(w,h.i);
 if(project){
  const place=globalThis.EgoPurpose.point(h),px=X(place),py=Y(place);
  path([[px<282?250:321,165],[px,py]],'#d4ba77',10);
  globalThis.EgoField.station(w,project,ctx,px,py,1.95)
 }
 for(const t of w.loose){const x=X(t),y=Y(t);oval(x,y,10,6,'#ffce72');oval(x,y-4,7,6,t.item.k===0?'#d96237':'#874c2d')}
 for(const a of w.people.slice().sort((a,c)=>a.y-c.y)){
  if(a!==p&&X(a)>-15&&X(a)<595&&Y(a)>62&&Y(a)<326)body(X(a),Y(a),a.age<5?.52:.74,a,false)
 }
 if(p)body(X(p),Y(p),1.14,p,true)
}
 draw();ctx.restore()
};

// One physical station on the map and in the close-up. Colour is the frame
// material, silhouette is the primary function, and the joint moves in use.
(function(g){
 const field=g.EgoField,P=g.EgoPurpose;
 if(!P)return;
 const paint=['#b4763b','#cf9c58','#c8b960','#a36039','#c56344','#879dd2'];
 field.planAt=(w,i)=>{
  const b=w.ego?.purpose;
  if(!b)return null;
  return b.sites[i]?.active?.p||(b.plan?.i===i?b.plan:null)||
   w.people.find(a=>a.work?.kind==='prototype'&&a.home===i)?.work?.project||null
 };
 field.focus=w=>field.planAt(w,field.selected) || P.focus(w);
 field.station=(w,p,c,x,y,scale)=>{
  if(!p)return;
  const d=p.d,k=d[0],v=w.ego.purpose.sites[p.i].active;
  const main=paint[d[2]],trim=paint[d[3]],ink='#48352b',cream='#ffebaf';
  const sky=['#f6ac5e','#6ad6ed','#da9952','#e5a9a6','#8bd8a4'][k];
  const motion=v&&v.last===w.day&&v.uses?Math.sin(w.tick*.09):0;
  function path(pts,fill,stroke=ink,z=1.5){
   c.beginPath();for(const [a,b] of pts)c.lineTo(a,b);
   if(fill){c.closePath();c.fillStyle=fill;c.fill()}
   if(stroke){c.lineWidth=z;c.strokeStyle=stroke;c.stroke()}
  }
  const board=(a,b,l,h,col)=>path([[a,b],[a+l,b],[a+l,b+h],[a,b+h]],col);
  function oval(a,b,rx,ry,col,edge){
   c.beginPath();c.ellipse(a,b,rx,ry,0,0,2*Math.PI);c.fillStyle=col;c.fill();
   if(edge){c.strokeStyle=edge;c.lineWidth=1.6;c.stroke()}
  }
  c.save();c.translate(x,y);c.scale(scale,scale);c.lineCap='round';c.lineJoin='round';
  oval(0,2,26,7,'#203d3190');
  oval(0,1,23,5,'#ae8e55',v?.kept?'#97f3ba':'#ffe088');
  for(const a of [-15,11])board(a,-24,4,25,main);
  if(v){
   if(k===0){
    board(-18,-22,36,4,trim);
    for(let a=-14;a<=14;a+=7){
     path([[a,-19],[a,-9]],'',cream,1.4);
     for(let i=0;i<2;i++)oval(a+(i?1:-1),-15+i*5,2.6,2.8,i?'#efaf40':'#cc4937',ink)
    }
    board(-17,-6,34,5,main)
   }else if(k===1){
    path([[-18,-15],[-14,1],[14,1],[18,-15]],main);
    for(let a=-12;a<=12;a+=6)path([[a,-14],[a*.8,-1]],'',ink,1);
    oval(0,-15,18,5,'#61cbe0',ink);oval(-5,-16,7,1.5,'#bef1ec');
    path([[-23,-24],[-5,-21],[-5,-17]],'',trim,4);
    oval(-5,-18+motion*2,1.6,2,'#bdefff')
   }else if(k===2){
    board(-18,-11,36,5,main);
    for(let j=0;j<2;j++){
     const a=-9+j*16;oval(a,-13,7,6,'#ebbb70',ink);oval(a,-13,3,3,'#b16e32')
    }
    path([[-15+3*motion,-18],[14+3*motion,-22],[17+3*motion,-19],[-14+3*motion,-14]],'#c8dad8')
   }else if(k===3){
    path([[-15,-19],[-8,-5+motion],[6,-4+motion],[15,-18],[6,-10],[-5,-11]],sky);
    path([[-13,-16],[-5,-8+motion],[6,-7+motion],[13,-15]],'',cream,2)
   }else{
    board(-16,-24,32,20,main);board(-13,-21,26,14,'#1c5049');
    path([[-9,-11],[-4,-17],[0,-11],[8,-18]],'',cream,1.6);
    board(-10,-3,20,4,trim)
   }
  }
  if(!v)path([[-18,-1],[15,-23],[-16,-23],[16,0]],'',trim,3);
  else{
   path([[-22,-24],[-11,-34],[11,-34],[22,-24]],main);
   path([[-22,-24],[22,-24]],'',cream,2);
   path([[-10,-33],[-16,-26],[5,-26],[9,-33]],sky,null);
   if(d[4]===2){
    c.save();c.translate(18,-8);c.rotate(motion*.75);
    oval(0,0,9,9,trim,ink);for(let a=0;a<3;a++){c.rotate(Math.PI/3);path([[-8,0],[8,0]],'',cream,1.6)}
    oval(0,0,2.4,2.4,ink);c.restore()
   }else if(d[4]===1){
    path([[18,0],[18,-13]],'',main,4);path([[12,-14-motion*3],[24,-14+motion*3]],'',ink,2.7);
    oval(24,-14+motion*3,3,3,sky,ink)
   }else path([[1,-6],[23,-11],[23,-7],[1,-2]],trim)
  }
  if(v?.kept){
   path([[10,-32],[10,-46]],'',ink,1.8);path([[10,-46],[23,-42+motion],[10,-38]],'#99f3b6',ink,1)
  }
  if(scale>1&&v?.uses&&v.last===w.day){
   for(let j=0;j<3;j++)oval(-6+j*7,-41-(w.tick*.23+j*4)%10,1.5,1.8,sky)
  }
  c.restore()
 }
})(globalThis);

// Actual links in the world, shared by the atlas and the settlement close-up.
(function(g){
 const F=g.EgoField,D=g.EgoDiscovery;
 if(!D)return;
 F.road=null;
 F.link=w=>{
  const roads=w.ego?.discovery?.roads||[];
  if(F.selected!=null)return roads.find(v=>v.p.i===F.selected);
  return roads.find(v=>v.id===F.road)||roads[0]
 };
 F.paintLink=function(w,v,c,X,Y,zoom=1){
  const h=D.from(w,v.p),end=D.to(w,v.p),x=X(h),y=Y(h),dx=X(end)-x,dy=Y(end)-y;
  const len=Math.hypot(dx,dy),k=v.p.k,ink='#4a4138';
  const color=['#ffe1a4','#ffb967','#98e3d0','#f3c1a1'][k];
  c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx));c.scale(zoom,zoom);
  const d=len/zoom;
  const line=(a,b,u,r,p,z)=>{
   c.beginPath();c.moveTo(a,b);c.lineTo(u,r);c.strokeStyle=p;c.lineWidth=z;c.stroke()
  };
  if(k<3){
   line(0,0,d,0,'#544130a1',6);
   line(0,-.2,d,-.2,k===2?'#487665':'#a5673a',4.4);
   if(k===0)for(let t=2;t<d;t+=2.4)line(t,-2,t,1.8,color,1.7);
   if(k===1){
    for(let t=2;t<d;t+=4)line(t,-2,t,2,'#dec896',1.4);
    for(const s of [-1,1])line(0,s,d,s,ink,.7)
   }
   if(k===2)for(let t=3;t<d;t+=5){
    line(t-1,-1.3,t+1,0,color,.95);line(t-1,1.3,t+1,0,color,.95)
   }
  }else{
   for(let t=3;t<d;t+=4)line(t-1,0,t+1,0,'#ffe4ac',1.4)
  }
  c.restore()
 };
 F.marker=function(v,c,x,y,zoom=1){
  const ink='#513c26',color=v.kept?'#9bedd1':'#ffda75';
  c.save();c.translate(x,y);c.scale(zoom,zoom);
  c.fillStyle='#17342a66';c.beginPath();c.ellipse(0,0,5,1.6,0,0,7);c.fill();
  c.fillStyle=ink;c.fillRect(-1,-11,2,11);c.fillStyle='#ca9257';c.fillRect(-.4,-10,.8,10);
  c.beginPath();c.moveTo(-3.5,-11);c.lineTo(3.5,-11);c.lineTo(6,-8);c.lineTo(3.5,-5);c.lineTo(-3.5,-5);c.closePath();
  c.strokeStyle=ink;c.lineWidth=1.2;c.fillStyle=color;c.fill();c.stroke();
  c.fillStyle=ink;
  if(v.kept){
   c.beginPath();c.moveTo(-1.7,-8);c.lineTo(-.2,-6.8);c.lineTo(2.3,-9.5);c.stroke()
  }else for(let j=0;j<2;j++)c.fillRect(-1+j*2.4,-8.7,1.4,1.4);
  c.restore()
 };
})(globalThis);
