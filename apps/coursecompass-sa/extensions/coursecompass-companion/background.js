const api=globalThis.browser??globalThis.chrome;
const site="https://coursecompass-sa.thletsholo2.chatgpt.site";
api.storage.session.setAccessLevel?.({accessLevel:"TRUSTED_CONTEXTS"});
api.runtime.onMessage.addListener((msg,sender,reply)=>{
 if(!sender.tab?.url)return;const source=new URL(sender.tab.url);if(source.origin!==site||source.pathname!=="/applications/assistant")return;
 (async()=>{const state=await api.storage.session.get(['deviceId']);if(msg.deviceId!==state.deviceId)throw Error('Wrong helper');
 if(msg.type==='CC_COMPANION_PAIRED')await api.storage.session.set({paired:true});
 if(msg.type==='CC_COMPANION_GRANT'){const p=msg.payload;if(!p?.adapter?.id?.startsWith('simulation-')||new URL(p.adapter.url).origin!==site||!Number.isFinite(Date.parse(p.expiresAt))||Date.parse(p.expiresAt)<=Date.now())throw Error('Invalid permission');await api.storage.session.set({grant:p,values:null});}
 reply({ok:true});})().catch(()=>reply({ok:false}));return true;
});
