// Exercise the same action buttons and world clock as the player without
// requiring a phone, wall-clock waits or a specific screen resolution.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const {load}=require('./replay800.cjs'),{seeds}=require('./field1200.cjs');
function explore(seed,mode,start=0,root=path.resolve(__dirname,'..'),child=false){
 const g=load(root,child),R=g.GenesisUnited,w=R.start700(seed);
 let shown=false,button=null,screen=null,saves=0;
 const locks=new Set();
 Object.assign(g,{spanLocks:locks,paused:true,clockSpeed:30,persistWorld(){saves++;R.validateImport(w);return true},
  UnitedView:{frame(){}},document:{activeElement:null,body:{append(v){screen=v;shown=true},classList:{add(){},remove(){}}},
  createElement(){return {setAttribute(){},querySelector(){return {focus(){}}},remove(){shown=false},addEventListener(k,f){button=f}}}}});
 for(const key of ['ego-academy','ego-watch'])vm.runInContext(fs.readFileSync(path.join(root,'ui',key+'.js'),'utf8'),g);
 const K=g.GenesisWatch;
 const advance=t=>{while(t-->0)R.step(w);R.validateImport(w)};
 advance(start*120);
 function press(id){
  assert(shown&&locks.size===1&&g.paused,seed+' '+mode+' '+id+' clock');
  const m=screen.innerHTML.match(new RegExp('id="'+id+'"([^>]*)>'));
  assert(m&&!m[1].includes('disabled'),seed+' '+mode+' '+id+' at '+w.tick);
  button({target:{closest:()=>({id,dataset:{}})}});
  if(id!=='wNext')return;
  assert(!shown&&!locks.size&&!g.paused&&g.clockSpeed===8);
  for(let i=0;i<145&&!shown;i++){advance(8);K.pulse(w)}
  assert(shown&&locks.size===1&&g.paused&&g.clockSpeed===30)
 }
 K.open(w,undefined,()=>{});
 press('wApple');press('wNext');press('wApple');
 const c=w.contact1200,host=c.host,hero=w.people.find(x=>x.id===host);
 if(host){
  for(let j=0;j<16&&c.host;j++){
   const s=c.sign;
   if(!s?.lit||mode==='silence'||mode==='withdraw'&&c.attempt>2){press('wNext');continue}
   const target=mode==='place'?'wOld':'wApple';
   press(screen.innerHTML.includes('id="'+target+'" disabled')?'wNext':target)
  }
 }
 press('wBack');assert(!shown&&!locks.size&&g.paused&&g.clockSpeed===30);
 assert.equal(w.totals.gifts,saves);
 const trail=hero?.inquiry.results.join('')||'-';
 if(!start)assert.equal(trail,({silence:'33',follow:'1111',place:'22',withdraw:'1133'})[mode],seed+' '+mode+' '+trail);
 return [seed,start,mode,host||'-',w.tick,saves,trail,c.log.filter(x=>x.event===12).length]
}
if(require.main===module){
 const first=Number(process.argv[2]||0),last=Number(process.argv[3]||seeds.length);
 console.log('seed,day,mode,host,tick,gifts,results,relocations');
 for(const seed of seeds.slice(first,last))for(const mode of ['place','silence','follow','withdraw'])console.log(explore(seed,mode).join(','))
}
module.exports={explore};
