// Build an offline, repeatable comparison using the same scripts as the Android assets.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {originals,choice,restore,state}=require('./choice600.cjs');
const runtime=require('../ui/ego-portable.js').lib.map(n=>fs.readFileSync(path.resolve(__dirname,'../ui',n+'.js'),'utf8')).join('\n;\n');
const template=fs.readFileSync(path.join(__dirname,'branches600.html'),'utf8');
function mount(){
 const $=k=>document.getElementById(k),snap=JSON.parse($('scenario').textContent),V=globalThis.GenesisVillage;
 const rows=['learned','people','generator'],total=20;
 let data,running=false,days=0;
 const say=(id,msg)=>$(id).textContent=msg;
 function init(){
  data=rows.map((name,i)=>{
   const w=copy(snap.w),reset=restore(w,snap.base,name);
   say('changed'+i,i?reset.changes+' весов возвращено к началу':'Все веса сохранены');
   return {w,reset,first:null}
  });
  days=0;paint()
 }
 function showFirst(diff){
  if(!diff)return days===total?'За 20 дней различий не обнаружено.':'Различий пока нет.';
  const lead='День '+diff.day+' · ';
  if(diff.type==='job')return lead+diff.place+' · '+diff.id+'\nС опытом — '+diff.a+'\nПосле сброса — '+diff.b;
  if(!diff.a||!diff.b)return lead+'Изменился срок проверки.';
  const i=diff.a.findIndex((r,k)=>!same(r,diff.b[k]));
  if(i<0||!diff.b[i])return lead+'Число условий в проектах — '+diff.a.length+' и '+diff.b.length+'.';
  return lead+'Условие №'+(i+1)+'\nС опытом — '+D.explain(diff.a[i])+'\nПосле сброса — '+D.explain(diff.b[i])
 }
 function paint(){
  const day=state(data[0].w).day;
  $('meter').style.width=days*100/total+'%';
  say('date','День '+day+' из '+(snap.w.day+1+total));
  say('run',running?'Пауза':days===total?'Повторить':days?'Продолжить':'Сравнить 20 дней');
  $('reset').disabled=running||days===0;$('one').disabled=running||days===total;
  const initial=state(snap.w);
  data.forEach(({w,first},i)=>{
   const v=state(w);V.landscape($('scene'+i).getContext('2d'),w,0,1,day*400);
   for(const k of ['people','meals','deals','teach'])say(k+i,k==='people'?v.people:v[k]-initial[k]);
   say('policy'+i,'Проект №'+v.edition+' · условий '+v.rules.length+' · откатов '+(v.rollbacks-initial.rollbacks));
   say('desc'+i,i?showFirst(first):'За время опыта EGO проверил проектов — '+(v.tests-initial.tests)+'. Изменения в каждой копии применяются независимо.');
   $('desc'+i).className=first?'hit':'';
   $('save'+i).disabled=running;
  })
 }
 function advance(){
  if(days>=total)return;
  for(let k=0;k<120;k++){
   for(const t of data)R.step(t.w);
   for(const m of data.slice(1))if(!m.first)m.first=choice(data[0].w,m.w)
  }
  days++;
  for(const t of data)R.validateImport(t.w)
 }
 let serial=0;
 function frame(id){
  if(!running||serial!==id)return;
  try{advance();if(days===total)running=false;paint();if(running)requestAnimationFrame(()=>frame(id))}
  catch(e){running=false;say('warning','Расчёт остановлен. '+e.message);paint()}
 }
 $('run').onclick=()=>{
  if(days===total)init();
  running=!running;serial++;paint();const id=serial;
  if(running)requestAnimationFrame(()=>frame(id))
 };
 $('reset').onclick=()=>{if(!running)init()};
 $('one').onclick=()=>{if(!running){advance();paint()}};
 rows.forEach((name,i)=>$('save'+i).onclick=()=>{
  if(running)return;
  const w=data[i].w,html=V.build(w,$('runtime').textContent);
  const a=document.createElement('a');
  const url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));
  a.href=url;a.download='Genesis-'+name+'-'+(w.day+1)+'.html';a.click();setTimeout(()=>URL.revokeObjectURL(url),15000)
 });
 init()
}
function build(){
 const {w,base}=originals(18,43);
 for(const k of Object.keys(base.workers))if(!w.ego.forge.city.minds[k])delete base.workers[k];
 const snapshot=JSON.stringify({w,base}).replace(/</g,'\\u003c');
 const body=['const R=globalThis.GenesisUnited,D=R.city,copy=x=>JSON.parse(JSON.stringify(x)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);',
 'const assert={deepEqual:(a,b)=>{if(!same(a,b))throw Error("Разный старт")}};',restore,state,choice,'('+mount+')()'].join('\n');
 assert(!/<\/script/i.test(runtime+body));
 const snippets={runtime,body,snapshot};
 return template.replace(/@@(runtime|body|snapshot)@@/g,(_,key)=>snippets[key])
}
module.exports={build};
if(require.main===module)fs.writeFileSync(process.argv[2],build(),{flag:'wx'})
