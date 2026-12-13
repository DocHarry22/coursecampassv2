const api=globalThis.browser??globalThis.chrome;
const site="https://coursecompass-sa.thletsholo2.chatgpt.site",$=id=>document.getElementById(id);
let preview=null;
const say=t=>$("status").textContent=t;
function reset(){preview=null;$("fields").replaceChildren();$("consent").checked=false;}
async function state(){
 const s=await api.storage.session.get(null);
 if(!s.paired||!(s.until>Date.now())||!s.grant||!(Date.parse(s.grant.expiresAt)>Date.now())){
   reset();await api.storage.session.remove(["grant","values"]);
   throw Error("Permission changed or expired. Pair and review the fields again.");
 }
 if(!["course","funding"].some(kind=>s.grant.adapter.url===site+"/applications/simulation?kind="+kind&&s.grant.adapter.fingerprint==="cc-simulation-"+kind+"-v1"))throw Error("Unsupported target. Continue manually.");
 return s;
}
async function active(){return (await api.tabs.query({active:true,currentWindow:true}))[0];}
function run(id,fn){$(id).onclick=async()=>{try{await fn();}catch(e){reset();say(e.message||"Interrupted. Check your session and start again.");}};}
run("pair",async()=>{
 reset();await api.storage.session.clear();
 const deviceId=crypto.randomUUID(),deviceKey=Array.from(crypto.getRandomValues(new Uint8Array(32))).map(x=>x.toString(16).padStart(2,"0")).join("");
 await api.storage.session.set({deviceId,deviceKey,requestUntil:Date.now()+120000});
 say("Match device "+deviceId.slice(0,8)+" on CourseCompass within two minutes.");
 await api.tabs.create({url:site+"/applications/assistant?view=pair&pair="+deviceId});
});
run("open",async()=>{const s=await state();await api.tabs.create({url:s.grant.adapter.url});});
async function inspect(tab,adapter){
 await api.scripting.executeScript({target:{tabId:tab.id},files:["engine.js"]});
 const [result]=await api.scripting.executeScript({target:{tabId:tab.id},func:a=>globalThis.CourseCompassFill.inspect(document,a,location.href)
   .map(f=>({key:f.key,label:f.label,occupied:!!f.current})),args:[adapter]});
 return result.result;
}
run("preview",async()=>{
 reset();
 const s=await state(),tab=await active(),a=s.grant.adapter;
 if(tab.url!==a.url)throw Error("Open the approved practice page first.");
 const fields=await inspect(tab,a);
 preview={tabId:tab.id,adapter:a,grantToken:s.grant.grant,deviceId:s.deviceId};
 let count=0;
 for(const f of fields){
   if(!s.grant.keys.includes(f.key))continue;
   const label=document.createElement("label"),check=document.createElement("input");
   check.type="checkbox";check.value=f.key;check.checked=false;check.disabled=f.occupied;
   check.onchange=()=>{$("consent").checked=false;};
   if(!f.occupied)count++;
   label.append(check,document.createTextNode(f.label+(f.occupied?" — existing answer preserved":"")));
   $("fields").append(label);
 }
 say(count?"Select fields for this page. Only the fictional values you reviewed in CourseCompass are available.":"No eligible empty fields on this page. Continue manually or check the next page.");
});
run("fill",async()=>{
 if(!preview||!$("consent").checked){say("Preview and approve selected fields first.");return;}
 const p=preview,s=await state();
 if(s.grant.grant!==p.grantToken||s.deviceId!==p.deviceId)throw Error("Permission changed. Preview again.");
 const tab=await active();
 if(tab.id!==p.tabId||tab.url!==p.adapter.url)throw Error("Application tab changed. Preview again.");
 const keys=[...$("fields").querySelectorAll("input:checked")].filter(x=>!x.disabled).map(x=>x.value);
 if(!keys.length)throw Error("Choose at least one field.");
 const fresh=await inspect(tab,p.adapter);
 if(keys.some(k=>!fresh.some(f=>f.key===k&&!f.occupied))||preview!==p||!$("consent").checked)throw Error("Selection changed. Preview again.");
 reset();
 const r=await fetch(site+"/api/v1/application-companion/redeem",{method:"POST",credentials:"omit",cache:"no-store",redirect:"error",
   headers:{"Content-Type":"application/json",Authorization:"Bearer "+s.deviceKey},
   body:JSON.stringify({deviceId:s.deviceId,grant:s.grant.grant,url:tab.url,keys,consent:true,fingerprint:p.adapter.fingerprint})});
 const b=await r.json();
 if(!r.ok)throw Error(b.error.message);
 const final=await state(),current=await active();
 if(final.grant.grant!==p.grantToken||final.deviceId!==p.deviceId||current.id!==p.tabId||current.url!==p.adapter.url||
    b.data?.synthetic!==true||b.data.submittedToProvider!==false||b.data.adapter.url!==current.url||b.data.adapter.fingerprint!==p.adapter.fingerprint)
    throw Error("Target or permission changed. Approve again.");
 await api.storage.session.remove(["grant","values"]);
 const [result]=await api.scripting.executeScript({target:{tabId:tab.id},func:(a,v,k,until)=>{
   if(Date.now()>=until)throw Error("Permission expired.");
   return globalThis.CourseCompassFill.fill(document,a,location.href,v,k);
 },args:[b.data.adapter,b.data.values,keys,Math.min(s.until,Date.parse(s.grant.expiresAt))]});
 say(result.result.filled.length+" fields filled. Check the fictional form. Nothing was submitted. Approve again for another page.");
});
run("clear",async()=>{reset();await api.storage.session.clear();say("Session cleared. Revoke the helper in CourseCompass to stop server access.");});
api.storage.session.get(null).then(s=>{if(s.deviceId)say("Device "+s.deviceId.slice(0,8)+(s.paired&&s.until>Date.now()?" · Paired · Check field approval separately.":s.requestUntil>Date.now()?" · Check pairing request.":" · Expired. Pair again."));});
document.addEventListener("visibilitychange",()=>{if(document.hidden)reset();});
