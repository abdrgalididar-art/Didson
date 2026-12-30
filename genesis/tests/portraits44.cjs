// Observe an independent settlement. Never place a gift or edit an inhabitant.
const {load,assert}=require('./harness.cjs');
module.exports=function portraits44(){
 const {run}=load(new Map(),...Array(26).fill(true),{isolated:true,start:'origin',seed:42});
 const raw=run(`(()=>{
  batching=true;
  for(let n=0;n<16000;n++){
   step(true);
   const p=s.life.characters.people,a=p.C2,b=p.C4;
   if(!a||!b||!a.events.some(e=>e.kind==='shared')||b.goal.phase!=='share')continue;
   const x=a.choices[0],y=b.choices[0];
   if(x&&y&&x.base===y.base&&x.plan!==y.plan&&a.goal.field!==b.goal.field&&
      baseObjects(s).length+3<=workshopCapacity(s)&&ordinaryCount(s)<=37&&
      s.life.technology.tools.length<10&&s.life.chains.fixtures.length<2&&
      GenesisFieldwork.hasSpace(s))return exportWorld();
  }
 })()`);
 assert(raw,'Expected different personal choices after a shared skill');
 return raw;
};
if(require.main===module)process.stdout.write(module.exports());
