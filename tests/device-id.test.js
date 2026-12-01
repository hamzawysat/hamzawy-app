'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
test('device id uses a cryptographic random source and rotates the old weak key',()=>{
 const source=fs.readFileSync(path.join(__dirname,'../src/services/api.js'),'utf8');
 const pkg=JSON.parse(fs.readFileSync(path.join(__dirname,'../package.json'),'utf8'));
 assert.equal(pkg.dependencies['expo-crypto'],'~13.0.2');
 assert.match(source,/satview\.device-id\.v2/);
 assert.match(source,/Crypto\.getRandomBytesAsync\(16\)/);
 assert.doesNotMatch(source,/Math\.random\(\)/);
 assert.match(source,/X-Device-Id/);
});
