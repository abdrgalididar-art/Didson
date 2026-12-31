// Neural source-to-APK driver. Compile in an isolated, unsigned copy of this project.
// Example: node genesis/lab/rebuild700.cjs --out /tmp/round --rounds 2 --from-zero --assemble
'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),vm=require('node:vm');
const {createHash}=require('node:crypto'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),Y=require('../ui/ego-shipyard.js');
const js='ui/ego-dispatch.js',java='app/src/main/java/org/didson/genesis/EgoDispatch.java',hist='ui/ego-lineage.js';
const read=f=>fs.readFileSync(f,'utf8'),hash=data=>createHash('sha256').update(data).digest('hex');
const lineage=reports=>"'use strict';\nglobalThis.GenesisLineage="+JSON.stringify(reports)+";\n";
const plain=p=>({revision:p.revision,tape:p.tape});
function execute(bin,args,opts={}){
 const r=spawnSync(bin,args,{stdio:'inherit',timeout:900000,...opts});if(r.status!==0)throw Error('Command failed: '+bin+' '+(r.error?.message||r.status));return r
}
function checkJava(temp,p,code){
 const cp=fs.mkdtempSync(path.join(temp,'compile-'));
 const header='import org.didson.genesis.EgoDispatch; public class Check {public static void main(String[] args){';
 const calc='for(int i=0;i<2048;i++){int[] x=new int[16];for(int j=0;j<16;j++)x[j]=((i+5)*(j+3)*31+j*j+i/19)%41; System.out.println(EgoDispatch.score(x));}}}';
 fs.writeFileSync(path.join(cp,'Check.java'),header+calc);
 execute('javac',['-encoding','UTF-8','-d',cp,code,path.join(cp,'Check.java')]);
 const values=execute('java',['-cp',cp,'Check'],{stdio:'pipe',encoding:'utf8'}).stdout.trim().split(/\s+/).map(Number);
 assert.equal(values.length,2048);
 values.forEach((v,i)=>assert.equal(v,Y.run(p.tape,Array.from({length:16},(_,j)=>((i+5)*(j+3)*31+j*j+Math.floor(i/19))%41))));
 console.log('GENESIS_JAVA_SCORE_OK',p.revision,values.length)
}
function run(options){
 const {out,rounds,first,seed,assemble,profile,stage}=options;
 assert(Number.isInteger(rounds)&&rounds>=1&&rounds<=12);
 assert(Number.isInteger(seed)&&seed>=0&&seed<=1e9);
 assert(!fs.existsSync(out)&&!out.startsWith(root+path.sep),'Use a new directory outside the Android project');
 assert(!stage||!assemble);
 const base=require('../ui/ego-dispatch.js');
 let active=first?{revision:0,tape:[1]}:plain(base),learned=null;
 assert.equal(read(path.join(root,js)),Y.source(base),'Source has edits. Use a clean checkout');
 assert.equal(read(path.join(root,java)),Y.source(base,true),'Java differs');
 let reports=[];
 if(!first&&fs.existsSync(path.join(root,hist))){
  require('../ui/ego-lineage.js');reports=globalThis.GenesisLineage.slice(-3)
 }
 const scratch=fs.mkdtempSync(path.join(os.tmpdir(),'genesis-build-'));
 const dest=path.join(scratch,'project');
 const log={mode:assemble?'gradle':'source',start:active.revision,seed,attempts:[],releases:[]};
 const save=()=>fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(log,null,2)+'\n');
 try{
  fs.mkdirSync(out);
  if(assemble)fs.cpSync(root,dest,{recursive:true,filter:f=>!['.gradle','build','.git','.cxx','local.properties'].includes(path.basename(f))&&!fs.lstatSync(f).isSymbolicLink()});
  else for(const p of [js,java])fs.mkdirSync(path.dirname(path.join(dest,p)),{recursive:true});
  const install=(program,list)=>{
   fs.writeFileSync(path.join(dest,js),Y.source(program));
   fs.writeFileSync(path.join(dest,java),Y.source(program,true));
   fs.writeFileSync(path.join(dest,hist),lineage(list))
  };
  install(active,reports);
  for(let k=0;k<rounds;k++){
   const {report:r,net}=Y.evolve(active,profile,seed+k,learned);
   learned=net;log.attempts.push(r);save();
   console.log('GENESIS_EGO_TRIAL',r.seed,r.count,r.changes,r.validation.map(x=>x.miss),r.accepted);
   if(!r.accepted)continue;
   const v=r.next,src=Y.source(v),javaCode=Y.source(v,true);
   const folder='revision-'+v.revision,slot=path.join(out,folder);fs.mkdirSync(slot);
   for(const file of [js,java])fs.copyFileSync(path.join(dest,file),path.join(slot,'before-'+path.basename(file)));
   try{
    install(v,[...reports,r].slice(-4));
    const emitted=vm.runInNewContext(read(path.join(dest,js))+'\nGenesisDispatch',{},{timeout:1500,contextCodeGeneration:{strings:false,wasm:false}});
    assert.deepEqual(JSON.parse(JSON.stringify(plain(emitted))),v);
    assert.deepEqual(Y.evaluate(v.tape,r.hold,profile,24,emitted.score),r.validation[1]);
    if(assemble||options.javac)checkJava(scratch,v,path.join(dest,java));
    const record={revision:v.revision,sourceSHA:hash(src),javaSHA:hash(javaCode)};
    if(assemble){
     execute('gradle',['-p',dest,':app:assembleRelease','-PgenesisUnsigned=1','--max-workers=2']);
     const apk=path.join(dest,'app/build/outputs/apk/release/app-release-unsigned.apk');
     assert.equal(execute('unzip',['-p',apk,'assets/'+js],{stdio:'pipe',encoding:'utf8'}).stdout,src);
     const map=JSON.parse(execute('unzip',['-p',apk,'assets/compiler/sites.json'],{stdio:'pipe',encoding:'utf8'}).stdout);
     for(const asset of [js,hist])assert.equal(map[asset].sha,hash(read(path.join(dest,asset))));
     const file='Genesis-'+v.revision+'-unsigned.apk';
     fs.copyFileSync(apk,path.join(out,file));
     record.apk=file;record.unsignedSHA=hash(fs.readFileSync(apk));
     console.log('GENESIS_REBUILT_APK',v.revision,record.unsignedSHA)
    }
    for(const file of [js,java,hist])fs.copyFileSync(path.join(dest,file),path.join(slot,path.basename(file)));
    const diff=spawnSync('git',['diff','--no-index','--','before-ego-dispatch.js','ego-dispatch.js'],{cwd:slot,encoding:'utf8'});
    if(diff.status===1)fs.writeFileSync(path.join(slot,'source.diff'),diff.stdout);
    fs.writeFileSync(path.join(slot,'network.json'),JSON.stringify(net)+'\n');
    active=v;reports=[...reports,r].slice(-4);log.releases.push(record);save()
   }catch(e){install(active,reports);log.rolledBackTo=active.revision;save();throw e}
  }
  log.current=active.revision;save();
  if(stage&&log.releases.length){
   for(const file of [js,java,hist])fs.copyFileSync(path.join(dest,file),path.join(root,file))
  }
  if(options.match){
   assert.equal(log.releases.length,rounds);for(const file of [js,java,hist])assert.equal(read(path.join(root,file)),read(path.join(dest,file)))
  }
  return log
 }finally{fs.rmSync(scratch,{recursive:true,force:true})}
}
module.exports={run};
if(require.main===module){
 const args=process.argv.slice(2),has=k=>args.includes(k),val=k=>has(k)?args[args.indexOf(k)+1]:null;
 const first=has('--from-zero');
 let profile=Y.profile();
 if(has('--world')){
  const file=val('--world');assert(fs.statSync(file).size<=2097152);
  const w=JSON.parse(read(file)).world.united;require('../ui/united.js').validateImport(w);profile=Y.profile(w)
 }
 const r=run({out:path.resolve(val('--out')||'build-result'),seed:Number(val('--seed')??(first?700:7001)),rounds:Number(val('--rounds')??(first?2:1)),profile,
   first,assemble:has('--assemble'),match:has('--match'),stage:has('--stage'),javac:has('--javac')});
 if(!r.releases.length)console.log('NO_PROMOTION. Sources unchanged.')
}
