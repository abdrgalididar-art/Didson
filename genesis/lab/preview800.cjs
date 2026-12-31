'use strict';
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
function preview(){
 const keys=['ego-dispatch','ego-shipyard','ego-crafts','ego-school','ego-genome','ego-foundry'];
 const js=keys.map(x=>fs.readFileSync(path.resolve(__dirname,'../ui',x+'.js'),'utf8')).join('\n;\n');
 assert(!/<\/script/i.test(js));
 const F=require('../ui/ego-foundry.js');
 return '<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\';script-src \'unsafe-inline\';style-src \'unsafe-inline\';base-uri \'none\';form-action \'none\'"><title>Genesis 900.0 · Автосборка EGO</title><style>'+F.css+'</style></head><body>'+F.markup+'<script>'+js+'\n;Foundry800.preview(document);<\/script></body></html>'
}
if(require.main===module)fs.writeFileSync(process.argv[2],preview(),{flag:'wx'});
module.exports={preview};
