import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,writeFileSync} from "node:fs";
import {createRequire} from "node:module";
import {parseHTML} from "linkedom";
import React,{act} from "react";
import ts from "typescript";
import {catalogueFixture} from "./catalogue-fixture.mjs";

const native=createRequire(import.meta.url);
const {load}=catalogueFixture();
const model=load("lib/sharing/model.ts");
const {outputText}=ts.transpileModule(readFileSync("app/sharing/Sharing.tsx","utf8"),{
  fileName:"Sharing.tsx",compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}
});
const library={};
new Function("exports","require",outputText)(library,id=>id==="next/link"?{__esModule:true,default:"a"}:id==="@/lib/sharing/model"?model:native(id));

test("Stage 12 · mounted reader clears stale copies, recovers and displays only read-only fields",async t=>{
  const {window:dom,document}=parseHTML('<html><body><div id="root"></div></body></html>');
  document.hidden=false;
  const timers=new Map(),steps=[];
  let next=0;
  const w=Object.assign(new dom.EventTarget(),{
    document,HTMLIFrameElement:dom.HTMLIFrameElement,HTMLElement:dom.HTMLElement,Event:dom.Event,
    location:{protocol:"https:"},navigator:{userAgent:"node"},
    setTimeout:(fn,ms)=>{const k=++next;timers.set(k,{fn,ms});return k;},
    clearTimeout:k=>timers.delete(k)
  });
  const item={snapshot:model.example,expiresAt:"2026-12-13T11:00:00Z",codeEnd:"1234"};
  let data={account:"synthetic",now:"2026-12-13T10:00:00Z",received:[item]},pending=false;
  const calls=[];
  const fake=async (url,options)=>{
    calls.push({url,cache:options.cache});
    if(pending)return new Promise(()=>{});
    return {ok:true,json:async()=>({data})};
  };
  for(const [key,value] of Object.entries({window:w,document,IS_REACT_ACT_ENVIRONMENT:true,fetch:fake})){
    const old=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{configurable:true,writable:true,value});
    t.after(()=>{if(old)Object.defineProperty(globalThis,key,old);else delete globalThis[key];});
  }
  const {createRoot}=await import("react-dom/client");
  const node=document.getElementById("root"),root=createRoot(node);
  const signal=(name,target=w)=>act(async()=>{target.dispatchEvent(new dom.Event(name));});
  const run=async match=>{
    const found=[...timers].find(([,x])=>match(x.ms));assert.ok(found,"timer expected");
    timers.delete(found[0]);await act(async()=>{found[1].fn();});
  };
  function check(name,present){
    const copy=node.querySelector(".sr-copy");
    assert.equal(!!copy,present,name);
    if(present){
      assert.match(copy.textContent,/Water technology/);assert.match(copy.textContent,/River College/);
      assert.match(copy.textContent,/2027 intake/);assert.equal(copy.querySelector("a,input,button,form,textarea"),null);
    }else assert.doesNotMatch(node.textContent,/Water technology|River College/);
    steps.push({event:name,copyVisible:present,result:"PASS"});
  }
  try{
    await act(async()=>root.render(React.createElement(library.Sharing,{screen:"review"})));
    await run(n=>n===0);check("Authorised response",true);
    document.hidden=true;await signal("visibilitychange",document);check("Tab hidden",false);
    document.hidden=false;await signal("visibilitychange",document);check("Return and recheck",true);
    await signal("offline");check("Offline",false);assert.ok(node.querySelector('[role="alert"]'));
    await signal("online");check("Reconnect and recheck",true);
    await signal("pagehide");check("Page hidden",false);
    await signal("pageshow");check("Page restored and rechecked",true);
    data={...data,received:[]};await run(n=>n===10000);check("Revocation response on polling",false);
    assert.match(node.textContent,/No plans are available/);
    data={...data,received:[{...item,expiresAt:"2026-12-13T10:00:05Z"}]};
    await act(async()=>node.querySelector("button").click());
    await run(n=>n===0);check("Manual refresh",true);
    pending=true;await run(n=>n>0&&n<=5000);check("Expiry during pending request",false);
    pending=false;data={...data,received:[item]};await signal("online");check("New authorised copy",true);
    pending=true;await run(n=>n===10000);await run(n=>n===20000);check("Stalled refresh deadline",false);
    assert.ok(calls.length>=8&&calls.every(c=>c.url==="/api/v1/me/sharing/review"&&c.cache==="no-store"));
    if(process.env.CC_RESULTS)writeFileSync(process.env.CC_RESULTS+"/reader-dom.json",JSON.stringify({environment:"React with isolated DOM, synthetic responses and controlled timers",steps},null,2));
  }finally{await act(async()=>root.unmount());}
});
