// One ordinary new game. The only intervention is a lantern at the start.
// Capture two sides of a real hand-off without editing relationships or stock.
// Reproduce the 40.0 event using the original sources. The test imports this save into the full current game.
const {load,assert}=require('./harness.cjs');
module.exports=function village(){
 const {run}=load(new Map(),...Array(26).fill(true),{seed:7,start:'origin',legacyCatalog:true,isolated:true});
 const saves=run('('+function(){
  batching=true;
  if(!placeObject(s,12,130,152))throw Error('No space for the lantern');
  lifeObjectKeys(s);GenesisFood.ensureIds(s);GenesisProvenance.gift(s,s.objects.at(-1));
  let delivery,trade,book,journey;
  for(let n=0;n<6500;n++){
   step(true);
   const p=s.life.pacts;
   if(p.job?.food&&p.job?.water&&p.job.start!==journey){delivery=exportWorld();journey=p.job.start}
   if(p.trades&&!trade)trade=exportWorld();
   if(!book&&s.objects.some(o=>o.special==='family'))book=exportWorld();
   if(trade&&book&&p.links.length)return {delivery,trade,book,world:exportWorld()};
  }
  throw Error('Missing trade or book');
 }.toString()+')()');
 assert(saves.delivery);
 return saves;
};
