// Standalone edition with optional public lookups. The Android bridge and signing do not exist in a browser.
'use strict';
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
function build(root=path.resolve(__dirname,'..')){
 const read=k=>fs.readFileSync(path.join(root,k),'utf8');
 let html=read('index.html').replace('data-start="origin"','data-start="origin" data-browser="1200"');
 const deferred=[];
 html=html.replace(/<link rel="stylesheet" href="(ui\/[\w.-]+\.css)">/g,(s,k)=>'<style>'+read(k)+'</style>');
 html=html.replace(/<script( defer)? src="(ui\/[\w.-]+\.js)"><\/script>/g,(s,d,k)=>{
  const js=read(k);assert(!/<\/script/i.test(js),k);
  const code='<script>\n'+js+'\n<\/script>';
  if(d){deferred.push(code);return ''}
  return code
 });
 // Insert scripts before the closing body using a callback. No $ substitutions.
 html=html.replace(/<\/body><\/html>\s*$/,()=>deferred.join('\n')+'\n</body></html>');
 html=html.replace(/src="(ui\/[\w.-]+\.ogg)"/g,(s,k)=>'src="data:audio/ogg;base64,'+fs.readFileSync(path.join(root,k)).toString('base64')+'"');
 html=html.replace('<head>',()=>'<head>\n<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; connect-src https://ru.wikipedia.org/w/api.php; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'; img-src data: blob:; media-src data: blob:; base-uri \'none\'; form-action \'none\'">');
 assert(!/<(?:script|link|audio) [^>]*?(?:src|href)="ui\//i.test(html));
 assert(deferred.length>=1&&html.includes('g.Journal900='));
 const blocks=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
 assert(blocks.length===read('index.html').match(/<script[ >]/g).length);
 for(const block of blocks)new (require('node:vm').Script)(block[1]);
 return html
}
if(require.main===module)fs.writeFileSync(process.argv[2],build(process.argv[3]));
module.exports={build};
