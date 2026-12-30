// Unedited game from the first resident through a second generation and a succession.
// Reproduce the 40.0 event using the original sources. The test imports this save into the full current game.
const {load,assert}=require('./harness.cjs');
module.exports=function village39(){
 const {run}=load(new Map(),...Array(26).fill(true),{seed:3,start:'origin',legacyCatalog:true,isolated:true});
 const sample=run('('+function(){
  batching=true;
  let lesson,departure;
  for(let n=0;n<15000;n++){
   step(true);
   const v=s.life,r=v.legacy.links.find(x=>x.skill==='hauling'&&x.from==='C1'&&x.to==='C6');
   if(!r)continue;
   if(!lesson&&r.at===s.tick)lesson=exportWorld();
   if(!departure&&r.left===s.tick)departure=exportWorld();
   if(r.again&&v.pacts.links.length&&n%10===0)return {lesson,departure,world:exportWorld()};
  }
  throw Error('No confirmed succession with an alliance')
 }.toString()+')()');
 assert.ok(sample.lesson&&sample.departure);
 return sample;
};
