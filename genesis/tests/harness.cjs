const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const source=html.match(/<script>([\s\S]+)<\/script>/)[1];
function load(storage=new Map(),observe=false,craft=false,population=false,economy=false,civilization=false,personality=false,invention=false,society=false,culture=false,adaptation=false,sixteen=false,seventeen=false,eighteen=false,nineteen=false,twenty=false,twentyone=false,twentytwo=false,twentythree=false,twentyfour=false,twentyfive=false,twentysix=false){
  const nodes=new Map();
  const noop=()=>{};
  const canvas={clearRect:noop,fillText:noop,beginPath:noop,arc:noop,fill:noop,fillRect:noop};
  const element=()=>({textContent:'',innerHTML:'',append:noop,getContext:()=>canvas});
  let seed=0x12345678;const math=Object.create(Math);math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  const ctx={Math:math,document:{getElementById(id){if(!nodes.has(id))nodes.set(id,element());return nodes.get(id)},createElement:element},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},setInterval:noop,confirm:()=>true,console};
  if(observe)ctx.document.documentElement={dataset:{start:'garden',mode:'observe'}};
  ctx.window=ctx;vm.createContext(ctx);if(craft)vm.runInContext(fs.readFileSync(path.join(__dirname,"..","ui","craft.js"),"utf8"),ctx);if(civilization)vm.runInContext(fs.readFileSync(path.join(__dirname,"..","ui","civilization.js"),"utf8"),ctx);if(economy)vm.runInContext(fs.readFileSync(path.join(__dirname,"..","ui","economy.js"),"utf8"),ctx);if(personality)vm.runInContext(fs.readFileSync(path.join(__dirname,"..","ui","personality.js"),"utf8"),ctx);if(invention)vm.runInContext(fs.readFileSync(path.join(__dirname,"..","ui","invention.js"),"utf8"),ctx);if(society)vm.runInContext(fs.readFileSync(path.join(__dirname,"..","ui","society.js"),"utf8"),ctx);if(culture)vm.runInContext(fs.readFileSync(path.join(__dirname,"..","ui","culture.js"),"utf8"),ctx);if(adaptation)vm.runInContext(fs.readFileSync(path.join(__dirname,"..","ui","adaptation.js"),"utf8"),ctx);if(sixteen)for(const module of ["technology","vocations","provenance","food"])vm.runInContext(fs.readFileSync(path.join(__dirname,"..","ui",module+".js"),"utf8"),ctx);if(seventeen)vm.runInContext(fs.readFileSync(path.join(__dirname,"..","ui","materials.js"),"utf8"),ctx);if(eighteen)vm.runInContext(fs.readFileSync(path.join(__dirname,"..","ui","apprentice.js"),"utf8"),ctx);if(nineteen)vm.runInContext(fs.readFileSync(path.join(__dirname,"..","ui","exchange.js"),"utf8"),ctx);if(twenty)vm.runInContext(fs.readFileSync(path.join(__dirname,"..","ui","workshopevolution.js"),"utf8"),ctx);if(twentyone)vm.runInContext(fs.readFileSync(path.join(__dirname,"..","ui","ecology.js"),"utf8"),ctx);if(twentytwo)vm.runInContext(fs.readFileSync(path.join(__dirname,"..","ui","history.js"),"utf8"),ctx);if(twentythree)vm.runInContext(fs.readFileSync(path.join(__dirname,"..","ui","territories.js"),"utf8"),ctx);if(twentyfour)vm.runInContext(fs.readFileSync(path.join(__dirname,"..","ui","logistics.js"),"utf8"),ctx);if(twentyfive)vm.runInContext(fs.readFileSync(path.join(__dirname,"..","ui","governance.js"),"utf8"),ctx);if(twentysix)vm.runInContext(fs.readFileSync(path.join(__dirname,"..","ui","chains.js"),"utf8"),ctx);if(population)vm.runInContext(fs.readFileSync(path.join(__dirname,"..","ui","population.js"),"utf8"),ctx);vm.runInContext(source,ctx);
  return {storage,run:(js)=>vm.runInContext(js,ctx),nodes};
}
module.exports={load,test,assert,read:(run,expr)=>JSON.parse(run('JSON.stringify('+expr+')'))}
