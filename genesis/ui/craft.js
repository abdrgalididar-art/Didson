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
function propose(items,history=[],curiosity=.5){
  const known=new Set(history.map(r=>JSON.stringify(r.ids)));
  let best=null;
  for(const h of items)for(const s of items)for(const b of items){
    if(new Set([h.id,s.id,b.id]).size!==3)continue;
    const ids=[h.id,s.id,b.id];
    if(known.has(JSON.stringify(ids)))continue;
    const estimates=[h,s,b].map(x=>x.estimate);
    let prediction=null;
    try{prediction=compare(combine(...estimates),estimates[0]).impact}catch{}
    const score=(prediction===null?0:Math.max(-10,Math.min(10,prediction)))+Math.max(0,Math.min(1,curiosity))*estimates.filter(x=>!x).length;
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
const api=Object.freeze({combine,compare,propose,trial});
if(typeof module==='object'&&module.exports)module.exports=api;
else root.GenesisCraft=api;
})(typeof globalThis==='object'?globalThis:this);
