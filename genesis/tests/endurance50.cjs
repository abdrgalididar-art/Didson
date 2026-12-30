// node genesis/tests/endurance40.cjs 3 [output directory]
// Keep the continuous world untouched. All imports run in a separate VM.
const {load,assert}=require('./harness.cjs');
const fs=require('node:fs'),path=require('node:path');
const seed=Number(process.argv[2]||3),out=process.argv[3];
assert(Number.isInteger(seed)&&seed>0&&seed<=4294967295);
const fresh=(storage=new Map())=>load(storage,...Array(26).fill(true),{seed,start:'origin',isolated:true}).run;
const run=fresh(),copy=fresh(),start=Date.now(),problems=[],checks=[];
const revision='50.0';run('GenesisRealms.enable(s);s.life.realms.port.open=true');
const save=(suffix,raw)=>{if(out)fs.writeFileSync(path.join(out,seed+'-'+suffix+'.json'),raw)};
run(`batching=true;const watch={alive:new Set(),born:new Set(),gone:new Set(),peak:0,issues:0,maxHunger:0};
 function verifyWorld(){
  const v=s.life,p=v.population,t=s.tick;
  if(v.healthcheck.lastTick===t&&v.healthcheck.lastIssues.length){
   watch.issues++;console.log('audit',t,JSON.stringify(v.healthcheck.lastIssues));
  }
  const persons=v.characters.people;
  if(!persons.A||!!persons.B===originSolo(s)||p.members.some(c=>!persons[c.id])||
     Object.keys(persons).length!==p.members.length+(originSolo(s)?1:2))throw Error('character roster @'+t);
  if(t%120===0)for(const r of Object.values(persons)){
   if(r.events.length>12||r.choices.length>6||r.goal.days>3||r.since>t||
     (r.goal.phase==='share')!==(r.goal.days===3))throw Error('character memory @'+t);
  }
  watch.peak=Math.max(watch.peak,s.objects.length);
  const unique=(items,key)=>{const ids=new Set();for(const x of items){const k=x[key];if(!k)continue;if(ids.has(k))throw Error(key+' duplicate '+k+' @'+t);ids.add(k)}};
  unique(s.objects,'uid');unique(s.objects,'provenanceId');unique(s.objects,'foodUid');
  unique(p.exchange.tokens,'id');unique(p.members,'id');
  for(const x of p.exchange.tokens)if(x.state==='carried'&&p.exchange.jobs[x.owner]?.token!==x.id)throw Error('unassigned cargo '+x.id+' @'+t);
  for(const j of Object.values(p.exchange.jobs))if(t-j.start>=180)throw Error('stale exchange @'+t);
  for(const c of p.members){
   if(watch.gone.has(c.id))throw Error('return '+c.id+' @'+t);
   watch.born.add(c.id);watch.maxHunger=Math.max(watch.maxHunger,c.hunger);
  }
  for(const id of watch.alive)if(!p.members.some(c=>c.id===id))watch.gone.add(id);
  watch.alive=new Set(p.members.map(c=>c.id));
  if(p.births!==watch.born.size||p.deaths!==watch.gone.size||p.births-p.deaths!==p.members.length)throw Error('population mismatch @'+t);
  const joined=new Set();
  for(const g of v.origin.groups)for(const id of g.members){
   if(joined.has(id)||id!=='A'&&id!=='B'&&!watch.alive.has(id))throw Error('group member '+id+' @'+t);
   joined.add(id);
  }
  const l=v.learning;
  if(!l||l.history.length>48||l.lessons.length>64||Object.keys(l.people).some(id=>!techActor(s,id)||l.people[id].road.length>12||l.people[id].shop.length>12))throw Error('learning memory @'+t);
  if(l.stats.proved>l.stats.analog||l.stats.viaTeacher>l.stats.proved||l.stats.returnedOK>l.stats.returned)throw Error('learning counters @'+t);
  const field=v.fieldwork,claimed=new Set();
  if(!field||field.log.length>48||field.rigs.length+Object.keys(field.tasks).length>6)throw Error('field capacity @'+t);
  for(const [id,r] of Object.entries(field.tasks))if(!v.logistics.jobs[id]||v.logistics.jobs[id].uid!==r.uid)throw Error('missing delivery @'+t);
  for(const d of [...field.rigs,...Object.values(field.tasks)]){
   for(let i=0;i<d.ids.length;i++){
    const uid=d.ids[i];
    if(claimed.has(uid)||lifeMatch(s,uid)?.i!==d.parts[i]||v.technology.tools.some(x=>x.ids.includes(uid))||Object.values(v.logistics.jobs).some(j=>j.uid===uid))throw Error('field reservation @'+t+' '+uid);
    claimed.add(uid);
   }
  }
  if(s.objects.length>52||p.members.length>10||v.continuity.days.length>101||v.legacy.links.length>120)throw Error('capacity @'+t);
 }`);
function snapshot(w){
 const v=w.life,p=v.population;
 return {tick:w.tick,objects:w.objects.map(o=>[o.i,o.uid,o.foodUid,o.provenanceId,o.x,o.y]),
  people:p.members.map(x=>[x.id,x.parent,x.generation,x.born,x.health]),population:[p.births,p.deaths,p.serial],
  groups:v.origin.groups,alliance:v.pacts,kitchen:v.kitchen,conflict:v.conflict,legacy:v.legacy,catalogue:v.discoveries,
  realms:v.realms,characters:v.characters,learning:v.learning,fieldwork:v.fieldwork,ledger:v.continuity,stock:[v.stock,p.community.stock,p.exchange.tokens,p.exchange.jobs,v.grove.supply,v.spring.supply],
  work:[p.lifeplans.stats,v.chains.baked,v.foodSystem.stats,v.logistics.delivered,p.exchange.trades,p.regional.stats.journeys],
  tools:v.technology.tools.map(x=>[x.kind,x.ids,x.tick]),skills:Object.fromEntries(Object.entries(p.evolution.people).map(([k,v])=>[k,v.all]))};
}
for(let t=5000;t<=100000;t+=5000){
 run('for(let i=0;i<5000;i++){step(true);verifyWorld()}');
 const raw=run('exportWorld()'),bytes=Buffer.byteLength(raw),w=JSON.parse(raw).world,v=w.life,p=v.population;
 assert.equal(w.tick,t);assert(bytes<=2097152);
 const snap=snapshot(w);
 const ok=copy('importWorld('+JSON.stringify(raw)+')');
 const after=ok?snapshot(JSON.parse(copy('exportWorld()')).world):{};
 const changed=Object.keys(snap).filter(k=>!require('node:util').isDeepStrictEqual(snap[k],after[k]));
 if(changed.length){problems.push({t,changed});save(t,raw)}
 const now=run('JSON.stringify(GenesisContinuity.report(s,100).now)');
 checks.push({...JSON.parse(now),bytes,meals:v.kitchen.meals,discoveries:v.discoveries.entries.length,
  alliances:v.pacts.trades,generation:Math.max(0,...p.members.map(c=>c.generation)),problems:changed});
 if(t%10000===0)console.log(seed,t,Date.now()-start,bytes,problems.length);
 if(t===100000){save('world',raw);assert(run('persistWorld()'));assert(run('checkpoint()'))}
}
const metrics=JSON.parse(run('JSON.stringify({peak:watch.peak,issues:watch.issues,maxHunger:watch.maxHunger,audits:s.life.healthcheck.audits,restored:s.life.healthcheck.recovered,afterRetry:s.life.continuity.events.filter(e=>e.kind==="resume").length})'));
copy('batching=true;for(let n=0;n<300;n++)step(true)');
assert.equal(copy('s.tick'),100300);
const result={seed,revision,checks,problems,metrics,elapsedMs:Date.now()-start};
save('report',JSON.stringify(result));console.log(JSON.stringify({seed,metrics,problems,last:checks.at(-1)}));
assert.deepEqual(problems,[]);assert.equal(metrics.issues,0);

