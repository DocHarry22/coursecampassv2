import { supportedWatches } from "@/lib/deadlines/server";
import { getD1,getRuntimeSetting,parseJson } from "@/db/runtime";
import sources from "./sources.json";
import { ensureFundingRelease,getFundingRecords } from "./server";
import { saDate } from "./model";
import {blockedSources,fundingMatches} from "@/lib/alerts/funding";
import {inserts} from "@/lib/alerts/store";
import {quiet,type Fact} from "@/lib/alerts/model";
const sourceMap=new Map(sources.map(s=>[s.id,s]));
const origins=new Set(sources.filter(s=>!s.id.startsWith("labs-")).map(s=>new URL(s.url).origin));
const hash=async(value:string)=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value)))).map(v=>v.toString(16).padStart(2,"0")).join("");
export function meaningfulText(html:string){const area=html.match(/<(?:main|article)\b[^>]*>([\s\S]*?)<\/(?:main|article)>/i)?.[1]??html;return area.replace(/<(script|style|nav|header|footer)\b[^>]*>[\s\S]*?<\/\1>/gi," ").replace(/<[^>]+>/g," ").replace(/&(?:nbsp|amp|quot|#39);/g," ").replace(/\s+/g," ").trim();}
export function discoverFundingLinks(html:string,base:string){const found=new Map<string,{url:string;title:string}>();for(const m of html.matchAll(/<a\b[^>]*href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)){try{const u=new URL(m[1].replaceAll("&amp;","&"),base);const title=meaningfulText(m[2]).slice(0,240);if(u.protocol!=="https:"||u.username||u.password||!/(bursar|scholarship|funding|financial.aid)/i.test(u.pathname+title)||/sign.?in|login|privacy|terms|facebook|twitter/i.test(u.pathname+u.hostname))continue;u.hash="";if(u.href===base)continue;found.set(u.href,{url:u.href,title:title||u.pathname.split("/").pop()||"Funding notice"});}catch{/* Non-web links are not discoveries. */}}return [...found.values()].slice(0,25);}
async function fetchSource(url:string,fetcher:typeof fetch){let target=url;for(let redirect=0;redirect<3;redirect++){if(!origins.has(new URL(target).origin))throw new Error("Redirect needs manual domain review.");const response=await fetcher(target,{redirect:"manual",signal:AbortSignal.timeout(10000),headers:{Accept:"text/html"}});if(response.status>=300&&response.status<400){const location=response.headers.get("location");if(!location)throw new Error("Redirect has no destination.");target=new URL(location,target).href;continue;}if(!response.ok)throw new Error(`Official source returned HTTP ${response.status}.`);if(!response.headers.get("content-type")?.includes("text/html"))throw new Error("Document needs manual review; HTML extraction is unavailable.");const reader=response.body?.getReader();if(!reader)throw new Error("Source body is unavailable.");const chunks:Uint8Array[]=[];let size=0;try{for(;;){const{done,value}=await reader.read();if(done)break;size+=value.length;if(size>800000){await reader.cancel();throw new Error("Source exceeds the bounded review size.");}chunks.push(value);}}finally{reader.releaseLock();}const buffer=new Uint8Array(size);let offset=0;for(const chunk of chunks){buffer.set(chunk,offset);offset+=chunk.length;}return new TextDecoder().decode(buffer);}throw new Error("Redirect limit reached; manual review required.");}

const discoveryQueries = [
  "South Africa bursary applications open closing date",
  "South Africa university scholarship student financial aid applications",
  "South Africa company bursary sponsorship student applications",
  "South Africa student loan accommodation residence funding applications",
];

async function discoverPublicFunding(
  database: ReturnType<typeof getD1>,
  fetcher: typeof fetch,
  now: Date,
) {
  const token = getRuntimeSetting("FUNDING_SEARCH_API_KEY");
  if (!token) return { status: "not_configured", queued: 0 };

  const storeResults = getRuntimeSetting("FUNDING_SEARCH_STORE_RESULTS") === "true";
  const mode = storeResults ? "queue" : "verify";
  const date = saDate(now);
  const prior = await database.prepare(
    "SELECT value_json FROM platform_settings WHERE key='funding:web-discovery'",
  ).first<{ value_json: string }>();
  const lastRun = parseJson<{ date?: string; mode?: string }>(prior?.value_json ?? "", {});
  if (lastRun.date === date && lastRun.mode === mode) {
    return { status: "already_checked_today", queued: 0 };
  }

  const day = Math.floor(Date.parse(date + "T00:00:00Z") / 86400000);
  const endpoint = new URL("https://api.search.brave.com/res/v1/web/search");
  endpoint.search = new URLSearchParams({
    q: discoveryQueries[day % discoveryQueries.length],
    country: "ALL",
    freshness: "pm",
    count: storeResults ? "20" : "1",
    text_decorations: "false",
  }).toString();

  let stage = "request";
  try {
    const response = await fetcher(endpoint, {
      redirect: "error",
      signal: AbortSignal.timeout(8000),
      headers: { Accept: "application/json", "X-Subscription-Token": token },
    });
    if (!response.ok) return { status: "http_" + response.status, queued: 0 };

    stage = "response";
    const payload = await response.json() as { web?: { results?: { url?: string; title?: string }[] } };
    stage = "queue";
    const statements = [];
    const at = now.toISOString();
    const candidates = storeResults ? (payload.web?.results ?? []).slice(0, 20) : [];
    for (const candidate of candidates) {
      if (typeof candidate.url !== "string" || typeof candidate.title !== "string") continue;
      const url = publicFundingCandidateUrl(candidate.url);
      const title = meaningfulText(candidate.title).slice(0, 240);
      if (!url || !title || !/(bursar|scholarship|funding|student.loan|financial.aid|sponsor)/i.test(title + new URL(url).pathname)) continue;
      if (sources.some(source => publicFundingCandidateUrl(source.url) === url)) continue;
      statements.push(database.prepare(
        "INSERT OR IGNORE INTO funding_discoveries(id,source_id,url,title,status,detected_at) VALUES(?,'web-search',?,?,'pending',?)",
      ).bind(await hash(url), url, title, at));
    }
    statements.push(database.prepare(
      "INSERT INTO platform_settings(key,value_json,updated_by_email,updated_at) VALUES('funding:web-discovery',?,'funding-monitor',?) ON CONFLICT(key) DO UPDATE SET value_json=excluded.value_json,updated_at=excluded.updated_at",
    ).bind(JSON.stringify({ date, mode }), at));
    const results = await database.batch(statements);
    return { status: storeResults ? "completed" : "connection_verified", queued: results.slice(0, -1).reduce((sum, result) => sum + (result.meta.changes ?? 0), 0) };
  } catch (error) {
    const timedOut = error instanceof Error && /^(AbortError|TimeoutError)$/.test(error.name);
    return { status: timedOut ? `search_${stage}_timeout` : `search_${stage}_error`, queued: 0 };
  }
}

export function publicFundingCandidateUrl(value: string): string | null {
  if (value.length > 2048) return null;
  try {
    const url = new URL(value);
    const labels = url.hostname.split(".");
    const suffix = labels.at(-1) ?? "";
    if (url.protocol !== "https:" || url.username || url.password || url.port ||
        labels.length < 2 || !/^[a-z][a-z0-9-]*$/i.test(suffix) ||
        /^(?:local|localhost|internal|invalid|test|onion)$/i.test(suffix)) return null;
    url.hash = "";
    for (const key of [...url.searchParams.keys()]) {
      if (/^(?:utm_.+|gclid|fbclid|msclkid)$/i.test(key)) url.searchParams.delete(key);
    }
    return url.href;
  } catch {
    return null;
  }
}

export async function createFundingNotifications(database=getD1(),now=new Date()){
 const rows=await getFundingRecords(database,now);
 const allowed=await supportedWatches(rows,database,now);
 const blocked=await blockedSources(database);
 const watches=await database.prepare("SELECT w.id,w.user_email,w.filters_json,h.start_hour AS start,h.end_hour AS end FROM funding_watches w JOIN user_accounts u ON u.email=w.user_email LEFT JOIN alert_hours h ON h.owner_id=u.id WHERE w.enabled=1 AND u.status='active'")
   .all<{id:string;user_email:string;filters_json:string;start:number|null;end:number|null}>();
 let created=0;
 for(const watch of watches.results){
  if(quiet({start:watch.start??0,end:watch.end??0},now))continue;
  const statements=[];
  for(const [id,event] of fundingMatches(rows,allowed,blocked,watch.filters_json)){
    const f=rows.find(r=>r.windows.some(w=>r.id+"-"+w.id===id))!;
    const w=f.windows.find(w=>f.id+"-"+w.id===id)!;
    const current:Fact={key:id,title:f.name,category:f.fundingType==="residence_support"?"residence":"funding",
      source:f.officialSourceUrl,checked:f.checkedOn,approved:f.checkedOn,intake:f.fundingYear!,href:event.href,
      scope:w.applicantGroup.replaceAll("_"," "),provider:f.provider,close:w.closesOn??"",at:w.closesAt??"",details:f.fundingType};
    statements.push(...inserts(database,watch.user_email,{id:watch.id},event.key,event.title,
      {current,type:"funding",observed:now.toISOString(),why:"Matches your Free funding watch. Confirm the window and prepare the required documents."}));
  }
  for(let i=0;i<statements.length;i+=40){
    const results=await database.batch(statements.slice(i,i+40));
    created+=results.reduce((n,x,j)=>n+(j%2===0?(x.meta.changes??0):0),0);
  }
 }
 return created;
}
export async function runFundingMonitor(database=getD1(),fetcher:typeof fetch=fetch,now=new Date(),limit=16){
 await ensureFundingRelease(database);const at=now.toISOString(),lease=crypto.randomUUID();
 const lock=await database.prepare("INSERT INTO platform_settings(key,value_json,updated_by_email,updated_at) VALUES('funding:monitor-lock',?,'funding-monitor',?) ON CONFLICT(key) DO UPDATE SET value_json=excluded.value_json,updated_at=excluded.updated_at WHERE platform_settings.updated_at < ?").bind(JSON.stringify({lease}),at,new Date(now.getTime()-300000).toISOString()).run();
 if(!lock.meta.changes)return{status:"already_running",checked:0};
 const report:{sourceId:string;status:string}[]=[];
 try{const due=await database.prepare("SELECT * FROM funding_source_checks WHERE next_check_at<=? AND status!='excluded' ORDER BY next_check_at,source_id LIMIT ?").bind(at,Math.min(16,Math.max(1,limit))).all<{source_id:string;url:string;fingerprint:string|null;status:string}>();
 for(let start=0;start<due.results.length;start+=4)await Promise.all(due.results.slice(start,start+4).map(async row=>{
  const known=sourceMap.get(row.source_id);if(!known||known.url!==row.url||known.id.startsWith("labs-")){report.push({sourceId:row.source_id,status:"excluded"});return;}
  let next=new Date(now.getTime()+86400000).toISOString();
  if(/\.pdf(?:\?|$)/i.test(row.url)){await database.prepare("UPDATE funding_source_checks SET checked_at=?,next_check_at=?,status='manual_review',error=? WHERE source_id=?").bind(at,new Date(now.getTime()+7*86400000).toISOString(),"PDF policy requires a document review; no automatic extraction or publication.",row.source_id).run();report.push({sourceId:row.source_id,status:"manual_review"});return;}
  try{const html=await fetchSource(row.url,fetcher),text=meaningfulText(html);if(text.length<120)throw new Error("Source content is too short to verify.");const fingerprint=await hash(text),changed=Boolean(row.fingerprint&&row.fingerprint!==fingerprint),state=changed||row.status==="changed"?"changed":"checked";
   if(/funza|mqa-renew|wits-faso|etdp-nwu|dsac|lg-call/.test(row.source_id))next=new Date(now.getTime()+6*3600000).toISOString();
   const statements=[database.prepare("UPDATE funding_source_checks SET fingerprint=COALESCE(fingerprint,?),checked_at=?,next_check_at=?,status=?,excerpt=?,error='' WHERE source_id=?").bind(fingerprint,at,next,state,JSON.stringify({text:text.slice(0,2500),observedFingerprint:fingerprint}),row.source_id)];
   // A reversion also needs explicit review while the previous comparison is unresolved.
   if(state==="changed")statements.push(database.prepare("INSERT OR IGNORE INTO approval_requests(id,queue_type,record_type,record_id,title,workflow_status,priority,submitted_by_email,notes_json,proposed_json,submitted_at,created_at,updated_at) VALUES(?,'funding_source_change','funding_source',?,?,'submitted','high','funding-monitor','[]',?,?,?,?)").bind(`funding-source:${row.source_id}:${fingerprint.slice(0,20)}`,row.source_id,`Review changed source: ${known.title}`,JSON.stringify({url:row.url,previousFingerprint:row.fingerprint,observedFingerprint:fingerprint}),at,at,at));
   for(const link of discoverFundingLinks(html,row.url))if(!sources.some(s=>s.url===link.url))statements.push(database.prepare("INSERT OR IGNORE INTO funding_discoveries(id,source_id,url,title,status,detected_at) VALUES(?,?,?,?,'pending',?)").bind(await hash(link.url),row.source_id,link.url,link.title,at));
   await database.batch(statements);report.push({sourceId:row.source_id,status:state});
  }catch(e){await database.prepare("UPDATE funding_source_checks SET checked_at=?,next_check_at=?,status=CASE WHEN status='changed' THEN 'changed' ELSE 'unavailable' END,error=? WHERE source_id=?").bind(at,new Date(now.getTime()+7*86400000).toISOString(),(e as Error).message.slice(0,300),row.source_id).run();report.push({sourceId:row.source_id,status:"unavailable"});}
 }));
 const discovery=await discoverPublicFunding(database,fetcher,now);
 const notifications=await createFundingNotifications(database,now);await database.prepare("INSERT INTO platform_settings(key,value_json,updated_by_email,updated_at) VALUES('funding:monitor-last',?,'funding-monitor',?) ON CONFLICT(key) DO UPDATE SET value_json=excluded.value_json,updated_at=excluded.updated_at").bind(JSON.stringify({checked:report.length,notifications,discovery,results:report,timezone:"Africa/Johannesburg",date:saDate(now)}),at).run();return{status:"completed",checked:report.length,notifications,discovery,results:report};
 }finally{await database.prepare("DELETE FROM platform_settings WHERE key='funding:monitor-lock' AND value_json=?").bind(JSON.stringify({lease})).run();}
}
