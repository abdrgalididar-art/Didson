// No seed selection. New ordinary worlds, 43 days of activity, then three 20-day continuations.
'use strict';
const {compare}=require('./choice600.cjs'),assert=require('node:assert/strict');
const offset=Number(process.argv[2]||0),stride=Number(process.argv[3]||1);
assert(Number.isInteger(offset)&&Number.isInteger(stride)&&offset>=0&&offset<stride);
for(let k=offset;k<24;k+=stride)console.log(JSON.stringify(compare(62101+k,43,20)))
