const api=globalThis.browser??globalThis.chrome;
const site="https://coursecompass-sa.thletsholo2.chatgpt.site";
api.storage.session.setAccessLevel?.({accessLevel:"TRUSTED_CONTEXTS"});
api.runtime.onMessage.addListener((msg,sender,reply)=>{
 if(!sender.tab?.url||sender.frameId>0)return;
 const source=new URL(sender.tab.url);
 if(source.origin!==site||source.pathname!=="/applications/assistant"||source.searchParams.get("view")!=="pair")return;
 (async()=>{
   const s=await api.storage.session.get(null);
   if(!s.deviceId||msg.deviceId!==s.deviceId)throw Error();
   if(msg.type==="CC_PAIR_REQUEST"){
     if(source.searchParams.get("pair")!==s.deviceId||s.paired||!(s.requestUntil>Date.now()))throw Error();
     reply({ok:true,deviceKey:s.deviceKey,until:s.requestUntil});
     return;
   }
   if(msg.type==="CC_COMPANION_PAIRED"){
     const until=Date.parse(msg.expiresAt);
     if(!(s.requestUntil>Date.now())||!(until>Date.now())||s.paired)throw Error();
     await api.storage.session.set({paired:true,until:Math.min(until,Date.now()+600000)});
   }else if(msg.type==="CC_COMPANION_GRANT"){
     const p=msg.payload,adapter=p?.adapter;
     if(!s.paired||!(s.until>Date.now())||!["course","funding"].some(kind=>
       adapter?.id==="simulation-"+kind+"-v1"&&adapter.fingerprint==="cc-simulation-"+kind+"-v1"&&
       adapter.url===site+"/applications/simulation?kind="+kind)||
       !p.keys?.length||!(Date.parse(p.expiresAt)>Date.now())||Date.parse(p.expiresAt)>s.until)throw Error();
     await api.storage.session.set({grant:p});
   }else throw Error();
   reply({ok:true});
 })().catch(()=>reply({ok:false}));
 return true;
});
