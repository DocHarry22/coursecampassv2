"use client";
import Link from "next/link";
import {useEffect,useState,useRef,useCallback} from "react";
import {Smartphone,Laptop,ShieldCheck} from "lucide-react";
import {FeatureGate} from "@/app/components/access/FeatureGate";
import {getFeatureAccess,planInfo,type Access} from "@/lib/access/policy";
import {releaseText} from "@/lib/access/directory";
import {availableValues,practiceTarget,mobilePath,fieldLabels,type FillKey,type Snapshot} from "@/lib/applications/assisted/model";

type Device={id:string;name:string;mobile:boolean;revoked_at:string|null;expiresAt:string};
type Offer={deviceId:string;deviceKey:string;until:number};
type Kind="course"|"funding";
type Plan={id:string;channel:string;snapshot:Snapshot};
type Grant={id:string;grant:string;adapter:ReturnType<typeof practiceTarget>;expiresAt:string;keys:FillKey[]};
type List={plans:Plan[];devices:Device[];pending:{id:string;device_id:string;channel:string;expires_at:string}[]};
type Values=Partial<Record<FillKey,string>>;
const endpoint="/api/v1/me/application-companion";
const time=(iso:string)=>new Intl.DateTimeFormat("en-ZA",{timeStyle:"medium",timeZone:"Africa/Johannesburg"}).format(new Date(iso))+" SAST";
const retry="The session was interrupted. Check your sessions before starting again, or continue manually.";
const capable=()=>window.isSecureContext&&typeof crypto!=="undefined"&&typeof crypto.randomUUID==="function"&&typeof crypto.getRandomValues==="function"&&typeof AbortSignal!=="undefined"&&typeof AbortSignal.timeout==="function";
async function send<T>(body?:object,key?:string):Promise<T>{
 const r=await fetch(key?"/api/v1/application-companion/redeem":body?endpoint:endpoint+"?practice=1",{
   cache:"no-store",redirect:"error",signal:typeof AbortSignal!=="undefined"&&AbortSignal.timeout?AbortSignal.timeout(12000):undefined,
   ...(body?{method:"POST",headers:{"Content-Type":"application/json",...(key?{Authorization:"Bearer "+key}:{})},body:JSON.stringify(body)}:{})
 });
 const b=await r.json();
 if(!r.ok||b.data?.simulation)throw Error(b.error?.message??retry);
 return b.data;
}
const decline=(id:string)=>fetch(endpoint,{method:"POST",keepalive:true,headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"revoke",kind:"device",id})}).catch(()=>undefined);
const fresh=():Offer=>({deviceId:crypto.randomUUID(),deviceKey:Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,"0")).join(""),until:Date.now()+120000});

export function PracticeDesk({access,mobile,requested}:{access:Access;mobile:boolean;requested:string}){
 const id=mobile?"mobile_application_companion":"paired_application_companion";
 const check=getFeatureAccess(access,id),paired=getFeatureAccess(access,"paired_application_companion").allowed;
 return <div className="cc-lab" data-policy={access.policy?.version} data-pairing={paired} data-decision={check.reason}>
   <header><strong>{mobile?<Smartphone aria-hidden/>:<Laptop aria-hidden/>} Test only · {access.benefits.includes(id)?"Account benefit":planInfo(check.minimumPlan).name} · {releaseText[check.status]}</strong>
     <h1>{mobile?"Prepare on mobile":"Pair a test browser"}</h1>
     <p>{mobile?"Practise selecting answers for a fictional form in this tab. No app or extension is needed.":"Link the test extension you opened, then select answers for a fictional practice page."}</p>
   </header>
   <nav aria-label="Application help"><Link href="/applications/simulation?kind=course">Practise manually for free</Link><Link href="/product/devices">Check supported devices</Link><Link href="/applications/assistant">Preparation tools</Link></nav>
   {!check.allowed&&<section><FeatureGate id={id} access={access}/></section>}
   {access.simulation?<section><h2>Read-only inspection</h2><p>Fictional example · Demo Learner · DEMO-ENG. No pairing, approvals or account records in administrator preview.</p></section>:
     <Session mobile={mobile} requested={requested} allowed={check.allowed}/>}
 </div>;
}

export function Session({mobile,requested,allowed}:{mobile:boolean;requested:string;allowed:boolean}){
 const [list,setList]=useState<List|null>(null),[supported,support]=useState<boolean|null>(null);
 const [offer,propose]=useState<Offer|null>(null),[device,pair]=useState<Offer|null>(null);
 const [plan,select]=useState<Plan|null>(null),[keys,choose]=useState<FillKey[]>([]),[confirm,agree]=useState(false);
 const [grant,issue]=useState<Grant|null>(null),[copied,show]=useState<Values|null>(null);
 const [busy,wait]=useState(false),[message,say]=useState(""),[error,fail]=useState(""),[now,tick]=useState(0);
 const [received,ack]=useState(""),[dismissed,dismiss]=useState(false);
 const epoch=useRef(0),local=useRef(""),heading=useRef<HTMLHeadingElement>(null);
 const kind:Kind=plan?.channel==="simulation-funding"?"funding":"course";
 const values=plan?availableValues(plan.snapshot):{};
 const target=practiceTarget("https://coursecompass.invalid",kind,mobile);
 const active=device&&device.until>now;
 const permission=active&&grant&&Date.parse(grant.expiresAt)>now?grant:null;
 const clear=useCallback(()=>{issue(null);show(null);agree(false);choose([]);select(null);ack("");},[]);
 const stop=useCallback(()=>{epoch.current++;local.current="";clear();pair(null);propose(null);wait(false);say("");},[clear]);
 const refresh=useCallback(async()=>{
   const serial=epoch.current;
   try{
     const d=await send<List>();
     if(serial!==epoch.current)return;
     if(local.current&&!d.devices.some(x=>x.id===local.current&&!x.revoked_at&&Date.parse(x.expiresAt)>Date.now())){
       stop();say("This device session ended. Pair again to start another review.");
     }
     setList(d);fail("");
     issue(previous=>previous&&!d.pending.some(p=>p.id===previous.id)?null:previous);
   }catch{if(serial===epoch.current){stop();setList(null);fail(retry);}}
 },[stop]);
 useEffect(()=>{
   const detach=()=>{epoch.current++;if(mobile&&local.current)void decline(local.current);};
   const init=window.setTimeout(()=>{
     const ok=capable();support(ok);tick(Date.now());void refresh();
     if(!ok||!allowed)return;
     if(mobile)propose(fresh());
     else if(requested)window.postMessage({type:"CC_PAIR_REQUEST",deviceId:requested},location.origin);
   },0);
   const update=window.setInterval(()=>tick(Date.now()),1000);
   function receive(e:MessageEvent){
     if(mobile||!allowed||e.origin!==location.origin||e.source!==window||document.hidden)return;
     const m=e.data;
     if(m?.type==="CC_PAIR_READY"&&requested&&m.deviceId===requested&&m.until>Date.now()&&m.until<=Date.now()+120000&&/^[a-f0-9]{64}$/.test(m.deviceKey))
       propose({deviceId:requested,deviceKey:m.deviceKey,until:m.until});
     if(m?.type==="CC_GRANT_RECEIVED"&&typeof m.id==="string")ack(m.id);
   }
   function leave(){
     if(mobile&&local.current)void decline(local.current);
     stop();dismiss(true);setList(null);say("Review interrupted. Check your sessions and start a fresh review. Nothing was submitted.");
   }
   function resume(){if(!document.hidden)void refresh();}
   function visibility(){if(document.hidden){if(mobile)leave();else agree(false);}else resume();}
   window.addEventListener("message",receive);window.addEventListener("pagehide",leave);
   window.addEventListener("pageshow",resume);window.addEventListener("offline",leave);window.addEventListener("online",resume);
   document.addEventListener("visibilitychange",visibility);
   return ()=>{detach();
     window.clearTimeout(init);window.clearInterval(update);
     window.removeEventListener("message",receive);window.removeEventListener("pagehide",leave);
     window.removeEventListener("pageshow",resume);window.removeEventListener("offline",leave);window.removeEventListener("online",resume);
     document.removeEventListener("visibilitychange",visibility);};
 },[mobile,requested,allowed,refresh,stop]);
 useEffect(()=>{if(device||plan||grant||copied)heading.current?.focus();},[device,plan,grant,copied]);
 async function run(task:(current:()=>boolean)=>Promise<void>){
   if(busy)return;
   const n=++epoch.current,current=()=>n===epoch.current;
   wait(true);say("");fail("");
   try{await task(current);}
   catch(e){if(current()){agree(false);issue(null);fail(e instanceof Error&&e.name==="Error"?e.message:retry);}}
   finally{if(current())wait(false);}
 }
 function connect(){
   if(!offer||offer.until<=now||!allowed||document.hidden)return;
   void run(async current=>{
     const r=await send<{expiresAt:string}>({action:"pair",deviceId:offer.deviceId,deviceKey:offer.deviceKey,
       name:mobile?"Mobile practice tab":"Test browser",mobile,consent:true});
     if(!current()||document.hidden||Date.now()>=offer.until){void decline(offer.deviceId);if(current())fail("Pairing interrupted. Start a new request.");return;}
     local.current=offer.deviceId;pair({...offer,until:Date.parse(r.expiresAt)});propose(null);clear();
     if(!mobile)window.postMessage({type:"CC_COMPANION_PAIRED",deviceId:offer.deviceId,expiresAt:r.expiresAt},location.origin);
     say("Paired. No answers transferred or submitted.");await refresh();
   });
 }
 function example(k:Kind){
   clear();void run(async current=>{
     const saved=list?.plans.find(p=>p.channel==="simulation-"+k);
     const sample=saved??await send<Plan>({action:"simulation",kind:k});
     if(current()){select({...sample,channel:"simulation-"+k});if(!saved)await refresh();}
   });
 }
 function approve(){
   if(!device||!plan||!confirm||!keys.length||document.hidden||device.until<=now)return;
   void run(async current=>{
     const g=await send<Grant>({action:"grant",deviceId:device.deviceId,planId:plan.id,keys,simulation:kind,sharingConsent:confirm,syntheticOnly:true});
     if(!current()||document.hidden){void send({action:"revoke",kind:"permission",id:g.id}).catch(()=>{});if(current()){agree(false);fail(retry);}return;}
     issue(g);agree(false);
     if(!mobile)window.postMessage({type:"CC_COMPANION_GRANT",deviceId:device.deviceId,payload:g},location.origin);
     say("Permission issued. No transfer or submission confirmed.");await refresh();
   });
 }
 function transfer(){
   if(!mobile||!permission||!device||!confirm)return;
   void run(async current=>{
     function matches(){
       return !document.hidden&&current()&&Date.now()<Math.min(device!.until,Date.parse(permission!.expiresAt))
         &&location.href===location.origin+mobilePath&&permission!.adapter.url===location.href
         &&permission!.adapter.fingerprint===target.fingerprint&&keys.join()===permission!.keys.join();
     }
     if(!matches())throw Error(retry);
     const d=await send<{adapter:Grant["adapter"];values:Values;synthetic:boolean;submittedToProvider:boolean}>({
       url:location.href,deviceId:device.deviceId,grant:permission.grant,keys,consent:confirm,fingerprint:target.fingerprint},device.deviceKey);
     if(!matches()||!d.synthetic||d.submittedToProvider!==false||d.adapter.fingerprint!==target.fingerprint||d.adapter.url!==location.href||
        keys.length!==Object.keys(d.values).length||keys.some(k=>d.values[k]!==values[k]))throw Error(retry);
     issue(null);agree(false);show(d.values);say("Answers copied to this practice form only. Nothing was submitted.");await refresh();
   });
 }
 function revoke(type:"permission"|"device",id:string){
   void run(async current=>{
     await send({action:"revoke",kind:type,id});
     if(!current())return;
     if(type==="device"&&device?.deviceId===id){pair(null);local.current="";clear();}
     if(type==="permission"&&grant?.id===id)clear();
     say(type==="device"?"Session revoked.":"Permission cancelled. No further transfer is possible.");await refresh();
   });
 }
 const controls=allowed&&supported&&list;
 return <>
   <div aria-live="polite" role="status">{message}</div>
   {error&&<aside role="alert">{error} <button disabled={busy} onClick={()=>void refresh()}>Check sessions</button></aside>}
   {allowed&&supported===false&&<aside>This browser cannot start a secure review. <Link href="/applications/simulation?kind=course">Use manual practice</Link>.</aside>}
   {controls&&!active&&<section><h2>1. Confirm the device</h2>
     <p>Pairing lasts 10 minutes. Each approval works once for up to 5 minutes. No login details or verification codes are needed.</p>
     {device&&<p>Session expired. Review again before transferring any answers.</p>}
     {offer&&offer.until>now&&!dismissed?<><strong>{mobile?"Mobile practice tab":"Test extension"} · {offer.deviceId.slice(0,8)}</strong>
       <p>{mobile?"Allow this tab to receive fictional answers. Leaving it ends the mobile review.":"Check that the device ID matches the open extension. Decline any request you did not start."}</p>
       <button className="go" disabled={busy} onClick={()=>connect()}>Pair this {mobile?"tab":"browser"}</button>
       <button disabled={busy} onClick={()=>{propose(null);dismiss(true);say("Pairing declined. No answers were transferred.");}}>Decline</button></>:
       mobile?<button className="go" disabled={busy} onClick={()=>{stop();dismiss(false);propose(fresh());}}>Start new mobile review</button>:
       <p>Open the <Link href="/product/devices">test extension</Link> and choose Pair this session. Requests expire in two minutes. If interrupted, start again from the extension.</p>}
   </section>}
   {controls&&active&&<section><strong><ShieldCheck aria-hidden/> Paired · {device.deviceId.slice(0,8)} · ends {time(new Date(device.until).toISOString())}</strong>
     {!plan?<><h2 tabIndex={-1} ref={heading}>2. Choose a fictional form</h2>
       <p>Use a saved fictional example or create a new one. No private profile is included.</p>
       <button disabled={busy} onClick={()=>example("course")}>Course practice</button><button disabled={busy} onClick={()=>example("funding")}>Funding practice</button></>:
     copied?<><h2 ref={heading} tabIndex={-1}>Practice form · {target.recipient}</h2>
       <div data-cc-mobile={target.fingerprint}>{keys.map(k=><label key={k}>{fieldLabels[k]}<input readOnly value={copied[k]}/></label>)}</div>
       <button onClick={clear}>Clear and practise again</button></>:
     permission?<><h2 ref={heading} tabIndex={-1}>4. Check the transfer</h2><p>{target.recipient} · expires {time(permission.expiresAt)}</p>
       <ul>{keys.map(k=><li key={k}>{fieldLabels[k]} · {values[k]}</li>)}</ul>
       {mobile?<><label><input type="checkbox" checked={confirm} disabled={busy} onChange={e=>agree(e.target.checked)}/>Copy only these answers into this tab’s fictional form.</label>
         <button className="go" disabled={busy||!confirm} onClick={()=>transfer()}>Copy selected answers</button></>:
         <p>{received===permission.id?"Extension received the approval. Open the practice page from the extension, preview and confirm each field there.":"No extension receipt yet. If the helper is unavailable, cancel this approval and practise manually."} Check the form itself for a successful transfer. For another page, approve a new selection.</p>}
       <button disabled={busy} onClick={()=>revoke("permission",permission.id)}>Cancel approval</button></>:
     grant?<><h2>Permission expired</h2><button onClick={clear}>Review again</button></>:
     <><h2 ref={heading} tabIndex={-1}>3. Select answers</h2><p>{target.recipient} · {kind==="course"?"Demo engineering course":"Annual gross income for the fictional learner and guardian"}</p>
       <fieldset disabled={busy}><legend>Choose each field to approve</legend>{target.fields.map(({key:k,label})=>values[k]&&<label key={k}>
         <input type="checkbox" checked={keys.includes(k)} onChange={()=>{agree(false);choose(keys.includes(k)?keys.filter(x=>x!==k):[...keys,k]);}}/>
         <span>{label}<b>{values[k]}</b></span></label>)}</fieldset>
       <label><input type="checkbox" checked={confirm} disabled={busy||!keys.length} onChange={e=>agree(e.target.checked)}/>I approve only these {keys.length} fictional answers for this device and form.</label>
       <button disabled={busy||!confirm||!keys.length} className="go" onClick={()=>approve()}>Approve selected fields</button><button disabled={busy} onClick={clear}>Cancel selection</button></>}
     <button disabled={busy} onClick={()=>revoke("device",device.deviceId)}>Revoke this session</button>
   </section>}
   <section><h2>My sessions and approvals</h2>
     <p>Cancel a pending approval or revoke a device even after a plan change. This stops future access. It cannot recall answers already copied.</p>
     <button disabled={busy} onClick={()=>void refresh()}>Refresh sessions</button>
     {!list&&!error&&<p>Checking sessions…</p>}
     {list&&!list.devices.length&&<p>No paired sessions yet.</p>}
     {list?.pending.map(p=>Date.parse(p.expires_at)>now&&<article key={p.id}>Pending · {p.channel==="simulation-course"?"Course":"Funding"} · {p.device_id.slice(0,8)} · until {time(p.expires_at)}
       <button disabled={busy} onClick={()=>revoke("permission",p.id)}>Cancel pending approval</button></article>)}
     {list?.devices.map(d=><article key={d.id}>{d.name} · {d.id.slice(0,8)} · {d.revoked_at?"Revoked":Date.parse(d.expiresAt)<=now?"Expired":<>Ends {time(d.expiresAt)} <button disabled={busy} onClick={()=>revoke("device",d.id)}>Revoke device</button></>}</article>)}
   </section>
 </>;
}
