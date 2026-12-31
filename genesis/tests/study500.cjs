'use strict';
const R=require('../ui/united.js'),assert=require('node:assert/strict');
const [mode,scenario='plain',offset='0',stride='1']=process.argv.slice(2);
const modes={old:{classic401:true},random:{forgeMode:'random'},fixed:{forgeMode:'fixed'},open:{noKit:true},learn:{}};
const cases={plain:[52101,24,250],island:[52201,16,400],long:[52401,4,1000],pilot:[51601,8,140]};
const [first,n,days]=cases[scenario];assert(Object.hasOwn(modes,mode));
console.log('mode,scenario,seed,days,people,depth,meals,miss,hunger,tried,won,keys,built,drafts,accepted,local,rejected,steps,compiled,moved,taken,manual,fed,after,codeCount,maxBytes');
for(let seed=first+Number(offset);seed<first+n;seed+=Number(stride)){
 const w=R.start(seed,{...modes[mode],isolated:scenario==='island'}),e=w.ego,f=e.forge,s=e.stats,keys=new Set(),codes=new Set();
 let last=0,rev=0,local=0,after=0,bytes=0;
 for(let i=0;i<days*120;i++){
  R.step(w);
  if(s.tried>last){for(const d of e.diary.slice(0,s.tried-last))if(d.ok)keys.add(d.key);last=s.tried}
  if(f&&f.revision!==rev){
   rev=f.revision;codes.add(JSON.stringify(f.code));local+=+!f.installed[0].kit;
   if(w.totals.firstGone===2)after++
  }
  if(w.tick%2400===0||i===days*120-1){
   R.validateImport(w);bytes=Math.max(bytes,Buffer.byteLength(JSON.stringify(w)))
  }
 }
 assert.equal(w.totals.gifts,0);assert.equal(s.accepts,0);
 if(w.isolated)assert.equal(w.totals.delivered,0);
 const c=w.commons.stats,z=f?.stats||{};
 assert.equal(c.lives,w.totals.fed+c.shortMeals);
 console.log([mode,scenario,seed,days,w.people.length,w.depth,c.lives,c.shortMeals,w.totals.hunger,s.tried,s.won,keys.size,z.built,z.drafts,z.accepted,local,z.rejected,z.steps,z.compiled,z.moved,z.taken,z.manual,z.fed,after,codes.size,bytes].map(x=>x??0).join(','))
}
