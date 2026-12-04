const api=globalThis.browser??globalThis.chrome;
// First-party approval bridge only; never listens on external institutions.
window.addEventListener('message',event=>{
 if(event.source!==window||event.origin!==location.origin||location.origin!=="https://coursecompass-sa.thletsholo2.chatgpt.site"||location.pathname!=="/applications/assistant")return;
 if(!['CC_COMPANION_PAIRED','CC_COMPANION_GRANT'].includes(event.data?.type))return;
 api.runtime.sendMessage(event.data).catch(()=>{});
});
