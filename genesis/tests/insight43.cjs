// Observe the first successful substitution based on a neighbour's lesson
// that the pupil had already tried without success. No gifts, no state edits.
const {load,assert}=require('./harness.cjs');
module.exports=function insight43(){
 const {run}=load(new Map(),...Array(26).fill(true),{legacy43:true,isolated:true,start:'origin',seed:11});
 const data=run(`(()=>{
   batching=true;
   for(let i=0;i<60000;i++){
     step(true);
     const e=s.life.learning.history[0];
     // Wait until the settlement has naturally freed room for even a three-part gift.
     if(e&&baseObjects(s).length+3<=workshopCapacity(s)&&ordinaryCount(s)<=37&&
         s.life.technology.tools.length<10&&s.life.chains.fixtures.length<2&&
         GenesisFieldwork.hasSpace(s)&&e.idea?.basis==='analogy'&&e.idea.from!==e.id&&
         e.earlier&&GenesisLearning.passed(e))return exportWorld();
   }
 })()`);
 assert(data,'Expected a pupil to retest a different material on a real delivery');
 return data;
};
if(require.main===module)process.stdout.write(module.exports());
