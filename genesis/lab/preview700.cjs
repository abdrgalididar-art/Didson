'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
function preview(){
 const scripts=['ego-dispatch','ego-shipyard','ego-lineage','ego-dock'].map(key=>fs.readFileSync(path.resolve(__dirname,'../ui',key+'.js'),'utf8')).join('\n;\n');
 assert(!/<\/script/i.test(scripts));
 globalThis.GenesisDispatch=require('../ui/ego-dispatch.js');globalThis.GenesisYard=require('../ui/ego-shipyard.js');
 require('../ui/ego-lineage.js');const D=require('../ui/ego-dock.js');
 return '<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'"><title>Genesis 700.0 · Верфь EGO</title><style>'+D.css+'</style></head><body>'+D.markup+'<script>'+scripts+'\n;GenesisDock.demo(document);<\/script></body></html>'
}
module.exports={preview};
if(require.main===module)fs.writeFileSync(process.argv[2],preview(),{flag:'wx'})
