// Controlled training scene. The teacher first proves the device by hauling.
const {load,read,assert,test}=require('./harness.cjs');
const fresh=(seed=42,start='empty',store=new Map())=>load(store,...Array(26).fill(true),{seed,start,isolated:true}).run;
const state='s.life.fieldwork';
const shelf='s.life.discoveries.entries.map(GenesisDiscoveries.key)';
const config=`batching=true;
function drop42(i,x=40,y=54){
 if(!placeObject(s,i,x,y))throw Error('occupied');
 lifeObjectKeys(s);const o=s.objects.at(-1);
 GenesisProvenance.gift(s,o);
 s.life.seen.A.push(o.uid);s.experience[o.i]=2;
 return o;
}
function journey42(i=3,withAid=true){
 const cargo=drop42(i),stations=logisticsStations(s);
 Object.assign(s,{hunger:0,thirst:0,fatigue:0,x:40,y:54});
 const result=GenesisLogistics.begin(s.life.logistics,{tick:s.tick,actorId:'A',actor:s,cargo,destinationId:'camp',objects:s.objects,stations,mass:properties[i].mass});
 if(result.status!=='started')throw Error('no delivery');
 if(withAid)GenesisFieldwork.start(s,s,'A',result.job,stations[0]);
 return cargo.uid;
}
function go42(n=440){
 for(let k=0;k<n&&s.life.logistics.jobs.A;k++){
   s.tick++;logisticsAction(s,s,'A');GenesisFieldwork.after(s);
 }
 return !s.life.logistics.jobs.A;
}
function heavy42(){for(let n=0;n<2;n++){journey42();if(!go42())throw Error('not delivered')}}
`;
function world(){
 const run=fresh();run(config);return run;
}

function scene(){
 const run=world();
 run(`Object.assign(s.peer,{x:335,y:260});
 drop42(11);drop42(66);heavy42();journey42();go42();
 const v46=s.life.fieldwork,r46=v46.rigs[0];
 if(!r46)throw Error('no proven device');
 for(const uid of r46.ids)Object.assign(lifeMatch(s,uid),{x:65,y:55});
 Object.assign(s,{x:65,y:55,hunger:8,thirst:8,fatigue:8});
 Object.assign(s.peer,{x:135,y:55,hunger:5,thirst:5,fatigue:5});
 const c46=drop42(3,65,55),st46=logisticsStations(s);
 const order46=GenesisLogistics.begin(s.life.logistics,{tick:s.tick,actorId:'B',actor:s.peer,cargo:c46,destinationId:'camp',objects:s.objects,stations:st46,mass:properties[3].mass});
 if(order46.status!=='started')throw Error(order46.status);
 GenesisFieldwork.start(s,s.peer,'B',order46.job,st46[0]);
 function advance46(n){for(let i=0;i<n&&s.life.logistics.jobs.B;i++){s.tick++;logisticsAction(s,s.peer,'B');GenesisFieldwork.after(s)}}
 `);
 return run;
}
module.exports=scene;
if(require.main===module){
 const run=scene();run('advance46(6)');assert(run('s.life.fieldwork.seeking.B'));
 process.stdout.write(run('exportWorld()'));
}
