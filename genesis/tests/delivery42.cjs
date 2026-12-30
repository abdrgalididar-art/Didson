// Build a reproducible example by observation only. No edits to the snapshot.
const {load,assert}=require('./harness.cjs');
module.exports=function delivery42(){
 const {run}=load(new Map(),...Array(26).fill(true),{legacy43:true,isolated:true,start:'origin',seed:42});
 run('batching=true');
 const data=run(`(()=>{
   let student=null;
   for(let i=0;i<16000;i++){
     step(true);
     const e=s.life.fieldwork.log[0];if(!e||e.tick!==s.tick)continue;
     if(e.kind==='student')student=e;
     if(student&&e.kind==='lesson'&&e.id===student.id&&e.parts.join()===student.parts.join()&&e.to!==student.from)
       return exportWorld();
   }
 })()`);
 assert(data,'No successful pupil later taught the same solution');
 return data;
};
if(require.main===module)process.stdout.write(module.exports());

