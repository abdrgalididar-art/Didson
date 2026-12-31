(function(g){
'use strict';
function score(x){
  const v0 = x[13];
  const v1 = x[9];
  const v2 = Math.max(v0, v1);
  const v3 = x[7];
  const v4 = x[13];
  const v5 = x[0];
  const v6 = Math.min(v4, v5);
  const v7 = v3 + v6;
  const v8 = x[13];
  const v9 = x[5];
  const v10 = x[2];
  const v11 = Math.min(v9, v10);
  const v12 = 5;
  const v13 = v8 > 0 ? v11 : v12;
  const v14 = v2 > 0 ? v7 : v13;
  const v15 = x[4];
  const v16 = x[9];
  const v17 = x[0];
  const v18 = v15 > 0 ? v16 : v17;
  const v19 = x[3];
  const v20 = x[10];
  const v21 = v19 + v20;
  const v22 = v18 + v21;
  const v23 = v14 + v22;
  return v23;
}
const program={revision:2,tape:[13,9,27,7,13,0,26,24,13,5,2,26,21,28,28,4,9,0,28,3,10,24,24,24],score};
g.GenesisDispatch=program;
if(typeof module!=='undefined')module.exports=program;
})(globalThis);
