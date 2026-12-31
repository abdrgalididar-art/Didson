// Run from genesis/ with Node. Every comparison uses whole worlds.
'use strict';
const R=require('../ui/united.js'),assert=require('node:assert/strict');
const mode=process.argv[2],opts={route:{},control:{freezeRoute:true},classic:{classic400:true},fixed:{},solo:{coordinate:false}};
assert(Object.hasOwn(opts,mode));
const form=process.argv[3]||'regular';
const groups={pilot:[9101,8,180],regular:[34001,36,250],island:[34101,30,400],long:[34201,4,1000]};
const [start,n,days]=groups[form];
const f={...opts[mode],classic401:true};if(form==='island')f.isolated=true;
console.log('mode,form,seed,days,people,depth,meals,miss,hunger,gifts,tried,won,empty,dry,first,firstWin,second,secondWin,extra,food,water,duration,methods,changed,goodChange,booked,learned,sse,sseMean,sseFixed,signals,rerouted,adopted,blocked,founders,after,size');
for(let seed=start;seed<start+n;seed++){
 const w=R.start(seed,f),e=w.ego,S=e.stats,c=w.commons.stats,r=e.route;
 if(mode==='fixed'){r.freeze=true;r.weights=r.net.head.slice()}
 let gate=null,seen=0,empty=0,dry=0,first=0,won=0,food=0,water=0,cost=0,max=0;
 const methods=new Set();
 for(let i=0;i<days*120;i++){
  R.step(w);if(gate===null&&w.totals.firstGone===2)gate=S.tried;
  if(seen!==S.tried){
   assert(S.tried-seen<=e.diary.length);
   for(const d of e.diary.slice(0,S.tried-seen)){
    empty+=+(d.got===0);dry+=+(d.plain<3);cost+=d.time;
    if(d.k===0)food+=d.got;else water+=d.got;
    if(!d.repeat){first++;won+=+d.ok}
    if(d.ok)methods.add(d.key)
   }
   seen=S.tried
  }
  if(i%2400===2399){
   R.validateImport(w);max=Math.max(max,Buffer.byteLength(JSON.stringify(w)));
  }
 }
 assert.equal(w.totals.gifts,0);assert.equal(S.accepts,0);assert.equal(w.tick,days*120);
 assert.equal(c.lives,w.totals.fed+c.shortMeals);
 if(form==='island')assert.equal(w.totals.delivered,0);
 if(r){assert.equal(r.n,S.tried);assert.equal(r.empty,empty)}
 console.log([mode,form,seed,days,w.people.length,w.depth,c.lives,c.shortMeals,w.totals.hunger,w.totals.gifts,S.tried,S.won,empty,dry,first,won,S.tried-first,S.won-won,S.bonus,food,water,cost,methods.size,r?.changes,r?.goodChanges,r?.collisions,r?.trained,r?.loss,r?.meanLoss,r?.fixedLoss,r?.signals,r?.rerouted,S.adopted,S.blocked,w.totals.firstGone,gate===null?0:S.tried-gate,max].join(','))
}
