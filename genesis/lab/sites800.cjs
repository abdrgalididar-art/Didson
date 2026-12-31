// The build stores byte-independent UTF-16 source boundaries, not generated game code.
// Use Acorn from Node's own parser bundle, or a separately installed Acorn.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
let parse;
try{parse=require('acorn').parse}catch{}
if(!parse){
 const source=process.binding('natives')['internal/deps/acorn/acorn/dist/acorn'];
 const context={};vm.runInNewContext(source,context);parse=context.acorn.parse
}
const root=path.resolve(__dirname,'..');
function index(src,offset=0){
 const tree=parse(src,{ecmaVersion:'latest',sourceType:'script',allowHashBang:true});
 const points=[],branches=[];
 function point(node,name){
  const b=node.body.find(x=>!x.directive);
  if(b)points.push([offset+b.start,name||''])
 }
 function walk(n,owner){
  if(!n||!n.type)return;
  if(n.type==='FunctionDeclaration'||n.type==='FunctionExpression'||n.type==='ArrowFunctionExpression'){
   const name=n.id?.name||owner?.id?.name||owner?.key?.name;
   if(n.body.type==='BlockStatement'&&name&&name!=='rank800')point(n.body,String(name))
  }
  if(n.type==='IfStatement'&&n.test&&n.test.end>n.test.start){
   branches.push([offset+n.test.start,offset+n.test.end])
  }
  for(const k in n)if(Array.isArray(n[k])){for(const child of n[k])walk(child,n)}else if(n[k]?.type)walk(n[k],n)
 }
 walk(tree);
 return {points,branches}
}
function catalog(){
 const res={};
 for(const name of ['index.html',...fs.readdirSync(path.join(root,'ui')).sort().map(x=>'ui/'+x)]){
  if(!/\.(js|html)$/.test(name))continue;
  const source=fs.readFileSync(path.join(root,name),'utf8');
  const body=name==='index.html'?source.match(/<script>([\s\S]*?)<\/script>/)[1]:source;
  const a=index(body,source.indexOf(body));a.sha=crypto.createHash('sha256').update(source).digest('hex');res[name]=a
 }
 return res
}
module.exports={catalog,index};
if(require.main===module){
 const data=catalog(),all=Object.values(data);
 fs.mkdirSync(path.dirname(process.argv[2]),{recursive:true});
 fs.writeFileSync(process.argv[2],JSON.stringify(data));
 console.log('INDEX_800',all.length,all.reduce((n,x)=>n+x.points.length,0),all.reduce((n,x)=>n+x.branches.length,0))
}
