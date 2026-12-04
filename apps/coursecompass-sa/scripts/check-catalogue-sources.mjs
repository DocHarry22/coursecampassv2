// Read-only monitor for the explicit NWU pilot source manifest. It never edits
// programme data, publishes a changed requirement or submits an application.
import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
const project = path.resolve(new URL('..',import.meta.url).pathname);
const records=JSON.parse(await fs.readFile(path.join(project,'lib/catalogue/pilot.json'),'utf8'));
const baseline=JSON.parse(await fs.readFile(path.join(project,'data/catalogue/source-baseline.json'),'utf8'));
const urls=[...new Set(records.flatMap(record=>record.sources.map(source=>source.url)))];
const allowed = value => { const u=new URL(value);return u.protocol==='https:' && (u.hostname==='nwu.ac.za'||u.hostname.endsWith('.nwu.ac.za')); };
async function check(url) {
 try {
  if(!allowed(url)) throw new Error('Source outside the approved NWU manifest');
  let current=url,response;
  for(let hops=0;hops<5;hops++){
   response=await fetch(current,{redirect:'manual',signal:AbortSignal.timeout(20000),headers:{'User-Agent':'CourseCompass source review monitor','Accept':'text/html,application/pdf'}});
   if(![301,302,303,307,308].includes(response.status)) break;
   const next=new URL(response.headers.get('location'),current).href;
   if(!allowed(next)) throw new Error('Redirect needs source review');current=next;
  }
  if(!response?.ok) throw new Error(`HTTP ${response?.status ?? 'unavailable'}`);
  const bytes=new Uint8Array(await response.arrayBuffer());
  if(bytes.length>20*1024*1024) throw new Error('Source exceeds monitoring size limit');
  if(new URL(url).pathname.endsWith('.pdf') && new TextDecoder().decode(bytes.slice(0,5))!=='%PDF-') throw new Error('Expected a PDF; review the response');
  const isPdf=new URL(url).pathname.endsWith('.pdf');
  let content=bytes;
  if(!isPdf){
    const html=new TextDecoder().decode(bytes);
    const required=new URL(url).pathname.endsWith('/apply')?'Applications are closed':'Chemical Engineering';
    if(!html.includes(required)) throw new Error('Expected catalogue content was not found');
    content=new TextEncoder().encode(html.replace(/<script[\s\S]*?<\/script>/gi,' ').replace(/<style[\s\S]*?<\/style>/gi,' ').replace(/<!--[\s\S]*?-->/g,' ').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim());
  }
  const sha256=createHash('sha256').update(content).digest('hex');
  return {url,finalUrl:current,sha256,bytes:bytes.length,status:baseline[url]===sha256?'unchanged':baseline[url]?'changed_review_required':'baseline_review_required'};
 } catch(error){return {url,status:'unavailable_review_required',error:String(error.message).slice(0,180)};}
}
const results=[];
for(const url of urls)results.push(await check(url));
const report={checkedAt:new Date().toISOString(),automaticPublication:false,reviewRequired:results.some(row=>row.status!=='unchanged'),sources:results};
const output=path.join(project,'outputs/catalogue-source-review.json');await fs.mkdir(path.dirname(output),{recursive:true});await fs.writeFile(output,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({sources:results.length,reviewRequired:report.reviewRequired,counts:results.reduce((a,row)=>(a[row.status]=(a[row.status]??0)+1,a),{})}));
