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
 // All names here come from the numeric compiler. Never interpolate save text.
 const links=report.releases.map(v=>{
  const a=v.old,b=v.new;
  return '<article><small>ДЕНЬ '+v.day+'　 /　 ПРОЕКТ '+v.revision+'</small><h2>'+v.name+'</h2><p>Жителей · '+v.people+'　 Команд · '+v.lines+'　 Обновлений весов · '+v.steps+'</p>'+
   '<p>Испытание за '+v.trialDays+' д. Дефицит запаса '+a.stress+' → '+b.stress+'. Выгодные походы '+a.won+' → '+b.won+'. Разные находки '+a.discover+' → '+b.discover+'.</p>'+
   '<a href="'+v.contents[0].file+'">Запустить</a> <a download href="'+v.contents[1].file+'">Мир JSON</a> <a download href="'+v.contents[2].file+'">Модуль JS</a></article>'
 }).join('');
 return '<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Genesis 500.0 · Приложения EGO</title>'+
  '<style>body{margin:0 auto;max-width:680px;padding:20px;background:#0b171f;color:#f1f5f4;font:16px/1.55 system-ui}article{border-radius:18px;padding:18px;background:#142b33;border:1px solid #274652;margin:18px 0}h1,h2{letter-spacing:-.03em;line-height:1.2;margin:10px 0}p{color:#b7ced2}small{letter-spacing:1.7px;color:#97e1c9}a{display:inline-block;padding:10px 13px;color:#a7e8cf;background:#1f414a;border-radius:12px;text-decoration:none;margin:2px 0}a:first-of-type{background:#a7e8cf;color:#15322c}</style>'+
  '<small>GENESIS　 /　 500.0</small><h1>Приложения одного мира</h1><p>За '+report.elapsed+' д. EGO проверил проектов · '+report.drafts+'. Принято · '+report.releases.length+'. Каждая версия запускается отдельно. Внутри остались жители, запасы, веса сети и действующая программа на момент её принятия.</p>'+
  '<p>Для сравнения откройте два выпуска. Внизу страницы можно посмотреть код каждой программы и сохранить продолжение для Android. Показатели испытания относятся к пробным копиям в день отбора.</p>'+links+'</html>'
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
