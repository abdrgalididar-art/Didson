// The same view runs on the live Android clock, in a disposable demo and in exported apps.
(function(root){
'use strict';
const R=root.GenesisUnited,D=R.city,copy=x=>JSON.parse(JSON.stringify(x));
const esc=x=>String(x??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const colors=['#ffce82','#a6deec','#eca09c','#f2c6ff','#b3e3c0','#ffe9a6','#e09c7a','#a2c5f1'];
const num=(v)=>Number(v.toFixed(2));
const itemNames=['Яблоко','Вода','Стул','Ложка','Сковорода','Книга','Верёвка','Дерево','Глина','Ткань','Кувшин'];
const special=['','','chair','spoon','pan','book','rope','','','','jar'];
const layout=`<main>
<header><div class="word"><i></i>Genesis <small>700.0</small></div><button id="exit" hidden>Вернуться</button><button id="reset" hidden>С начала</button></header>
<div id="topline"><b id="context">АВТОНОМНЫЙ МИР</b><span id="season"></span></div>
<div class="title"><h1 id="place">Живая мастерская</h1><span id="day"></span></div>
<div class="field"><canvas id="scene" width="1200" height="900" aria-label="Поселения, мастерские и жители"></canvas>
<div class="badge" id="plate"></div><button id="bank">Нагорье →</button></div>
<div class="row"><button id="play">Пуск</button><button id="ten">+10 дней</button><button id="gift">Дать предмет</button></div>
<div id="tray" hidden></div><div id="hint" role="status"></div>
<div id="quick"></div><div id="news"></div>
<button class="wide" id="demo" hidden>Опыт на копии · испытать проект EGO</button>
<nav><button data-tab="0">Поселение</button><button data-tab="1">Жители</button><button data-tab="2">Правила</button><button data-tab="3">События</button></nav>
<div id="panel"></div><div id="tools"><button id="compare">Сравнить 10 дней с правилами и без</button><div id="paired" hidden></div>
<button class="primary" id="compile">Собрать приложение HTML</button><button id="json">Сохранить мир для Android</button>
<div class="hint" id="outinfo">Копия содержит мир, код и веса сети. При повторном открытии файл начнёт с момента сохранения.</div></div>
<footer>GENESIS　 /　 EGO　　 700.0</footer></main>`;
const css=`*{box-sizing:border-box}body,:host{margin:0;display:block;background:#102628;color:#f4f3e4;font:15px/1.44 system-ui,sans-serif;font-variant-numeric:tabular-nums;color-scheme:dark}main{max-width:805px;margin:auto;padding:14px clamp(12px,4vw,28px) 28px}button{color:#e8eee2;background:#234346;border:1px solid #36565a;border-radius:13px;padding:11px 13px;min-height:44px;letter-spacing:-.02em;font:inherit;font-weight:660;cursor:pointer;-webkit-tap-highlight-color:transparent}button:disabled{opacity:.48;cursor:default}button:active,button[aria-pressed=true]{color:#143132;background:#ffd594}button:focus-visible,summary:focus-visible{outline:3px solid #fac590}button[hidden],[hidden]{display:none!important}
header,.title,#topline,.spread{display:flex;gap:9px;align-items:center;justify-content:space-between}header{margin-bottom:16px}header button{min-height:35px;padding:7px 13px;font-size:13px;color:#d4e2db}.word{display:flex;align-items:center;font-size:22px;font-weight:760;letter-spacing:-.8px;gap:8px}.word small{font-weight:520;font-size:13px;margin-left:2px;letter-spacing:0;color:#a5c6bc}.word i{display:inline-block;width:21px;height:21px;background:#96e5bd;border-radius:50% 50% 50% 8%;transform:rotate(-18deg);box-shadow:6px 5px 0 -2px #f2b36b;margin-right:6px}
#topline,.over,footer{color:#8fdcc4;font-weight:750;letter-spacing:1.65px;font-size:11px;text-transform:uppercase}#season{color:#b0c6c3;font-size:11px;letter-spacing:1px}
h1,h2,h3{letter-spacing:-.035em;line-height:1.16;margin:0}h1{font-size:clamp(24px,6.2vw,36px);margin:5px 0 12px}h2{font-size:21px;margin:5px 0 9px}h3{font-size:17px;margin-bottom:6px}
#day{white-space:nowrap;color:#ffe2ab;font-weight:660}.field{position:relative;border-radius:22px;overflow:hidden;border:1px solid #43615a;background:#417763}canvas{display:block;width:100%;height:auto;touch-action:manipulation;cursor:crosshair}.badge,#bank{position:absolute;top:10px;color:#fcf6dd;background:#17312fe8;box-shadow:0 1px 6px #19363444;border-radius:15px;border:0;font-size:12px;font-weight:650;line-height:1.2}#bank{right:9px;min-height:34px;padding:8px 12px}.badge{left:9px;padding:10px;pointer-events:none}
.row,nav,#quick,.cells{display:grid;gap:6px}.row{grid-template-columns:.85fr 1fr 1.45fr;margin-top:10px}.row button{padding:11px 3px;font-size:clamp(12px,3.55vw,16px)}#play,.primary{background:#98e6bf;color:#102f2e;border:0}#ten{background:#f8d399;color:#233636;border:0}#tray{display:flex;flex-wrap:wrap;gap:5px;margin-top:9px}#tray button{flex:auto;font-size:14px;padding:8px}
#hint,.hint,.muted,p,small{font-size:14px;color:#b0cac5;overflow-wrap:anywhere}#hint,.hint{padding:8px 2px}p{margin:5px 0 0}#quick{grid-template-columns:repeat(4,1fr);margin:3px 0 13px}#quick div{text-align:center;border-right:1px solid #365456}#quick div:last-child{border:none}#quick b{font-size:20px;line-height:1.15}#quick small{display:block;font-size:12px;color:#adc9c1}
section,#news{background:#183638;border:1px solid #2e4e4d;border-radius:17px;padding:15px;margin:10px 0}#news{background:#1a403d;border-color:#376057}#news strong{display:block;font-size:17px;margin-top:3px}#news.bad{background:#443632;border-color:#764d3a}#news.bad .over{color:#ffd593}
nav{grid-template-columns:1.4fr 1fr 1.17fr 1.24fr;background:#0d2023;border-radius:13px;position:sticky;top:0;margin:14px 0 10px;padding:4px;gap:1px;z-index:4}nav button{font-size:clamp(11px,3.05vw,15px);padding:6px 1px;color:#c4d9d1;background:none;border:none;border-radius:9px;min-height:39px}
.wide,#tools>button{width:100%;margin-top:8px}#demo{color:#ffdc9e;border-color:#706344;background:#333f37}#panel{overflow-wrap:anywhere}.tag{color:#ffda9e;font-size:13px}.line{padding:10px 0;border-bottom:1px solid #315355}.line:last-child{border:none}.chips{display:flex;gap:6px;overflow-x:auto;padding:5px 1px}.chips button{flex:0 0 auto;font-size:14px;padding:9px 13px}.cells{grid-template-columns:1fr 1fr;gap:8px;margin:11px 0 3px}.cell{background:#112c2d;border-radius:11px;padding:10px}.cell b,.cell small{display:block}.cell b{font-size:17px;color:#ffda9e}
.bar{height:6px;background:#0e2828;border-radius:4px;margin-top:6px}.bar i{display:block;height:100%;border-radius:4px;background:#98e6bf}pre{white-space:pre-wrap;overflow-wrap:anywhere;padding:12px;border-radius:12px;font:12px/1.6 monospace;background:#0a2021;color:#cff7e1}summary{cursor:pointer;padding:10px 0;color:#9be7ce;font-weight:650}footer{margin-top:24px;text-align:center;color:#709c90}.pair{display:grid;grid-template-columns:1.75fr 1fr 1fr;gap:4px;border-top:1px solid #365557;padding:7px 0}.pair b{text-align:right}#tools{margin-top:13px}#paired{padding:10px 0}#reset{font-size:13px}
.gauge{border-top:1px solid #345455;padding:12px 0}.gauge small{display:block;font-size:12px;margin:3px 0}.gauge strong{color:#ffda96}.gauge .bar{position:relative}.gauge u{display:block;width:2px;height:12px;position:absolute;top:-3px;background:#f7dfa7}.gauge .bar i.off{background:#6d8988}.limit{font-size:12px;color:#acd2ca}.metric{font-size:12px;text-align:right;flex-shrink:0;color:#ffd99b}.metric b{display:block;font-size:19px}.explain{border-left:2px solid #f7d093;padding-left:12px}.changes{display:flex;gap:4px;flex-wrap:wrap;margin-top:8px}.changes span{color:#c4e9d2;font-size:12px;border-radius:8px;background:#133031;padding:5px 8px}
@media(min-width:650px){main{max-width:700px}canvas{max-width:100%}.row button{min-height:54px}#hint,.hint,.muted,p,small{font-size:16px}}
@media(max-width:355px){main{padding:10px}#topline,.over,#season{font-size:10px;letter-spacing:1px}h1{font-size:21px}#day{font-size:14px}section,#news{padding:12px}.row{gap:4px}#quick small{font-size:11px}.word{font-size:19px}}`;
function landscape(p,w,bank,highlight,time){
 const a=w.homes.slice(4*bank,4*bank+4),c=D.get(w);
 const to=o=>[13+(o.x-360*bank)*1.036,45+o.y*.86];
 const path=(points,bg,line='',th=1)=>{p.beginPath();points.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));if(bg){p.closePath();p.fillStyle=bg;p.fill()}if(line){p.strokeStyle=line;p.lineWidth=th;p.stroke()}};
 const oval=(x,y,r,q,color)=>{p.fillStyle=color;p.beginPath();p.ellipse(x,y,r,q,0,0,7);p.fill()};
 const rect=(x,y,dx,dy,color)=>{p.fillStyle=color;p.fillRect(x,y,dx,dy)};
 const curve=(d,k,width)=>{p.strokeStyle=k;p.lineWidth=width;p.stroke(new Path2D(d))};
 let seed=2314+bank*69;const noise=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
 p.setTransform(3,0,0,3,0,0);p.lineCap='round';p.lineJoin='round';
 const season=Math.floor(w.day/20)%4,winter=season===3;
 const greens=['#76a56d','#91aa5e','#ba9e53','#abc2ba'],grass=greens[season];
 const g=p.createLinearGradient(0,0,0,300);g.addColorStop(0,'#80c2c9');g.addColorStop(.19,'#f9deb0');g.addColorStop(.22,'#86a570');g.addColorStop(1,grass);p.fillStyle=g;p.fillRect(0,0,400,300);
 oval(252,34,23,23,'#fff4b478');oval(252,34,15,15,'#fff4c8');
 for(let n=0;n<4;n++){const x=(n*135+time*.0015)%530-80;oval(x,21+n%2*10,20,3,'#fff7df95');oval(x+4,18+n%2*10,11,4,'#fff7df95')}
 for(const [y,k] of [[59,'#749999'],[71,'#477976'],[84,'#34695e']])for(let i=-1;i<11;i++){
  const x=i*43+noise()*16,h=15+noise()*32;
  path([[x-55,y],[x,y-h],[x+63,y]],k);
  if(y<70)path([[x-h*.38,y-h*.66],[x,y-h],[x+h*.43,y-h*.7],[x+1,y-h*.79],[x-5,y-h*.66]],'#dee3d3')
 }
 path([[-20,84],[134,66],[200,80],[320,67],[400,78],[410,160],[-10,184]],grass);
 for(let i=0;i<500;i++){
  const x=noise()*400,y=84+noise()*220;
  oval(x,y,1+noise()*5,.54+noise()*.8,i%2?'#fff7b12b':'#1b503b20')
 }
 const river='M196 69 C146 107 246 130 162 160 S51 203 80 253 S52 290 45 320';
 for(const [colour,width] of [['#275c4a4d',32],['#c9b572',25],['#458c94',21],['#55b3b7',15],['#a2d2bd',2]])curve(river,colour,width);
 p.setLineDash([6,12]);p.lineDashOffset=-time*.016;curve(river,'#eaffec',1);p.setLineDash([]);p.lineDashOffset=0;
 const tree=(x,y,s)=>{
  oval(x+2,y,5*s,2*s,'#143d3757');rect(x-s,y-9*s,s*2,s*9,'#735033');
  for(let i=0;i<3;i++){const r=(7-i*1.2)*s,t=y-(16+i*4)*s;
   path([[x-r,t+11*s],[x,t],[x+r,t+11*s],[x,t+13*s]],winter?'#d0e6df':i===0?'#174e41':'#286450');
   path([[x,t],[x+r,t+11*s],[x,t+13*s]],winter?'#639792':i===0?'#24624e':'#418360')
  }
 };
 for(let i=0;i<86;i++){let x=noise()*400,y=75+noise()*26;if(x<161||x>221)tree(x,y,.25+noise()*.55)}
 for(let i=0;i<55;i++){const x=noise()*400,y=98+noise()*225;if(x<42||x>375||y>293&&x>100)tree(x,y,.45+noise()*.7)}
 const center=o=>{const [x,y]=to(o);return [x,y+3]};
 for(const b of a)for(const h of a)if(h.i<b.i&&h.active&&b.active&&Math.hypot(h.x-b.x,h.y-b.y)<228){
   const link=c.teams[h.i].partners[b.i],u=center(h),v=center(b),m=[(u[0]+v[0])/2+5,(u[1]+v[1])/2-5];
   for(const [k,t] of [['#936a435c',8],['#dcc48d',5]])path([u,m,v],null,k,t);
   if(link){p.setLineDash([2,8]);p.lineDashOffset=-time*.009;path([u,m,v],null,'#f9efd3',1.5);p.setLineDash([])}
 }
 for(const [x,y,ang] of [[185,122,-.12],[76,173,-.28],[80,246,.07]]){
  p.save();p.translate(x,y);p.rotate(ang);
  rect(-15,-5,30,11,'#805734');for(let j=-14;j<=12;j+=4)rect(j,-5,3.4,9,'#e6b679');rect(-16,-6,32,1.6,'#764325');p.restore()
 }
 function cottage(x,y,s,i){
  p.save();p.translate(x,y);p.scale(s,s);oval(2,1,21,7,'#183c3b58');
  rect(-12,-17,23,17,'#edd299');rect(6,-17,7,17,'#b38461');rect(-8,-10,6,10,'#604234');rect(0,-10,4,6,'#416568');rect(1,-9,2,4,'#ffe192');
  rect(6,-28,4,11,'#83553a');rect(5,-29,6,2,'#d09262');
  path([[-16,-15],[-4,-30],[10,-30],[17,-15]],winter?'#ebede1':['#b85735','#9f4f3a','#c37940','#8b513e'][i%4]);
  path([[-16,-15],[-4,-30],[6,-15]],'#e8bb76');path([[-17,-15],[-4,-31],[6,-15]],null,'#8e452f',2);rect(-6,-22,4,4,'#765244');
  for(let m=0;m<3;m++){const f=(time/1700+m/3+i*.4)%1;oval(8+8*f,-30-18*f,1.6+2.8*f,1.5+f,'rgba(250,246,218,'+(1-f)*.52+')')}
  p.restore()
 }
 function mill(x,y,z){
  const d=z.site.model,l=16+d.axle,h=22+2*d.form;
  p.save();p.translate(x,y);oval(2,1,15,4,'#1b3e394d');
  path([[-10,0],[-6,-h],[6,-h],[11,0]],'#f8dfa2','',0);path([[0,0],[0,-h],[6,-h],[11,0]],'#c48c57');
  path([[-9,-h+2],[0,-h-9],[10,-h+2]],d.seal>2?'#356e76':'#a44829');rect(-4,-7,5,7,'#6d442e');
  p.translate(0,-h+4);p.rotate(z.site.hp?time*.0008+z.site.age:0);
  for(let m=0;m<d.axle;m++){
   p.rotate(2*Math.PI/d.axle);path([[1,-.6],[l-1,-.6],[l-1,3],[5,2]],'#fff3cc','#885338',.55);rect(0,-1,l,1,'#68442e')
  }
  oval(0,0,3.2,3.2,'#965333');oval(0,0,1.5,1.5,'#ffd979');p.restore()
 }
 for(const h of a){
  const [x,y]=to(h),z=c.teams[h.i];
  if(!h.active){tree(x-13,y,.75);tree(x+5,y,.9);continue}
  oval(x,y+1,43,14,'#f1d58d65');
  if(h.i===highlight){p.strokeStyle='#ffefac';p.lineWidth=1.7;p.beginPath();p.ellipse(x,y+1,45,16,0,0,7);p.stroke()}
  p.save();p.translate(x+23,y+8);p.rotate(.35);
  rect(-9,-10,25,16,'#986d3f');
  for(let j=0;j<5;j++)rect(-9,-9+j*3.1,25,1.9,winter?'#e2dcb7':j%2?'#efc468':'#dbad4d');
  p.restore();
  const pop=w.people.filter(b=>b.home===h.i).length;
  if(pop>=3)cottage(x+17,y-7,.62,h.i+1);
  if(pop>=6)cottage(x+26,y+2,.52,h.i+2);
  cottage(x,y,1,h.i);if(z.site)mill(...to(D.position(h)),z)
 }
 for(const t of w.loose){
  const [x,y]=to(t);oval(x,y,5,4,'#fff3c6');oval(x,y,3.2,3.2,t.item.k===0?'#d55b3e':t.item.k===1?'#469abc':'#9f7441')
 }
 for(const b of w.people){
  let [x,y]=to(b);if(x<0||x>400)continue;
  const m=c.minds[b.id],j=b.work;
  const u=b.id.charCodeAt(0)+Number(b.id.slice(1)||0);x+=Math.sin(u*3)*4;y+=Math.cos(u)*2;
  const stride=j?Math.sin(time*.014+u)*1.4:0;
  oval(x,y+1,4,1.65,'#10272165');
  path([[x-1,y-4],[x-1+stride,y]],null,'#352f28',1.3);path([[x+1,y-4],[x+1-stride,y]],null,'#352f28',1.3);
  oval(x,y-5,2.8,3.5,colors[(m.job<0?b.home:m.job)%8]);oval(x,y-9,2.7,2.7,'#f2bc82');oval(x,y-11,2.9,1.6,'#463031');
  if(c.teams[b.home].head===b.id)oval(x,y-11,4.4,1.5,'#ffc040');
  if(j?.load?.length)rect(x-4.4,y-7,3,4,'#95522e')
 }
 for(const h of a)if(h.active){
  const [x,y]=to(h),tag=h.name+' · '+w.people.filter(b=>b.home===h.i).length;
  p.font='650 11px system-ui';p.textAlign='center';const l=p.measureText(tag).width+12;
  const yy=y+25;rect(x-l/2+6,yy-7,l-12,16,'#173632');oval(x-l/2+6,yy+1,7,8,'#173632');oval(x+l/2-6,yy+1,7,8,'#173632');
  p.fillStyle='#fff4cd';p.fillText(tag,x,yy+5)
 }
}

const why={rejected:'Оставил прежние правила',released:'Установил новые правила',manual:'Откат по запросу',rollback:'Автоматически вернул прежние правила'};
const line=(a,b)=>'<div class="line"><b>'+esc(a)+'</b><p>'+esc(b)+'</p></div>';
const tile=(title,value)=>'<div class="cell"><small>'+esc(title)+'</small><b>'+esc(value)+'</b></div>';
const tag=(name,title,text='')=>'<section><div class="over">'+esc(name)+'</div><h2>'+esc(title)+'</h2>'+text+'</section>';
const btn=(k,v,text,on)=>'<button data-'+k+'="'+esc(v)+'" aria-pressed="'+!!on+'">'+esc(text)+'</button>';
const src=rows=>rows.length?D.codeFor(rows):'Базовый режим · нет дополнительных условий';
function cards(c,w,h,people){
 const witness=people.find(a=>a.id===c.teams[h.i].head)||people[0],signals=D.conditions(w,h,people.length,witness);
 return c.rules.map((row,k)=>{
  const [j,dir,d,op,bump,field]=row,threshold=20*(d+1),reading=signals[j],pass=dir?reading>=threshold/100:reading<threshold/100;
  const [n,total,gain]=c.meters[k],shown=[n,total,n?num(gain/n):'—'][field];
  return '<div class="gauge"><div class="spread"><div><strong>'+D.outputs[op]+' ×'+(bump+1)+'</strong><small>'+D.senses[j]+(dir?' ≥ ':' &lt; ')+threshold+'%</small></div><div class="metric"><b>'+shown+'</b>'+D.instruments[field]+'</div></div>'+
   '<div class="bar"><i class="'+(pass?'':'off')+'" style="width:'+Math.round(reading*100)+'%"></i><u style="left:'+threshold+'%"></u></div>'+
   '<div class="limit">'+esc(h.name)+' · '+Math.round(reading*100)+'% · '+(pass?'условие выполнено':'ожидание')+'</div></div>'
 }).join('')
}
function changes(c){
 const labels=Array.from(new Set(c.rules.map(r=>D.outputs[r[3]])));
 return labels.length?'<div class="changes">'+labels.map(t=>'<span>'+t+'</span>').join('')+'</div>':''
}
function reason(actual){
 const {control:a,live:b}=actual;
 return [['miss','Пропущено пайков',1],['dead','Погибло от голода',1],['people','Жители',-1],['meals','Порции',-1],['trades','Сделки',-1],['output','Добыто',-1],['stress','Дефицит',1],['disputes','Споры',1]]
  .filter(([k,label,s])=>s*(b[k]-a[k])>0).slice(0,3).map(([k,l])=>l+' '+a[k]+' → '+b[k]).join(' · ')
}
function paired(a,b,left='Было',right='Стало'){
 const row=(title,x,y)=>'<div class="pair"><span>'+esc(title)+'</span><b>'+esc(x)+'</b><b>'+esc(y)+'</b></div>';
 return row('Показатель',left,right)+[['Жители','people'],['Пропуски пайков','miss'],['Нехватка запаса','stress'],['Порции','meals'],['Сделки','trades'],['Уроки','teach'],['Добыто','output']].map(([l,k])=>row(l,a[k],b[k])).join('')
}
function source(r){return '<pre>'+esc(src(r))+'</pre>'}
function panel(w,tab,i,id){
 const c=D.get(w),z=c.teams[i],h=w.homes[i],s=z.site,q=c.counters;
 const people=w.people.filter(a=>a.home===i);
 if(tab===0){
  const t=s?.model;
  const chips='<div class="chips">'+w.homes.filter(a=>a.active).map(a=>btn('home',a.i,a.name,i===a.i)).join('')+'</div>';
  let out=chips;
  if(s){
   const parts=s.parts.map((part,j)=>D.materials[t.t[j]]+' №'+part.n).join(' + ');
   out+=tag('Построил '+s.by+' · день '+(s.start+1),D.name(t),'<p>'+esc(parts)+'</p><div class="cells">'+tile('Порций',s.meals)+tile('Добыто',s.out)+tile('Запас хода',s.hp+' / '+t.hp)+tile('Мощность',num(t.power))+'</div><p>Жёсткость '+t.rigid+' · Масса '+t.mass+' · Гибкость '+t.flex+'. От них зависят размеры колеса, износ и объём работы.</p>');
  }else out+=tag('Первая постройка','Поиск материалов','<p>Оставьте предметы рядом с домом. Житель выберет две детали для постройки, когда хватит сил и запасов.</p>');
  const links=z.partners.map((n,k)=>n?esc(w.homes[k].name)+' ×'+n:'').filter(Boolean).join(' · ');
  out+=tag('Бригада · '+h.name,'Ведущий '+(z.head||'пока не выбран'),'<p>Жителей '+people.length+' · Обменов '+z.partners.reduce((a,b)=>a+b,0)+' · Построек '+z.builds+'</p>'+
   (z.locked>w.day?'<p>После спора торговля приостановлена до дня '+(z.locked+1)+'.</p>':'')+
   '<p>'+links+'</p><div class="cells">'+tile('Еда',h.bin[0].length)+tile('Вода',h.bin[1].length)+tile('Материалы',h.bin[2].length)+tile('Доверие бригады',z.trust)+tile('Сохранено впрок',z.stored-z.given)+tile('Помощь к ужину',z.given+z.pumped)+'</div>');
  return out+tag('Весь мир','Что сделали жители','<div class="cells">'+tile('Проекты построек',c.drawings.length)+tile('Перестройки',q.rebuilt)+tile('Передача опыта',q.classes)+tile('Споры',q.disputes)+'</div>')
 }
 if(tab===1){
  const a=people.find(p=>p.id===id)||people[0];if(!a)return '<p>Нет жителей.</p>';
  const m=c.minds[a.id],rank=m.xp.indexOf(Math.max(...m.xp)),summary=m.xp[rank]>1?D.professions[rank]:'учится';
  return '<div class="chips">'+people.map(b=>btn('person',b.id,b.id,b===a)).join('')+'</div>'+
   tag('Бригада · '+h.name,a.id+' · '+summary,'<p>'+esc(a.job)+'</p><p>'+esc(a.why)+'</p>'+
   '<div class="cells">'+tile('Обновлений сети',m.net.steps)+tile('Наставник',m.mentor||'—')+tile('Энергия',Math.round(a.energy))+tile('Итог работы',m.lastGain)+'</div>')+
   tag('Личная сеть · 88 параметров','Опыт по занятиям',m.xp.map((v,k)=>'<div class="line"><div class="spread"><b>'+D.professions[k]+'</b><span>'+v+'</span></div><div class="bar"><i style="display:block;width:'+Math.round(v*100/Math.max(1,...m.xp))+'%"></i></div></div>').join('')+
   '<p>После работы сеть учитывает результат. Наставник может передать часть своего опыта. Житель выбирает из доступных дел.</p>')+
   tag('Дневник','Последние решения',a.memory.map(d=>line(d.verb,d.result||d.why)).join('')||'<p>Действие ещё не завершено.</p>')
 }
 if(tab===2){
  const f=w.ego.forge,v=c.history[0],r=c.history.find(x=>x.actual);
  const current=cards(c,w,h,people);
  let out=tag('EGO · проект №'+c.edition,'Действующие правила',current?'<p>Полосы показывают условия в выбранном доме для ведущего бригады. Справа — результаты по всему миру с момента установки.</p>'+current:'<p>Жители пока работают без дополнительных условий.</p>');
  out+=tag('Генератор','Отбор на копиях мира','<div class="cells">'+tile('Проектов',q.trials)+tile('Установлено',q.releases)+tile('Отклонено',q.refused)+tile('Откатов',q.rolled)+'</div><p>Шагов обучения генератора · '+c.net.steps+'. Правила влияют на предпочтения работников, устройство построек и объём производства.</p>');
  if(v?.a)out+=tag('Проверка · '+v.days+' д.',why[v.why],paired(v.a,v.b,'Раньше','Проект')+'<p>Итоговая оценка '+v.score+'. Сравнение учитывает снабжение, число жителей, труд и обмены.</p>');
  if(r)out+=tag('Проект №'+r.edition+' · проверка за 14 д.',r.actual.bad?'Потребовался откат':'Проверка пройдена',paired(r.actual.control,r.actual.live,'Прогноз','Мир')+'<p>Прогноз прежних правил сравнивается с живым миром. На него могут повлиять и другие события.</p>');
  const lastChange=c.history.find(e=>e.why!=='rejected');
  out+=tag('Исполняемый код','Условия и действия',source(c.rules)+(lastChange?'<details><summary>Код до изменения</summary>'+source(lastChange.old)+'</details>':'')+
   '<p>Числа обозначают сигнал, действие, силу и показатель на панели. Код строится из проверенных команд.</p>');
  out+=tag('Снабжение','Память старых проектов','<p>Повторно проверено '+q.archives+' · Возвращено '+q.picked+'. Принятые схемы сравниваются на 10 и 30 дней, в изоляции на 10 и 45.</p>'+
   c.supply.slice(0,4).map(x=>line('День '+(x.day+1),x.chosen>=0?'Вернулся проект дня '+(x.chosen+1):'Проверено '+x.book.length+' · прежние варианты не выбраны')).join('')+
   '<p>Сейчас · '+esc(Fname(f))+'</p>');
  return out+'<button class="wide" data-cmd="auto">'+(c.auto?'Приостановить разработку правил':'Возобновить разработку правил')+'</button>'+
   (c.prior?'<button class="wide" data-cmd="undo">Вернуть прежние правила</button><p>Жители и постройки сохранятся. Автоподбор правил встанет на паузу.</p>':'')
 }
 return tag('Хроника','Как менялись правила',c.history.map(e=>line('День '+(e.day+1)+' · '+why[e.why],e.why==='rejected'?'Оценка проекта '+e.score:'Проект №'+e.edition+' · условий '+e.rows.length)).join('')||'<p>Пока нет проектов.</p>')+
  tag('Дела жителей','Последние события',c.events.map(e=>line('День '+(e.at+1)+' · '+w.homes[e.i].name,e.msg)).join(''))
}
const Fname=f=>f.code?R.forge.S.label(f.code):'нет проекта';
function mount(doc,initial,bridge=null){
 const $=id=>doc.getElementById(id),text=(k,x)=>$(k).textContent=x;
 let w=initial,bank=0,town=0,id='',tab=0,running=false,busy=false,gift=-1,demo=false,dirty=true,now=0,painted=-1;
 let baseline=w.day;
 const canvas=$('scene'),p=canvas.getContext('2d'),attached=()=>canvas.isConnected;
 const real=()=>bridge&&!demo;
 const sync=()=>{if(real())bridge.save(w)};
 const reset=next=>{w=next;baseline=w.day;gift=-1;id='';bank=town=tab=0;$('paired').hidden=true;$('tray').hidden=true;play(false);update()};
 const play=on=>{running=!!on&&!w.ended;text('play',running?'Пауза':'Пуск');if(!running)sync()};
 const note=msg=>text('hint',msg);
 function refresh(){
  const box=$('panel'),saved=box.querySelector('.chips')?.scrollLeft||0,open=box.querySelector('details')?.open;
  box.innerHTML=panel(w,tab,town,id);
  const list=box.querySelector('.chips');if(list)list.scrollLeft=saved;
  if(open&&box.querySelector('details'))box.querySelector('details').open=true;
  for(const e of doc.querySelectorAll('[data-tab]'))e.setAttribute('aria-pressed',String(+e.dataset.tab===tab))
 }
 function update(){
  const c=D.get(w),v=c.counters;
  if(!w.homes[town]?.active){town=w.homes.find(h=>h.active)?.i||0;bank=town>>2}
  text('place',w.homes[town].name+' · мастерская');
  text('day','День '+(w.day+1));text('season',['Весна','Лето','Осень','Зима'][Math.floor(w.day/20)%4]);
  text('context',demo?'ОПЫТ НА КОПИИ':real()?'МОЙ МИР':'АВТОНОМНЫЙ МИР');
  text('plate','Проект №'+c.edition+'　·　'+c.rules.length+' усл.');
  text('bank',bank?'← Долина':'Нагорье →');
  $('bank').hidden=!w.homes.slice(4).some(h=>h.active);
  const card=(name,value)=>'<div><b>'+value+'</b><small>'+name+'</small></div>';
  $('quick').innerHTML=card('Жители',w.people.length)+card('Постройки',c.teams.filter(z=>z.site).length)+card('Порции',v.cooked)+card('Сделки',v.deals);
  const e=c.history.find(t=>t.day>baseline&&t.why!=='rejected'),bad=e?.why==='rollback';
  const headline=e?why[e.why]:'Наблюдайте за жителями';
  const lead=e?'День '+(e.day+1)+' · EGO':w.ended?'Мир завершён':c.auto?'Проверка через '+Math.max(0,c.next-w.day)+' д.':'Правила на паузе';
  const hint=e?(bad?'Повторная проверка выявила ухудшение. ':'')+'Условий было '+e.old.length+', стало '+e.rows.length+'. Откройте «Правила» для сравнения.':
   w.ended?'Откройте хронику, чтобы посмотреть итог.':c.pending?'Проект на проверке до дня '+(c.pending.due+1)+'.':'Нажмите «+10 дней». EGO проверит идеи. Нажмите на селение, чтобы увидеть его жителей и постройки.';
  const report=bad?c.history.find(t=>t.why==='released'&&t.actual?.bad&&t.edition===e.edition-1):null;
  $('news').className=bad?'bad':'';
  $('news').innerHTML='<div class="over">'+esc(lead)+'</div><strong>'+esc(headline)+'</strong><p>'+esc(hint)+'</p>'+changes(c)+(report?'<p class="explain">Прогноз → факт. '+esc(reason(report.actual))+'</p>':'');
  $('gift').disabled=$('ten').disabled=$('play').disabled=w.ended||busy;
  $('compare').disabled=busy||!c.rules.length||w.ended;
  $('json').hidden=!!bridge;$('compile').hidden=!!bridge&&(demo||!bridge.canBuild);
  $('outinfo').hidden=!!bridge&&$('compile').hidden;
  refresh();dirty=true
 }
 function tick(n){
  const day=w.day;
  for(let j=0;j<n&&!w.ended;j++)R.step(w);
  if(real())bridge.tick(w);
  if(day!==w.day||w.ended){sync();update()}else dirty=true;
  if(w.ended)play(false)
 }
 function wait(on){
  busy=on;
  for(const k of ['ten','play','gift','compile','json','demo','reset','compare'])$(k).disabled=on;
  if(!on)update()
 }
 function batch(count,after){
  wait(true);
  const next=()=>{if(!attached())return;
   if(!count||w.ended){wait(false);after();return}
   tick(120);count--;requestAnimationFrame(next)
  };requestAnimationFrame(next)
 }
 $('play').onclick=()=>{play(!running);if(running)$('paired').hidden=true};
 $('ten').onclick=()=>{play(false);$('paired').hidden=true;note('Жители проживают десять дней…');batch(10,()=>{sync();note(w.ended?'История завершена':'Расчёт завершён. Можно продолжить.')})};
 $('bank').onclick=()=>{bank=1-bank;town=w.homes.slice(bank*4,bank*4+4).find(h=>h.active)?.i||0;id='';update()};
 $('tray').innerHTML=itemNames.map((x,k)=>btn('item',k,x,false)).join('');
 $('gift').onclick=()=>{gift=-1;$('tray').hidden=!$('tray').hidden;note($('tray').hidden?'Выберите поселение.':'Что оставить жителям?')};
 function route(e){
  const b=e.target.closest('button');if(!b||busy)return;
  const t=b.dataset;
  if(t.tab!==undefined){tab=+t.tab;refresh();if(doc.querySelector('nav').getBoundingClientRect().top<5)doc.querySelector('nav').scrollIntoView({block:'start'})}
  if(t.item!==undefined){gift=+t.item;$('tray').hidden=true;note(itemNames[gift]+' · коснитесь карты, чтобы оставить предмет.')}
  if(t.home!==undefined){town=+t.home;bank=town>>2;id='';update()}
  if(t.person!==undefined){id=t.person;refresh()}
  if(t.cmd){play(false);const c=D.get(w);
   if(t.cmd==='auto')c.auto=!c.auto;
   if(t.cmd==='undo')D.revert(w);
   sync();update()
  }
 }
 $('panel').onclick=$('tray').onclick=doc.querySelector('nav').onclick=route;
 $('scene').onclick=e=>{
  if(busy)return;const b=canvas.getBoundingClientRect();
  const x=((e.clientX-b.left)*400/b.width-13)/1.036+360*bank,y=((e.clientY-b.top)*300/b.height-45)/.86;
  if(gift!==-1){
   const ok=R.gift(w,gift<2?gift:2,x,y,gift>=7&&gift<=9?gift-4:0,special[gift]);
   note(ok?itemNames[gift]+' №'+w.issued+' на карте. Жители сами решат, забирать ли предмет.':'Сейчас здесь нельзя оставить предмет.');
   gift=-1;sync();$('paired').hidden=true
  }else{
   const dist=d=>Math.hypot(d.x-x,d.y-y);
   const person=w.people.slice().sort((l,r)=>dist(l)-dist(r))[0];
   if(person&&dist(person)<10){town=person.home;id=person.id;tab=1;bank=town>>2;note(id+' · '+person.job)}
   else{
    const h=w.homes.slice(4*bank,4*bank+4).filter(v=>v.active).sort((l,r)=>dist(l)-dist(r))[0];
    if(h){town=h.i;tab=0;id='';note(h.name+' · состав бригады и запасы ниже.')}
   }
  }
  update()
 };
 $('compare').onclick=()=>{
  play(false);wait(true);text('paired','Сравниваю две копии…');$('paired').hidden=false;
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
   if(!attached())return;
   const raw=JSON.stringify(w),a=D.run(raw,[],10),b=D.run(raw,D.get(w).rules,10);
   $('paired').innerHTML=tag('Одинаковый старт · 10 дней','Проверка действующих правил',paired(a,b,'Без','С ними')+'<p>Исходный мир остался на месте. Разработка новых правил в обеих копиях остановлена.</p>');
   wait(false)
  }))
 };
 function save(html){
  play(false);R.validateImport(w);
  if(bridge){if(!demo)bridge.exportApp();return}
  const file=html?build(w,$('runtime').textContent):JSON.stringify({format:'genesis-world-1',world:{tick:w.tick,united:w}});
  const url=URL.createObjectURL(new Blob([file],{type:html?'text/html;charset=utf-8':'application/json'}));
  const a=document.createElement('a');a.download='Genesis-700-'+(w.day+1)+'-'+D.get(w).edition+(html?'.html':'.json');a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),15000)
 }
 $('compile').onclick=()=>save(true);$('json').onclick=()=>save(false);
 $('demo').hidden=$('exit').hidden=!bridge;$('reset').hidden=!!bridge;
 $('reset').onclick=()=>{if(confirm('Вернуться к снимку из файла? Изменения после открытия пропадут.')){reset(JSON.parse($('snapshot').textContent));note('Загружен исходный снимок.')}};
 $('exit').onclick=()=>bridge.exit();
 $('demo').onclick=()=>{
  play(false);
  if(demo){demo=false;reset(initial);text('demo','Опыт на копии · испытать проект EGO');note('Вы в своём мире.');return}
  demo=true;reset(R.start600(18));text('demo','Вернуться в мой мир');note('Готовлю копию от первого жителя…');
  batch(43,()=>{baseline=w.day;update();note('Нажмите «+10 дней» дважды и проверьте решение EGO.')})
 };
 function loop(t){
  if(!attached())return;
  if(running&&!document.hidden&&t-now>=65){now=t;tick(5)}
  if(dirty||running||painted<0||t-painted>120){landscape(p,w,bank,town,t);painted=t;dirty=false}
  requestAnimationFrame(loop)
 }
 update();play(false);note(real()?'Это ваш мир. Изменения сохраняются.':'Можно дать предмет или прожить десять дней.');
 landscape(p,w,bank,town,0);requestAnimationFrame(loop);
 (doc.host||doc.body).dataset.ready='yes';
 return {world:()=>w,pause:()=>play(false),isDemo:()=>demo}
}

function build(w,runtime=root.GenesisPortable.marker){
 R.validateImport(w);
 const c=D.get(w);if(!c)throw Error('Нет мастерской');
 if(/<\/script/i.test(runtime))throw Error('Unexpected script end');
 const raw=JSON.stringify(w).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
 const code=c.rules.length?'globalThis.GenesisCityScript={rows:'+JSON.stringify(c.rules)+',run:'+D.codeFor(c.rules)+'};':'';
 return '<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
  '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'">'+
  '<title>Genesis 700.0 · Живая мастерская</title><style>'+css+'</style></head><body>'+layout+
  '<script id="runtime">'+runtime+'<\/script><script type="application/json" id="snapshot">'+raw+'<\/script><script id="module">'+code+
  '<\/script><script>GenesisVillage.mount(document,JSON.parse(document.getElementById("snapshot").textContent))<\/script></body></html>'
}
let host=null,live=null;
function close(){
 if(!host)return false;
 if(live)live.pause();
 host.remove();document.body.classList.remove('villageActive');host=live=null;
 spanLocks.delete('workshop600');persistWorld();window.UnitedView?.frame();return true
}
function open(){
 if(host||!s.united||!D.get(s.united)||protectedStorage||spanJob)return;
 spanLocks.add('workshop600');host=document.createElement('div');host.id='village600';
 const doc=host.attachShadow({mode:'open'});doc.innerHTML='<style>'+css+'</style>'+layout;
 document.body.appendChild(host);document.body.classList.add('villageActive');
 const original=s.united;
 try{
  live=mount(doc,original,{
   exit:close,canBuild:!!root.GenesisAI?.exportWorkshop,
   tick:u=>{if(u===s.united)s.tick=u.tick},
   save:u=>{if(u===s.united){s.tick=u.tick;if(!persistWorld())doc.getElementById('hint').textContent='Не удалось записать мир. Проверьте свободное место.'}},
   exportApp:()=>root.GenesisAI.exportWorkshop()
  })
 }catch(err){close();throw err}
}
function exportActive(){return live&&!live.isDemo()?build(live.world()):null}
const api={build,mount,open,close,exportActive,landscape};
root.GenesisVillage=api;if(typeof module!=='undefined')module.exports=api
})(globalThis);
