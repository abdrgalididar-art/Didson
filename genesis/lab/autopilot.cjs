// Release a new standalone, local app every time a world changes its program.
// No credentials, network, external model, source edits or installation steps.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createHash}=require('node:crypto');
const R=require('../ui/united.js'),F=R.forge,S=F.S,P=require('../ui/ego-portable.js'),{bundle}=require('./portable.cjs');
const hash=text=>createHash('sha256').update(text).digest('hex');
const envelope=w=>JSON.stringify({format:'genesis-world-1',world:{tick:w.tick,united:w}});
const save=(where,name,text)=>{
 fs.writeFileSync(path.join(where,name),text,{flag:'wx'});
 assert.equal(fs.readFileSync(path.join(where,name),'utf8'),text);
 return {file:name,bytes:Buffer.byteLength(text),sha256:hash(text)}
};
function begin(file,seed){
 if(!file)return R.start(seed,{noKit:true});
 if(fs.statSync(file).size>2097152)throw Error('The world file exceeds 2 MiB');
 const input=JSON.parse(fs.readFileSync(file,'utf8'));
 assert.equal(input.format,'genesis-world-1');
 const q=R.upgrade(input.world.united);assert.equal(input.world.tick,q.tick);
 return q
}
function publish(w,dir){
 const f=w.ego.forge,r=f.installed[0];
 assert(r.ok&&F.better(r.a,r.b));assert.deepEqual(f.code,r.code);
 const raw=envelope(w),module=P.compile(f.code,S),html=bundle(w);
 assert.equal(envelope(w),raw);
 assert.equal(Array.from(html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi))[2][2],module);
 const variant='EGO-'+String(f.revision).padStart(3,'0');
 const contents=['.html','.json','.js'].map((ext,i)=>save(dir,variant+ext,[html,raw,module+'\n'][i]));
 return {revision:f.revision,day:w.day+1,people:w.people.length,name:S.label(f.code),lines:f.code.length,steps:f.stats.steps,
   previous:r.old,code:r.code,trialDays:r.days,old:r.a,new:r.b,generated:!r.kit,contents}
}
function page(report){
 // Show the differences between scripts even when several share one label.
 // Use labels from the numeric program only. No save strings become markup.
 const esc=text=>String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 const line=r=>r?esc(S.line(r))+'<small>На панели · '+esc(S.widget[r[5]])+'</small>':'Нет команды';
 function difference(v){
  const old=v.previous||[],now=v.code,rows=[];
  for(let i=0;i<Math.max(old.length,now.length);i++){
   const a=old[i],b=now[i];
   if(JSON.stringify(a)===JSON.stringify(b))continue;
   rows.push('<li><b>Команда '+(i+1)+'</b>'+(a?'<p class="old">'+line(a)+'</p>':'')+'<p class="new">'+line(b)+'</p></li>')
  }
  return '<details><summary>'+(old.length?'Изменения в программе':'Первая программа')+' · '+rows.length+'</summary><ol>'+rows.join('')+'</ol></details>'
 }
 const nav=report.releases.map(v=>'<a href="#r'+v.revision+'"><b>№'+v.revision+'</b><small>День '+v.day+'</small></a>').join('');
 const all=report.releases.map(v=>{
  const a=v.old,b=v.new;
  const row=(name,k)=>'<tr><td>'+name+'</td><td>'+a[k]+'</td><td>'+b[k]+'</td></tr>';
  const file='EGO-'+String(v.revision).padStart(3,'0');
  return '<article id="r'+v.revision+'"><div class="over">День '+v.day+'　/　Проект '+v.revision+'</div><h2>'+esc(v.name)+'</h2>'+
   '<p class="info">Жителей · '+v.people+'　 Команд · '+v.lines+'　 Обновлений весов · '+v.steps+'</p>'+
   '<a class="go" href="'+file+'.html">Открыть приложение №'+v.revision+' →</a>'+
   '<table><thead><tr><th>Проверка за '+v.trialDays+' д.</th><th>Было</th><th>Стало</th></tr></thead><tbody>'+
   row('Дефицит запаса','stress')+row('Перемещено единиц','moved')+row('Пропущено пайков','miss')+
   row('Выгодные походы','won')+row('Разные находки','discover')+row('Жителей к концу','people')+'</tbody></table>'+
   difference(v)+'<footer><a download href="'+file+'.json">Мир JSON</a><a download href="'+file+'.js">Код JS</a><a href="#top">К списку ↑</a></footer></article>'
 }).join('');
 return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Genesis 500.0 · Приложения EGO</title><style>
*{box-sizing:border-box}body{margin:auto;max-width:740px;padding:26px clamp(12px,4vw,28px) 50px;background:#0b171f;color:#f0f5f4;font:16px/1.5 system-ui,sans-serif;font-variant-numeric:tabular-nums}
:root{color-scheme:dark}h1,h2{letter-spacing:-.04em;line-height:1.16;margin:9px 0 12px}h1{font-size:clamp(30px,6vw,44px)}h2{font-size:clamp(23px,4.6vw,31px)}
.over{font-size:12px;font-weight:750;text-transform:uppercase;letter-spacing:1.6px;color:#ffd393}p{color:#c8d8da;margin:7px 0 14px}
nav,footer{display:flex;flex-wrap:wrap;gap:6px;align-items:center}nav{margin:19px 0}nav a{flex:1;min-width:84px;text-align:center}small{display:block;color:#b7ced2}
a,summary{display:inline-block;padding:11px 13px;color:#adf1db;background:#213f47;border-radius:12px;text-decoration:none;cursor:pointer;font-weight:640}
.go{background:#a7e8cf;color:#12372e;text-align:center}a:focus-visible,a:hover,summary:hover{outline:2px solid #ffd393;outline-offset:2px}
article{background:#132932;border:1px solid #2b494f;border-radius:21px;padding:clamp(15px,3.7vw,27px);margin:18px 0;scroll-margin:12px}
article:target{border-color:#a7e8cf}.info{font-size:14px}table{width:100%;border-collapse:collapse;margin:18px 0;font-size:15px}
td,th{text-align:right;border-bottom:1px solid #2b4950;padding:7px 0 7px 6px}th{color:#ffd393}td:last-child{font-weight:bold}td:first-child,th:first-child{padding-left:0;text-align:left}
td:first-child{color:#c8d8da}summary{display:list-item;font-size:15px}ol{list-style:none;padding:0}li{margin:20px 0}li b{font-size:14px;color:#ffd393}
li p{border-left:3px solid #739294;padding:4px 0 4px 10px;margin:6px 0;font-size:15px}li p.new{color:#acedd7;border-color:#78d5b4}
.old:before{content:'Было · '}.new:before{content:'Стало · '}footer{margin-top:14px;font-size:14px}footer a{background:transparent;text-decoration:underline;text-underline-offset:3px;padding:9px 4px}footer a:last-child{margin-left:auto}
</style></head><body id="top"><div class="over">Genesis　/　500.0</div><h1>Как EGO менял поселение</h1>
<p>Прошло игровых дней · ${report.elapsed}. EGO проверил проектов · ${report.drafts}. Принято · ${report.releases.length}. Каждое приложение можно открыть без интернета и продолжить с момента, когда EGO принял проект.</p>
<nav>${nav}</nav><p>Каждая таблица сравнивает две копии на день отбора. В первой остаются прежние правила, во второй работает новый проект. Дефицит показывает, сколько единиц суммарно не хватило после ужина до запаса на завтра.</p>
<p>Названия устройств могут совпадать. Раскройте изменения под таблицей, чтобы сравнить команды и показатели экрана.</p>
${all}<a download href="world.json">Итоговый мир JSON</a> <a download href="releases.json">Журнал отбора</a></body></html>`
}
function run(args){
 const value=k=>args.includes(k)?args[args.indexOf(k)+1]:null;
 const seed=Number(value('--seed')??52121),days=Number(value('--days')??250),file=value('--world');
 assert(Number.isInteger(seed)&&seed>=0&&seed<=4294967295&&Number.isInteger(days)&&days>0&&days<=10000);
 const w=begin(file,seed),f=w.ego.forge;
 assert(f?.auto&&w.tech&&!w.ended,'Choose a living world with automatic design enabled.');
 const dir=path.resolve(value('--out')||'ego-'+Date.now());
 fs.mkdirSync(dir);
 const report={seed:file?null:seed,day:w.day+1,startTick:w.tick,generatedFrom:hash(envelope(w)),releases:[],outcomes:[]};
 const first=f.stats.drafts;
 for(let i=0;i<120*days&&!w.ended;i++){
  const epoch=f.epoch,revision=f.revision;R.step(w);
  if(f.epoch!==epoch){
   R.validateImport(w);
   const event=f.history[0];
   report.outcomes.push({day:w.day+1,candidates:event.n,accepted:event.ok,score:event.score,steps:event.steps});
   if(f.revision!==revision){
    const result=publish(w,dir);report.releases.push(result);
    console.log(result.day,result.name,result.contents[0].file)
   }
  }
 }
 R.validateImport(w);
 Object.assign(report,{elapsed:(w.tick-report.startTick)/120,drafts:f.stats.drafts-first,people:w.people.length,end:save(dir,'world.json',envelope(w))});
 save(dir,'releases.json',JSON.stringify(report,null,2)+'\n');
 save(dir,'index.html',page(report));
 return report
}
if(require.main===module)run(process.argv.slice(2));
module.exports={run}
