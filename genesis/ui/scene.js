// The simulation runs on a 360 × 280 map. Keep its coordinates independent of screen density.
(()=>{
  const map=$('world'), scale=3;
  map.width=360*scale;map.height=280*scale;
  const base=document.createElement('canvas');
  base.width=map.width;base.height=map.height;
  const bg=base.getContext('2d');bg.scale(scale,scale);
  function oval(c,x,y,w,h,color,angle=0){
    c.beginPath();c.ellipse(x,y,w,h,angle,0,Math.PI*2);c.fillStyle=color;c.fill();
  }
  function ring(c,x,y,r,color,weight=1){
    c.beginPath();c.arc(x,y,r,0,7);c.strokeStyle=color;c.lineWidth=weight;c.stroke();
  }
  const light=bg.createRadialGradient(168,126,18,162,157,236);
  light.addColorStop(0,'#699756');light.addColorStop(.7,'#367658');light.addColorStop(1,'#183e38');
  bg.fillStyle=light;bg.fillRect(0,0,360,280);
  let seed=122281;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  function path(d,color){
    bg.fillStyle=color;bg.fill(new Path2D(d));
  }
  // Shallows in two corners, sparse clover, stones and rushes.
  path('M-5 176 Q38 192 34 227 Q38 259 108 266 L140 290 H-5Z','#377660');
  path('M-5 180 Q29 194 29 224 Q34 268 90 267 L133 290 H-5Z','#399890');
  path('M-5 194 Q18 202 19 231 Q29 275 85 277 L90 290 H-5Z','#195964');
  path('M230 -5 C247 34 309 19 318 62 Q327 99 369 104 V-5Z','#3a7764');
  path('M237 -5 C267 34 308 8 323 61 Q338 101 369 98 V-5Z','#318b88');
  path('M264 -5 C295 19 316 3 331 54 Q341 85 369 82 V-5Z','#185965');
  for(let n=0;n<370;n++){
    const x=rand()*360,y=rand()*280;
    if(y>190+x*1.55||y<x*1.03-283){
      oval(bg,x,y,1.5+rand()*5,.55,'#b2ffff48');continue;
    }
    oval(bg,x,y,rand()*2+.5,.85,rand()<.5?'#b9efab21':'#0d39354a',rand()*3);
    if(rand()<.15){
      oval(bg,x-1.7,y,1,2.7,'#76b47755',-.8);oval(bg,x+1,y-.6,1.2,3.2,'#8eda954d',.4);
    }
  }
  function bush(x,y,size){
    oval(bg,x+1,y+3,size*1.4,size*.9,'#0a2c2d55');
    for(let k=0;k<10;k++){
      const t=k*2.4,r=size*(1-k*.065);
      const px=x+Math.cos(t)*r*.78,py=y+Math.sin(t)*r*.76;
      oval(bg,px,py,r*.67,r*.32,['#124336','#2a6247','#367756','#4d9467','#6dac71'][k>>1],t);
      oval(bg,px,py,r*.54,.6,'#163c3855',t);
    }
  }
  for(const a of [[5,41,17],[20,12,21],[50,4,14],[104,9,10],[148,-2,12],[216,5,11],[352,107,14],[362,151,10],[351,231,11],[350,266,21],[316,274,13],[248,279,14],[164,274,10],[74,262,9],[7,166,13],[0,100,10]])bush(...a);
  for(const [x,y] of [[31,32],[201,14],[80,258],[300,262],[340,120],[15,153],[348,247]]){
    for(let j=0;j<3;j++){
      const px=x+rand()*10,py=y+rand()*10;
      oval(bg,px,py,2,1.9,j===0?'#ffae7b':'#fadd8b');oval(bg,px,py,.8,.8,'#fff6c5');
    }
  }
  for(const [x,y] of [[9,214],[28,266],[347,56],[322,19]]) {
    oval(bg,x,y+1,8,4.6,'#103f49');oval(bg,x,y,8,4.6,'#5b9c6f');
    oval(bg,x-1,y-2,4,2.2,'#e6f5bf');
  }
  window.glade.meadow(bg,rand);
  const faces={A:['#c5ffe7','#69dfae','#38ae8e'],B:['#fff2bc','#ffce73','#dc8a43']};
  function pet(w,role,dx,c=ctx){
    const a=projectAgent(w,role),x=Math.max(17,Math.min(343,a.x+dx)),y=Math.max(23,Math.min(263,a.y)),colors=faces[role];
    c.save();c.translate(x,y);
    oval(c,1,12,15,5,'#092c30af');ring(c,0,0,17.5,colors[1]+'75',1);
    const pose=c===ctx?window.GenesisMoments.pose(w,role):null;
    const greeting=c===ctx?window.GenesisGreeting.focus(w):null;
    const gaze=greeting?(projectAgent(w,role==='A'?'B':'A').x>x?1:-1):0;
    const distant=greeting&&['retreat','wary','dispute'].includes(greeting.kind);
    if(greeting?.kind==='imitate')c.rotate(Math.sin(w.tick*.9)*.1);
    const blink=pose==='sit'||w.tick%19===(role==='A'?5:12);
    if(pose==='sit'){c.translate(0,3);c.scale(1.04,.86)}
    if(pose==='clink'){c.translate(0,-3);c.rotate(-.15)}
    if(pose==='bounce'||pose==='roll')c.rotate(.12);
    const bob=Math.sin(w.tick*.75+(role==='A'?0:2))*1.2;
    c.translate(0,bob);
    for(const sign of [-1,1]){
      oval(c,sign*6,10,4,3,colors[2]);
      if(role==='B')oval(c,sign*9,-9,4.5,7,colors[1],sign*.58);
      else oval(c,sign*3.2,-15,5,2.5,colors[1],sign*-.58);
    }
    const body=c.createRadialGradient(-4,-6,1,0,0,14);
    colors.forEach((v,i)=>body.addColorStop([0,.74,1][i],v));
    oval(c,0,-.6,13.5,12.8,body);
    for(const d of [-1,1]){
      oval(c,d*5+gaze,-1,2.1,blink?.55:3,'#18332e');
      if(!blink)oval(c,d*5-.4+gaze,-2.1,.65,.7,'white');
      oval(c,d*8,3,2.2,1.2,'#f8886c80');
    }
    c.strokeStyle='#173d34';c.lineWidth=1.2;c.beginPath();if(distant)c.arc(0,5.6,2.5,3.7,5.7);else c.arc(0,1.7,2.4,.6,2.54);c.stroke();
    oval(c,12,10,7.3,7.3,'#0c2c2b');c.textAlign='center';c.textBaseline='middle';c.font='bold 9px sans-serif';c.fillStyle=colors[0];c.fillText(role,12,10.7);
    c.restore();return {x,y,role};
  }
  // The replay uses its own surface and never replaces live touch targets.
  window.chronicleArt={pet,land:c=>c.drawImage(base,0,0,360,280)};
  const solo=w=>w.life?.origin?.active===true&&w.life.origin.joined==null;
  function drawGroups(w){
    const social=w.life?.origin||w.life?.community;if(!social?.active)return;
    const people=new Map([['A',w],...(!solo(w)?[['B',w.peer]]:[]),...(w.life.population?.members||[]).map(c=>[c.id,c])]);
    for(const group of social.groups||[]){
      const members=[...new Set(group.members||[])].map(id=>people.get(id)).filter(a=>a&&Number.isFinite(a.x)&&Number.isFinite(a.y));
      if(members.length<2)continue;
      ctx.save();ctx.strokeStyle='#ffe3a4bb';ctx.lineWidth=1.3;ctx.setLineDash([3,3]);
      for(let i=1;i<members.length;i++){ctx.beginPath();ctx.moveTo(members[0].x,members[0].y);ctx.lineTo(members[i].x,members[i].y);ctx.stroke();}
      ctx.setLineDash([]);for(const a of members)ring(ctx,a.x,a.y,19,'#ffe3a4aa',.8);
      ctx.restore();
    }
  }
  function drawGroupBadges(w){
    const groups=(w.life?.origin||w.life?.community)?.groups||[];
    if(!groups.length||solo(w))return;
    ctx.save();ctx.font='bold 9px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    for(const group of groups)for(const id of group.members){
      const actor=hit.find(x=>x.role===id)||w.life.population.members.find(c=>c.id===id);
      if(!actor)continue;
      if(w.life.realms?.homes.some(h=>h.leader===id))continue;
      const label=group.id,half=ctx.measureText(label).width/2+3;
      const x=Math.max(half+1,Math.min(359-half,actor.x)),y=Math.max(7,actor.y-(id==='A'||id==='B'?25:18));
      ctx.fillStyle='#ffdf9e';ctx.fillRect(x-half,y-6,2*half,12);
      ctx.fillStyle='#15312f';ctx.fillText(label,x,y+.5);
    }
    ctx.restore();
  }
  let hit=[],inquiry=null;
  const badges=[];
  window.glade.ownerAt=(x,y)=>badges.find(b=>Math.abs(x-b.x)<=b.half+2&&Math.abs(y-b.y)<=9)?.object;
  function drawQuestion(w){
    inquiry=null;
    if(w.speech.journey||w.aid.active||w.town.active)return;
    const id=projectPeople.filter(k=>(!solo(w)||k==='A')&&w.dialogue[k].pending)
      .sort((a,b)=>w.dialogue[a].pending.tick-w.dialogue[b].pending.tick)[0];
    if(!id)return;
    const actor=hit.find(o=>o.role===id),target=actor&&closestPlanObject(actor,w.dialogue[id].pending.i,w.objects);
    if(!actor||!target)return;
    const colors=faces[id];
    const candidates=[[-18,-28],[18,-28],[-28,-12],[28,-12],[-26,15],[26,15]].map(([a,b])=>({x:actor.x+a,y:actor.y+b}));
    const space=p=>Math.min(...w.objects.concat(hit).map(q=>Math.hypot(p.x-q.x,p.y-q.y)));
    const point=candidates.filter(p=>p.x>13&&p.x<347&&p.y>13&&p.y<267).sort((a,b)=>space(b)-space(a))[0];
    if(!point)return;
    inquiry={...point,id};
    ctx.save();
    if(Math.hypot(target.x-actor.x,target.y-actor.y)>33){
      ring(ctx,target.x,target.y,16+Math.sin(w.tick*.33),colors[1]+'b0',1.35);
    }
    const x=point.x,y=point.y,angle=Math.atan2(actor.y-y,actor.x-x);
    ctx.translate(x,y);ctx.rotate(angle);
    ctx.fillStyle=colors[0];ctx.beginPath();ctx.moveTo(6,-5);ctx.lineTo(15,0);ctx.lineTo(6,5);ctx.fill();
    oval(ctx,0,0,10,10,colors[0]);ctx.rotate(-angle);
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 14px sans-serif';ctx.fillStyle='#112826';ctx.fillText('?',0,.9);
    ctx.restore();
  }
  window.paintWorld=w=>{
    ctx.setTransform(scale,0,0,scale,0,0);ctx.drawImage(base,0,0,360,280);
    window.townArt.drawMap(ctx,w);window.lifeArt.land(ctx,w);window.GenesisValley?.paint(ctx,w);
    const aid=w.aid.active,stock=aidResource(w);
    if(!solo(w)&&aid&&stock){
      const giver=otherPerson(aid.caller),a=projectAgent(w,giver);
      const end=aid.phase==='carry'?projectAgent(w,aid.caller):stock;
      ctx.save();ctx.lineCap='round';ctx.strokeStyle=faces[giver][1];ctx.lineWidth=2;
      ctx.setLineDash([1,5]);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(end.x,end.y);ctx.stroke();
      ctx.restore();ring(ctx,end.x,end.y,20,faces[giver][1],1.5);
    }
    const j=w.speech.journey;
    if(j&&(!solo(w)||j.to==='A')){
      const a=projectAgent(w,j.to),o=closestPlanObject(a,j.path[j.step],w.objects);
      if(o){
        ctx.save();ctx.strokeStyle=faces[j.to][0];ctx.lineWidth=1.6;ctx.setLineDash([2,4]);
        ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(o.x,o.y);ctx.stroke();ctx.restore();
        ring(ctx,o.x,o.y,17,faces[j.to][1],1.6);
      }
    }
    ctx.font=(w.objects.length>27?'19':'23')+'px "Noto Color Emoji","Apple Color Emoji",sans-serif';
    ctx.textAlign='center';ctx.textBaseline='middle';
    if(w.life.logistics){for(const j of Object.values(w.life.logistics.jobs)){const o=lifeMatch(w,j.uid),dest=logisticsStations(w).find(z=>z.id===j.destinationId);if(o&&dest){ctx.save();ctx.strokeStyle='#b1dfc7';ctx.lineWidth=.8;ctx.setLineDash([3,4]);ctx.beginPath();ctx.moveTo(o.x,o.y);for(const p of j.waypoints.slice(j.at||0))ctx.lineTo(p.x,p.y);ctx.lineTo(dest.x,dest.y);ctx.stroke();ctx.restore();}}}
    const assembled=new Set(),owners=meadowOwners(w);
    for(const t of [...w.craftTools,...(w.life.technology?.tools||[]),...(w.life.chains?.fixtures||[])])for(const uid of t.ids){
      const item=lifeMatch(w,uid);if(item&&townRange(item,t)<=24)assembled.add(uid);
    }
    for(const t of window.GenesisExperiments.rigs(w))for(const uid of t.ids)assembled.add(uid);
    for(const o of w.objects){
      if(assembled.has(o.uid))continue;
      if(w.life?.active?.stage==='carry'&&w.life.active.left===o.uid)continue;
      if(o===stock&&aid.phase==='carry')continue;
      oval(ctx,o.x,o.y+9,11,3.6,'#0a2a2b77');
      if(o.special==='family'||o.special==='spear'){window.GenesisCollection.paintItem(ctx,o.special,o.x,o.y,1);continue}
      if(window.glade.item(ctx,o.foodPrepared==='pie'?'pie':o.foodPrepared==='stew'?'stew':o.i,o.x,o.y,w.objects.length>27?.77:1))continue;
      ctx.fillStyle='#fff';
      ctx.fillText(o.foodPrepared==='pie'?'🥧':o.foodPrepared==='stew'?'🍲':types[o.i][1],o.x,o.y);
    }
    for(const tool of (Array.isArray(w.craftTools)?w.craftTools:[])){
      if(!Number.isFinite(tool.x)||!Number.isFinite(tool.y))continue;
      ctx.save();oval(ctx,tool.x,tool.y,10,10,'#102c30');ring(ctx,tool.x,tool.y,10,'#f4d18a',1.5);
      ctx.font='14px sans-serif';ctx.fillStyle='#fff';ctx.fillText('⚒',tool.x,tool.y);ctx.restore();
    }
    for(const tool of w.life.technology?.tools||[]){ctx.save();oval(ctx,tool.x,tool.y,11,11,'#102c30');ring(ctx,tool.x,tool.y,10,'#98d5c9',1.5);ctx.font='14px sans-serif';ctx.fillStyle='#fff';ctx.fillText(({support:'▤',cushion:'▧',insulate:'▥',carrier:'▱',fastener:'⊗'})[tool.kind],tool.x,tool.y);ctx.restore();}
    for(const tree of w.life.foodSystem?.trees||[]){
      window.glade.item(ctx,tree.mature?'tree':'sprout',tree.x,tree.y,.9);
      if(tree.ripe)window.glade.item(ctx,tree.fruit??0,tree.x+5,tree.y-5,.55);
    }
    for(const pot of w.life.foodSystem?.pots||[])window.glade.item(ctx,'stew',pot.x,pot.y-5,.75);
    for(const f of w.life.chains?.fixtures||[]){ctx.save();oval(ctx,f.x,f.y,10,10,'#8b7354');ring(ctx,f.x,f.y,10,'#e9e0b6',1);ctx.font='14px sans-serif';ctx.fillStyle='#fff';ctx.fillText('▤',f.x,f.y);ctx.restore();}
    for(const b of w.life.population?.territories?.outposts||[]){ctx.save();oval(ctx,b.x,b.y,10,10,'#465f5e');ring(ctx,b.x,b.y,10,'#f0d596',1.5);ctx.font='14px sans-serif';ctx.fillStyle='#fff';ctx.fillText('⌂',b.x,b.y);ctx.restore();}
    for(const b of (w.life?.population?.civic?.buildings||[])){
      ctx.save();oval(ctx,b.x,b.y,11,11,'#b7a47a');ring(ctx,b.x,b.y,11,'#eee3bc',1);ctx.font='14px sans-serif';ctx.fillStyle='#112529';ctx.fillText({store:'▣',water:'≈',grove:'✿'}[b.kind],b.x,b.y);ctx.restore();
    }
    for(const t of w.life.population?.exchange?.tokens||[]){ctx.save();oval(ctx,t.x,t.y,5,5,t.kind==='food'?'#e8b77d':'#8fd8e8');ring(ctx,t.x,t.y,5,t.state==='abandoned'?'#a0a0a0':'#e4f3f0',1);ctx.restore();}
    for(const c of (w.life?.population?.members||[])){
      const age=Math.max(0,w.tick-c.born),radius=5+3*Math.min(1,age/360);ctx.save();oval(ctx,c.x,c.y+radius,7,3,'#0a2a2b77');oval(ctx,c.x,c.y,radius,radius,c.generation%2?'#7eb8dc':'#c39cdd');ring(ctx,c.x,c.y,radius,'#f3eedc',1);
      ctx.font='8px sans-serif';ctx.fillStyle='#f3eedc';ctx.fillText(c.id,c.x,c.y-radius-4);ctx.fillStyle='#112529';ctx.fillText(c.goal==='food'?'•':c.goal==='water'?'≈':c.goal==='rest'?'–':c.goal==='gather'?'▣':'·',c.x,c.y);ctx.restore();
    }
    drawGroups(w);window.GenesisValley?.badges(ctx,w);
    const close=!solo(w)&&Math.hypot(w.x-w.peer.x,w.y-w.peer.y)<29;
    const dx=close?(w.x<=w.peer.x?-13:13):0;
    hit=[pet(w,'A',dx),...(!solo(w)?[pet(w,'B',-dx)]:[])];
    window.townArt.parcels(ctx,w,hit);window.lifeArt.parcels(ctx,w,hit);
    drawGroupBadges(w);
    // Keep the letter of the resident on top, even when the carrier hides
    // the item itself. Components of completed tools have their own icons.
    badges.length=0;
    for(const [o,busy] of owners){
      if(assembled.has(o.uid))continue;
      // At the hearth the two role bubbles already label carried supplies.
      // Keep the owners' tags elsewhere without covering either face.
      if(GenesisKitchen.reserved(w,o)&&w.town.sites.some(f=>f.kind==='hearth'&&townRange(f,o)<=8))continue;
      ctx.save();
      ctx.font='bold 9px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
      const tag=busy.owner==='Община'?'◆':busy.owner,half=ctx.measureText(tag).width/2+4;
      const near=hit.some(a=>Math.hypot(a.x-o.x,a.y-o.y)<17);
      const offset=near?(o.x<34||o.x>320?21:-21):0;
      const x=Math.max(half+1,Math.min(359-half,o.x+offset)),y=near?o.y-6:o.y<26?o.y+18:o.y-18;
      badges.push({x,y,half,object:o});
      oval(ctx,x,y,half+1,7.5,'#1e3430');
      oval(ctx,x,y,half,6.5,'#ffe2a1');
      ctx.fillStyle='#29382b';ctx.fillText(tag,x,y+.3);ctx.restore();
    }
    drawQuestion(w);
    if(!solo(w)&&aid&&stock&&aid.phase==='carry'){
      const carrier=hit.find(x=>x.role!==aid.caller);
      const x=carrier.x+(carrier.x>320?-16:16),y=Math.max(13,carrier.y-16);
      oval(ctx,x,y,11,11,'#0b2226');ring(ctx,x,y,11,faces[carrier.role][1]);
      ctx.save();ctx.fillStyle='#fff';ctx.font='14px "Noto Color Emoji",sans-serif';if(!window.glade.item(ctx,stock.i,x,y,.63))ctx.fillText(types[stock.i][1],x,y);ctx.restore();
    }
    window.GenesisMoments.paint(w,hit);
    window.GenesisExperiments.paint(ctx,w);
    window.GenesisCollection.paintScene(ctx,w);
    window.GenesisValley?.leaders(ctx,w);
  };
  window.activateGladePoint=(x,y)=>{
    if(window.placeGenesisGift?.(x,y))return;
    if(window.GenesisGreeting.hit(s,x,y)){$('focusMoment').click();return}
    const rig=window.GenesisExperiments.rigs(s).find(r=>{
      const o=lifeMatch(s,r.ids[0]);
      return o&&Math.hypot(x-o.x-(r.stage===2?(o.x>321?-20:20):0),y-o.y-(r.stage===2?8:0))<11;
    });
    if(rig){window.openGenesisExperiment(rig.key);return}
    const tagged=window.glade.ownerAt(x,y);
    if(tagged&&s.objects.includes(tagged)){window.inspectGenesis(tagged);return}
    const dist=o=>Math.hypot(o.x-x,o.y-y);
    if(inquiry&&dist(inquiry)<12){window.openGenesisDialogue(inquiry.id);return}
    const p=s.life.population;
    const nearby=[...(s.life.chains?.fixtures||[]).filter(b=>dist(b)<12),...p.civic.buildings.filter(b=>dist(b)<12),...(p.territories?.outposts||[]).filter(b=>dist(b)<12),...p.members.filter(c=>dist(c)<10),...[...s.craftTools,...(s.life.technology?.tools||[])].filter(t=>dist(t)<12)];
    if(nearby.length){window.inspectColony(nearby.sort((a,b)=>dist(a)-dist(b)));return}
    const pick=hit.concat(s.objects.filter(o=>![...s.craftTools,...(s.life.technology?.tools||[]),...(s.life.chains?.fixtures||[])].some(t=>t.ids.includes(o.uid)&&townRange(o,t)<=24)))
      .filter(o=>dist(o)<(o.role?17:15)).sort((a,b)=>dist(a)-dist(b))[0];
    if(pick){window.inspectGenesis(pick);return}
    const site=townSites(s).find(o=>dist(o)<23);
    if(site)window.openTownSite(site.kind);
    else if(lifeAnchors(s).some(p=>dist(p)<18))window.openGenesisLab(true);
  };
  // Keep mouse, keyboard-generated and accessibility clicks as a fallback.
  map.addEventListener('click',e=>{
    const r=map.getBoundingClientRect();
    window.activateGladePoint((e.clientX-r.left)*360/r.width,(e.clientY-r.top)*280/r.height);
  });
})();
