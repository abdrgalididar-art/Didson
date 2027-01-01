(()=>{
'use strict';
const R=window.GenesisUnited,root=$('union80'),colors=['#ffc55e','#91ded3','#ffa287','#c7b7ff','#eea7c4','#a9da78','#eac479','#9ec8fc'];
const tabs=[
 ['map','Карта','M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15'],
 ['people','Жители','M16 20v-2a5 5 0 0 0-5-5H8a5 5 0 0 0-5 5v2M13 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0M17 4q5 3 0 6M18 14q4 1 3 6'],
 ['craft','Ремесло','M3 4l4-1 3 3-1 3 12 10-3 3L7 11l-3 1-2-4 4 1 1-2zM14 7l4-4 3 3-4 4M3 21l6-6'],
 ['homes','Дома','M2 11L12 3l10 8m-17-2v12h14V9M10 21v-7h4v7'],
 ['history','История','M4 6v5h5M4 11a8.5 8.5 0 1 1 1 5M12 7v5l4 2']
];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const put=(id,v)=>{if($(id).textContent!==String(v))$(id).textContent=v};
const markup=(id,v)=>{const n=$(id);if(n._last!==v){n.innerHTML=v;n._last=v}};
const box=(name,text,tip='')=>'<div class="uBox"><b>'+esc(name)+'</b>'+esc(text)+(tip?'<small>'+esc(tip)+'</small>':'')+'</div>';
const lines=xs=>xs.map(e=>'<div class="uLine"><em>'+esc(e.day)+' д. </em> '+esc(e.text)+'</div>').join('')||'<p>Пока нет событий.</p>';
const stages=['Весна','Лето','Осень','Зима'],season=w=>Math.floor(Math.max(0,w.day-1)/20)%4;
const buttons=(data,items)=>items.map(([id,v])=>'<button data-'+data+'="'+esc(id)+'">'+esc(v)+'</button>').join('');
const control=(id,v)=>'<button class="uAction" data-cmd="'+id+'">'+v+'</button>';
const sub=(name,v)=>'<h2>'+name+'</h2>'+v;
let trailMode=false,trail=-1,stockMode=false,comparison=null,village=-1;
let tab='map',chosen='',gift=-1,hits=[],cached=-1,notice='',last=0,raf=0;
root.innerHTML='<div class="uTop"><h1 id="uTitle"></h1><span id="uSeason"></span></div><div role="status" id="uMessage"></div>'+
 '<div id="uAtlas"><div class="cxModes"><button data-scope="map">Карта</button><button data-scope="food">Запасы</button><button data-scope="trails">Тропы</button><button data-scope="lab">Что, если?</button></div><div id="uBanks" class="hzBanks"></div><canvas id="uMap" width="1080" height="840" aria-label="Поселения и жители. Коснитесь жителя, чтобы узнать его цель"></canvas>'+
 '<div class="uStrip" id="uStats"></div><div class="uBar"><button id="uPause" aria-label="Пауза">Ⅱ</button>'+buttons('rate',[1,8,30,60].map(i=>[i,i+'×']))+'<button id="uGift">Дать</button></div>'+
 '<div id="uNotice"></div><div id="uGiftList" hidden>'+buttons('item',['Яблоко','Вода',...R.names,'Семена','Сковорода','Кувшин','Мотыга',...R.horizon.giftNames,'Отмена'].map((v,i)=>[i,v]))+'</div>'+
 '<button id="uEgo" data-ego="trials"></button><div id="uPaths" hidden></div><div id="desk900" hidden><button id="uContact" type="button" hidden><svg viewBox="0 0 72 46" aria-hidden="true"><circle cx="32" cy="24" r="20" fill="#554d81"/><path d="M3 40L22 20 35 31 48 18 68 40" fill="#9a9ac9"/><path d="M6 40Q22 26 36 34T66 39" fill="#323858"/><path d="M39 1L42 11 52 14 42 17 39 27 36 17 26 14 36 11ZM13 6L15 10 19 12 15 14 13 18 11 14 7 12 11 10Z" fill="#ffe7a0"/><ellipse cx="38" cy="37" rx="12" ry="4" fill="none" stroke="#ffda93" stroke-width="1.7"/></svg><span><b>Кто здесь?</b><small id="uContactState"></small></span><i>›</i></button><button id="uFutures" type="button" hidden><svg viewBox="0 0 80 48" aria-hidden="true"><circle cx="21" cy="24" r="20" fill="#525383"/><circle cx="59" cy="24" r="20" fill="#186562"/><path d="M7 32L19 15 32 32ZM46 32L60 15 74 32Z" fill="#dadcf5"/><path d="M13 24l6-9 6 9-6-3ZM52 25l8-10 7 10-7-3Z" fill="#fff"/><path d="M2 30L13 25 25 33 34 27L40 34 53 27 68 33 78 29Q58 57 40 33Q18 57 2 30" fill="#27a49c"/><circle cx="68" cy="14" r="4" fill="#ffdd88"/></svg><span><b>Цена решения</b><small id="uVerdict"></small></span><i>›</i></button><button id="uSchool1000" type="button"><svg viewBox="0 0 99 62" id="aPair" aria-hidden="true"></svg><span><b>Школа мастеров</b><small id="aShort"></small></span><i>›</i></button><button type="button" id="uDevice900"><b>Изобретения</b><small id="deviceLive"></small></button><button id="uBuild800" hidden type="button"><span><b id="uBuildName">Автосборка EGO</b><small id="uBuildState"></small></span><strong>↗</strong></button></div><button id="uBuild700"  hidden type="button"><span><b>Верфь EGO</b><small id="uBuildText"></small></span><strong>↗</strong></button><button id="uVillage" type="button" hidden><span><b>Живая мастерская</b><small id="uVillageStatus"></small></span><strong>↗</strong></button><button id="uForge" data-ego="forge" hidden></button><button id="uDemo" type="button">Опыт EGO · 10 дней <span>На отдельной копии　↗</span></button><button id="uCrew" data-board="water"></button><button class="uPanel" id="uFocus"></button><div class="hzLinks"><button data-era="jobs">Профессии</button><button data-era="shop">Мастерские</button><button data-era="ally">Договоры</button></div><button id="uEstate"></button><div id="uRecent"></div></div>'+
 '<div id="uList" hidden><div id="uPeople" class="uRow"></div><div id="uProfile"></div><form id="uQuestion"><input maxlength="165" autocomplete="off" id="uAsk" placeholder="Что ты делаешь?" aria-label="Вопрос жителю"><button>Спросить</button></form><div id="uAnswer"></div><div id="uStory"></div></div>'+
 '<div id="uInfo" hidden></div><div class="uTabs">'+tabs.map(([id,name,d])=>'<button data-pane="'+id+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+d+'"/></svg>'+name+'</button>').join('')+'</div>';
const canvas=$('uMap'),ctx=canvas.getContext('2d'),paper=document.createElement('canvas');
paper.width=1080;paper.height=840;
let pen=ctx;
function oval(x,y,rx,ry,fill,stroke='',width=1){
 pen.beginPath();pen.ellipse(x,y,rx,ry,0,0,Math.PI*2);if(fill){pen.fillStyle=fill;pen.fill()}
 if(stroke){pen.lineWidth=width;pen.strokeStyle=stroke;pen.stroke()}
}
function path(d,fill,stroke='',width=1,dash=[]){
 const p=new Path2D(d);if(fill){pen.fillStyle=fill;pen.fill(p)}
 if(stroke){pen.lineWidth=width;pen.strokeStyle=stroke;pen.lineCap='round';pen.setLineDash(dash);pen.stroke(p);pen.setLineDash([])}
}
function plate(x,y,w,h,c,r=5){
 pen.fillStyle=c;pen.beginPath();
 if(pen.roundRect)pen.roundRect(x,y,w,h,r);else pen.rect(x,y,w,h);pen.fill()
}
function txt(x,y,s,c='#fff9df',size=10){
 pen.fillStyle=c;pen.font='bold '+size+'px sans-serif';pen.textAlign='center';pen.textBaseline='middle';pen.fillText(s,x,y)
}
function terrain(t){
 cached=t;pen=paper.getContext('2d');pen.setTransform(3,0,0,3,0,0);
 const ground=['#85ad77','#a9b66f','#c6a468','#a2bdaf'][t],trees=['#367665','#587e46','#a25733','#577d79'][t],light=['#8fce77','#c5ce72','#ffc363','#d7e5d8'][t];
 const grad=pen.createLinearGradient(0,0,160,260);grad.addColorStop(0,ground);grad.addColorStop(1,['#548c6e','#749353','#a77a4d','#739795'][t]);
 pen.fillStyle=grad;pen.fillRect(0,0,360,280);
 let seed=304;const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<120;i++)oval(rng()*360,rng()*280,5+rng()*43,5+rng()*19,i%2?'#ffefb612':'#2053480c');
 for(let i=0;i<940;i++){
  const x=rng()*360,y=rng()*280;
  oval(x,y,.4+rng(),.6,i%3?'#fdf4bf61':'#25483d44');
  if(i%6===0)path('M'+x+' '+y+'l-1-2m1 2l2-2','',trees,.6)
 }
 // River, wet shore, small eddies and the bay at the foot of the island.
 const river='M166 -10C128 49 215 85 170 129S21 162 46 290',bay='M380 157Q284 143 263 202T242 302';
 for(const [d,b] of [[river,14],[bay,18]]){
  path(d,'','#416d59',b+8);path(d,'','#dacb93',b+5);path(d,'','#3b8189',b);path(d,'','#5ea7ab',b-4);path(d,'','#9ad5c9',1,[6,9,3,13])
 }
 for(const [x,y,u] of [[24,11,1],[93,0,.7],[232,2,.84],[340,23,1],[93,226,.47],[0,112,.68]]){
  pen.save();pen.translate(x,y);pen.scale(u,u);
  path('M-38 27L-9 -16L3 0L12-8L41 29Q8 37 -38 27','#627e74');
  path('M-9-16L-2 26L-38 27Z M12-8L15 24L-7 26Z','#8c9b81');
  path('M-22 4L-9-16L3 0L12-8L21 4L11 1L6 6L-2 1L-8 6L-12 0Z','#e2ebd4');pen.restore()
 }
 for(const [cx,cy,n] of [[26,57,11],[126,37,13],[214,40,12],[326,75,13],[15,139,12],[336,130,10],[100,199,13],[134,258,12],[222,218,10],[333,264,9],[9,237,10],[269,272,6],[212,149,5]]){
  const points=Array.from({length:n},()=>[cx+(rng()-.5)*46,cy+(rng()-.5)*36,.55+rng()*.62]).sort((a,b)=>a[1]-b[1]);
  for(const [x,y,k] of points){
   pen.save();pen.translate(x,y);pen.scale(k,k);oval(1,2,7,3,'#103c3c38');plate(-1,-6,2,8,'#67543a');
   path('M0-19L-6-10H-4L-8-4H-6L-8 0Q0 3 8 0L6-5H8L4-10H6Z',trees,'#2d5449',.65);
   path('M0-19L-6-10H-4L-8-4H-6L-8 0L-1 -2L-4-3L0-8Z',light);pen.restore()
  }
 }
 pen=ctx;
}
function cottage(x,y,c){
 pen.save();pen.translate(x,y);oval(1,6,17,5,'#1a3b3144');plate(-11,-7,22,14,'#f8d494',2);plate(4,-8,7,15,'#bc8d62',1);
 plate(-6,0,4,7,'#554437',1);plate(1,-3,5,5,'#805a3d',1);plate(2,-2,3,3,'#fff7a6',.6);
 path('M-14 -5L-4-17H8L15-5Z',c,'#674b38',1);path('M-14 -5L-4-17L5-5Z','#ffe5ae','#744d36',.75);
 oval(-4,-8,1.4,1.4,'#81564b');pen.restore()
}
function facilities(w,h,now){
 const z=w.commons.towns[h.i];
 for(let i=0;i<3;i++){
  const b=z.sites[i],p=R.site(h,i);
  if(!b&&z.lot?.i!==i)continue;
  pen.save();pen.translate(p.x,p.y);
  oval(0,5,11,4,'#3047345e');
  if(!b){
   path('M-8 5v-12m16 12v-12M-8 0H8M-8-5H8','','#7b512e',2);
   txt(0,-2,z.lot.bits.length+'/'+R.costs[i],'#fff8dd',8)
  }else if(i===0){
   plate(-8,-5,16,10,'#b77a44',2);oval(0,4,8,3,'#855631');
   path('M-8 1q8 4 16 0M-8-3q8 4 16 0','','#f6c38a',1.1);
   oval(0,-5,8,3.6,'#483b31','#f4d1a5',1.3);
   if(z.water.length)oval(0,-5,6.5,2.4,'#54c5e3','#a9edfa',.7)
  }else if(i===1){
   path('M-10-4L5-8L11 3L-4 7Z','#986038','#e1b570',1.6);
   for(const k of [-1,0,1]){
    path('M'+(k*4-2)+' -4l4 8','','#643927',1.5);
    if(z.crop){oval(k*4-1,-3,2,3,'#9adb60');oval(k*4+1,1,1.8,2.4,w.day>=z.crop.ripe?'#ffce60':'#5fa541')}
   }
  }else{
   plate(-7,-3,14,9,'#79543d',3);path('M-8-3L-5-9H4L8-3Z','#f2a06b','#723f32');
   plate(-4,0,8,6,'#472e29',3);oval(0,3,2.4,2.9,'#ffbb49');plate(2,-12,3,7,'#8c5949');
   if(!paused){const y=now/260%8;oval(4+y/4,-13-y,1+y/5,1.6,'#fff8ef8a')}
  }
  if(!b?.hp&&b){oval(6,-6,5,5,'#a54530');txt(6,-5,'!','#fff6e0',8)}
  pen.restore()
 }
}
function overlays(w){
 for(const h of w.homes){
  if(!local(h.i))continue;
  if(!h.active)continue;
  const z=w.commons.towns[h.i],n=w.people.filter(a=>a.home===h.i).length;
  const x=Math.max(62+bank*360,Math.min(298+bank*360,h.x)),y=h.y-6;
  plate(x-58,y-29,116,58,'#102b32f5',9);
  for(const [k,q] of [h.bin[0].length,h.bin[1].length,z.water.length].entries()){
   const row=y-16+k*16,max=k===2?z.sites[0]?.cap||1:Math.max(n*3,q,1);
   txt(x-32,row,['Еда','Вода','Резерв'][k],'#d9ebe3',9);
   plate(x-9,row-2.6,42,5.2,'#335158',2.6);
   if(q)plate(x-9,row-2.6,Math.max(2,42*q/max),5.2,['#ffca79','#77cde6','#9fe6bf'][k],2.6);
   txt(x+45,row,q,k!==2&&q<n?'#ff9c7b':'#fffce9',10)
  }
 }
}
function trailIcon(p,x,y,r,on){
 pen.save();pen.translate(x,y);pen.scale(r/10,r/10);
 oval(0,2,11,11,'#09272c56');
 oval(0,0,10,10,p.k?'#15516a':'#703e39',on?'#ffda84':'#f6f5d4',on?2:1.3);
 if(p.k){
  path('M0-7C-2-4-5 0-5 2A5 5 0 0 0 5 2C5 0 2-4 0-7Z','#84e0ff');
  path('M-3 2q0 2 2 2','','#faffff',1.4)
 }else{
  path('M1-2Q-5-1-5-6Q0-7 1-2M0-1Q0-7 6-6Q6-2 0-1','#b1e88a');
  for(const [u,v] of [[-3,1],[3,1],[0,4]])oval(u,v,2.7,2.7,'#ff9b75','#ffcb99',.65)
 }
 if(p.sign){
  plate(5,-12,3,10,'#fee1ab',1);path('M3-12H11L14-9L11-7H3Z','#ffcd79','#664022',.8)
 }
 pen.restore()
}
function trailLayer(w,now){
 const f=w.trails;
 pen.fillStyle='#071f27a8';pen.fillRect(360*bank,0,360,280);
 for(const p of f.spots){
  if(!local(p.at))continue;
  const a=w.homes[p.at];
  if(!p.founder)continue;
  const d='M'+a.x+' '+a.y+' L'+p.x+' '+p.y;
  const known=!!p.sign||w.people.some(x=>x.home===p.at&&x.paths.some(y=>y.i===p.i));
  const color=known?(p.i===trail?'#ffe797':p.k?'#8ddfff':'#ffb18a'):'#acb7b3';
  path(d,'','#082e39a1',6);
  pen.lineDashOffset=paused?0:-(now/160)%9;path(d,'',color,p.i===trail?3.4:2,known?[6,3]:[2,5]);pen.lineDashOffset=0;
 }
 for(const h of w.homes){
  if(!local(h.i))continue;
  const x=h.x,y=h.y;
  if(!h.active)continue;
  cottage(x,y-6,colors[h.i]);
  plate(x-27,y+9,54,15,'#0c292bf2',6);txt(x,y+17,h.name,'#fff4d7',10)
 }
 for(const p of f.spots){
  if(!local(p.at))continue;
  if(!p.founder)continue;
  const {x,y,i}=p,on=i===trail;
  if(on)oval(x,y,17,17,'#fff9af33','#ffe6a5',1);
  trailIcon(p,x,y,on?12:10,on);
  // The island grove sits below the nameplate for Ключ. Keep its badge on the right.
  const tx=i%8===6?x+36:Math.max(18+bank*360,Math.min(342+bank*360,x)),ty=i%8===6?y:y<55?y+22:y-23;
  plate(tx-16,ty-7,32,14,on?'#ffe59b':'#0b282ef5',6);
  txt(tx,ty+.6,p.stock+'/'+p.cap,on?'#142f31':'#e6faf8',9)
 }
 hits=[];
 for(const a of w.people){
  if(a.x<bank*360||a.x>=bank*360+360)continue;
  const j=a.work;if(j?.kind!=='field')continue;
  if(j.explore&&!f.spots[j.i].founder){
   const h=w.homes[a.home];path('M'+h.x+' '+h.y+'L'+a.x+' '+a.y,'','#ffe8af',1.6,[2,3])
  }
  hits.push({id:a.id,x:a.x,y:a.y});
  oval(a.x,a.y,5,6,colors[a.home],'#0c2730',1.3);
  for(const u of [-1.8,1.8])oval(a.x+u,a.y-.8,.75,1.15,'#1a3431');
  if(j.load?.length)oval(a.x+4,a.y+4,3,3,'#b16434','#ffdd8a',.9)
 }
 if(!f.spots.some(p=>p.founder&&local(p.at))){
  pen.save();pen.translate(bank*360,0);
  plate(54,119,252,44,'#092831ec',10);txt(180,133,'Здесь появятся первые тропы','#fff1c6',12);
  txt(180,150,'Разведка начнётся при нехватке запасов','#d4eee4',10);pen.restore()
 }
}
function routeButton(w,p){
 return '<button data-trail="'+p.i+'" class="trChoice" aria-pressed="'+(p.i===trail)+'">'+esc(p.name)+'</button>'
}
function current(w){
 const f=w.trails;
 if(!f.spots[trail]?.founder||!local(f.spots[trail].at))trail=f.stories.find(x=>local(f.spots[x.i].at))?.i??f.spots.find(t=>t.founder&&local(t.at))?.i??-1;
 return w.trails.spots[trail]
}
function proofTrail(w,e){
 const nodes=e.chain.slice().reverse().concat(e.who);
 const line=nodes.map(id=>'<button data-track="'+esc(id)+'" '+(w.people.some(a=>a.id===id)?'':'disabled')+'>'+esc(id)+'</button>').join('<span>›</span>');
 return '<div class="uBox trProof"><b>'+esc(w.trails.spots[e.i].name)+' · день '+e.day+'</b>'+
 '<small>'+(e.how==='guide'?'Личный урок':'Путевой знак')+' · '+(e.after?'доставка после ухода наставника':'первая доставка ученика')+'</small>'+
 '<div class="trChain">'+(e.depth>5?'… ':'')+line+'</div>'+
 '<div>'+esc(e.who)+' узнал путь от '+esc(e.by)+' на '+e.learned+'-й день. '+(e.first?'Впервые принёс':'Снова принёс')+' '+e.n+' ед. за '+e.duration+' тактов.</div>'+
 '<small>Груз №'+e.firstUnit+(e.n>1?'–'+(e.firstUnit+e.n-1):'')+' · поколение '+e.gen+' · звеньев в цепочке '+(e.depth+1)+'</small></div>'
}
function trailPanel(w){
 const f=w.trails,p=current(w),s=f.stats;
 if(!p)return box('Неизведанная местность','Когда привычный источник иссякнет, взрослый житель сможет отправиться на разведку.','Для первого открытия надо принести находку домой.');
 const local=w.people.filter(x=>x.home===p.at&&x.paths.some(b=>b.i===p.i));
 const masters=local.filter(x=>x.paths.some(b=>b.i===p.i&&b.runs>=2));
 const trips=w.people.filter(x=>x.work?.kind==='field'&&x.work.i===p.i);
 let out='<div class="trSelected"><div><b>'+p.name+'</b><small>'+w.homes[p.at].name+' · '+R.goods[p.k]+' · запас '+p.stock+' из '+p.cap+'</small></div>'+
 '<span>'+p.arrived+' ед.<small>доставлено</small></span></div>'+
 '<div class="trCaption">Выбери источник на карте. Флажок показывает, где оставлен знак.</div>';
 if(p.report)out+='<div class="uLine"><em>День '+p.report.day+' · '+esc(p.report.by)+'</em> · после сбора осталось '+p.report.left+' ед.</div>';
 if(trips.length)out+='<div class="uLine">'+trips.map(a=>'<em>'+esc(a.id)+'</em> · '+esc(a.job)).join(' · ')+'</div>';
 out+='<div class="uBox"><b>Открыл '+esc(p.founder)+' · день '+p.since+'</b>Знают дорогу '+local.length+' · проводников '+masters.length+
 '<small>'+(p.sign?'Знак поставил '+esc(p.sign.by)+' · действует до дня '+p.sign.end:!local.length?'Тропа забыта. Нужно исследовать заново.':'Указателя нет. Путь помнят жители.')+'</small>'+
 (local.length?'<div class="trChain">'+local.map(a=>'<button data-track="'+esc(a.id)+'">'+esc(a.id)+(masters.includes(a)?' ★':'')+'</button>').join('')+'</div>':'')+
 '<small>★ После двух доставок житель может учить других.</small></div>';
 const ep=f.stories.filter(e=>e.i===p.i);
 out+=sub('Кто передал путь',ep.length?ep.slice(0,2).map(e=>proofTrail(w,e)).join(''):'<p>Пока нет записей о самостоятельной доставке ученика.</p>');
 out+='<p>Показаны последние звенья. Серым отмечены ушедшие жители.</p>';
 out+=sub('Все открытые тропы','<div class="uRow">'+f.spots.filter(b=>b.founder).map(b=>routeButton(w,b)).join('')+'</div>');
 out+=box('По всем тропам · '+s.found+' из '+f.spots.length,'Еда '+s.food+' · вода '+s.water+' · пустых источников при прибытии '+s.dry,
   'Личных встреч '+s.meetings+' · прочитано знаков '+s.read+' · первых доставок учеников '+s.solo);
 return out+sub('События на тропе',lines(f.events.filter(x=>x.i===p.i).slice(0,6)))
}
function pathMemory(w,a){
 let out='';
 for(const x of a.paths){
  const p=w.trails.spots[x.i];
  out+='<button class="uAction trMemory" data-trail="'+p.i+'"><b>'+p.name+' · '+(x.runs>=2?'проводник':x.runs?'первый поход':'нужна практика')+'</b>'+
    '<small>'+esc(x.how==='self'?'Разведал сам':(x.how==='sign'?'Знак оставил ':'Показал ')+x.source)+' · успешных походов '+x.runs+' · '+x.total+' ед.</small></button>'
 }
 return out?sub('Память о тропах',out+'<p>Показал путь другим · '+a.teaches+'</p>'):''
}

const variants={routes:'Тропы',reports:'Сводки',mentors:'Проводники',marks:'Знаки',works:'Общие работы',aid:'Взаимопомощь',adapt:'Уроки испытаний',teach:'Обучение',prepare:'Прогноз запасов',expansion:'Переправа',careers:'Опыт работы',apprentices:'Ученичество',devices:'Мастерские',iterate:'Доработка схем',pacts:'Договоры',tanks:'Цистерны',specialty:'Специализация',friends:'Рабочие пары',refit:'Доработка цистерн',requests:'Адресная помощь',evidence:'История неудач',irrigation:'Полив'};
function experiment(w){
 const x=comparison;
 let out='<p>Две копии мира проживут 40 дней. Выбери, что отключить во второй копии. Расчёт не меняет основной мир.</p>';
 out+='<div class="uRow">'+buttons('experiment',Object.entries(variants))+'</div>';
 if(!x)return out+box('Выбери условие сравнения','Например, как изменится питание, если жители перестанут строить, готовить и работать на огороде?','Игра продолжит идти с выбранной скоростью. Для точного повторения поставь её на паузу.');
 const [a,b]=x.branches;
 const info={
  tanks:'Во второй копии жители перестанут работать с цистернами. Запас останется внутри. Водосборы и мастерские продолжат работу.',
  specialty:'Сложным работам и обычной добыче присваивается одинаковый вес. Накопленные навыки сохраняются.',
  friends:'Во второй копии строят по одному. Доверие рабочих пар перестаёт влиять на выбор мастеров и главы дома.',
  refit:'Обе копии могут строить и ремонтировать цистерны. Только первая меняет детали ради большей вместимости.',
  requests:'Первая копия учитывает резервы, грузы в пути и результаты помощи. Вторая использует правила помощи 200.0.',
  evidence:'Сравниваем, как влияет дополнительный учёт прошлых неудач на выбор схем в мастерских.',
  irrigation:'Во второй копии огороды живут на обычном поливе при посеве. Оставшаяся вода сохраняется в цистернах.',
  expansion:'Закрывается путь для новых переходов и строительства переправы. Существующие поселения остаются на месте.',
  careers:'Вторая копия отключает накопление профессионального опыта, ускорение от него и новые профессиональные уроки.',
  apprentices:'Без новых уроков профессии по-прежнему можно освоить своим трудом.',
  devices:'Останавливаются новые работы мастерских, выдача их резервов и использование тележек. Прежние грузы остаются у жителей.',
  iterate:'Мастера перестают заимствовать и дорабатывать схемы, сохраняя возможность пробовать собственные сочетания.',
  pacts:'Без новых обязательств остаются обычный обмен и экстренная помощь.',
  reports:'Только при включённых сводках жители сообщают, сколько осталось после сбора. Местные источники и сезонные условия одинаковы.',routes:'Без троп нельзя искать и посещать дополнительные источники. Обычная добыча доступна обеим копиям.',mentors:'Отключены только новые личные уроки о тропах. Сохраняются прежние знания, разведка и указатели.',marks:'Без знаков жители не оставляют и не читают новые подсказки. Ранее изученные тропы остаются.',teach:'Включает уроки ремесла, чтение записей, обучение маршрутам и путевые знаки.'};
 if(info[x.field])out+='<p>'+info[x.field]+'</p>';
 out+='<div class="uBox"><b>'+esc(variants[x.field])+' · '+x.days+' дней</b><small>От такта '+x.start+' · оба мира начали вместе</small>'+
 '<div class="cxRow"><small>Итог</small><span>Вкл.</span><em>Выкл.</em></div>';
 for(const [k,name] of Object.entries({people:'Живы',deaths:'Умерли',loss:'Пропущено пайков',shortages:'Дней нехватки¹',served:'Порций из кухни',water:'Из водосборов',food:'Урожай',tools:'Инструменты',taught:'Уроки ремесла',help:'Помощь, ед.',rations:'Всего нужно пайков',carried:'С троп, ед.',solo:'Первые походы²',inherited:'По подсказке, ед.',returns:'После ухода³',empty:'Пустых выходов',searches:'Разведок',warned:'Отложено по сводке',settled:'Жилых поселений',formed:'Первые профессии',used:'Практик после урока',devices:'Новых устройств',reserve:'Из мастерских, ед.',cart:'Выигрыш в пути, такты',pact:'По договорам, ед.',built:'Новых цистерн',wet:'Вода на питание',heritage:'После ухода водоноса',pairs:'Новых пар',joint:'Общих работ',rework:'Проверенных доработок',effective:'Помощь в питании',lost:'Без отметки за 4 дня',proof:'Удачных повторов',grown:'Собрано от полива'})){
  out+='<div class="cxRow"><div>'+name+'</div><span>'+a[k]+'</span><em>'+b[k]+'</em></div>'
 }
 const percent=t=>t.rations?(100*t.loss/t.rations).toFixed(2).replace('.',',')+'%':'—';
 out+='<div class="cxRate"><small>Доля пропущенных пайков</small><b>'+percent(a)+' / '+percent(b)+'</b></div>';
 const diff=a.loss-b.loss;
 return out+'<p>¹ Сумма по всем домам. Вымершие миры перестают потреблять запасы.</p><p>² Первые доставки учеников по каждому пути. ³ Первый успешный поход по тропе после ухода учителя.</p></div>'+
 box(!a.survived||!b.survived?'Один или оба мира опустели':diff?'В первой копии пропусков на '+Math.abs(diff)+(diff<0?' меньше':' больше'):'Одинаковое число пропусков','Это один опыт. Дальнейшие решения жителей и события могут разойтись. Уже начатые дела могут завершиться в обеих копиях.')
}
function graph(w){
 const items=w.commons.timeline.slice(0,36).reverse();
 if(items.length<2)return '<p>График появится после двух замеров. Интервал — пять дней.</p>';
 const scale=Math.min(2,60/Math.max(1,...items.map(t=>t.n)));
 const pts=items.map((t,i)=>[6+i*288/(items.length-1),76-scale*t.n]);
 const line='M'+pts.map(p=>p.join(',')).join(' L'),first=items[0],end=items.at(-1);
 return '<div class="uBox"><b>Жители · '+first.n+' → '+end.n+'</b><svg viewBox="0 0 300 86" role="img" aria-label="Изменение населения с дня '+first.day+' по день '+end.day+'">'+
 '<path d="M6 20H294M6 48H294M6 76H294" stroke="#36515b" fill="none"/><path d="'+line+' L294 76H6Z" fill="#5acaae22"/><path d="'+line+'" fill="none" stroke="#9ce7cd" stroke-width="2.8" stroke-linejoin="round"/>'+
 '<circle cx="294" cy="'+pts.at(-1)[1]+'" r="4" fill="#ffd186"/></svg><small>Дни '+first.day+'–'+end.day+' · пропусков питания '+(end.loss-first.loss)+' · взято из резерва '+(end.used-first.used)+'</small></div>'
}
function settlement(w,h){
 const z=w.commons.towns[h.i],b=z.sites,v=z.vote;
 const cells=['Водосбор','Огород','Кухня'];
 let out='<div class="uBox cxTown"><b>'+esc(h.name)+' · хозяйство</b>';
 if(v)out+='<small>Совет · '+esc(v.by)+' · '+esc(R.titles[v.i])+' · '+esc(v.yes)+' из '+esc(v.n)+' за. '+esc(v.why)+'.</small>';
 for(let k=0;k<3;k++){
  const t=b[k],p=z.lot;
  if(!t&&p?.i!==k)continue;
  const status=!t?(p.paused?'На паузе · ':'Строят · ')+p.bits.length+'/'+R.costs[k]:!t.hp?'Нужен ремонт':
    k===0?z.water.length+' / '+t.cap+' ед. воды':k===1?z.crop?'Сбор с дня '+z.crop.ripe:'Свободен':z.meals.length+' порц. готово';
  out+='<div class="uLine"><em>'+cells[k]+'</em> · '+esc(status);
  if(t)out+='<small>Строили '+esc([...new Set(t.authors)].join(', '))+' · износ '+(t.life-t.hp)+'/'+t.life+(t.good?' · с подарком':'')+'</small>';
  out+='</div>'
 }
 if(!v)out+='<small>Для начала стройки нужен совет и хотя бы трое жителей.</small>';
 out+='<p>Из резерва '+z.draw+' · собрано '+z.pick+' · съедено порций '+z.serve+'</p>';
 if(z.outlook.some(Boolean))out+='<p>Дополнительная цель на складе · еда +'+z.outlook[0]+' · вода +'+z.outlook[1]+'</p>';
 if(z.prior.some(Boolean))out+='<p>Перед сменой сезона вспомнили прошлую нехватку.</p>';
 return out+'</div>'
}
function lineage(w,a){
 const line=R.ancestors(w,a.id),children=w.commons.kin.filter(b=>b.parent===a.id);
 const entry=b=>'<button class="cxKin" data-who="'+esc(b.id)+'" '+(b.died!=null?'disabled':'')+'>'+esc(b.id)+(b.died!==null?' · †'+esc(b.died):'')+'</button>';
 return '<div class="uBox"><b>Семья · '+esc(R.label(a))+'</b><small>От жителя к предкам · † день ухода</small><div class="uRow">'+line.slice(0,10).map(entry).join('')+'</div>'+
 (line.at(-1)?.parent?'<small>Дальние записи не сохранились.</small>':'')+
 (children.length?'<small>Дети</small><div class="uRow">'+children.map(entry).join('')+'</div>':'')+
 (a.cooked?'<p>Приготовлено порций · '+esc(a.cooked)+'</p>':'')+'</div>'
}
function evidence(w){
 const c=w.commons,S=c.stats;
 return box('Испытано · '+S.reviews,'Улучшенных сборок '+S.revised+' · окупились '+S.adopted,'При оценке учитываются масса и время возвращения с грузом.')+
 c.tests.slice(0,3).map(t=>box('№'+t.n+' · '+(t.ok?'Принят':'Отвергнут')+' · '+w.homes[t.i].name,
  'С инструментом '+t.actual+' за '+t.full+' такт. Вручную '+t.base+' за '+t.bare+' такт. (расчёт)',
  'Испытал '+t.by+' · '+t.plan.map(i=>R.names[i]).join(' + '))).join('')
}

const Hz=R.horizon;
let bank=0,section='ford',skill=-1,which=-1,pulseAt=0;
const bankOf=i=>i<4?0:1,local=i=>bank===bankOf(i);
const regionNames=['Долина','Нагорье'];
function highland(t){
 cached=t+4;pen=paper.getContext('2d');pen.setTransform(3,0,0,3,0,0);
 const grass=['#81ad99','#99b870','#cc9b5c','#b9d1dc'][t],shade=['#397b73','#598054','#945a49','#729999'][t];
 let seed=808;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const g=pen.createLinearGradient(100,0,141,280);g.addColorStop(0,grass);g.addColorStop(1,shade);
 pen.fillStyle=g;pen.fillRect(0,0,360,280);
 for(let i=0;i<85;i++)oval(360*rnd(),40+rnd()*250,8+rnd()*40,6+rnd()*14,i%3?'#fff1c514':'#123c4421');
 for(const [x,y,k] of [[12,39,.8],[36,28,1],[74,14,.7],[122,14,.7],[250,12,.9],[313,22,1.2],[354,27,.8],[52,217,.72],[16,240,.9],[330,137,.55]]){
  pen.save();pen.translate(x,y);pen.scale(k,k);
  path('M-39 10 L-18 -17 -10 -12 7 -44 27 -14 44 9Q-6 17-39 10',t===3?'#97afbc':'#526a76');
  path('M-39 10L-18-17L-9-9L7-44L3-14L-11 6Z',t===3?'#cedee7':'#98a6a5');
  path('M7-44L27-14L15-22L12-13L5-24L-8-16Z','#fff4df');
  path('M-27 5L-17-7L-12 4L0-3L-6 6Z','#dce3d580');pen.restore()
 }
 const stream='M194 -9C239 37 156 33 175 78S291 125 250 163Q225 181 220 224T189 298';
 path(stream,'','#375957',25);path(stream,'','#d8c692',21);path(stream,'','#297b99',17);path(stream,'','#55babb',12);
 path(stream,'','#a0eff0',1.3,[5,8,2,4]);
 oval(211,247,31,19,'#316f82','#d7c395',3);oval(211,245,25,14,'#54acb4');
 for(let i=0;i<12;i++){let x=194+rnd()*34,y=236+rnd()*19;path('M'+x+' '+y+'l6 -1','','#daf5e399',1)}
 for(let i=0;i<480;i++){
  const x=rnd()*360,y=rnd()*280;if(Math.abs(x-200)<12)continue;
  oval(x,y,.4+rnd(),.6,i%5?'#fff1be79':'#efbc54')
 }
 for(const [cx,cy,n] of [[24,64,15],[132,46,10],[213,42,7],[159,129,9],[67,166,12],[346,213,9],[79,274,12],[305,274,9],[147,279,9]]){
  const group=Array.from({length:n},()=>[cx+40*rnd()-20,cy+35*rnd()-17,.4+rnd()*.62]).sort((a,b)=>a[1]-b[1]);
  for(const [x,y,s] of group){
   pen.save();pen.translate(x,y);pen.scale(s,s);oval(0,2,7,2.2,'#0c263855');
   plate(-1,-12,2,18,'#77523c');path('M0-23L-8-6L-5-7L-10 0Q-1 4 10 0L5-7L8-6Z','#255659');
   path('M0-23L-8-6L-3-8L-8 0L-3-2L1-12Z',t===3?'#e1f3e4':'#67af7b');pen.restore()
  }
 }
 pen=ctx
}
function crossing(w){
 const b=w.horizon.bridge;
 if(b.started===null)return;
 pen.save();pen.translate(360,148);
 path('M-3 -150Q-22 -81 -7 -18T-3 138','','#e5d398',23);
 path('M-3 -150Q-22 -81 -7 -18T-3 138','','#347889',18);
 path('M-3 -150Q-22 -81 -7 -18T-3 138','','#60b6c3',12);
 path('M-3 -150Q-22 -81 -7 -18T-3 138','','#fff6e586',1.7,[4,9]);
 path('M-44 1L42 1','','#4c433b',16);
 for(let i=0;i<b.parts.length;i++){
  const x=i*8-40;plate(x,-7,7,15,i%2?'#e9b46d':'#c49561',1)
 }
 for(const y of [-8,8]){
  path('M-40 '+y+'h80','','#553c2c',1.3);
  for(let i=-3;i<=3;i++)oval(i*12,y,2.2,2.2,'#a96538','#ffe8aa',.8)
 }
 pen.restore()
}
function atelier(w,h){
 const z=w.horizon.camps[h.i];
 if(!z.works.some(Boolean))return;
 pen.save();pen.translate(h.x+10,h.y-25);
 plate(-7,-5,15,11,'#e3c190',1);
 path('M-10-4L-4-11H7L10-4Z','#a95338','#563f32',1);
 plate(-4,-2,4,7,'#704d38',.3);plate(2,-2,3,4,'#ffe89d',.5);
 const spin=paused?0:w.tick*.04;
 if(z.works[2]?.hp){
  pen.save();pen.translate(9,-2);pen.rotate(spin);
  for(let i=0;i<4;i++){pen.rotate(Math.PI/2);path('M0 0L-2-9H2L2-3Z','#fff1c8','#735339',.6)}
  oval(0,0,1.7,1.7,'#985833');pen.restore()
 }
 if(z.works[1]){oval(-8,4,4,2,'#a47d4d');oval(-8,1,4,2,'#7bd1df','#fff0ae',1)}
 pen.restore()
}
function menu(w){
 const b=w.horizon.bridge;
 const counts=[0,0];for(const a of w.people)counts[bankOf(a.home)]++;
 return regionNames.map((name,i)=>'<button data-bank="'+i+'" aria-pressed="'+(bank===i)+'">'+name+
   (i&&b.opened===null?' <small>◇</small>':' <em>'+counts[i]+'</em>')+'</button>').join('')+
   '<button class="hzGate" data-era="ford" aria-label="Переправа и мастерские"><svg viewBox="0 0 26 18" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.6"><path d="M1 10h24M4 4v9m18-9v9M2 7q11-9 22 0M8 4v6m5-7v7m5-6v6M1 16q3-2 6 0t6 0t6 0t6 0"/></svg>'+(b.opened===null?b.parts.length+'/10':'Обзор')+'</button>'
}
const cards={ford:'Переправа',jobs:'Профессии',shop:'Мастерские',ally:'Договоры'};
const little=(k,txt)=>'<button class="hzLink" data-era="'+k+'">'+esc(txt)+'</button>';
function smallStat(n,label){return '<div><b>'+esc(n)+'</b><small>'+esc(label)+'</small></div>'}
function who(w,id){
 return w.people.some(a=>a.id===id)?'<button class="hzPerson" data-track="'+esc(id)+'">'+esc(id)+'</button>':'<span class="hzAbsent">'+esc(id)+' †</span>'
}
function regionCard(w){
 const f=w.horizon,b=f.bridge,S=f.stats;
 const bars=Array.from({length:10},(_,i)=>'<i class="'+(b.parts[i]?'done':'')+'"></i>').join('');
 let out='<div class="hzHero"><small>ДОЛИНА　 /　 НАГОРЬЕ</small><strong>'+(b.opened!==null?'Открыта с '+b.opened+'-го дня':b.started!==null?'На стройке · '+b.parts.length+' из 10':'Путь на восток')+'</strong>'+
  '<div class="hzPlanks">'+bars+'</div>'+
  '<p>'+(b.started===null?'Для решения нужны четыре заселённых дома, 17 жителей и большинство на совете.':
   'Советы за переправу · '+b.yes+' из '+b.total+'. Доставки из '+new Set(b.from).size+' поселений.')+'</p></div>';
 out+='<div class="hzStats">'+smallStat(S.crossings,'переходов')+smallStat(S.settlers,'переселений')+smallStat(S.cargo,'ед. груза')+'</div>';
 for(let i=0;i<2;i++){
  const homes=w.homes.filter(h=>bankOf(h.i)===i&&h.active);
  if(i&&!w.homes[4])continue;
  const group=w.people.filter(a=>bankOf(a.home)===i);
  out+='<button class="uAction hzHome" data-bank="'+i+'">'+regionNames[i]+' · '+group.length+' жит.　›<small>'+esc(homes.map(x=>x.name).join(' · ')||'Первый дом ещё не основан')+'</small></button>'
 }
 const walking=w.people.filter(a=>a.work?.kind==='ford'||a.work?.dest!==undefined&&bankOf(a.work.dest)!==bankOf(a.home));
 if(walking.length)out+=sub('Сейчас в пути',walking.slice(0,8).map(x=>'<div class="uLine">'+who(w,x.id)+'　'+esc(x.job)+(x.work?.load?.length?' · груз '+x.work.load.length:'')+'</div>').join(''));
 if(b.parts.length)out+=sub('Вклад в стройку',w.homes.slice(0,4).map(h=>{
   const details=b.from.map((n,i)=>n===h.i?b.hands[i]+' → №'+b.parts[i].n:null).filter(Boolean);
   return details.length?box(h.name+' · '+details.length+' дет.',details.join(' · ')):''
 }).join(''));
 return out+sub('Вехи',lines(f.ledger.filter(e=>e.kind!=='treaty').slice(0,8)))
}
function careerCard(w,a){
 const t=a.trade,r=t.training;
 const list=t.xp.map((v,k)=>[k,v]).filter(x=>x[1]).sort((x,y)=>y[1]-x[1]).slice(0,4);
 return '<div class="uBox"><b>'+esc(Hz.current(a))+(t.level?' · уровень '+t.level:'')+'</b>'+
  (list.length?list.map(([k,v])=>'<div class="hzBar"><small>'+Hz.professions[k]+'</small><i><u style="width:'+Math.min(100,Math.round(100*v/42))+'%"></u></i>'+v+'</div>').join(''):'<small>Первое дело проявится после трёх единиц опыта.</small>')+
  (r?'<p>Учитель '+esc(r.by)+' · '+Hz.professions[r.k]+'. Нужно применить приём до дня '+r.end+'.</p>':'')+
  '<small>Успешных практик '+t.practice+' · обучил '+t.students+' · смен дела '+t.changes+'</small>'+
  little('jobs','Профессии мира　›')+'</div>'
}
function occupations(w){
 const f=w.horizon,S=f.stats;
 let out='<div class="hzStats">'+smallStat(S.awards,'первых дел')+smallStat(S.practice,'практик')+smallStat(S.legacy,'после ухода')+'</div>';
 out+='<p>Опыт дают выполненные задачи. За сложную работу начисляется до четырёх очков. Пороги уровней — 3, 9, 20 и 42. После урока нужно самостоятельно выполнить работу.</p><div class="uRow">'+
  buttons('skill',[[-1,'Все'],...Hz.professions.map((x,i)=>[i,x+' · '+w.people.filter(a=>a.trade.role===i).length])])+'</div>';
 const roster=w.people.filter(a=>skill===-1||skill===a.trade.role).sort((a,b)=>b.trade.level-a.trade.level||b.trade.practice-a.trade.practice);
 out+=sub('Жители · '+roster.length,roster.map(a=>'<button class="uAction hzHome" data-track="'+esc(a.id)+'">'+esc(R.label(a))+'　·　'+esc(Hz.current(a))+'　'+(a.trade.level||'')+'<small>'+
  esc(w.homes[a.home].name)+' · '+esc(a.job)+'</small></button>').join('')||'<p>Пока никто не выбрал это дело основным.</p>');
 return out+sub('Ученик применил приём',f.families.slice(0,8).map(e=>'<div class="uLine">'+who(w,e.by)+' → '+who(w,e.who)+' · '+Hz.professions[e.k]+'<small>Урок · '+e.met+' д.　Практика · '+e.day+' д.'+(e.gone?' · после ухода наставника':'')+'</small></div>').join('')||'<p>Первые уроки ещё впереди.</p>')
}
function workshop(w){
 const f=w.horizon,S=f.stats;
 let out='<div class="hzStats">'+smallStat(S.variants,'схем')+smallStat(S.released,'ед. в дело')+smallStat(S.copies,'по обмену')+'</div>'+
 '<p>Детали и соединение влияют на вместимость, срок службы и экономию времени. Проверка требует трёх единиц выданного запаса или трёх сэкономленных тактов пути.</p>';
 out+='<div class="uRow">'+buttons('workshop',[[-1,'Все'],...w.homes.filter(h=>h.active).map(h=>[h.i,h.name])])+'</div>';
 const sample=f.proof.filter(e=>which===-1||which===e.at);
 const e=sample.find(x=>x.ok&&x.source>=0)||sample.find(x=>x.ok)||sample[0];
 if(e)out+='<div class="hzHero"><small>'+(e.ok?'ПРОВЕРЕНО':e.untested?'НЕ БЫЛО СПРОСА':'МАЛО ПОЛЬЗЫ')+'　 /　 '+esc(w.homes[e.at].name)+'</small>'+
  '<strong>'+Hz.tools[e.k]+' №'+e.serial+'</strong>'+
  '<p>'+esc(e.plan.map(k=>R.names[k]).join(' + '))+' · '+Hz.forms[e.mode]+'</p>'+
  '<p>'+(e.source>=0?esc(w.homes[e.source].name)+' · '+esc(e.prior)+' → ':'')+esc(e.by)+' · '+e.value+(e.k===2?' такт. сэкономлено':' ед. выдано')+'</p></div>';
 for(const h of w.homes.filter(h=>h.active&&(which===-1||h.i===which))){
  const z=f.camps[h.i];
  out+='<h2>'+esc(h.name)+'</h2>';
  out+='<p>Резерв мастерской · еды '+z.stores[0].length+' · воды '+z.stores[1].length+'</p>';
  for(const o of z.works)if(o){
   out+=box(Hz.tools[o.k]+' №'+o.serial+' · '+(o.checked&&o.value>=3?'проверено':!o.hp?'износ':'идёт проверка'),
    Hz.forms[o.mode]+' · '+o.bits.map(t=>R.names[t.mat]+' №'+t.n).join(' + '),
    'Собрал '+o.by+(o.source>=0?' по схеме из поселения '+w.homes[o.source].name:'')+' · прочность '+o.hp+'/'+o.life+' · '+(o.k===2?'выигрыш '+o.value+' такт.':'вместимость '+o.cap+' · выдано '+o.value))
  }
  for(const [i,g] of z.stock.entries())if(g)out+=box(Hz.giftNames[i]+' №'+g.unit.n,i===3?'Ждёт строительства переправы':'Использует дом · осталось применений '+g.left);
 }
 return out+sub('Последние испытания',sample.slice(0,12).map(o=>'<div class="uLine"><em>№'+o.serial+' · '+Hz.tools[o.k]+'</em> · '+(o.ok?'принято':o.untested?'без проверки':'мало пользы')+'<small>'+esc(w.homes[o.at].name)+' · '+esc(o.by)+' · дни '+o.start+'–'+o.day+'</small></div>').join('')||'<p>Результаты появятся после испытаний.</p>')
}
function partnerships(w){
 const f=w.horizon,S=f.stats;
 let out='<div class="hzStats">'+smallStat(S.accepted,'договоров')+smallStat(S.fulfilled,'доставок')+smallStat(S.supplies,'ед. помощи')+'</div>';
 out+='<p>После взаимных поставок два дома могут договориться о помощи на 32 дня. Донор оставляет себе запас на две раздачи.</p>';
 let active='';
 for(const h of w.homes)for(const d of w.homes.slice(h.i+1)){
  const edge=f.camps[h.i].links[d.i];
  if(edge.until>w.day)active+=box(h.name+' ↔ '+d.name,'До дня '+edge.until+' · доверие '+edge.trust+'/20','Всего между домами · передано '+edge.sent+' · получено '+edge.received)
 }
 return out+sub('Действуют сейчас',active||'<p>Пока нет договоров.</p>')+sub('Отправки по договорам',f.promises.slice(0,12).map(x=>box(w.homes[x.src].name+' → '+w.homes[x.dst].name,x.ok?'Дошло · '+R.goods[x.k]+' +'+x.n:'Доставка сорвалась','День '+x.day+' · '+x.by+' · от №'+x.unit)).join('')||'<p>Поставок ещё нет.</p>')
}
function panorama(w){
 return '<div class="hzSwitch">'+buttons('era',Object.entries(cards))+'</div>'+({ford:regionCard,jobs:occupations,shop:workshop,ally:partnerships})[section](w)
}

const A=R.artels;
let board='water',baseCamp=0;
const panels=[
 ['water','Запасы','M12 2C9 7 5 11 5 15a7 7 0 0 0 14 0C19 11 15 7 12 2ZM8 15q0 3 3 3'],
 ['crew','Пары','M9 13a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM2 21q1-6 7-6t7 6M16 5q7 4 0 8m1 2q5 1 5 6'],
 ['aid','Помощь','M3 7h12v11H3ZM15 11h4l3 4v3h-7M6 21a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM18 21a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM6 12h6M9 9v6'],
 ['research','Опыты','M8 3h8m-6 1v6L4 20q0 1 2 1h12q2 0 2-1l-6-10V4M8 15q2-2 5 0t4 0']
];
const icon=d=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+d+'"/></svg>';
function tankIcon(w,h){
 const z=w.artels.local[h.i],n=z.parts.length;if(!n)return;
 const p=A.tankAt(h);pen.save();pen.translate(p.x+5,p.y);
 oval(1,7,9,3,'#122f365e');
 for(const x of [-5,5])plate(x-1,1,2,7,'#654630',.5);
 plate(-7,-4,14,10,'#6a4935',2);
 plate(-6,-4,12,8,n===4?'#174451':'#946d42',1);
 if(n===4){
  const hh=z.stock.length/A.shape(z.parts).cap*8;
  if(hh)plate(-6,4-hh,12,hh,'#82edff',.7);
  for(const x of [-5,4])plate(x,-5,1.2,10,'#e7b577',.3);
  oval(0,-5,7.5,2.5,'#c68249','#694a31',1);
  oval(0,-5,5.7,1.5,'#96e3e8')
 }else txt(0,.8,n+'/4','#ffebbb',7);
 pen.restore()
}
function ribbon(w){
 const f=w.artels,S=f.stats,count=f.local.reduce((a,z)=>a+z.stock.length,0);
 const vote=f.local.find(x=>x.vote?.ok&&x.day===null);
 const status=vote?'Строят цистерну · '+vote.parts.length+'/4':S.assemblies?'Вода '+count+'　·　Цистерны '+S.assemblies:'Запасы и общие дела';
 return '<span class="arDrop">'+icon(panels[0][2])+'</span><b>Артели</b><small>'+esc(status)+'</small><strong>›</strong>'
}
function tankDrawing(z){
 const ready=z.day!==null;
 const height=ready?Math.round(67*z.stock.length/A.shape(z.parts).cap):0;
 const lines=[0,1,2,3,4].map(i=>'<path d="M105 '+(41+i*13)+'h'+(i%2?4:7)+'" stroke="#fbf5d7" stroke-width="2"/>').join('');
 return '<svg class="arTank" viewBox="0 0 146 138" aria-hidden="true">'+
  '<circle cx="91" cy="44" r="37" fill="#e3ba6e" opacity=".26"/><circle cx="107" cy="28" r="14" fill="#ffe1a1"/>'+
  '<path d="M0 105L33 34L79 103L110 47L146 87V124H0Z" fill="#438784"/><path d="M0 117L21 76L73 115L122 72L146 93V129H0Z" fill="#245d64"/>'+
  '<path d="M0 120Q66 91 146 112V138H0Z" fill="#19484e"/>'+
  '<g stroke="#916244" stroke-width="7"><path d="M44 96v26m54-26v24M44 119l54-21m-54 0l55 21"/></g>'+
  '<path d="M31 96h80v9H31z" fill="#df9b59"/><rect x="34" y="26" width="74" height="73" rx="7" fill="#143742" stroke="#d1ab74" stroke-width="4" '+(ready?'':'stroke-dasharray="4 4"')+'/>'+
  (height?'<path fill="#51c2cc" d="M38 96V'+(96-height)+'q15-4 34 0t32 0V96Z"/><path d="M38 '+(96-height)+'q15-4 34 0t32 0" stroke="#adffff" stroke-width="2" fill="none"/>':'')+
  '<path d="M44 36v50" stroke="white" opacity=".29" stroke-width="3"/>'+lines+
  (z.parts.length>=2?'<path d="M31 44h80M31 85h80" stroke="#c68352" stroke-width="4"/>':'')+
  (z.parts.length>=3?'<path d="M106 81h17v14" fill="none" stroke="#e3c08b" stroke-width="6" stroke-linejoin="round"/><path d="M117 76h12" stroke="#f08e55" stroke-width="4"/>':'')+
  (ready?'<path d="M25 28L69 9l47 19v4H25Z" fill="#dc8051"/><path d="M70 10l45 18H85Z" fill="#a95443"/><path d="M25 30h91" stroke="#ffd29a" stroke-width="3"/>':'')+
  (height?'<path d="M123 98q-8 11 0 11t0-11" fill="#89ecff"/>':'')+'</svg>'
}
const trialButton=(k,name)=>'<button class="arTry" data-trial="'+k+'">'+icon(panels[3][2])+esc(name)+'　›</button>';
const arStats=(...xs)=>'<div class="hzStats">'+xs.map(([a,b])=>smallStat(a,b)).join('')+'</div>';
const caption=(k,name)=>'<button class="arTry" data-board="'+k+'">'+esc(name)+'　›</button>';
function drawCard(w,e){
 const ids=e.ids.map(n=>'№'+n).join(', ');
 return '<div class="arProof"><small>ДЕНЬ '+e.day+'　/　'+esc(w.homes[e.at].name)+'</small>'+
 '<b>'+e.ids.length+' ед. воды на раздаче</b><p>'+ids+'</p>'+
 [...new Set(e.hands)].map(u=>{
  const days=[...new Set(e.days.filter((d,i)=>e.hands[i]===u))];
  return '<div>'+who(w,u)+'　запас воды · '+days.join(', ')+' д.</div>'
 }).join('')+(e.past?'<small>После ухода водоноса использовано '+e.past+' ед.</small>':'')+'</div>'
}
function cisterns(w){
 const f=w.artels;
 if(!w.homes[baseCamp])baseCamp=0;
 const h=w.homes[baseCamp],z=f.local[h.i],b=A.shape(z.parts),ready=z.day!==null;
 const n=w.people.filter(a=>a.home===h.i).length;
 let out='<div class="uRow arPlaces">'+buttons('tank',w.homes.filter(d=>d.active||f.local[d.i].parts.length).map(d=>[d.i,d.name]))+'</div>';
 out+='<div class="arLake"><div><small>'+esc(h.name.toUpperCase())+'　/　'+n+' ЖИТ.</small><strong>'+(ready?z.stock.length+' <span>из '+b.cap+'</span>':z.parts.length+' <span>из 4</span>')+'</strong>'+
 '<p>'+(ready?'ед. воды в цистерне':'деталей установлено')+'</p><small>'+
 (ready?(z.wear>=b.life?'Готовят ремонт':n?'Полных раздач · '+Math.floor(z.stock.length/n):'Поселение пустует'):z.vote?.ok?'Работают жители':'Ожидают решения совета')+'</small></div>'+tankDrawing(z)+'</div>';
 out+=arStats([z.used,'выдано воды'],[z.out,'на полив'],[z.yield,'доп. урожай']);
 if(z.history.length){
  const e=z.history.find(x=>x.past)||z.history[0];
  out+=drawCard(w,e)
 }
 const harvest=f.farm.find(x=>x.at===h.i&&x.actual>0);
 if(harvest)out+=box('Полив · посев №'+harvest.seed,'Воду №'+harvest.water.join(' и №')+' принёс '+harvest.by+'. Дополнительно собрано '+harvest.actual+' из '+harvest.expected+'.','День полива · '+harvest.day);
 if(z.vote)out+=box('Совет · день '+z.vote.day,z.vote.why,'За '+z.vote.yes+' из '+z.vote.n+' · '+(z.vote.ok?'проект принят':'пока отложили'));
 else out+='<p>Нужны три жителя, глава поселения и хотя бы двое взрослых на совете. Строители сами найдут материалы и напарника.</p>';
 if(ready)out+=box('Построена на '+z.day+'-й день','Износ '+z.wear+' из '+b.life+' · наибольший запас '+z.peak,'Вода поступает со склада. Во время нехватки запас сначала идёт на питание. Излишки идут на полив.');
 if(z.parts.length)out+=sub('Детали и первые строители',z.parts.map((u,i)=>'<div class="uLine"><em>'+A.stages[i]+'</em> · '+R.names[u.mat]+' №'+u.n+'<div>'+who(w,z.builders[i])+(z.helpers[i]?' + '+who(w,z.helpers[i]):'')+'</div></div>').join(''));
 if(z.edits)out+=caption('research','Проверить изменения конструкции');
 return out+trialButton('tanks','Сравнить 40 дней без цистерн')+trialButton('irrigation','Проверить пользу полива')
}
function linksOf(w,a){
 const team=A.partners(w,a);
 if(!team.length)return '';
 return sub('Знакомые по работе',team.slice(0,4).map(t=>'<div class="uLine">'+who(w,t.id)+'　'+esc(t.what)+' · вместе '+t.n+' раз</div>').join(''))+caption('crew','Все рабочие пары')
}
function crews(w){
 const f=w.artels,S=f.stats;
 const group=f.bonds.slice().sort((a,b)=>b.value-a.value||b.last-a.last);
 let out=arStats([group.length,'активных пар'],[S.assists,'вдвоём на стройке'],[S.reunions,'повторных встреч']);
 out+='<p>Удачная работа повышает доверие. Оно влияет на выбор напарника, учителя и главы дома. Если долго не встречаться, связь ослабевает.</p>';
 out+=group.slice(0,12).map(t=>'<div class="arPair"><div>'+who(w,t.a)+'<i></i>'+who(w,t.b)+'<em>'+t.value+' / 12</em></div><b>'+esc(w.homes[t.at].name)+' · '+esc(t.what)+'</b><small>Вместе '+t.n+' раз · первая встреча '+t.first+' д. · последняя '+t.last+' д.</small></div>').join('')||'<div class="uBox">Первые пары появятся после совместной работы.</div>';
 out+=sub('Смена профессии',f.people.filter(e=>e.old>=0).slice(0,8).map(e=>'<div class="uLine">'+who(w,e.id)+'　'+Hz.professions[e.old]+' → '+Hz.professions[e.k]+'<small>День '+e.day+' · опыт '+e.xp+' · '+esc(w.homes[e.at].name)+'</small></div>').join('')||'<p>Пока никто не сменил дело.</p>');
 return out+little('jobs','Открыть все профессии')+trialButton('friends','Сравнить с одиночной работой')
}
function routesOf(w,orders){
 const count=w.homes.length;
 const node=i=>[42+(i%4)*81,Math.floor(i/4)*73+28];
 const links=[];
 for(const p of orders.slice(0,8).reverse()){
  const [x,y]=node(p.src),[u,v]=node(p.dst);
  const y0=y===v?(y===28?85:39):57,c=p===orders[0]?'#ffce7c':'#387377';
  links.push('<path d="M'+x+' '+y+' Q'+((x+u)/2)+' '+y0+' '+u+' '+v+'" fill="none" stroke="'+c+'" stroke-width="'+(p===orders[0]?2.7:1.7)+'" stroke-dasharray="'+(p===orders[0]?'6 3':'3 5')+'"/>')
 }
 return '<svg viewBox="0 0 328 '+(count===4?76:147)+'" class="arRoutes" role="img" aria-label="Последние маршруты помощи. Золотым показан выбранный груз.">'+
  '<rect width="328" height="147" fill="#15363b" rx="14"/>'+(count>4?'<path d="M0 69Q58 54 147 71T328 68" stroke="#2b555c" stroke-width="9" fill="none"/>':'')+
  links.join('')+w.homes.map(h=>{
   const [x,y]=node(h.i),selected=orders[0],color=h.i===selected?.src?'#ffd282':h.i===selected?.dst?'#a2eed6':'#669fa2';
   return '<g transform="translate('+x+' '+y+')"><circle r="12" fill="#14343a" stroke="'+color+'" stroke-width="1.6"/>'+
   '<path d="M-7 0L0-7L7 0H5V6H-5V0Z" fill="'+color+'"/><path d="M-1 6V1h3v5" fill="#174144"/>'+
   '<text x="0" y="'+(y===28?-16:29)+'" text-anchor="middle" font-size="11" fill="#def2ea">'+esc(h.name)+'</text></g>'
  }).join('')+'</svg>'
}
function receipt(w,t){
 const end=t.people.map(x=>who(w,x)).join(' ');
 return '<div class="arProof"><small>ГРУЗ №'+t.i+'　 /　 '+R.goods[t.k].toUpperCase()+' × '+t.n+'</small>'+
 '<b>'+esc(w.homes[t.src].name)+' → '+esc(w.homes[t.dst].name)+'</b><p>Доставил '+esc(t.by)+' · день '+t.day+' · от №'+t.first+'</p>'+
 (end?'<div>Получили '+end+'</div>':'')+
 '<small>'+(t.meal===null?'На раздаче пока не отмечено':'Последняя выдача · день '+t.meal)+'　·　'+t.people.length+' из '+t.n+'</small></div>'
}
function aidDesk(w){
 const f=w.artels,S=f.stats,all=f.orders;
 const shown=all.find(t=>t.people.length&&t.requested)||all[0]||f.parcels[0];
 const list=[...f.parcels,...all].filter(e=>e!==shown);
 let out=routesOf(w,shown?[shown,...list]:[])+(shown?receipt(w,shown):'');
 out+=arStats([S.received,'доставлено'],[S.eaten,'использовано'],[S.unsettled,'без отметки']);
 out+='<p>Учитываются единицы еды и воды, которые пошли на питание в день прибытия или за следующие четыре дня. Запас может пригодиться и позже.</p>';
 const trips=w.people.filter(a=>a.work?.bill&&!a.work.returning);
 out+=sub('В пути · '+trips.length,trips.map(a=>'<div class="uLine">'+who(w,a.id)+'　'+esc(a.job)+' → '+esc(w.homes[a.work.dest].name)+'<small>'+esc(a.why)+'</small></div>').join('')||'<p>Сейчас нет новых грузов помощи.</p>');
 if(list.length)out+=sub('Другие поставки',list.slice(0,6).map(e=>receipt(w,e)).join(''));
 return out+trialButton('requests','Проверить адресную помощь')
}
function research(w){
 const f=w.artels,S=f.stats;
 let out=arStats([S.swaps,'переделок'],[S.tested,'подтверждено'],[S.repairs,'ремонтов']);
 out+='<p>Увеличение объёма засчитывается только после того, как жители заполнят цистерну выше прежней отметки.</p>';
 out+=sub('Цистерны',f.trials.slice(0,8).map(e=>'<div class="arProof"><small>'+esc(w.homes[e.at].name)+'　 /　 '+(e.ok?'ПРОВЕРЕНО':'ЖДУТ НАПОЛНЕНИЯ')+'</small><b>'+e.previous+' → '+e.cap+' ед. воды</b>'+
 '<p>'+A.stages[e.i]+' · '+R.names[e.from]+' №'+e.removed+' → '+R.names[e.to]+' №'+e.added+'</p><div>'+who(w,e.by)+'　день '+e.day+(e.ok?' · проверка '+e.proved+' д.':'')+'</div></div>').join('')||'<p>Первый опыт начнётся, когда жители заметят нехватку места или воды и найдут подходящую деталь.</p>');
 out+=sub('Мастерские',f.tested.slice(0,8).map(t=>box(w.homes[t.at].name+' · '+Hz.tools[t.k],t.by+' №'+t.serial+' → '+t.who+' №'+t.trial,
   t.untested?'Не было спроса':(t.ok?'Испытание пройдено':'Пользы мало')+' · '+t.value+' → '+t.result+(t.k===2?' такт.':' ед.'))).join('')||'<p>Пока нет повторных испытаний.</p>');
 return out+trialButton('refit','Сравнить 40 дней без доработок')
}
function collective(w){
 return '<div class="arNav">'+panels.map(([key,title,d])=>'<button data-board="'+key+'" aria-pressed="'+(key===board)+'">'+icon(d)+title+'</button>').join('')+'</div>'+
  ({water:cisterns,crew:crews,aid:aidDesk,research})[board](w)+sub('Последние события',lines(w.artels.log.slice(0,6)))
}

function paint(w,now){
 const t=season(w);if(t+4*bank!==cached){if(bank)highland(t);else terrain(t)}
 pen=ctx;ctx.setTransform(3,0,0,3,0,0);ctx.drawImage(paper,0,0,360,280);ctx.translate(-bank*360,0);
 if(trailMode){trailLayer(w,now);return}
 for(const [i,j] of [[0,1],[0,2],[2,1],[2,3],[1,3]]){
  const a=w.homes[i+4*bank],b=w.homes[j+4*bank],open=a.active&&b.active;
  const d='M'+a.x+' '+a.y+' Q'+((a.x+b.x)/2-17)+' '+((a.y+b.y)/2+14)+' '+b.x+' '+b.y;
  path(d,'',open?'#78533865':'#35504444',open?5:2);path(d,'',a.closed>w.day||b.closed>w.day?'#b55336':open?'#f5cc90':'#f2e3b477',open?2.9:1.5,[4,4])
 }
 crossing(w);
 const linkList=!stockMode&&field?.paintLink?(w.ego?.discovery?.roads||[]).filter(v=>local(v.p.i)):[];
 for(const v of linkList)field.paintLink(w,v,ctx,p=>p.x,p=>p.y);
 for(const h of w.homes){
  if(!local(h.i))continue;
  const {x,y,active,i}=h;
  if(active){
   oval(x,y,30,18,'#e3c48cc2','#ac966a',1.3);
   for(const [k,p] of h.spots.entries()){
    oval(p.x,p.y,8,6,['#537342','#358c9d','#886345'][k],'#fff2bb79',1);
    if(k===0){for(let i=-1;i<2;i++)oval(p.x+i*3.6,p.y-Math.abs(i)*2,2.1,2.1,'#ff8c62')}
    if(k===1)path('M'+p.x+' '+(p.y-5)+'q-8 10 0 8q7 1 0-8','#c1f3fc');
    if(k===2){for(let i=0;i<3;i++)path('M'+(p.x-4)+' '+(p.y-2+i*2)+'l8-2','','#ffd08b',1)}
   }
   cottage(x,y-6,colors[i]);
   if(h.tools.length)cottage(x+16,y+3,'#c0784c');
   facilities(w,h,now);atelier(w,h);tankIcon(w,h);
   const plan=field?.planAt?.(w,h.i);
   if(plan&&!stockMode){
    const p=purposeView.point(h);
    path('M'+h.x+' '+(h.y+5)+' L'+p.x+' '+p.y,'','#dfbc7e',3);
    field.station(w,plan,ctx,p.x,p.y,.57)
   }
  }else{oval(x,y,12,8,'#415f5066','#d5dfae',1);txt(x,y,h.ruin?'×':'+','#fff6d8',14)}
  const count=w.people.filter(a=>a.home===i).length;
  const name=h.name+(count?' · '+count:'');
  const width=19+name.length*6.2;
  plate(x-width/2,y-60,width,16,h.closed>w.day?'#873e2f':active?'#133838f5':'#26443db3',6);
  txt(x,y-51,name,active?'#fff4d7':'#c6dfce',10);
 }
 for(const v of linkList){
  const p=window.EgoDiscovery.center(w,v.p);
  field.marker(v,ctx,p.x,p.y)
 }
 if(!stockMode)window.Journal900?.paint(w,ctx,bank,paused?0:now);
 for(const p of w.trails.spots)if(local(p.at)&&p.founder)trailIcon(p,p.x,p.y,6,false);
 if(w.ferry?.ship){
  const f=w.ferry.ship,a=w.homes[f.a],b=w.homes[f.b],t=(w.tick-f.begin)/(f.end-f.begin);
  const x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t-50*t*(1-t);
  path('M'+a.x+' '+a.y+' Q'+((a.x+b.x)/2)+' '+((a.y+b.y)/2-25)+' '+b.x+' '+b.y,'','#fdf5c9',2.1,[3,4]);
  oval(x,y+4,12,5,'#17394295');
  path('M'+(x-10)+' '+y+'h20l-4 5h-12z','#87472c','#fff0bb',1);
  path('M'+x+' '+y+'v-13l8 9h-8',f.k?'#8adeff':'#ffcb77','#233c38',1.3);
 }
 for(const g of w.loose){oval(g.x,g.y,4,4,['#f36b49','#3ebee4','#946434'][g.item.k],'#ffedb2',1.4)}
 hits=[];const occupancy=Array(8).fill(0),poses=[];
 for(const a of w.people){
  if(a.x<bank*360||a.x>=bank*360+360)continue;
  const h=w.homes[a.home];let x=a.x,y=a.y;
  if(Math.hypot(x-h.x,y-h.y)<10){
   const n=occupancy[h.i]++,r=n>=7?33:23,angle=.25+(n%7)*.91;
   x=h.x+Math.cos(angle)*r;y=h.y+Math.sin(angle)*r*.75+3
  }
  // Fan out residents sharing an exact work site so each one can be selected.
  if(poses.some(p=>Math.hypot(p.x-x,p.y-y)<9)){
   const xx=x,yy=y;
   for(let j=0;j<16;j++){
    const r=j<6?12:23,u=j*2.4;
    x=Math.max(9+bank*360,Math.min(351+bank*360,xx+Math.cos(u)*r));y=Math.max(12,Math.min(269,yy+Math.sin(u)*r));
    if(!poses.some(p=>Math.hypot(p.x-x,p.y-y)<10))break
   }
  }
  const focus=a.id===chosen;
  if(focus&&a.work){
   const b=a.work.to,trip=a.work.fieldtrip;
   path('M'+x+' '+y+'L'+b.x+' '+b.y,'',trip?.rain?'#a4e5ff':'#ffea9d',2,trip?.slow?[2,3]:[5,3]);
   oval(b.x,b.y,10,9,'','#fff2ad',1.5)
  }
  poses.push({a,x,y,focus})
 }
 for(const p of poses)if(p.a.work?.kind==='joinTank'&&p.a.work.mate){
  const q=poses.find(x=>x.a.id===p.a.work.mate);
  if(q)path('M'+p.x+' '+p.y+'L'+q.x+' '+q.y,'','#fff1a9',2,[3,2])
 }
 for(const p of poses.sort((a,b)=>Number(a.focus)-Number(b.focus)||a.y-b.y)){
  const {a,x,y,focus}=p,dx=Math.sign((a.work?.to.x??x)-x),bob=paused?0:Math.sin(now*.006+a.age)*.84,r=(focus?7:5.7)*(a.age<3?.82:1);
  hits.push({id:a.id,x,y});
  oval(x,y+5,r+1.8,3,'#0c343470');
  if(focus)oval(x,y,r+3.2,r+3.2,'#ffe88659','#fff3b8',1.6);
  oval(x-2,y+4,2,2,'#203738');oval(x+2,y+4,2,2,'#203738');
  oval(x,y-1+bob,r,r,colors[a.home],'#17353b',1.2);
  oval(x-2+dx,y-2+bob,.85,1.35,'#132f36');oval(x+2+dx,y-2+bob,.85,1.35,'#132f36');
  if(a.work?.load?.length)oval(x+5,y+2,3.5,3.5,'#ad6b3f','#ffeac6');
  else if(w.homes[a.home].chief===a.id)path('M'+(x-3)+' '+(y-9)+'l-1-4 3 2 2-3 1 3 3-2-1 4Z','#ffe17f','#724e27',.6);
  if(focus){
   const carry=a.work?.fieldtrip,last=a.practice?.last?.[0];
   const tag=R.label(a)+(carry?(a.work.returning?' · '+carry.packed+' ед.':' · '+R.goods[carry.i]):a.work?.load?.length?' +'+a.work.load.length:last&&w.tick-last.at<32?' · '+last.kept+'/'+last.packed:''),width=tag.length*5.9+11;
   const xx=Math.max(width/2+1+360*bank,Math.min(359-width/2+360*bank,x)),yy=Math.min(271,y+18);
   plate(xx-width/2,yy-7,width,14,'#102d32');txt(xx,yy+.5,tag,'#fff0af',9)
  }
 }
 if(stockMode)overlays(w);else studio.map(w,ctx,now,bank,paused);
 if(!stockMode&&!trailMode)window.GenesisWatch?.paint(ctx,w,bank,paused?0:now);
}
function focus(w){
 let a=w.people.find(p=>p.id===chosen);
 if(!a){a=w.people.find(p=>chosen&&p.parent===chosen)||w.people.find(p=>local(p.home)&&p.id===w.focus)||w.people.find(p=>local(p.home))||w.people.find(p=>p.work)||w.people[0];chosen=a?.id||'';put('uAnswer','')}
 return a
}
function details(w,a){
 const h=w.homes[a.home],r=a.memory[0],result=a.result||(r?'Было · '+r.result:'Действие ещё идёт');
 return '<b>'+esc(R.label(a)+'  ·  '+a.job)+'</b><small>'+esc(h.name+' · '+a.why)+'</small><small>'+esc(result)+'</small>'
}
function craft(w){
 const t=w.totals;
 let out=little("shop","Открыть мастерские　›")+box(w.recipes.length+' способов проверено','Собрано '+t.made+' · ремонтов '+t.repaired+' · разборок '+t.recycled,'Проверки тремя жителями · '+t.joint+'. Применено после ухода учителя · '+w.survived.length+' разных способов.');
 for(const h of w.homes.filter(x=>x.active)){
  const p=h.projects[0];out+='<h2>'+esc(h.name)+'</h2>';
  if(p)out+=box(p.paused?'Работа отложена':'Сборка · '+p.parts.length+' из 3',p.reason,'Предложил '+p.by+' · '+(p.assigned?'работает '+p.assigned:'ищут мастера'));
  for(const x of h.tools){
   const v=R.physical(x.parts);
   out+=box('№'+x.n+' · '+R.goods[x.k]+' · '+(x.hp?x.proved?'проверен':'ждёт проверки':'изношен'),R.toolName(x)+' · масса '+v.mass+' · запас прочности '+x.hp+' / '+v.life,
     x.parts.map((p,i)=>'№'+p.n+' ('+(p.originalName||p.by)+') → '+x.authors[i]).join(' · ')+' · ремонтов '+x.repairs)
  }
  if(!h.tools.length&&!p)out+='<p>Жители пока обходятся без инструмента.</p>'
 }
 return evidence(w)+out+sub('Успешные испытания',w.proof.map(x=>box('День '+x.day+' · '+w.homes[x.home].name+' · '+R.goods[x.k]+' '+x.base+' → '+x.actual,
  x.reason+'. Заметил '+x.by+', собрал '+x.maker+', испытал '+x.user+'.',
  x.plan.map(i=>R.names[i]).join(' + ')+' · деталей '+x.cost+' · по этапам '+x.steps.join(' → '))).join('')||'<p>Здесь появится сравнение с обычным походом.</p>')
}
function homes(w){
 let out=little('ally','Договоры о помощи　›')+'<div class="uRow">'+buttons('village',[[-1,'Все'],...w.homes.map(h=>[h.i,h.name])])+'</div>';
 for(const h of w.homes.filter(b=>village===-1||b.i===village)){
  const group=w.people.filter(a=>a.home===h.i),n=group.length;
  out+=box(h.name+' · '+(n?n+' жит.':h.building?'в пути '+h.building:h.ruin?'оставлен':'свободно')+(h.closed>w.day?' · дорога закрыта до дня '+h.closed:''),
   h.bin.map((v,k)=>R.goods[k]+' '+v.length).join(' · '),n?('Ведёт '+(h.chief||'совет не выбран')+' · '+R.rules[h.rule]+' · '+(h.proposal||'ожидают голосования')+'. Местные слова для еды, воды и сырья — '+h.lex.join(', ')+'.'):'');
  if(n||w.commons.towns[h.i].vote)out+=settlement(w,h);
 }
 if(w.structures?.length)out+=sub('Наследие поляны',w.structures.map(b=>box(({well:'Колодец',garden:'Сад',hearth:'Очаг',outpost:'Пост '+b.id})[b.kind]||'Постройка',w.homes[b.home].name+' · '+b.by,b.extra?'Мест на складе +'+b.extra+' · исходные детали '+b.parts.join(', '):'Перенесённые запасы учтены в доме')).join(''));
 const transporting=w.people.filter(a=>a.work?.load?.length);
 out+=sub('Сейчас в пути',transporting.map(a=>box(R.label(a)+' · '+a.job,a.work.load.map(x=>'№'+x.n+' '+R.goods[x.k]).join(', '),a.why)).join('')||'<p>Грузов в пути нет.</p>');
 out+=sub('Поставки и переезды',w.trips.map(x=>box(w.homes[x.from].name+' → '+w.homes[x.to].name+' · '+x.status,'День '+x.day+' · '+x.by+' · '+x.why,
  x.items.map(t=>'№'+t.n+' '+R.goods[t.k]+' · от '+t.by+' ('+w.homes[t.source].name+'), владелец — '+w.homes[t.owner].name).join(' / '))).join('')||'<p>Пока нет перевозок между домами.</p>');
 return out
}
function history(w){
 const t=w.totals;
 return little('ford','Переправа и переселение　›')+graph(w)+sub('События двух берегов',lines(w.horizon.events.slice(0,6)))+(w.trails.stories.length?sub('Путь через поколения',proofTrail(w,w.trails.stories[0])):'')+box('День '+(w.day+1)+' · '+w.people.length+' жит.','Родилось '+t.births+' · умерло '+t.deaths+' · поколений '+w.depth,'Пришли на старте · '+(w.initial+t.arrivals)+' · подарков '+t.gifts+' · дней дефицита по всем домам '+t.shortages)+
 (w.migrated?box('Переход из прежнего мира','Такт '+w.originTick+' · жителей '+w.initial+' · единиц имущества '+t.imported,'В общей истории отсчёт дней начался заново.'):'')+
 sub('Жизнь поселений',lines(w.commons.events.slice(0,8)))+sub('Семьи и события',lines(w.events.slice(0,25)))+
 sub('Кризисы',w.crisisLog.map(e=>box('День '+e.day+' · '+w.homes[e.home].name,e.result||'Идёт наблюдение',e.victim?'Потерян мастер '+e.victim:'')).join('')||'<p>Кризисов ещё не было.</p>')+
 sub('Вехи мира',lines(w.landmarks))+sub('Память об ушедших',lines(w.graves.map(a=>({day:a.day,text:a.id+' · '+a.cause+' · поколение '+a.gen+(a.parent?' · родитель '+a.parent:'')}))))
}
function save(w){
 let prev500=false;try{prev500=!!localStorage.getItem('genesis.before600')}catch(_){}
 let prev401=false;try{prev401=!!localStorage.getItem('genesis.before500')}catch(_){}
 let prev400=false;try{prev400=!!localStorage.getItem('genesis.before401')}catch(_){}
 let prev300=false;try{prev300=!!localStorage.getItem('genesis.before400')}catch(_){}
 let prev200=false;try{prev200=!!localStorage.getItem('genesis.before300')}catch(_){}
 let prev120=false;try{prev120=!!localStorage.getItem('genesis.before200')}catch(_){}
 let prior=false;try{prior=!!localStorage.getItem('genesis.before120')}catch(_){}
 let original=false;
 try{original=!!localStorage.getItem('genesis.before100')}catch(_){}
 return box('Единый мир · 1200.3 · Опыт','День '+(w.day+1)+' · такт '+w.tick+' · '+(paused?'на паузе':'идёт расчёт'),'Сети учатся на походах. Модель GGUF для советов можно подключить в разделе «Разум EGO» → «Память».')+
 sub('Пока меня нет','<p>При возвращении считаем один день за 10 минут отсутствия, до '+spanMax+' дней. Пауза останавливает расчёт.</p>'+
 control('away',spanEnabled?'Отключить расчёт в отсутствие':'Включить расчёт в отсутствие')+
 control('advance','Прожить 10 дней без вмешательства')+
 (w.away?box((w.away.away?'В отсутствие':'Пропуск')+' · '+w.away.days+' д.'+(w.away.capped?' · достигнут предел':''),'Родилось '+w.away.births+' · умерло '+w.away.deaths+' · доставок '+w.away.cargo,'Такты '+w.away.start+' — '+w.away.end):'')+
 (w.away?.miss!=null?box('Итоги пропуска','С огорода '+w.away.food+' · воды из резерва '+w.away.drawn+' · порций кухни '+w.away.meals,'Пропущено пайков · '+w.away.miss):'')+
 (spanUndoKey?control('undo','Вернуть мир к началу расчёта'):''))+
 (w.away?.routes!=null?box('Новые тропы · '+w.away.paths,'Доставок по тропам '+w.away.routes+' · впервые по подсказке '+w.away.solo):'')+
 (w.away?.hubs!=null?box('Поселений · '+w.away.hubs,'Профессий получено '+w.away.awards+' · собрано устройств '+w.away.built+' · доставлено по договорам '+w.away.grants+' ед.'): '')+
 (w.away?.newTanks!=null?box('Артели · новых цистерн '+w.away.newTanks,'Рабочих пар '+w.away.friendships+' · на раздаче из цистерн '+w.away.waterSaved+' ед. воды · из помощи '+w.away.consumedAid+' ед.'): '')+
 sub('Сохранения',(window.Foundry800?.canArchive&&w.v===600?control('saveEgo','Сохранить мир и EGO')+'<p>В файл войдут мир, правила, обучение и журнал. Для переноса выбери «Открыть мир из файла». Ключ подписи и APK остаются на телефоне.</p>':'')+control('export','Экспортировать мир в JSON')+control('import','Открыть мир из файла')+
 (hasPrevious?control('restore','Вернуть предыдущий мир · такт '+previousTick):'')+control('copy','Обновить резервную копию')+ (prev500?control('restore500','Вернуться к снимку 500.0'):'')+(prev401?control('restore401','Восстановить мир при обновлении с 401.0'):'')+ (prev400?control('restore400','Восстановить мир при обновлении с 400.0'):'')+(prev300?control('restore300','Восстановить мир при обновлении с 300.0'):'')+(prev200?control('restore200','Восстановить мир при обновлении с 200.0'):'')+(prev120?control('restore120','Восстановить мир при обновлении со 120.0'):'')+(prior?control('restore100','Восстановить мир при обновлении со 100.0'):'')+(original?control('restore80','Восстановить мир при обновлении с 80.0'):''))+
 sub('Начать сначала',control('fresh','Новый единый мир')+control('origin','Классическая поляна')+control('map','Вернуться на карту'))
}
// EGO lives in the same view. External inference never runs during a replay.
const E=R.ego;
const studio=window.GenesisStudio({R,esc,box,show,frame,put});
let egoPage='trials',selectedMind='',ticket=null,seq=0,after=0,nextStatus=0,modelReady=false,lastReply='',wantCode=false;
const egoTabs=[['forge','Проект'],['trials','Опыты'],['route','Выбор'],['mind','Память'],['world','Мир'],['dev','Код']];
const modeTitle={vector:'векторный поиск',words:'поиск по словам',empty:'без воспоминаний'};
function canThink(){try{return !!window.GenesisAI?.ready?.()&&typeof window.GenesisAI.think==='function'}catch{return false}}
function askEgo(mode,manual=false){
 const w=s.united;
 if(ticket||!w?.ego?.on||w.ended||!canThink())return false;
 const req=E.request(w,mode,manual?selectedMind:'');if(!req)return false;
 const id='ego-'+(++seq);
 ticket={id,req,w,time:Date.now()};
 try{
  if(window.GenesisAI.think(id,JSON.stringify(req))){lastReply='';after=Date.now()+30000;return true}
 }catch{}
 ticket=null;return false
}
window.egoResult=(id,text,mode)=>{
 if(!ticket||ticket.id!==id)return false;
 const t=ticket;ticket=null;
 if(!s.united||t.w!==s.united||!canThink()||Date.now()-t.time>120000)return false;
 const ok=E.accept(t.w,t.req,text,mode);
 lastReply=ok?'Ответ принят · '+modeTitle[mode]:'Совет устарел или не прошёл проверку';
 if(ok){wantCode=t.req.kind==='PLAN';persistWorld()}
 frame();return ok
};
function egoTick(){
 if(window.GenesisPortable.showing())return;
 const now=Date.now();if(now<nextStatus)return;
 nextStatus=now+1800;
 if(ticket&&now-ticket.time>120000){ticket=null;lastReply='Время ожидания истекло'}
 modelReady=canThink();
 const e=s.united?.ego;
 if(!paused&&!document.hidden&&modelReady&&e?.on&&!ticket&&after<=now){
  after=now+15000;
  askEgo(wantCode&&e.auto&&!e.proposal&&e.archive.length>=4?'CODE':'PLAN')
 }
 if(tab==='ego'&&egoPage==='mind')frame()
}
const egoButton=(k,v)=>'<button class="egAction" data-brain="'+k+'">'+esc(v)+'</button>';
const egoBadge=(k,v)=>'<span class="egLabel">'+esc(k)+'　/　'+esc(v)+'</span>';
function neuralChart(e){
 let svg='<svg class="egNet" viewBox="0 0 132 130" aria-label="Веса сети. Семь входов, пять скрытых узлов, один выход">';
 const line=(x,y,u,v,f)=>'<path d="M'+x+' '+y+'L'+u+' '+v+'" stroke="'+(f>0?'#a1efcf':'#ffaf80')+'" stroke-opacity="'+Math.min(.92,.17+Math.abs(f)*1.1)+'" fill="none" stroke-width="1.2"/>';
 const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="#23363e" stroke-width="1.5"/>';
 let nodes='';
 for(let r=0;r<5;r++){
  for(let k=0;k<7;k++)svg+=line(14,11+k*18,65,19+r*23,e.weights[r*8+k]);
  svg+=line(65,19+r*23,115,65,e.weights[40+r]);nodes+=dot(65,19+r*23,5.5,'#b2bfef')
 }
 for(let k=0;k<7;k++)nodes+=dot(14,11+k*18,4.6,'#8adfbd');
 return svg+nodes+dot(115,65,8,'#ffcf99')+'</svg>'
}
const field=window.EgoField;
const purposeView=window.EgoPurpose;
function currentPlan(w){return field?.focus?.(w)}
function aimText(w){
 const p=currentPlan(w);if(!p)return '';
 const v=w.ego.purpose.sites[p.i].active;
 return w.homes[p.i].name+' · '+(v?.kept?purposeView.title(p.d):purposeView.goals[p.d[0]])
}
function projectReport(w){
 const P=purposeView,b=w.ego?.purpose;
 if(!P||!b)return '';
 const p=currentPlan(w),v=p?b.sites[p.i].active:null;
 const describe=j=>w.homes[j.i].name+' · '+P.title(j.d);
 let out='';
 if(p){
  const [k,l,a,c,m]=p.d,phase=v?.kept?'Работает':v?'Испытано '+v.rounds+' из 4':b.plan===p?'Выбран проект':'Идёт сборка';
  const gained=v?v.output.map((n,i)=>n?('+'+n+' '+P.output[i]):'').filter(Boolean).join(' · '):'';
  const problem=k<3?'До запаса недоставало '+p.reason+' ед. '+P.output[k]+'.':k===3?'После работы жители устают.':'Новичков без опыта мастера — '+p.reason+'.';
  const origin=p.origin===-1?'':('Чертёж из поселения «'+w.homes[p.origin].name+'». ');
  const before=p.original;
  const change=p.changed?('Прогноз сети изменил выбор. Без него — '+w.homes[p.town].name+', «'+P.title(before)+'»'
   +(before[2]!==a||before[3]!==c?' ('+R.names[before[2]]+' и '+R.names[before[3]]+')':'')
   +(before[4]!==m?', связка — '+P.joints[before[4]]:'')+'.'):'';
  out='<div class="egAim"><div><b>'+esc(P.title(p.d))+'</b><span>'+phase+'</span></div>'+
   '<p>'+esc(problem+' '+origin+'Детали — '+R.names[a]+' и '+R.names[c]+'. Связка — '+P.joints[m]+'. Вторая задача — '+P.goals[l]+'.')+'</p>'+
   (gained?'<strong>'+esc(gained)+'</strong>':'')+
   '<small>Проверено вариантов — '+p.count+'. '+esc(change)+'</small></div>'
 }
 const last=b.log.filter(r=>[2,3,4,5].includes(r.event)).slice(0,3);
 if(last.length)out+='<div class="egPast">'+last.map(r=>'<div><b>'+esc(describe(r))+'</b><small>День '+(r.day+1)+' · '+
  (r.event===2?'оставили после испытаний · сработало '+r.extra+'/4':r.event===3?'разобрали · детали вернулись на склад':r.event===4?'отложили сборку':'завершили работу · применений '+r.extra)+'</small></div>').join('')+'</div>';
 return out
}
function studySource(w){
 const r=w.ego?.purpose?.refs[0];if(!r)return '';
 const from=r.live?'Википедия':({limit:'Заметка · лимит запросов',empty:'Заметка · нет совпадения',disabled:'Заметка · поиск выключен',offline:'Заметка · нет ответа'})[r.mode];
 return box('День '+(r.day+1)+' · '+from+' · «'+r.source+'»',
  w.homes[r.at].name+' · запрос «'+window.EgoResearch.terms[r.k][r.variant]+'». Материал — '+R.names[r.mat]+'.',
  'На прошлых запасах за '+r.days+' дн. конструкция могла сработать '+r.hits+' раз. '+(r.hits?'Проверю материал в следующих проектах.':'Пока нет пользы для проекта.'))
}
const fmtLearn=x=>x.toFixed(1).replace('.',',');
const cargo=k=>k?'воды':'еды';
function roadReport(w,v){
 const D=window.EgoDiscovery,b=w.ego?.discovery;
 if(!D||!b)return '';
 const recent=b.log.find(x=>x.event===2||x.event===1);
 const p=v?.p||b.plan;
 if(!p&&!recent)return '';
 let html='<div class="egRoad"><div class="egLabel">Новые пути</div>';
 if(p){
  const phase=v?(v.kept?'Оставили':'Проверка · день '+(1+w.day-v.born)):'Замысел';
  const recorded=['в пути ушло '+p.volume+' такт.','нагрузка с грузом составила '+p.volume+' ед.',
   'с грузом не успели до заката · '+p.volume,'возвращались без груза · '+p.volume][p.k];
  const result=['Сэкономлено тактов','Снижение нагрузки','Доставок до заката благодаря тропе','Отменено лишних выходов'][p.k];
  const n=v?.gain[p.k]||0;
  html+='<h3>'+esc(D.label(w,p))+'</h3><div class="egBrass">'+esc(D.titles[p.k])+' · '+esc(R.names[p.mat])+' · '+phase+'</div>'+
   '<p>За '+p.n+' переходов '+recorded+'.</p><b>'+esc(D.goal(p))+'</b>'+
   '<div class="egMeasure"><i style="width:'+Math.min(100,Math.round(100*n/p.target))+'%"></i></div>'+
   '<strong>'+result+' · '+n+' / '+p.target+'</strong>';
  if(p.also){
   const [k,num]=p.also;
   html+='<small>Вторая цель · '+esc(D.goal({k,target:num}))+' · выполнено '+(v?.gain[k]||0)+' из '+num+'.</small>'
  }
  if(v&&!v.kept)html+='<small>Через шесть дней жители решат, оставить ли постройку.</small>';
  if(p.changed)html+='<small>Прогноз изменил место. Без него победил бы путь «'+esc(D.label(w,{i:p.other[0],e:p.other[1]}))+'».</small>'
 }
 if(recent&&(!v||recent.day!==v.born||recent.event===2))html+='<small>День '+(recent.day+1)+' · '+esc(D.label(w,recent))+' · '+(recent.event===2?'разобрали и вернули деталь':'сохранили путь')+' ('+recent.done+'/'+recent.target+(recent.also?' и '+recent.second+'/'+recent.also[1]:'')+').</small>';
 const trust=D.trust(b);
 return html+'<small>Сохранено путей за всё время — '+b.kept+'. Разобрано — '+b.removed+'.</small><small>Проверено прогнозов движения — '+b.seen+'. '+(trust.ok?'Сеть участвует в выборе.':'Сеть пока наблюдает.')+' Изменений выбора — '+b.changed+'.</small></div>'
}
// Only observed journeys and counterfactuals computed by this world are shown.
function carryWay(id){
 return ['налегке, быстро','налегке, медленно','полная ноша, быстро','полная ноша, медленно'][id%4]
}
const forWhat=i=>['за едой','за водой','за сырьём'][i];
const loadLabel=(id)=>forWhat(Math.floor(id/4))+' · '+carryWay(id);
const dec=v=>v.toFixed(2).replace('.',',');
function residentLine(w,a){
 if(!a?.practice||!w.ego?.on||!w.ego.learn)return '';
 const j=a.work,p=j?.fieldtrip,l=a.practice,r=l.last[0];
 if(p){
  if(j.returning)return R.label(a)+' несёт '+p.packed+' ед. · '+(p.slow?'идёт осторожно':'торопится')+(p.rain?' по мокрой тропе':'');
  return R.label(a)+' идёт '+loadLabel(p.id)
 }
 if(r&&w.tick-r.at<120)return R.label(a)+' · '+R.goods[r.site]+' · '+(r.packed?'донёс '+r.kept+' из '+r.packed:'взять не удалось')+
    (r.previous>=0&&r.previous!==r.id?' · прежде '+r.old:'');
 return ''
}
function observation(w,a){
 const line=residentLine(w,a);if(line)return line;
 const q=w.agency?.comparison;
 if(!q||!w.ego?.on||!w.ego.learn||w.tick-q.at>220)return '';
 return 'EGO · '+R.label({id:q.by})+' выбрал '+forWhat(Math.floor(q.after/4))+' · донёс '+q.kept+' ед.'
}
function witnessText(w,person){
 const cmp=person?person.practice?.comparison:w.agency?.comparison;
 if(!cmp)return '';
 const first=Math.floor(cmp.before/4),second=Math.floor(cmp.after/4);
 const delivered=(i,n)=>R.goods[i]+' · '+n+' ед.';
 const actor=esc(R.label({id:cmp.by}));
 return '<article class="egCase routeEvidence"><b>'+actor+' · день '+(cmp.day+1)+' · проверка доставки</b>'+
  '<p>Семье больше всего не хватало '+['еды','воды','сырья'][cmp.need]+'. EGO проверила варианты и обновила веса. Две копии мира показывают результаты каждого решения.</p>'+
  '<div class="egCompare"><div>До проб<b>'+esc(delivered(first,cmp.was))+'</b>'+esc(carryWay(cmp.before))+'</div><span>→</span><div>После проб<b>'+esc(delivered(second,cmp.now))+'</b>'+esc(carryWay(cmp.after))+'</div></div>'+
  '<p class="egVerdict">В самом мире '+actor+' отправился '+esc(forWhat(second))+'. Донёс '+cmp.kept+' ед.</p><small>Во время пробы соседи стоят на месте. В мире они продолжают действовать.</small></article>'
}
function expedition(w,a){
 const l=a?.practice,b=w.agency,r=a?l?.last[0]:b?.reasons[0];
 if(!b||!w.ego?.on||!w.ego?.learn||a&&!l)return '';
 const author=r?R.label({id:r.by}):'';
 const change=a?l?.lesson:b.lastLesson;
 const body=r?box('День '+(r.day+1)+' · '+author+' '+forWhat(r.site),
   (r.rain?'Мокрая тропа':'Сухая тропа')+' · '+carryWay(r.id)+'. Взял '+r.packed+' ед., донёс '+r.kept+'.',
   'Личная сеть в тех же условиях ожидала '+dec(r.ownBefore)+' ед. После доставки её прогноз — '+dec(r.ownAfter)+' ед.'):'<p>У жителя есть личная сеть. EGO учится вместе со всеми жителями. Первый результат появится после возвращения.</p>';
 const update=change?box('Изменение выбора · день '+(change.day+1),
  R.label({id:change.by})+' до разбора доставки выбрал бы '+loadLabel(change.before)+'. После — '+loadLabel(change.after)+'.',
  'Повторный расчёт для одной ситуации. Изменились только веса сетей. Это прогноз выбора.'):'';
 const stats=a?'Обучающих примеров у жителя — '+l.own.samples+'.':'Реальных походов — '+b.closed+'. Проб в копиях — '+b.probes+'. После '+b.lessonsChanged+' доставок обновление весов изменило повторный выбор.';
 return '<section class="fieldLessons"><h2>Как учатся жители</h2>'+body+witnessText(w,a)+update+'<small>'+stats+'</small></section>'
}

function fieldLine(w){
 const b=w.ego.experience,t=b?.tests[0],q=field.active(w);
 if(q)return 'Ищу «'+q.query+'»';
 const v=field.link?.(w);
 if(v&&w.day-v.born<=1)return window.EgoDiscovery.label(w,v.p)+' · '+window.EgoDiscovery.titles[v.p.k];
 const observation=w.agency?.comparison;
 if(observation&&w.tick-observation.at<240)return 'Опыт жителя '+R.label({id:observation.by})+' · сравнить';
 if(currentPlan(w))return aimText(w);
 if(t)return (t.live?'Википедия':'Заметка')+' · '+R.names[t.mat]+' для '+cargo(t.k)+' · '+t.plus+' из '+t.n;
 if(b?.last)return 'Ожидала '+fmtLearn(b.last.guess)+' · принесли '+b.last.y+' ед.';
 return field.enabled?'Поиск включён · первые наблюдения':'Наблюдаю без интернета'
}
function fieldPanel(w){
 if(!field?.supported||!w.ego.on||!w.ego.learn)return '';
 const b=w.ego.experience,a=b?.last,p=b?.previous,t=b?.tests[0],q=field.active(w);
 const num=n=>String(n||0);
 let lead='Сравниваю запасы и умения жителей. После похода с инструментом здесь появится прогноз.';
 if(a)lead='Житель '+esc(a.id)+' принёс '+a.y+' ед. '+cargo(a.k)+'. Прогноз до выхода — '+fmtLearn(a.guess)+', после обучения — '+fmtLearn(a.after)+'.';
 let result='';
 if(q)result=box('Поиск в Википедии','«'+q.query+'»',q.why);
 else if(t){
  const fact=b.knowledge.find(x=>x.mat===t.mat&&x.k===t.k);
  const where=t.live?'Википедия':({limit:'Заметка · лимит запросов',empty:'Заметка · ничего не найдено',disabled:'Заметка · поиск выключен',offline:'Заметка · нет ответа'})[t.mode];
  result=box('День '+(t.day+1)+' · '+where+' · «'+t.source+'»',
   'Запрос «'+t.query+'». '+t.why+'. Проверили, подходит ли '+R.names[t.mat]+' для переноски '+cargo(t.k)+'.',
   'В модели игры побед — '+t.plus+' из '+t.n+', поражений — '+t.minus+', ничьих — '+(t.n-t.plus-t.minus)+'.'+(fact&&fact.n>t.n?' За всё время проверок — '+fact.n+'.':''))
 }
 const changes=p?box('EGO изменила решение · день '+(p.day+1),'Было — '+routeName(p.from)+'. Выбрано — '+routeName(p.to)+'.','Сравнивались прогнозы. Житель испытал только выбранный вариант.'):'';
 const info=b?b.history.map((r,k)=>{
  if(!r.length)return '';
  const err=j=>fmtLearn(r.reduce((s,p)=>s+p[j],0)/r.length);
  return box((k?'Вода':'Еда')+' · '+(window.EgoExperience.trusted(b,k)?'влияет на выбор':'проверяет прогнозы'),
  'Учтено походов — '+r.length+'. Средняя ошибка — '+err(0)+' ед. У обычного среднего — '+err(1)+' ед.')
 }).join(''):'';
 const initiative=w.ego.purpose,focus=currentPlan(w);
 const link=field.link?.(w),showLink=link&&field.selected==null&&(field.road!=null||!focus||w.day-link.born<=1);
 const headline=showLink?window.EgoDiscovery.goal(link.p):focus?w.homes[focus.i].name+' · '+purposeView.goals[focus.d[0]]:'Изучаю потребности поселений';
 const stats=initiative?arStats([initiative.built,'собрано'],[initiative.kept,'оставлено'],[initiative.copied,'перенято'])+
  '<small>Сеть изменила замысел '+initiative.changed+' раз. Из них смена цели — '+initiative.redirected+'.</small>':'';
 return '<section class="egLearn"><div class="egLabel">Цель EGO</div><h2>'+esc(headline)+'</h2><canvas id="egScene" width="1160" height="600" aria-label="Поселение крупным планом"></canvas>'+
  (showLink?roadReport(w,link):'')+expedition(w,null)+projectReport(w)+stats+studySource(w)+egoButton('research',field.enabled?'Выключить поиск':'Включить поиск')+
  '<small>'+(field.enabled?'В Википедию отправляется только тема о предметах. До 10 запросов в сутки.':'EGO использует опыт жителей и встроенные заметки.')+'</small>'+
  (showLink?'':roadReport(w,link))+'<h2>Обучение на походах</h2><p>'+lead+'</p>'+result+changes+arStats([num(b?.actual),'походы'],[num(b?.sim),'проб в модели'],[num(b?.changes),'смен выбора'])+
  info+'<small>Веса меняют испытания и походы. После шести походов с этим грузом EGO может изменить выбор, если ошибка снизилась больше чем на 5% относительно среднего. При дефиците или нехватке сил действуют обычные правила.</small></section>'
}
function egoStrip(w){
 const S=w.ego.stats;
 return '<span class="egOrb"><svg viewBox="0 0 32 32"><path d="M5 16 14 5 26 11 24 24 9 25 5 16 26 11 9 25 14 5 24 24" fill="none" stroke="currentColor" stroke-width="1.5"/>'+
 [[5,16],[14,5],[26,11],[24,24],[9,25]].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="3" fill="currentColor"/>').join('')+
 '</svg></span><b>Разум EGO</b><small>'+(field?.supported&&w.ego.on&&w.ego.learn?esc(fieldLine(w)):!w.ego.on?'Воспроизведение 300.0':S.tried?'Опыты '+S.tried+'　·　Код +'+S.adopted:'Наблюдает за миром')+'</small><strong>›</strong>'
}
function testRecord(w,r){
 const first=r.source==='GGUF'?'GGUF':r.source==='lesson'?'По примеру '+r.teacher:r.source==='network'?'Малая сеть':'Правила';
 const whoDid=r.repeat?'Повторил опыт':first;
 return '<article class="egCase '+(r.ok?'':'egNo')+'">'+egoBadge(w.homes[r.at].name+' · день '+(r.when+1),'№'+r.i)+
  '<div class="egLead">'+esc(E.describe(r))+'</div><p>'+who(w,r.by)+'　'+esc(whoDid)+' · '+R.goods[r.k]+'</p>'+
  '<div class="egCompare"><div>Без предмета<b>'+r.plain+' ед.</b></div><span>→</span><div>Принесено<b>'+r.got+' ед.</b></div></div>'+
  '<p class="egVerdict">'+(r.ok?'Выгодно даже с учётом времени':'Без выигрыша по времени')+'</p>'+
   (r.route?'<small>Сеть выбора · '+percentRoute(r.route.p)+(r.route.alt?' · сменила вариант':'')+'</small>':'')+
  '<small>Дерево прогноза · '+(r.forecast?'выгода':'риск')+' · '+(r.forecast===r.ok?'совпал':'не совпал')+'</small>'+
  '<small>Детали №'+r.ids.join(' и №')+'　·　'+r.time+' такт.</small>'+
  (r.avoided?'<small>После неудачи изменил сочетание.</small>':'')+
  (r.before!=null?'<small>Оценка сети после похода　'+r.before.toFixed(2)+' → '+r.after.toFixed(2)+'</small>':'')+'</article>'
}
function testsPane(w){
 const e=w.ego,S=e.stats,active=w.people.filter(a=>a.work?.kind==='egoTest');
 let out=fieldPanel(w)+arStats([S.ideas,'гипотез'],[S.tried,'походов'],[S.won,'с выгодой']);
 if(active.length){
  out+=sub('В работе',active.slice(0,3).map(a=>'<div class="uLine">'+who(w,a.id)+'　'+esc(a.job)+'<small>Прогноз · '+(a.work.design.forecast?'выгода':'риск')+' · '+esc(a.why)+'</small></div>').join(''))
 }
 const recent=e.diary;
 out+=recent.length?sub('Проверка на деле',recent.slice(0,7).map(r=>testRecord(w,r)).join('')):
  box('Первые гипотезы','Жители начнут сравнивать материалы, когда у них будет достаточно сырья, еды и воды.','Наблюдай за картой или ускорь время. Участие игрока необязательно.');
 return out+'<p>Сравниваем с расчётом обычного похода к тому же источнику. Повторные походы с одним изобретением считаются отдельно.</p>'
}
function mindPane(w){
 const e=w.ego,S=e.stats,has=!!window.GenesisAI?.hasModel?.(),ready=canThink();
 const people=w.people.slice().sort((a,b)=>E.memory(w,b.id).length-E.memory(w,a.id).length);
 const a=people.find(x=>x.id===selectedMind)||people[0];
 let out='<div class="egHero"><div>'+egoBadge('Выгода',e.learn?'обучение':'пауза')+'<b>'+S.updates+'</b><span>обновлений оценки</span><small>7 входов · 5 узлов · 1 оценка</small></div>'+neuralChart(e)+'</div>';
 if(a){
  const m=e.minds[a.id],rows=E.memory(w,a.id);
  out+='<div class="egTitle"><h2>Личная память</h2>'+who(w,a.id)+'</div>'+
   '<div class="egScroll">'+people.map(p=>'<button aria-pressed="'+(p===a)+'" data-mind="'+p.id+'">'+esc(p.id)+'</button>').join('')+'</div>'+
   '<p>'+esc(w.homes[a.home].name)+' · '+(m?.won||0)+' удачных походов из '+(m?.tried||0)+'</p>';
  out+=rows.slice(0,4).map(t=>{
   const [x,y]=t.key.split('.');
   return '<div class="uLine"><em>'+t.day+' д.</em> '+esc(E.describe({a:x,b:y,op:t.op}))+'<small>'+R.goods[t.k]+' · '+t.got+' вместо '+t.plain+' · '+(t.ok?'полезно':'невыгодно')+'</small></div>'
  }).join('')||'<p>Ещё не проверял собственные гипотезы.</p>'
 }
 out+=sub('Локальная модель GGUF',box(ready?'Подключена на устройстве':has?'Модель выключена или занята':'Модель не подключена',
   'Житель получает совет о цели опыта. Для выбора используются только его игровые воспоминания. Малая сеть работает независимо.',
   ticket?'Идёт расчёт…':lastReply||'Личные сообщения из EGO в игру не переносятся.'));
 out+=arStats([S.accepts,'ответов'],[S.usedAdvice,'в деле'],[S.proposals,'формул']);
 if(window.GenesisAI?.pickModel)out+=egoButton('pick',has?'Сменить GGUF':'Выбрать GGUF на телефоне');
 if(has)out+=egoButton('toggle',window.GenesisAI.isModelEnabled()?'Отключить GGUF':'Включить GGUF');
 if(ready&&!ticket)out+=egoButton('ask','Обдумать следующий опыт');
 out+=e.receipts.slice(0,3).map(t=>box((t.kind==='CODE'?'Формула':t.id+' · '+R.goods[Math.floor((t.text.charCodeAt(0)-65)/3)])+' · день '+t.day,
  t.kind==='CODE'?E.kernel.explain(t.text):E.joins[(t.text.charCodeAt(0)-65)%3],modeTitle[t.mode])).join('');
 return out
}
function worldPane(w){
 const e=w.ego,S=e.stats;
 const data=e.forecasts.slice().reverse();
 let out=arStats([S.retried,'смен замысла'],[S.borrowed,'чужих опытов'],[S.legacy,'после автора']);
 if(!data.length)return out+box('Собираем наблюдения','Первая сводка появится на '+e.next+'-й день.');
 out+='<div class="egPlot">'+egoBadge('Наблюдатель','успехи и отказы')+'<svg viewBox="0 0 316 144" role="img" aria-label="Доли удачных и неудачных походов по периодам">'+data.map((r,i)=>{
  const w=306/data.length,x=i*w+6,h=r.view[0]?Math.round(96*r.view[1]/r.view[0]):0;
  return '<rect x="'+x+'" y="17" width="'+(w-6)+'" height="96" rx="4" fill="'+(r.view[0]?'#e4a375':'#35505c')+'"/><rect x="'+x+'" y="'+(113-h)+'" width="'+(w-6)+'" height="'+h+'" rx="4" fill="#85dcba"/><text x="'+(x+(w-6)/2)+'" y="131" text-anchor="middle" font-size="11" fill="#dfeded">'+r.day+'</text>'
 }).join('')+'</svg><p>Зелёный · с выгодой　 Рыжий · без неё</p></div>';
 const r=e.forecasts[0];
 out+=box('Итог к дню '+r.day,r.view[1]+' из '+r.view[0]+' походов дали выигрыш. Пропущено пайков '+r.view[3]+' из '+r.view[7]+'.',
  'Новая проверка в день '+e.next);
 out+=box('Прогноз до похода','Совпало с результатом '+S.right+' из '+S.estimates+'.','Модуль EGO · поколение '+E.forecast.generation+'. Прогноз не меняет груз и запасы.');
 return out+sub('Выводы по периодам',data.reverse().slice(0,6).map(x=>box('День '+x.day,'Удачных походов '+x.view[1]+' · отказов '+x.view[6]+' · живут '+x.view[5])).join(''))
}
function devPane(w){
 const e=w.ego,S=e.stats;
 let out='<div class="egCode">'+egoBadge('Формула','сборка '+E.built.generation)+'<b>'+esc(E.kernel.explain(e.program))+'</b><small>Правило мира　'+esc(e.program)+'</small></div>';
 out+=arStats([S.drafts,'проверок'],[S.adopted,'принято'],[S.blocked,'отклонено']);
 out+='<p>Разработчик меняет способ оценки деталей и сравнивает две копии за 10 дней. В основном мире меняется только формула. APK остаётся прежним.</p>'+
  egoButton('auto',e.auto?'Остановить автопроверки':'Возобновить автопроверки');
 if(e.checkpoint)out+=egoButton('revert','Вернуть предыдущее правило');
 if(canThink()&&!ticket&&e.archive.length>=4)out+=egoButton('code','Запросить формулу у GGUF');
 if(e.proposal)out+=box('Ждёт проверки',E.kernel.explain(e.proposal.program),'Источник · GGUF');
 if(e.last)out+=box('Откат в день '+e.last.day,'Возвращено правило '+e.last.program+'. Прожитые дни сохранены.');
 out+=sub('Журнал разработчика',e.board.slice(0,6).map(r=>'<article class="egCase '+(r.ok?'':'egNo')+'">'+egoBadge('День '+r.day,(r.ok?'принято':'отказ')+' · '+(r.source==='GGUF'?'GGUF':'поиск'))+
  '<div class="egLead">'+esc(E.kernel.explain(r.program))+'</div><small>Слева прежнее правило, справа кандидат</small>'+
  [['С выгодой',1],['Неудачи',6],['Сверх обычного груза',2],['Пропущено пайков',3],['Живы',5]].map(([label,i])=>'<div class="egRow"><span>'+label+'</span><b>'+r.a[i]+'</b><b>'+r.b[i]+'</b></div>').join('')+'</article>').join('')||
   '<p>Нужно не менее четырёх измерений. Первая проверка возможна в день '+e.next+'.</p>');
 return out+box('Для следующей сборки','Экспортируй мир в JSON. Разработчик в репозитории может использовать опыт этого мира, создать модуль и проверить его на других мирах. Установка остаётся за тобой.')+control('export','Экспортировать мир в JSON')
}
let routeTest=null;
const percentRoute=p=>(p*100).toFixed(1).replace('.',',')+'%';
function routeName(key){
 const [a,b,op,k]=key.split('.');
 return esc(E.describe({a,b,op:+op})+' · '+R.goods[+k])
}
function routePane(w){
 const r=w.ego.route;
 if(!r)return box('Старые правила','В этом контрольном мире сеть выбора не участвует.');
 const t=r.last;
 let out='<div class="rtHead"><div>'+egoBadge('Выбор','поколение '+r.net.generation)+
 '<b>'+r.changes+'</b><span>смен выбора</span></div><div class="rtShare"><b>'+r.goodChanges+'</b><span>с выгодой</span></div></div>';
 if(t){
  const pick=(key,p,kind)=>'<div class="rtPick"><div><small>'+kind+'</small>'+routeName(key)+'</div><b>'+percentRoute(p)+'</b></div>';
  out+='<article class="egCase rtReceipt"><div class="egTitle">'+egoBadge(w.homes[t.at].name,'день '+(t.day+1))+'<b>'+esc(t.id)+'</b></div>'+
   pick(t.alt,t.other,'Первый вариант')+pick(t.key,t.p,'Выбрал после оценки')+
   '<p class="egVerdict">'+(t.ok?'Выгодно':'Без выигрыша')+' · принёс '+t.got+' ед. при обычных '+t.plain+'</p>'+
   '<small>Проценты показывают оценку шанса до выхода. Проверили только второй вариант.</small></article>'
 }else out+=box('Пока без смены решения','Здесь появятся оба варианта, когда сеть повлияет на выбор и житель вернётся.');
 if(!w.ended)out+='<div class="rtTry">'+egoButton('fork','Сравнить три мира за 10 дней')+'</div>';
 if(routeTest){
  const x=routeTest;
  const row=(title,k)=>'<div class="rtRow"><span>'+title+'</span>'+x.rows.map(z=>'<b>'+z[k]+'</b>').join('')+'</div>';
  out='<div class="rtProof"><div class="egTitle"><h2>Три копии мира</h2>'+egoButton('closeFork','Закрыть')+'</div>'+
  '<p>Со дня '+x.day+' · 10 дней без подсказок игрока. Текущий мир сохранён.</p>'+
  '<div class="rtRow rtLegend"><span>Результат</span><b>I</b><b>II</b><b>III</b></div>'+
  row('Походы','tried')+row('С выгодой','won')+row('Без груза','empty')+row('Еда','food')+row('Вода','water')+row('Пропуск пайка','miss')+row('Жители','people')+
  '<p><b>I</b>　Без двух новых механизмов<br><b>II</b>　Обмен и учёт дефицита<br><b>III</b>　То же с сетью выбора</p>'+
  '<small>Еда и вода учитываются только в опытных походах. Все копии начинают с одних запасов и навыков. Новые формулы и ответы GGUF во время сравнения отключены.</small></div>'+out
 }
 out+=box('Кто уже вышел','Учтено сообщений о грузе — '+r.signals+'. Изменений приоритета — '+r.rerouted+'.','Если запасы одного ресурса ниже, жители чаще идут за ним. Склад пополняется только по возвращении. При острой нехватке жители действуют сразу.');
 out+=box('Сеть выбора','15 входов · '+r.net.hidden.length+' скрытых узлов · '+r.trained+' обновлений.',
   'Она учитывает свободное место, запасы у источника, других сборщиков и свойства конструкции. Учится и на пустых походах.');
 if(r.n)out+=box('Ошибка прогноза на '+r.n+' походах','Сеть '+(r.loss/r.n).toFixed(3).replace('.',',')+' · по средней доле успеха '+(r.meanLoss/r.n).toFixed(3).replace('.',','),
   'Меньше — лучше. Обе оценки записаны до выхода. Сравниваем средний квадрат ошибки вероятности.');
 return out
}
function egoScreen(w){
 const e=w.ego;
 const nav='<div class="egNav">'+egoTabs.map(([k,v])=>'<button data-ego="'+k+'" aria-pressed="'+(k===egoPage)+'">'+v+'</button>').join('')+'</div>';
 if(!e.on)return nav+box('Контрольный мир','Для воспроизведения прошлой версии EGO не участвует в экспериментах.');
 return nav+({forge:studio.render,trials:testsPane,route:routePane,mind:mindPane,world:worldPane,dev:devPane})[egoPage](w)
}

function frame(){
 const w=s.united;if(!w||root.hidden)return;
 window.GenesisDock?.tick(w);window.Foundry800?.tick(w);window.Journal900?.tick(w);window.Academy1000?.update(w);window.Futures1100?.update();
 if(bank===1&&!w.homes[4])bank=0;
 const a=focus(w),t=w.totals;
 put('uTitle',tab==='ego'?'Разум EGO':tab==='board'?'Артели':tab==='era'?'Общество':tab==='lab'?'Что, если?':tab==='save'?'Мир и сохранения':tab==='map'?(trailMode?'Тропы':stockMode?'Запасы':'Единый мир'):tabs.find(t=>t[0]===tab)[1]);
 put('uSeason',stages[season(w)]+' · день '+(w.day+1));
 if(notice.startsWith('Наблюдаем ·')&&!window.GenesisWatch?.observing(w))notice='';
 put('uMessage',saveProblem||notice||(w.ended?'Мир опустел. История сохранилась.':w.away?.away&&w.tick-w.away.end<120?'Пока вас не было · '+w.away.days+' д.'+(w.away.capped?' (предел)':'')+' · отмена в меню «Мир»':''));
 if(tab==='map'){
  const n=w.homes.filter(h=>h.active).length;
  markup('uBanks',menu(w));
  $('uBuild800').hidden=trailMode||!window.Foundry800?.supported||w.v!==600;
  $('desk900').hidden=$('uBuild800').hidden;
  if(!$('desk900').hidden){
   $('uContact').hidden=!window.GenesisWatch||w.ended;
   if(!$('uContact').hidden)put('uContactState',window.GenesisWatch.brief(w));
   $('uFutures').hidden=!window.Futures1100||!window.Foundry800.canArchive;
   if(!$('uFutures').hidden)put('uVerdict',window.Futures1100.brief());
   put('deviceLive',window.Journal900.brief(w));
   put('aShort',window.Academy1000.brief(w));
   const line=w.school1000?.longest?.line||w.school1000?.waiting[0]?.line||['A','B'];
   const pair=line.slice(-2);
   if($('aPair').dataset.ids!==pair.join('.')){
    $('aPair').dataset.ids=pair.join('.');
    $('aPair').innerHTML='<circle cx="26" cy="32" r="25" fill="#857bb3"/><circle cx="72" cy="32" r="24" fill="#7d94b1"/>'+window.Academy1000.person(pair[0],26,34,.79)+window.Academy1000.person(pair[1],72,38,.64)
   }
   put('uBuildName',window.World800?'Сборка на телефоне':window.Foundry800.web?'Эволюция EGO':'Автосборка EGO');
   put('uBuildState',window.Foundry800.status())
  }
  $('uBuild700').hidden=trailMode||w.v!==600;
  if(!trailMode)put('uBuildText','Код №'+(window.GenesisGenome?.active?2+window.GenesisGenome.current.edition:R.ferry.policy.revision)+'　·　'+(w.ferry?.trips?'Доставок '+w.ferry.arrivals:'Правило переправы'));
  const city=R.city.get(w);$('uVillage').hidden=trailMode||!city?.on;
  if(city)put('uVillageStatus','1200.3 · Опыт　·　'+(city.edition?'Проект №'+city.edition+'　·　Сделок '+city.counters.deals:'Жители учатся и строят'));
  $('uDemo').hidden=trailMode||!w.ego?.on;$('uForge').hidden=trailMode||!w.ego.forge;markup('uForge',studio.strip(w));markup('uEgo',egoStrip(w));$('uEgo').hidden=trailMode;markup('uCrew',ribbon(w));$('uCrew').hidden=trailMode;
  markup('uStats','<span>Жители <strong>'+w.people.length+'</strong></span><span>Дома <strong>'+n+'</strong></span><span>Поколение <strong>'+w.depth+'</strong></span>');
  put('uPause',paused?'▶':'Ⅱ');$('uPause').setAttribute('aria-label',paused?'Продолжить':'Пауза');
  for(const e of root.querySelectorAll('[data-rate]'))e.setAttribute('aria-pressed',String(+e.dataset.rate===clockSpeed&&!paused));
  $('uGift').disabled=w.ended;
  $('uPaths').hidden=!trailMode;$('uFocus').hidden=trailMode;$('uRecent').hidden=trailMode;
  if(trailMode)markup('uPaths',trailPanel(w));
  markup('uFocus',a?details(w,a):'<b>История завершена</b>');
  const house=w.homes[a?.home??0],z=w.commons.towns[house.i];
  $('uEstate').hidden=trailMode||!a;
  const goal=z.lot?'Строят · '+R.titles[z.lot.i]+' '+z.lot.bits.length+'/'+R.costs[z.lot.i]:
   z.crop?'Сбор урожая · день '+z.crop.ripe:z.meals.length?'Готово порций · '+z.meals.length:
   z.water.length?'Водосбор · '+z.water.length+' ед.':z.sites.filter(Boolean).length?'Постройки · '+z.sites.filter(Boolean).length:'Запасы семьи';
  markup('uEstate','<strong>'+esc(house.name)+' · '+esc(goal)+'</strong><small>Еда '+house.bin[0].length+'　 Вода '+house.bin[1].length+'　 Сырьё '+house.bin[2].length+'　 ›</small>');
  for(const e of root.querySelectorAll('[data-scope]'))e.setAttribute('aria-pressed',String(e.dataset.scope===(trailMode?'trails':stockMode?'food':'map')));
  markup('uRecent',lines(w.events.slice(0,2)));
  put('uNotice',gift>=0?'Коснитесь карты, чтобы оставить предмет.':!trailMode?(observation(w,a)||(w.tick<600?'Коснитесь жителя, чтобы узнать его замысел.':'')):'');
  paint(w,performance.now())
 }else if(tab==='people'){
  markup('uPeople',buttons('who',w.people.map(a=>[a.id,R.label(a)])));
  for(const e of $('uPeople').children)e.setAttribute('aria-pressed',String(e.dataset.who===chosen));
  $('uQuestion').hidden=!a;
  markup('uProfile',a?'<div class="uPanel">'+details(w,a)+'</div>'+expedition(w,a)+box(Hz.current(a)+' · '+R.roles[a.role]+' · '+a.age+' д. · поколение '+a.gen,
   'Здоровье '+a.health+'/7 · силы '+Math.round(a.energy)+' · доверие '+Math.round(a.trust)+(a.parent?' · родитель '+a.parent:''),
   a.method?(a.lesson||'опыт')+' · '+a.method.map(k=>R.names[k]).join(' + ')+(a.source?' от '+a.source:'')+(a.master?' · освоено':' · нужна проверка'):'Ищет свой способ'):'<p>Жителей не осталось.</p>');
  markup('uStory',a?(w.v===600?'<button class="egAction" data-witness="'+esc(a.id)+'">Кто оставляет подарки?</button>':'')+'<button class="egAction" data-ego="mind" data-person="'+esc(a.id)+'">Память EGO · '+E.memory(w,a.id).length+' опытов</button>'+careerCard(w,a)+linksOf(w,a)+pathMemory(w,a)+lineage(w,a)+sub('Последние поступки',a.memory.map(j=>box('День '+j.day+' · '+j.verb,j.why,j.result)).join('')):'')
 }else{
  markup('uInfo',({homes,history,craft,save,lab:experiment,era:panorama,board:collective,ego:egoScreen})[tab](w));
  if(tab==='ego'&&egoPage==='trials'&&$('egScene'))window.EgoField?.paint(w,$('egScene'));
  if(tab==='board')for(const b of $('uInfo').querySelectorAll('[data-tank]'))b.setAttribute('aria-pressed',String(+b.dataset.tank===baseCamp));
  if(tab==='era')for(const b of $('uInfo').querySelectorAll('[data-era],[data-workshop],[data-skill]')){
   const d=b.dataset;
   b.setAttribute('aria-pressed',String(d.era?section===d.era:d.skill!==undefined?+d.skill===skill:+d.workshop===which))
  }
  if(tab==='lab')for(const b of root.querySelectorAll('[data-experiment]'))b.setAttribute('aria-pressed',String(b.dataset.experiment===comparison?.field));
  if(tab==='homes')for(const b of root.querySelectorAll('[data-village]'))b.setAttribute('aria-pressed',String(+b.dataset.village===village));
 }
}
function show(next){
 window.GenesisWatch?.cancel();tab=next;gift=-1;notice='';$('uGiftList').hidden=true;
 for(const e of root.querySelectorAll('[data-pane]'))e.setAttribute('aria-pressed',String(e.dataset.pane===next));
 $('uAtlas').hidden=next!=='map';$('uList').hidden=next!=='people';$('uInfo').hidden=['map','people'].includes(next);
 window.scrollTo(0,0);frame()
}
function tick(time){
 if(!s.united)return;
 egoTick();
 if(!document.hidden&&!paused&&tab==='map'&&time-last>90){paint(s.united,time);last=time}
 raf=requestAnimationFrame(tick)
}
function changed(){
 window.GenesisWatch?.close();window.Academy1000?.close();window.GenesisPortable.closeDemo();
 const active=!!s.united;document.body.classList.toggle('united80',active);root.hidden=!active;
 if(field){field.selected=null;field.road=null}
 cancelAnimationFrame(raf);studio.reset();routeTest=null;ticket=null;lastReply='';after=Date.now()+5000;selectedMind='';egoPage='trials';baseCamp=0;board='water';bank=0;which=skill=-1;section="ford";stockMode=false;trailMode=false;trail=-1;comparison=null;village=-1;chosen='';put('uAnswer','');$('uAsk').value='';
 put('modelFlag',active?'Мир':window.GenesisAI?.isModelEnabled?.()?'GGUF':'Локально');
 if(active){show('map');raf=requestAnimationFrame(tick)}
}
function opening900(i=-1){
 if(!s.united||spanJob||protectedStorage)return;
 window.Journal900.open(s.united,i,k=>{
  show('map');stockMode=false;trailMode=false;gift=k+2;
  notice='Выбрано сырьё · '+R.names[k]+'. Коснись карты возле дома.';window.scrollTo(0,0);frame()
 })
}
$('uDevice900').onclick=()=>opening900();
function opening1200(id){
 if(!s.united||spanJob||protectedStorage)return;
 window.GenesisWatch?.open(s.united,id,(a,waiting)=>{
  stockMode=trailMode=false;bank=bankOf(a.home);chosen=a.id;put('uAnswer','');show('map');
  if(waiting){notice='Наблюдаем · 8×. Пауза прервёт ожидание.';frame()}
 })
}
$('uContact').onclick=()=>opening1200();
$('uFutures').onclick=()=>{if(s.united&&!spanJob&&!protectedStorage)window.Futures1100?.open()};
$('uSchool1000').onclick=()=>{
 if(!s.united||spanJob||protectedStorage)return;
 window.Academy1000.open(s.united,id=>{
  if(!id)return show('save');
  const student=s.united.people.find(a=>a.id===id);
  if(student){bank=bankOf(student.home);chosen=id;stockMode=trailMode=false;put('uAnswer','')}
  show('map')
 })
};
$('uBuild800').onclick=()=>window.Foundry800.open();
$('uBuild700').onclick=()=>window.GenesisDock.open();
$('uVillage').onclick=()=>window.GenesisVillage.open();
$('uDemo').onclick=()=>window.GenesisPortable.openDemo();
function back(){
 if(window.GenesisWatch?.close()||window.Futures1100?.close()||window.Academy1000?.close()||window.Journal900?.close()||window.Foundry800?.close()||window.GenesisDock?.close())return true;
 if(window.GenesisVillage?.close())return true;
 if(window.GenesisPortable.closeDemo())return true;
 if(tab!=='map'||!$('uGiftList').hidden||gift>=0||stockMode||trailMode){stockMode=false;trailMode=false;show('map');return true}
 return false
}
$('enter80').onclick=()=>{
 if(!confirm('Перейти в единый мир? Основатели станут смертными. Перенесём жителей и запасы. Предметы получат свойства материалов, часть прежних задач завершится. Прежний мир заменит резервную копию.'))return;
 if(!enterUnited(true))alert('Не удалось перейти. Текущий мир сохранён. Проверьте место для копии и сохранение.')
};
canvas.onclick=e=>{
 const b=canvas.getBoundingClientRect(),x=(e.clientX-b.left)*360/b.width+360*bank,y=(e.clientY-b.top)*280/b.height;
 if(gift>=0){
  const ok=R.gift(s.united,Math.min(2,gift),x,y,Math.max(0,gift-2),['seeds','pan','jar','hoe',...Hz.gifts][gift-8]);gift=-1;
  if(ok)persistWorld();notice=ok?'Предмет оставлен. Кто его возьмёт, решают жители.':'Свободного места нет.';frame();return
 }
 if(!stockMode&&!trailMode){
  if(window.GenesisWatch?.hit(s.united,x,y))return opening1200();
  if(s.united.ego?.purpose&&field?.supported){
   for(const site of s.united.homes)if(local(site.i)&&site.active&&field.planAt(s.united,site.i)){
    const pos=purposeView.point(site);
    if(Math.hypot(pos.x-x,pos.y-7-y)<14){field.road=null;field.selected=site.i;egoPage='trials';show('ego');return}
   }
  }
  if(field?.supported)for(const v of s.united.ego?.discovery?.roads||[]){
   if(!local(v.p.i))continue;
   const p=window.EgoDiscovery.center(s.united,v.p);
   if(Math.hypot(p.x-x,p.y-6-y)<9){field.selected=null;field.road=v.id;egoPage='trials';show('ego');return}
  }
  const pin=window.Journal900?.hit(s.united,x,y);
  if(pin>=0){opening900(pin);return}
 }
 if(!stockMode&&!trailMode&&studio.spot(s.united,x,y)){egoPage='forge';return show('ego')}
 if(!stockMode&&!trailMode){
  const h=s.united.homes.find(h=>local(h.i)&&h.active&&s.united.artels.local[h.i].parts.length&&Math.hypot(x-h.x+22,y-h.y+30)<10);
  if(h){baseCamp=h.i;board='water';return show('board')}
 }
 const pin=!stockMode&&s.united.trails.spots.find(p=>p.founder&&Math.hypot(x-p.x,y-p.y)<(trailMode?19:11));
 if(pin){trail=pin.i;trailMode=true;stockMode=false;show('map');return}
 const h=!trailMode&&s.united.homes.find(b=>Math.hypot(b.x-x,b.y-51-y)<19||stockMode&&b.active&&Math.abs(b.x-x)<60&&Math.abs(b.y-6-y)<30);
 if(h){village=h.i;show('homes');return}
 const near=hits.slice().reverse().sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];
 if(near&&Math.hypot(near.x-x,near.y-y)<18){chosen=near.id;put('uAnswer','');show('people');return}

};
$('uQuestion').onsubmit=e=>{e.preventDefault();put('uAnswer',R.answer(s.united,chosen,$('uAsk').value));$('uAsk').value=''};
$('uEstate').onclick=()=>{village=focus(s.united)?.home??-1;show('homes')};
$('uFocus').onclick=()=>show(s.united.ended?'history':'people');
$('uPause').onclick=()=>{window.GenesisWatch?.cancel();notice='';paused=!paused;persistWorld();frame()};
$('uGift').onclick=()=>{gift=-1;notice='';$('uGiftList').hidden=!$('uGiftList').hidden;frame()};
root.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||!s.united)return;
 const d=b.dataset;
 if(d.witness)return opening1200(d.witness);
 if(d.rate){window.GenesisWatch?.cancel();notice=''}
 if(studio.onClick(d,s.united))return;
 if(d.ego){if(field){field.selected=null;field.road=null}if(d.person)selectedMind=d.person;egoPage=d.ego;return show('ego')}
 if(d.mind){selectedMind=d.mind;frame();return}
 if(d.brain){
  const k=d.brain,api=window.GenesisAI,w=s.united;
  notice='';
  if(k==='research'&&field?.supported){field.toggle();frame();return}
  if(k==='fork'&&!w.ended&&w.ego.route){
   routeTest=E.compareRoutes(w);return show('ego')
  }
  if(k==='closeFork'){routeTest=null;return show('ego')}
  if(k==='auto'){w.ego.auto=!w.ego.auto;persistWorld()}
  if(k==='revert'&&confirm('Вернуть только прежнюю формулу и остановить автоматические изменения?')){
   if(E.revert(w)){notice='Формула возвращена. Остальная история сохранена.';persistWorld()}
  }
  if(k==='pick')api?.pickModel?.();
  if(k==='toggle'&&api){ticket=null;api.setModelEnabled(!api.isModelEnabled());lastReply=''}
  if(k==='ask'||k==='code'){
   if(!askEgo(k==='ask'?'PLAN':'CODE',true))notice='Модель пока не готова к расчёту.'
  }
  frame();return
 }
 if(d.bank!==undefined){
  if(+d.bank===1&&!s.united.homes[4]){section='ford';return show('era')}
  bank=+d.bank;trail=-1;chosen='';put('uAnswer','');return show('map')
 }
 if(d.board){
  if(b.id==='uCrew')baseCamp=s.united.homes.find(h=>h.active&&local(h.i))?.i??0;
  board=d.board;return show('board')
 }
 if(d.tank!==undefined){baseCamp=+d.tank;return frame()}
 if(d.trial){
  try{comparison=R.compare(s.united,d.trial,40);show('lab');$('uInfo').querySelector('.cxRow')?.scrollIntoView({block:'center'})}
  catch(_){notice='Сравнение недоступно. Исходный мир сохранён.';frame()}
  return
 }
 if(d.era){section=d.era;return show('era')}
 if(d.skill!==undefined){skill=+d.skill;return frame()}
 if(d.workshop!==undefined){which=+d.workshop;return frame()}
 if(d.pane){village=-1;trailMode=false;stockMode=false;return show(d.pane)}
 if(d.track){chosen=d.track;put('uAnswer','');return show('people')}
 if(d.trail!==undefined){trailMode=true;stockMode=false;trail=+d.trail;bank=bankOf(s.united.trails.spots[trail].at);return show('map')}
 if(d.scope){if(d.scope==='lab')return show('lab');trailMode=d.scope==='trails';stockMode=d.scope==='food';return show('map')}
 if(d.experiment){
  try{comparison=R.compare(s.united,d.experiment,40);notice=''}catch(_){notice='Сравнение недоступно. Исходный мир сохранён.'}
  frame();return
 }
 if(d.village){village=+d.village;frame();return}
 if(d.who){chosen=d.who;put('uAnswer','');frame();return}
 if(d.rate){clockSpeed=+d.rate;paused=false;persistWorld();frame();return}
 if(d.item){stockMode=false;trailMode=false;gift=+d.item===16?-1:+d.item;$('uGiftList').hidden=true;frame();return}
 if(!d.cmd)return;
 const k=d.cmd;notice='';
 if(k==='map')return show('map');
 if(k==='export'||k==='import'||k==='saveEgo')return $(k).click();
 if(k==='away')spanSet(!spanEnabled);
 if(k==='advance'&&confirm('Рассчитать 10 дней? Это заменит точку отката предыдущего расчёта.')){if(!runUnitedSpan(10))notice='Расчёт недоступен.'}
 if(k==='copy'&&confirm('Перезаписать предыдущую резервную копию?'))notice=checkpoint()?'Копия сохранена.':'Не удалось сохранить копию.';
 if(k==='restore500'&&confirm('Открыть мир из 500.0? Текущий мир останется в обычной резервной копии.')){if(!restore500())notice='Копия не открылась.'}
 if(k==='restore401'&&confirm('Восстановить снимок 401.0? Текущий мир заменит обычную резервную копию.')){if(!restore401())notice='Копия не открылась.'}
 if(k==='restore400'&&confirm('Восстановить снимок 400.0? Текущий мир заменит обычную резервную копию.')){if(!restore400())notice='Копия не открылась.'}
 if(k==='restore300'&&confirm('Восстановить снимок 300.0? Текущий мир заменит обычную резервную копию.')){if(!restore300())notice='Копия не открылась.'}
 if(k==='restore200'&&confirm('Восстановить мир из 200.0? Текущий мир заменит резервную копию.')){if(!restore200())notice='Копия не открылась.'}
 if(k==='restore120'&&confirm('Восстановить мир из 120.0? Текущий мир заменит резервную копию.')){if(!restore120())notice='Копия не открылась.'}
 if(k==='restore100'&&confirm('Вернуть сохранение из 100.0? Текущий мир займёт место предыдущей резервной копии.')){if(!restore100())notice='Копия не открылась.'}
 if(k==='restore80'&&confirm('Вернуть состояние до обновления? Текущий мир заменит предыдущую резервную копию.')){if(!restore80())notice='Копия не открылась.'}
 if(k==='restore'&&confirm('Сменить мир? Нынешний останется в резервной копии.')){if(!openPrevious())notice='Копия не открылась.'}
 if(k==='undo'&&confirm('Отменить все изменения после начала пропуска дней?')){if(!spanUndo())notice='Откат недоступен.'}
 if(['origin','fresh'].includes(k)&&confirm('Начать новый мир? Нынешний заменит предыдущую копию.')){if(!makeNewWorld(k==='fresh'?'united':'origin'))notice='Не удалось начать мир.'}
 frame()
});
window.UnitedView={frame,show,changed,back,pulse(){
 const now=performance.now();
 if(now-pulseAt>=100||s.united?.ended||paused){pulseAt=now;frame()}
}};
})();
