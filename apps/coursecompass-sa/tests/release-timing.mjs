// Same worker entry, process, fixture, request order and sample sizes for each build.
import {call} from "./assistance-fixture.mjs";
import {writeFileSync} from "node:fs";
import {gzipSync} from "node:zlib";
import assert from "node:assert/strict";
const subjects=["home-language","first-additional-language","mathematics","life-orientation","physical-sciences","geography","information-technology"].map((subjectId,i)=>({subjectId,mark:65+i}));
const paths=[["Products","/product"],["Filter for APS","/product?q=aps"],["APS calculation","/api/v1/aps/calculate",{subjects}],["Chemical engineering search","/api/v1/catalogue/programmes?q=chemical&institution=nwu"],["Pricing","/pricing"]];
const result=[];
for(const [name,path,body] of paths){
 const samples=[];let bytes;
 for(let i=0;i<14;i++){
   const start=performance.now(),r=await call(path,{},body);
   bytes=Buffer.from(await r.arrayBuffer());
   samples.push(Number((performance.now()-start).toFixed(2)));
   assert.equal(r.status,200,path);
 }
 const sorted=samples.slice(3).sort((a,b)=>a-b);
 result.push({name,path,firstMs:samples[0],medianMs:sorted[5],samplesMs:samples.slice(3),bytes:bytes.length,gzipBytes:gzipSync(bytes).length});
}
writeFileSync(process.env.CC_RESULTS+"/timing.json",JSON.stringify({runtime:process.version,method:"In-process built Worker. First full response, two warm-ups, median of 11. No browser, rendering, DNS or network timings.",result},null,2));
console.table(result.map(({name,firstMs,medianMs,gzipBytes})=>({name,firstMs,medianMs,gzipBytes})));
