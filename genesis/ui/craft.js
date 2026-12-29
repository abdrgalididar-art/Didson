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
const api=Object.freeze({combine,compare});
if(typeof module==='object'&&module.exports)module.exports=api;
else root.GenesisCraft=api;
})(typeof globalThis==='object'?globalThis:this);
