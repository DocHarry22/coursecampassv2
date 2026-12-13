import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync,writeFileSync} from "node:fs";
import {parseHTML} from "linkedom";
import {user,site,me,redeem,call,read,permission} from "./assistance-fixture.mjs";

// Exercise the actual unpacked scripts with simulated browser APIs and the built Worker.
// The packaging check compares both archives byte for byte with these scripts.
const src=n=>readFileSync("extensions/coursecompass-companion/"+n,"utf8");
const evidence=[];
for(const kind of ["course","funding"])test("Stage 13 · extension pairing, revoke between preview and fill, fresh transfer · "+kind,async()=>{
 const h=await user("browser-"+kind,"ultra");
 let listener,source,pageUrl,submitted=0,external=0,tabId=9;
 const storage={},requests=[],messages=[];
 const session={
   get:async()=>({...storage}),set:async v=>Object.assign(storage,v),
   remove:async keys=>keys.forEach(k=>delete storage[k]),clear:async()=>Object.keys(storage).forEach(k=>delete storage[k])
 };
 const onMessage=(msg)=>new Promise(resolve=>{
   const handled=listener(msg,{tab:{url:source},frameId:0},resolve);
   if(!handled)resolve(null);
 });
 const {document}=parseHTML(src("popup.html"));
 const practice=(await call("/applications/simulation?kind="+kind,{}));
 const page=parseHTML(await practice.text());
 const form=page.document.querySelector("form[data-cc-simulation]");
 form.addEventListener("submit",e=>{e.preventDefault();submitted++;});
 const field=name=>form.querySelector('[name="'+name+'"]');
 field("surname").value="Existing";
 const context=vm.createContext({document:page.document,Event:page.Event,location:{get href(){return pageUrl;}}});
 const api={storage:{session},runtime:{onMessage:{addListener:fn=>{listener=fn;}},sendMessage:onMessage},
   tabs:{create:async({url})=>{
     if(!url.startsWith(site+"/")){external++;throw Error("No external pages");}
     if(url.includes("/assistant?"))source=url;else pageUrl=url;
   },query:async()=>[{id:tabId,url:pageUrl}]},
   scripting:{executeScript:async q=>{
     assert.equal(q.target.tabId,tabId);
     if(q.files){vm.runInContext(src("engine.js"),context);return [{result:null}];}
     context.args=q.args;
     return [{result:vm.runInContext("("+q.func.toString()+")(...args)",context)}];
   }}};
 vm.runInNewContext(src("background.js"),{browser:api,URL,Date});
 const fetch=async(url,opts)=>{
   if(url!==site+redeem){external++;throw Error("No external requests");}
   assert.equal(opts.credentials,"omit");assert.equal(opts.redirect,"error");
   const result=await call(redeem,{authorization:opts.headers.Authorization},JSON.parse(opts.body));
   requests.push(result.status);
   return result;
 };
 vm.runInNewContext(src("popup.js"),{browser:api,document,crypto,fetch});
 const click=id=>document.getElementById(id).onclick();
 await click("pair");
 const location=new URL(source),deviceId=location.searchParams.get("pair");
 assert.equal(deviceId,storage.deviceId);assert.equal(location.hash,"");
 assert.ok(!source.includes(storage.deviceKey));
 const window={addEventListener:(_,fn)=>{window.bridge=fn;},postMessage:(m,o)=>{assert.equal(o,site);messages.push(m);}};
 vm.runInNewContext(src("bridge.js"),{browser:api,location,window});
 const bridge=data=>window.bridge({source:window,origin:site,data});
 await bridge({type:"CC_PAIR_REQUEST",deviceId});
 assert.equal(messages[0].type,"CC_PAIR_READY");assert.equal(messages[0].deviceKey,storage.deviceKey);
 const op={action:"pair",deviceId,deviceKey:messages[0].deviceKey,consent:true,name:"Test browser"};
 const accepted=await read(await call(me,h,op));
 await bridge({type:"CC_COMPANION_PAIRED",deviceId,expiresAt:accepted.expiresAt});
 assert.equal(storage.paired,true);assert.equal(requests.length,0);assert.equal(accepted.transferred,false);
 async function preview(){
   const {g}=await permission(h,op,kind);
   await bridge({type:"CC_COMPANION_GRANT",deviceId,payload:g});
   assert.equal(messages.at(-1).id,g.id);await click("open");
   assert.equal(pageUrl,site+"/applications/simulation?kind="+kind);
   await click("preview");
   const fields=document.querySelectorAll("#fields input");
   assert.equal(fields.length,2);assert.equal(fields[1].disabled,true);
   fields[0].setAttribute("checked","");document.getElementById("consent").checked=true;
   assert.equal(storage.values,undefined);
   return g;
 }
 const first=await preview();
 assert.equal(requests.length,0);
 await read(await call(me,h,{action:"revoke",kind:"permission",id:first.id}));
 await click("fill");assert.deepEqual(requests,[403]);assert.equal(field("givenNames").value,"");
 await preview();await click("fill");
 assert.deepEqual(requests,[403,200]);assert.equal(field("givenNames").value,"Demo");assert.equal(field("surname").value,"Existing");
 assert.equal(submitted,0);assert.equal(external,0);
 assert.equal(storage.values,undefined);assert.equal(storage.grant,undefined);
 await click("fill");assert.equal(requests.length,2);
 await click("clear");assert.deepEqual(storage,{});
 evidence.push({kind,environment:"Simulated browser APIs, actual extension scripts and built site routes",paired:true,previewRequests:0,redemptionStatuses:requests,approvedFieldsCopied:1,existingAnswerPreserved:true,externalRequests:external,formSubmissions:submitted,result:"PASS"});
 if(kind==="funding"&&process.env.CC_RESULTS)writeFileSync(process.env.CC_RESULTS+"/extension-actions.json",JSON.stringify(evidence,null,2));
});
