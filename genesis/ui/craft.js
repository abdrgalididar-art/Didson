/* Genesis 7.0: deterministic composite mechanics. No named recipes. */
(function(root){
'use strict';
function combine(head,handle,binding){
  for(const p of [head,handle,binding]){
    if(!p||!['mass','hardness','length','flexibility','tensile'].every(k=>Number.isFinite(p[k])&&p[k]>=0)||p.mass<=0||p.length<=0)throw new TypeError('Invalid material');
  }
  const mass=head.mass+handle.mass+binding.mass;
  const leverage=handle.length/(1+handle.flexibility);
  const grip=Math.min(1,binding.tensile/(head.mass*(1+leverage)));
  const stability=grip*Math.min(1,handle.hardness/(1+head.mass));
  return {mass,stability,impact:head.mass*leverage*stability,abrasion:head.hardness*stability};
}
function compare(composite,head){
  return {impact:composite.impact-head.mass,abrasion:composite.abrasion-head.hardness};
}
// Observations contain estimates, not privileged physical truth.
function propose(items,history=[],curiosity=.5,claims=[]){
  const reported=new Map(claims.filter(c=>Number.isFinite(c.result?.impact)).map(c=>[JSON.stringify(c.ids),c.result.impact]));
  const known=new Set(history.map(r=>JSON.stringify(r.ids)));
  let best=null;
  for(const h of items)for(const s of items)for(const b of items){
    if(new Set([h.id,s.id,b.id]).size!==3)continue;
    const ids=[h.id,s.id,b.id];
    if(known.has(JSON.stringify(ids)))continue;
    const estimates=[h,s,b].map(x=>x.estimate);
    let prediction=null;
    try{prediction=compare(combine(...estimates),estimates[0]).impact}catch{}
    const testimony=reported.get(JSON.stringify(ids));
    const score=(prediction===null?0:Math.max(-10,Math.min(10,prediction)))+Math.max(0,Math.min(1,curiosity))*estimates.filter(x=>!x).length+(testimony===undefined?0:2+Math.max(-2,Math.min(8,testimony)));
    if(!best||score>best.score)best={ids,prediction,score};
  }
  return best;
}
function trial(proposal,items,tick){
  if(!proposal||!Array.isArray(proposal.ids)||proposal.ids.length!==3||new Set(proposal.ids).size!==3||!Number.isSafeInteger(tick)||tick<0)throw new TypeError('Invalid trial');
  const parts=proposal.ids.map(id=>items.find(x=>x.id===id));
  if(parts.some(x=>!x))throw new TypeError('Missing part');
  const physical=parts.map(x=>x.physical);
  const composite=combine(...physical);
  return {ids:proposal.ids.slice(),tick,prediction:Number.isFinite(proposal.prediction)?proposal.prediction:null,result:compare(composite,physical[0]),composite};
}
// Personal notebooks: testimony never counts as an independent experiment.
function notebook(){return {trials:[],claims:[]};}
function record(book,entry){
  if(!entry||!Array.isArray(entry.ids)||entry.ids.length!==3||new Set(entry.ids).size!==3||!Number.isSafeInteger(entry.tick)||entry.tick<0||!Number.isFinite(entry.result?.impact)||!Number.isFinite(entry.result?.abrasion))throw new TypeError('Invalid evidence');
  const key=JSON.stringify(entry.ids);
  const evidence={ids:entry.ids.slice(),tick:entry.tick,prediction:Number.isFinite(entry.prediction)?entry.prediction:null,result:{impact:entry.result.impact,abrasion:entry.result.abrasion}};
  return {trials:[evidence,...book.trials.filter(x=>JSON.stringify(x.ids)!==key)].slice(0,256),claims:book.claims.filter(x=>JSON.stringify(x.ids)!==key)};
}
function teach(book,source,entry){
  if(typeof source!=='string'||!source)throw new TypeError('Invalid source');
  const evidence=record(notebook(),entry).trials[0],key=JSON.stringify(evidence.ids);
  if(book.trials.some(x=>JSON.stringify(x.ids)===key))return book;
  return {trials:book.trials.slice(),claims:[{...evidence,source},...book.claims.filter(x=>JSON.stringify(x.ids)!==key||x.source!==source)].slice(0,128)};
}
function expertise(book){
  const n=book.trials.length;
  return {tested:n,successful:book.trials.filter(x=>x.result.impact>0||x.result.abrasion>0).length,reported:book.claims.length,meanError:n?book.trials.reduce((s,x)=>s+(x.prediction===null?0:Math.abs(x.prediction-x.result.impact)),0)/Math.max(1,book.trials.filter(x=>x.prediction!==null).length):0};
}
const api=Object.freeze({combine,compare,propose,trial,notebook,record,teach,expertise});
if(typeof module==='object'&&module.exports)module.exports=api;
else root.GenesisCraft=api;
})(typeof globalThis==='object'?globalThis:this);
