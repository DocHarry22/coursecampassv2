// Read-only monitor. Changed sources always need human review before publication.
import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const project=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const bundles=await Promise.all(['pilot','gauteng-engineering'].map(async name=>JSON.parse(await fs.readFile(path.join(project,`lib/catalogue/${name}.json`),'utf8'))));
const baseline=JSON.parse(await fs.readFile(path.join(project,'data/catalogue/source-baseline.json'),'utf8'));
const sources=[...new Map(bundles.flat().flatMap(record=>record.sources.map(source=>[source.url,{...source,institutionId:record.institutionId}]))).values()];
const roots=['nwu.ac.za','up.ac.za','uj.ac.za','wits.ac.za'];
const allowed=value=>{const u=new URL(value);return u.protocol==='https:' && !u.username && !u.password && (!u.port||u.port==='443') && roots.some(root=>u.hostname===root||u.hostname.endsWith('.'+root));};
async function limitedBody(response){
 if(Number(response.headers.get('content-length'))>20*1024*1024) throw new Error('Source exceeds monitoring size limit');
 const reader=response.body.getReader(),chunks=[];let size=0;
 while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>20*1024*1024){await reader.cancel();throw new Error('Source exceeds monitoring size limit');}chunks.push(value);}
 const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}return bytes;
}
async function check(source){
 const url=source.url;
 // The research reader reported UJ robots restrictions. Track these for manual
 // review rather than bypassing the restriction through another fetch route.
 if(source.institutionId==='uj')return {url,status:'manual_review_required',reason:'UJ direct automated retrieval is restricted; review the official public page manually. Indexed official facts remain explicitly labelled.'};
 try{
  if(!allowed(url))throw new Error('Source outside the approved institution manifest');
  let current=url,response;
  for(let hops=0;hops<5;hops++){
   response=await fetch(current,{redirect:'manual',signal:AbortSignal.timeout(20000),headers:{'User-Agent':'CourseCompass source review monitor','Accept':'text/html,application/pdf'}});
   if(![301,302,303,307,308].includes(response.status))break;
   const location=response.headers.get('location');if(!location)throw new Error('Missing redirect location');
   const next=new URL(location,current).href;if(!allowed(next))throw new Error('Redirect needs source review');current=next;
  }
  if(!response?.ok)throw new Error(`HTTP ${response?.status ?? 'unavailable'}`);
  const bytes=await limitedBody(response),isPdf=new URL(url).pathname.toLowerCase().endsWith('.pdf');let content=bytes;
  if(isPdf){if(new TextDecoder().decode(bytes.slice(0,5))!=='%PDF-')throw new Error('Expected a PDF; review the response');}
  else{
   const html=new TextDecoder().decode(bytes);
   const required=source.institutionId==='nwu'?(new URL(url).pathname.endsWith('/apply')?'Applications are closed':'Chemical Engineering'):source.kind==='applications'?'2027':source.url.includes('entry-requirements')?'Admission Points Score':source.url.includes('additional-requirements')?'Additional requirements':'Engineering';
   if(!html.toLowerCase().includes(required.toLowerCase()))throw new Error('Expected source content was not found');
   content=new TextEncoder().encode(html.replace(/<script[\s\S]*?<\/script>/gi,' ').replace(/<style[\s\S]*?<\/style>/gi,' ').replace(/<!--[\s\S]*?-->/g,' ').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim());
  }
  const sha256=createHash('sha256').update(content).digest('hex');
  return {url,finalUrl:current,sha256,bytes:bytes.length,status:baseline[url]===sha256?'unchanged':baseline[url]?'changed_review_required':'baseline_review_required'};
 }catch(error){return {url,status:'unavailable_review_required',error:String(error.message).slice(0,180)};}
}
const results=new Array(sources.length);
// At most one outstanding request per institution; no retry of restricted URLs.
const groups=new Map();sources.forEach((source,index)=>groups.set(source.institutionId,[...(groups.get(source.institutionId)??[]),index]));
await Promise.all([...groups.values()].map(async indexes=>{for(const index of indexes)results[index]=await check(sources[index]);}));
const report={checkedAt:new Date().toISOString(),automaticPublication:false,reviewRequired:results.some(row=>row.status!=='unchanged'),sources:results};
const output=path.join(project,'outputs/catalogue-source-review.json');await fs.mkdir(path.dirname(output),{recursive:true});await fs.writeFile(output,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({sources:results.length,reviewRequired:report.reviewRequired,counts:results.reduce((a,row)=>(a[row.status]=(a[row.status]??0)+1,a),{})}));
if(report.reviewRequired)console.log('::warning::Catalogue source review is required. Review the artifact; no admission data was changed.');
