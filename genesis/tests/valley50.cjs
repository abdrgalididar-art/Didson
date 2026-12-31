const {load,assert}=require('./harness.cjs');
module.exports=function sample(seed=6){
 const {run}=load(new Map(),...Array(26).fill(true),{isolated:true,start:'origin',seed});
 const result=run(`(()=>{
 batching=true;GenesisRealms.enable(s);const r=s.life.realms;r.port.open=true;
 while(s.tick<35000){
   step(true);
   if(s.tick%30===0&&s.life.population.members.length>=7&&r.homes[0].leader&&r.homes[1].leader&&r.stats.swaps&&r.stats.trades&&r.stats.lessons&&r.settlement?.proofs.length)return exportWorld()
 }
 })()`);
 assert(result,'two active settlements');
 return result;
};
if(require.main===module)process.stdout.write(module.exports(Number(process.argv[2])||6));
