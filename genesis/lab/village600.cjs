// Generate stand-alone editions at the instant a rule is adopted or retired.
// Each file is a playable continuation. Never executes source from an import.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const R=require('../ui/united.js'),D=R.city,P=require('../ui/ego-portable.js'),V=require('../ui/ego-village.js');
const runtime=P.lib.map(n=>fs.readFileSync(path.resolve(__dirname,'../ui',n+'.js'),'utf8')).join('\n;\n');
const hash=x=>createHash('sha256').update(x).digest('hex');
const pack=w=>JSON.stringify({format:'genesis-world-1',world:{tick:w.tick,united:w}});
function world(src,seed=18){
 if(!src)return R.start600(seed);
 assert(fs.statSync(src).size<=2097152);
 const data=JSON.parse(fs.readFileSync(src,'utf8'));
 assert.equal(data.format,'genesis-world-1');
 const w=R.upgrade(data.world.united);assert.equal(w.tick,data.world.tick);
 assert(D.get(w)?.on);return w
}
const render=w=>V.build(w,runtime);
function album(report){
 const tags={released:'Новые правила',rollback:'Возврат прежних правил',manual:'Отмена'};
 const body=report.editions.map(r=>{
  const t=r.effect;
  const compare=t?'<table><tr><th>Показатель</th><th>'+(r.action==='rollback'?'Прогноз':'Было')+'</th><th>'+(r.action==='rollback'?'Факт':'Проект')+'</th></tr>'+
    [['Жители','people'],['Порции','meals'],['Обмены','trades'],['Добыто','output'],['Пропуски пайков','miss']].map(([n,k])=>'<tr><td>'+n+'</td><td>'+t[0][k]+'</td><td>'+t[1][k]+'</td></tr>').join('')+'</table>':'';
  return '<article><small>ДЕНЬ '+r.day+'　/　ВЕРСИЯ '+r.id+'</small><h2>'+tags[r.action]+'</h2>'+
   '<p>Жителей '+r.population+' · Правил '+r.rules.length+' · Сделок '+r.deals+'</p>'+
   '<a class="go" href="'+r.files[0].file+'">Открыть мир →</a>'+compare+
   '<details><summary>Правила проекта</summary><ol>'+r.rules.map(x=>'<li>'+D.explain(x).replaceAll('<','&lt;')+'</li>').join('')+'</ol></details>'+
   '<a href="'+r.files[1].file+'" download>Мир JSON</a>　<a href="'+r.files[2].file+'" download>Модуль JS</a></article>'
 }).join('');
 return `<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Genesis 600.0 · Хроника мастерской</title><style>
body{background:#102628;color:#f6f2dc;max-width:620px;padding:24px 15px;margin:auto;font:16px/1.5 system-ui}article{padding:20px;border:1px solid #375451;border-radius:18px;background:#183638;margin:16px 0}h1,h2{letter-spacing:-.04em;line-height:1.13;margin:7px 0 14px}p{color:#bdd7d0}small{letter-spacing:2px;color:#ffd491}a,summary{color:#a2e7c7;display:inline-block;padding:9px 0;cursor:pointer}summary{display:list-item}a.go{border-radius:12px;color:#15352f;background:#99e4c3;padding:12px 16px;font-weight:700;text-decoration:none}table{width:100%;font-size:14px;text-align:right;border-collapse:collapse;margin:12px 0}td,th{border-bottom:1px solid #355;color:#e5efdf;padding:6px 0}th{color:#ffd391}td:first-child,th:first-child{text-align:left}</style>
<small>GENESIS　 /　 600.0</small><h1>Хроника мастерской</h1><p>Игровых дней · ${report.days}. Предложений · ${report.tried}. Установлено · ${report.accepted}. Откатов · ${report.undone}.</p>
<p>Установка сравнивает две десятидневные копии. При откате показаны прогноз прежних правил и фактический результат за четырнадцать дней. Откройте любой мир и продолжите с выбранного дня.</p>
${body}<a href="world.json" download>Итоговый мир</a>　<a href="report.json" download>Журнал</a></html>`
}
function series(w,out,days){
 R.validateImport(w);assert(Number.isInteger(days)&&days>0&&days<=5000);
 const c=D.get(w),s=c.counters,first={...s},begin=w.tick,report={source:hash(pack(w)),start:w.day+1,editions:[],supply:[]};
 const save=(file,data)=>{
  const target=path.join(out,file);fs.writeFileSync(target,data,{flag:'wx'});
  assert.equal(fs.readFileSync(target,'utf8'),data);return {file,bytes:Buffer.byteLength(data),sha256:hash(data)}
 };
 fs.mkdirSync(out);
 for(let i=0;i<120*days&&!w.ended;i++){
  const id=c.edition,old=s.picked;R.step(w);
  if(s.picked>old)report.supply.push(c.supply[0]);
  if(id===c.edition)continue;
  R.validateImport(w);
  const r=c.history[0],action=r.why,raw=pack(w),src=render(w);
  assert.equal(pack(w),raw);
  const module=[...src.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)][2][2];
  if(c.rules.length)assert(module.includes(D.codeFor(c.rules)));else assert(!module);
  const t=c.history.find(t=>t.actual&&t.edition===id)?.actual;
  const effect=action==='released'?[r.a,r.b]:t?[t.control,t.live]:null;
  const prefix='EGO-'+String(c.edition).padStart(3,'0');
  const files=[save(prefix+'.html',src),save(prefix+'.json',raw),save(prefix+'.js',module+'\n')];
  report.editions.push({day:w.day+1,id:c.edition,action,rules:c.rules,previous:r.old,population:w.people.length,deals:s.deals,effect,files});
  console.log(prefix,w.day+1,action,src.length)
 }
 Object.assign(report,{days:(w.tick-begin)/120,tried:s.trials-first.trials,accepted:s.releases-first.releases,undone:s.rolled-first.rolled,
  trained:s.lessons-first.lessons,finished:save('world.json',pack(w))});
 save('report.json',JSON.stringify(report,null,2)+'\n');save('index.html',album(report));return report
}
module.exports={world,series,render,pack};
if(require.main===module){
 const args=process.argv.slice(2),arg=k=>args.includes(k)?args[args.indexOf(k)+1]:undefined;
 const seed=Number(arg('--seed')??18),days=Number(arg('--days')??160);
 assert(Number.isInteger(seed)&&seed>=0&&seed<=4294967295);
 const w=world(arg('--world'),seed);
 const out=arg('--out');assert(out,'Use --out with a new output directory');
 if(args.includes('--snapshot')){
  for(let i=0;i<120*days&&!w.ended;i++)R.step(w);
  R.validateImport(w);fs.mkdirSync(out);
  fs.writeFileSync(path.join(out,'world.json'),pack(w),{flag:'wx'});
  fs.writeFileSync(path.join(out,'Genesis600.html'),render(w),{flag:'wx'})
 }else series(w,out,days)
}
