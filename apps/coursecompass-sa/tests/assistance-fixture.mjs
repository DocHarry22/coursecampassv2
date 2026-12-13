import {env} from "./cloudflare-workers-mock.mjs";
import {catalogueFixture} from "./catalogue-fixture.mjs";
import assert from "node:assert/strict";
export const {db,sqlite}=catalogueFixture();
env.DB=db;
env.COURSECOMPASS_PROFILE_KEY=Buffer.alloc(32,8).toString("base64");
export const site="https://coursecompass-sa.thletsholo2.chatgpt.site";
export const worker=(await import("../dist/server/index.js")).default;
export const me="/api/v1/me/application-companion",redeem="/api/v1/application-companion/redeem",email="oai-authenticated-user-email";
export function call(path,h={},body){
 assert.ok(path.startsWith("/")&&!path.startsWith("//"));
 const headers={...h,...(body?{origin:site,"Content-Type":"application/json"}:{})};
 return worker.fetch(new Request(site+path,{headers,method:body?"POST":"GET",body:body?JSON.stringify(body):undefined}),
  {ASSETS:{fetch:async()=>new Response("missing",{status:404})}},{waitUntil(){},passThroughOnException(){}});
}
export async function read(r,status=200){
 const result=await r.json();
 assert.equal(r.status,status,JSON.stringify(result.error));
 return result.data;
}
export async function user(name,tier="free"){
 if(name==="guest")return {};
 const h={[email]:name+"-thirteen@example.test"};
 const uid=(await read(await call("/api/v1/me",h))).user.id;
 if(tier!=="free")sqlite.prepare("INSERT INTO subscription_events(event_id,owner_id,plan,status,created_at,revision) VALUES(?,?,?,'active','2026-12-13','fixture')").run(name,uid,tier);
 return h;
}
export function uid(h){return sqlite.prepare("SELECT id FROM user_accounts WHERE email=?").get(h[email]).id;}
export const pair=mobile=>({action:"pair",mobile,deviceId:crypto.randomUUID(),deviceKey:crypto.randomUUID().replaceAll("-","").repeat(2),name:"Test extension",consent:true});
export async function permission(h,p,kind="course",keys=["givenNames","surname"]){
 const plan=await read(await call(me,h,{action:"simulation",kind}));
 const body={action:"grant",deviceId:p.deviceId,planId:plan.id,keys,simulation:kind,sharingConsent:true,syntheticOnly:true};
 const g=await read(await call(me,h,body));
 const b={grant:g.grant,url:g.adapter.url,deviceId:p.deviceId,fingerprint:g.adapter.fingerprint,keys:[keys[0]],consent:true};
 return {plan,body,g,b,issue:(changes={},actor=h)=>call(redeem,{...p.mobile?actor:{},authorization:"Bearer "+p.deviceKey},{...b,...changes})};
}
