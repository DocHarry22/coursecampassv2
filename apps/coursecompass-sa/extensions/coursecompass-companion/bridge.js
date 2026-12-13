const api=globalThis.browser??globalThis.chrome;
window.addEventListener("message",async event=>{
 if(event.source!==window||event.origin!==location.origin||location.origin!=="https://coursecompass-sa.thletsholo2.chatgpt.site"||location.pathname!=="/applications/assistant")return;
 const m=event.data;
 if(!["CC_PAIR_REQUEST","CC_COMPANION_PAIRED","CC_COMPANION_GRANT"].includes(m?.type))return;
 try{
   const response=await api.runtime.sendMessage(m);
   if(m.type==="CC_PAIR_REQUEST"&&response?.ok)window.postMessage({type:"CC_PAIR_READY",deviceId:m.deviceId,deviceKey:response.deviceKey,until:response.until},location.origin);
   if(m.type==="CC_COMPANION_GRANT"&&response?.ok)window.postMessage({type:"CC_GRANT_RECEIVED",id:m.payload.id},location.origin);
 }catch{/* An unavailable helper leaves the first-party manual option intact. */}
});
