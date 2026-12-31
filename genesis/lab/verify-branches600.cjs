'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=path.resolve(__dirname,'..');
const R=require(src+'/ui/united.js'),lab=require(src+'/lab/village600.cjs');
const ctx2=new Proxy({createLinearGradient(){return {addColorStop(){}}},measureText(){return {width:42}}},{get(o,k){return o[k]??(()=>{})}});
function mount(ht){
 const ids=new Map(),get=k=>{if(!ids.has(k))ids.set(k,{getContext(){return ctx2},isConnected:true,dataset:{},style:{},setAttribute(){},click(){this.onclick?.()},querySelector(){return null},scrollIntoView(){},getBoundingClientRect:()=>({width:400,height:300,left:0,top:0})});return ids.get(k)};
 const files=[],raf=[];
 const doc={getElementById:get,querySelector:get,querySelectorAll:()=>[],body:{dataset:{}},createElement:()=>({click(){files.push([this.download,this.href])}})};
 const ctx=vm.createContext({document:doc,requestAnimationFrame(fn){raf.push(fn)},setTimeout(){},console,Path2D:class{},JSON,Blob:class{constructor(data){this.data=data[0]}},URL:{createObjectURL:b=>b.data}});
 for(let match of ht.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/ig)){
  let tag=match[1].match(/id="(.*?)"/);if(tag)get(tag[1]).textContent=match[2];
  if(!match[1].includes('application/json'))vm.runInContext(match[2],ctx)
 }
 
 const click=k=>{assert(!get(k).disabled,k);get(k).click();for(let i=0;i<40&&get('ten').disabled;i++) for(const f of raf.splice(0))f(i*28);assert(!get('ten').disabled)};
 const show=k=>{get('nav').onclick({target:{closest:()=>({dataset:{tab:k}})}});const out=get('panel').innerHTML;assert(!/NaN|undefined/.test(out));return out};
 const save=k=>{click(k);assert(files.length);return files.shift()[1]};
 return {get,ctx,click,show,save,raf};
}
function check(w,t){
 const {get,show,save}=t;
 assert.equal(get('day').textContent,'День '+(w.day+1));
 [0,1,3].forEach(k=>show(k));const rules=show(2);
 assert.equal([...rules.matchAll(/class="gauge"/g)].length,R.city.get(w).rules.length);
 assert.equal(save('json'),lab.pack(w));
 const ht=save('compile');assert.equal(ht,lab.render(w));return ht;
}
// Exercise only the bundled comparison built from this checkout, with a small
// synchronous stand-in for document, canvas and the frame queue.
const ref=JSON.parse(fs.readFileSync(src+'/docs/weight-demo-600.0.json','utf8'));
const html=require('./branches600.cjs').build();
const a=mount(html),{get,click,save,raf}=a;
assert.equal(get('date').textContent,'День 44 из 64');
assert.equal(save('save0'),lab.render(require('./choice600.cjs').originals(18,43).w));
click('run');raf.shift()();raf.shift()();click('run');
assert(get('desc1').textContent.includes('U3'));
assert(get('desc1').textContent.includes('Водосбор'));
click('one');assert.equal(get('date').textContent,'День 47 из 64');
click('reset');click('run');while(raf.length)raf.shift()();
assert(!get('warning').textContent);assert.equal(get('date').textContent,'День 64 из 64');
for(let i=0;i<3;i++){
 const branch=save('save'+i),b=mount(branch),w=JSON.parse(b.get('snapshot').textContent);
 const expected=i?ref.alt[i-1].after:ref.after;
 assert.deepEqual(require(src+'/lab/choice600.cjs').state(w),expected);
 assert.equal(check(w,b),branch);
 console.log(i,get('desc'+i).textContent)
}
assert(get('desc2').textContent.includes('связи'));assert(get('desc2').textContent.includes('сила потока'));
console.log('LAB_ENTRY_OK')
