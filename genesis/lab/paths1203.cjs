// Generate isolated visual replays from the release simulation. Each frame
// records residents, facilities and measured outcomes at three-tick intervals.
'use strict';
const R=require('../ui/united.js'),P=require('../ui/ego-purpose.js'),B=require('../ui/ego-experience.js'),D=require('../ui/ego-discovery.js');
require('../ui/ego-research.js');
const Q=globalThis.EgoResearch,fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const control={},normal=D.daily;
const code=fs.readFileSync(path.join(__dirname,'../ui/ego-discovery.js'),'utf8');
assert.equal(code.split('const use=trust(b).ok;').length,2);
vm.runInNewContext(code.replace('const use=trust(b).ok;','const use=false;'),control);
function advance(w){
 if(w.tick%8===0){const q=Q.question(w);if(q)Q.resolve(w,q,null,R.ego.measure,'disabled')}
 R.step(w)
}
function before(seed,day){
 const w=R.start700(seed);B.ensure(w.ego);P.enable(w);D.enable(w);
 while(w.tick<(day-1)*120-1)advance(w);
 R.validateImport(w);return JSON.stringify(w)
}
function trial(raw,skip=false){
 const w=JSON.parse(raw);
 // This changes one ranking, never the training, all other worlds or later choices.
 if(skip)D.daily=(world,note)=>world===w?control.EgoDiscovery.daily(world,note):normal(world,note);
 try{advance(w)}finally{D.daily=normal}
 const b=w.ego.discovery,p=b.plan,bank=Math.floor(p.i/4),origin=bank*360,at=x=>Math.round(x.x-origin),pt=x=>[at(x),Math.round(x.y)];
 const homes=w.homes.slice(4*bank,4*bank+4).map(h=>({name:h.name,i:h.i,xy:pt(h),spots:h.spots.map(pt)}));
 const frames=[];
 const link=q=>[q.i%4,...pt(D.to(w,q)),q.k];
 let v=null,born=-1;
 const plans=b.seen;
 for(let t=0;t<=720;t++){
  if(t)advance(w);
  if(!v){
   v=b.roads.find(r=>r.p===p);
   if(v)born=t
  }
  if(t%3)continue;
  const live=b.roads.includes(v);
  const people=w.people.filter(a=>a.x>=origin&&a.x<origin+360&&a.y<296)
   .map(a=>[...pt(a),a.id===v?.by||a.work?.project===p?3:a.work?.load?.length?2:a.age<4?0:1,a.work?1:0]);
  const towns=homes.map(x=>[w.homes[x.i].active?1:0,w.people.filter(r=>r.home===x.i).length,w.ego.purpose.sites[x.i].active?.p.d[0]??-1]);
  const roads=b.roads.filter(r=>Math.floor(r.p.i/4)===bank).map(r=>[...link(r.p),+r.kept,+(r===v)]);
  frames.push({people,towns,roads,score:v?v.gain.slice():[0,0,0,0],count:v?.uses||0,phase:!v?0:!live?3:v.kept?2:1})
 }
 R.validateImport(w);
 assert.ok(v&&born>0);
 return {homes,frames,plans,born,route:link(p),goal:D.goal(p),name:D.label(w,p),material:R.names[p.mat],kind:D.titles[p.k],p,day:p.day+1,by:v.by}
}
function build(){
 const data=before(933742,100);
 const scenarios=[{seed:933742,trials:[trial(data),trial(data,true)]},
  {seed:921589,trials:[trial(before(921589,58))]},{seed:81,trials:[trial(before(81,5))]}];
 const [a,c]=scenarios[0].trials;
 assert.equal(a.p.changed,true);assert.equal(c.p.changed,false);assert.equal(c.p.i,a.p.other[0]);assert.equal(a.p.target,c.p.target);
 assert.deepEqual(scenarios.flatMap(g=>g.trials.map(t=>[t.frames.at(-1).phase,t.frames.at(-1).score[t.p.k]])),[[2,44],[3,36],[2,33],[3,8]]);
 assert.equal(scenarios[1].trials[0].p.also[1],16);
 const payload=JSON.stringify(scenarios).replaceAll('<','\\u003c');
 const stats=require('./traffic1203.json');
 assert.equal(stats.runs,12);assert.equal(stats.periods.length,5);
 assert.equal(stats.periods.reduce((n,r)=>n+r.n,0),27408);
 assert.equal(stats.periods.reduce((n,r)=>n+r.changed,0),207);
 const html=fs.readFileSync(path.join(__dirname,'paths1203.html'),'utf8').replace('/*RECORDS*/null',()=>payload).replace('/*TRAFFIC*/null',()=>JSON.stringify(stats));
 assert(!html.includes('/*RECORDS*/')&&!html.includes('localStorage')&&!html.includes('fetch('));
 new vm.Script(html.split('<script>')[1].split('</script>')[0]);
 return html
}
if(require.main===module)fs.writeFileSync(process.argv[2],build());
module.exports={before,trial,build};
