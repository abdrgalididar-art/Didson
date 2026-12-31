// Compare user-visible contact events in independently generated applications.
// Input must be an extracted, trusted build. No dynamic code from a game save.
'use strict';
const {load}=require('./replay800.cjs'),path=require('node:path'),assert=require('node:assert/strict');
const {explore}=require('./watch1200.cjs');
function verify(dir){
 const a=load(path.resolve(__dirname,'..')),b=load(dir,true);
 const A=a.GenesisUnited,B=b.GenesisUnited,p=b.World800.plan,G=a.GenesisGenome;
 const visits=[];
 for(const seed of [81,6,81103])for(const mode of ['follow','place','withdraw','silence']){
  const x=A.start700(seed),y=B.start700(seed);
  const sequence=(R,w)=>{
   const h=w.homes[0],c=w.contact1200,s=c?.sign;
   if(w.tick===0||w.tick===120)assert(R.gift(w,0,h.x,h.y));
   if(s?.lit&&mode!=='silence'&&!(mode==='withdraw'&&c.attempt>2)){
    const loc=mode==='place'?s.old:s;
    if(R.contact.sees(w.people.find(z=>z.id===c.host),loc))assert(R.gift(w,0,loc.x,loc.y))
   }
   for(let i=0;i<60;i++)R.step(w,true)
  };
  for(let t=0;t<40;t++){
   G.withPlan(p,()=>sequence(A,x));sequence(B,y);
   assert(JSON.stringify(x)===JSON.stringify(y),[p.edition,seed,mode,t].join(' '));
   A.validateImport(x);B.validateImport(y)
  }
  const result=x.people[0].inquiry.results.join('');
  assert.equal(result,({follow:'1111',place:'22',withdraw:'1133',silence:'33'})[mode]);
  const buttons=explore(seed,mode,0,dir,true);
  visits.push({seed,mode,result,buttons:buttons[6],points:40});
 }
 return {edition:p.edition,comparisons:visits.length*40,visits}
}
if(require.main===module)console.log(JSON.stringify(verify(path.resolve(process.argv[2])),null,2));
module.exports={verify};
