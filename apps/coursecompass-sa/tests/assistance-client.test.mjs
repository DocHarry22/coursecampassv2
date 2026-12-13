import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,writeFileSync} from "node:fs";
import {createRequire} from "node:module";
import {parseHTML} from "linkedom";
import React,{act} from "react";
import ts from "typescript";
import {catalogueFixture} from "./catalogue-fixture.mjs";
const native=createRequire(import.meta.url);
const f=catalogueFixture();
const {sqlite,load}=f;
const origin="https://coursecompass-sa.thletsholo2.chatgpt.site",here=origin+"/applications/assistant?view=mobile";
const api=load("app/api/v1/me/application-companion/route.ts");
const redeem=load("app/api/v1/application-companion/redeem/route.ts");
const client={};
const {outputText}=ts.transpileModule(readFileSync("app/applications/assistant/PracticeDesk.tsx","utf8"),{
 fileName:"PracticeDesk.tsx",compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}
});
new Function("exports","require",outputText)(client,s=>s==="next/link"?{__esModule:true,default:"a"}:s.startsWith("@/app/")?{}:s.startsWith("@/")?load(s.slice(2)+".ts"):native(s));
f.setSetting("COURSECOMPASS_PROFILE_KEY",Buffer.alloc(32,4).toString("base64"));
sqlite.exec("INSERT INTO user_accounts VALUES('lab','fictional@example.test','Synthetic','learner','active','now','now','now');INSERT INTO feature_grants(id,owner_id,plan,source) VALUES('qa','lab','ultra','test')");
f.setUser({id:"lab",email:"fictional@example.test"});
const total=table=>sqlite.prepare("SELECT count(*) AS n FROM "+table).get().n;
const steps=[],requests=[],widths=[360,390,1200];
for(const width of widths)test("Stage 13 · simulated mobile review at nominal "+width+" px · no layout engine",async t=>{
 const {window:dom,document}=parseHTML('<html><body><div id="root"></div></body></html>');
 document.hidden=false;
 const location=new URL(here);
 let boot;
 const w=Object.assign(new dom.EventTarget(),{document,location,innerWidth:width,isSecureContext:true,HTMLIFrameElement:dom.HTMLIFrameElement,HTMLElement:dom.HTMLElement,
   Event:dom.Event,navigator:{userAgent:"synthetic"},setTimeout:fn=>{boot=fn;return 1;},clearTimeout:()=>{},setInterval:()=>1,clearInterval:()=>{}});
 let outside=0,inFlight=[];
 const dispatch=async(path,options)=>{
   const url=new URL(path,origin);
   if(url.origin!==origin||!["/api/v1/me/application-companion","/api/v1/application-companion/redeem"].includes(url.pathname)){
     outside++;throw Error("Unexpected destination");
   }
   const req=new Request(url,{...options,headers:{origin,...options.headers}});
   const result=await (path.endsWith("/redeem")?redeem.POST(req):options.body?api.POST(req):api.GET(req));
   requests.push({width,path,operation:options.body?JSON.parse(options.body).action??"redeem":"read",status:result.status});
   return result;
 };
 const mock=(...args)=>{const r=dispatch(...args);inFlight.push(r);return r;};
 for(const [key,value] of Object.entries({window:w,location,document,IS_REACT_ACT_ENVIRONMENT:true,fetch:mock})){
   const old=Object.getOwnPropertyDescriptor(globalThis,key);
   Object.defineProperty(globalThis,key,{configurable:true,writable:true,value});
   t.after(()=>{if(old)Object.defineProperty(globalThis,key,old);else delete globalThis[key];});
 }
 const {createRoot}=await import("react-dom/client");
 const node=document.getElementById("root"),root=createRoot(node);
 const settle=async fn=>act(async()=>{fn();do{await Promise.all(inFlight.splice(0));await new Promise(resolve=>setImmediate(resolve));}while(inFlight.length);});
 const mount=async key=>{await act(async()=>root.render(React.createElement(client.Session,{key,mobile:true,allowed:true,requested:""})));await settle(boot);};
 const button=text=>[...node.querySelectorAll("button")].find(el=>el.textContent===text);
 const click=async text=>{const b=button(text);assert.ok(b&&!b.disabled,text+" · "+node.textContent.slice(0,330));await settle(()=>b.click());};
 const check=async el=>{assert.ok(el&&!el.disabled,"missing or disabled checkbox");await settle(()=>{el.checked=!el.checked;el.click();});};
 const select=async()=>{
   await click("Course practice");
   assert.ok(button("Approve selected fields").disabled);
   await check(node.querySelector("fieldset input"));
   await check(node.querySelector("fieldset + label input"));
   assert.ok(!button("Approve selected fields").disabled);
   await click("Approve selected fields");
   assert.ok(button("Copy selected answers")?.disabled,node.textContent.slice(0,350));
 };
 try{
   const count=total("companion_devices");
   w.isSecureContext=false;await mount("unsupported");assert.match(node.textContent,/Use manual practice/);assert.equal(button("Pair this tab"),undefined);
   w.isSecureContext=true;await mount("real");await click("Decline");assert.equal(total("companion_devices"),count);
   await click("Start new mobile review");await click("Pair this tab");assert.match(node.textContent,/No answers transferred/);
   await select();await click("Cancel approval");assert.equal(button("Copy selected answers"),undefined);
   await select();await check(node.querySelector("label input"));
   location.hash="wrong";await click("Copy selected answers");assert.equal(node.querySelector("[data-cc-mobile]"),null);
   assert.equal(requests.filter(r=>r.width===width&&r.operation==="redeem").length,0);
   location.hash="";await click("Cancel selection");await select();
   await check(node.querySelector("label input"));await click("Copy selected answers");
   const form=node.querySelector("[data-cc-mobile]");
   assert.ok(form,node.textContent.slice(0,370));assert.equal(form.querySelectorAll("input").length,1);
   assert.equal(form.querySelector("input").value,"Demo");assert.equal(form.querySelector("[type=submit]"),null);
   assert.match(node.textContent,/Nothing was submitted/);
   await click("Clear and practise again");await select();
   document.hidden=true;await settle(()=>document.dispatchEvent(new dom.Event("visibilitychange")));
   document.hidden=false;await settle(()=>document.dispatchEvent(new dom.Event("visibilitychange")));
   assert.match(node.textContent,/Review interrupted/);assert.equal(button("Copy selected answers"),undefined);
   assert.equal(sqlite.prepare("SELECT count(*) n FROM companion_devices WHERE revoked_at IS NULL").get().n,0);
   assert.equal(outside,0);assert.equal(requests.filter(r=>r.width===width&&r.operation==="redeem").length,1);
   steps.push({nominalWidth:width,environment:"React + synthetic DOM + actual in-memory API routes. No layout engine.",unsupported:"Manual practice",decline:"No device created",pair:"No field transfer",cancel:"Permission withdrawn",wrongTarget:"No handoff",selected:"1 fictional field copied",interruptedReturn:"Session revoked",externalRequests:outside,submitted:false,result:"PASS"});
   if(width===1200&&process.env.CC_RESULTS)writeFileSync(process.env.CC_RESULTS+"/mobile-actions.json",JSON.stringify({steps,requests},null,2));
 }finally{await act(async()=>root.unmount());}
});
