// Synthetic in-process crawl. Never follow provider, hosted sign-in or sign-out links.
import {catalogueFixture} from "./catalogue-fixture.mjs";
import {call,user,uid,sqlite,site,worker} from "./assistance-fixture.mjs";
import {parseHTML} from "linkedom";
import {writeFileSync,readFileSync,existsSync} from "node:fs";
import assert from "node:assert/strict";
const seeds=["/","/product","/pricing","/faq","/about","/accessibility","/aps-methods","/blog","/career-matcher","/careers","/cookies","/explore","/guides","/institutions","/partners","/privacy","/terms","/resources","/resources/sources","/resources/methodology","/product/application-tracker","/product/aps-calculator","/product/how-it-works","/product/course-matching","/product/devices","/product/career-guidance","/product/affordability","/contact","/application-deadlines","/courses","/aps-calculator","/bursaries","/resources/study-pack","/funding/plan","/courses/cc-nwu-potchefstroom-chemical-contact-2027"];
const directory=process.env.CC_RESULTS;
const menu=[...readFileSync("app/components/public/PublicHeaderClient.tsx","utf8").split("export function PublicHeaderClient")[0].matchAll(/href: "(\/[^"]*)"/g)].map(m=>m[1]);
const result=[],meta=[],external=new Set(),fragments=[],generics=new Set(),queue=new Map();
const marker="HiddenQuokkaQA";
const h=await user("release-owner","ultra");
sqlite.prepare("UPDATE user_accounts SET role='admin' WHERE id=?").run(uid(h));
const profile={givenNames:marker,surname:"Private",dateOfBirth:"1998-05-15",ageGroup:"adult",citizenship:"South African",identityType:"provide_at_source",contactEmail:"never-show@example.test",mobile:"+27820000000",addressLine:"SecretAddressQA",city:"Test town",country:"South Africa",qualificationSystem:"NSC",schoolYear:"2016",currentStage:"completed_school",previousStudy:"none",consentToStore:true};
const put=await worker.fetch(new Request(site+"/api/v1/me/application-profile",{method:"PUT",headers:{...h,origin:site,"Content-Type":"application/json"},body:JSON.stringify({profile,complete:true})}),{ASSETS:{}},{waitUntil(){}});
assert.equal(put.status,200);
function add(href,from,as){
 const u=new URL(href,new URL(from,site));
 if(u.origin!==site){external.add(u.protocol+"//"+u.host);return;}
 const path=u.pathname+u.search+u.hash;
 const key=as+" "+path;
 if(!queue.has(key))queue.set(key,{as,path,from});
}
const cache=new Map(),verified=[];
const {bindPlanLinks}=catalogueFixture().load("lib/access/fragments.ts");
function checkFragments(doc,as){
 const win=new doc.defaultView.EventTarget();
 Object.assign(win,{location:{hash:""},requestAnimationFrame:fn=>{fn();return 1;},cancelAnimationFrame(){}});
 const unbind=bindPlanLinks(win,doc);
 for(const target of doc.querySelectorAll(".pricing-feature-groups,.pricing-feature")){
   const panel=target.closest("details");
   panel.removeAttribute("open");
   let focus=false,scroll=false;
   target.focus=opts=>{focus=!!opts.preventScroll;};
   target.scrollIntoView=opts=>{scroll=opts.behavior==="instant";};
   win.location.hash="#"+target.id;
   win.dispatchEvent(new doc.defaultView.Event("hashchange"));
   assert.ok(focus&&scroll&&panel.hasAttribute("open"),target.id);
   verified.push({as,id:target.id,result:"PASS"});
 }
 unbind();
}
async function inspect(path,as,seed=false){
 const key=as+path;
 if(cache.has(key))return cache.get(key);
 const r=await call(path,as==="guest"?{}:h);
 const out={http:r.status,location:r.headers.get("location"),cache:r.headers.get("cache-control")};
 if(r.status===200&&r.headers.get("content-type")?.includes("text/html")){
   const html=await r.text(),doc=parseHTML(html).document;
   if(as==="guest")assert.doesNotMatch(html,/HiddenQuokkaQA|SecretAddressQA|never-show@example\.test|release-owner-thirteen@example\.test/);
   const value=selector=>doc.querySelector(selector)?.getAttribute("content");
   const title=doc.querySelector("title")?.textContent,canonical=doc.querySelector("link[rel=canonical]")?.getAttribute("href"),description=value("meta[name=description]");
   const ids=[...doc.querySelectorAll("[id]")].map(x=>x.id);
   out.ids=ids;out.hidden=[...doc.querySelectorAll("details:not([open]) [id]")].map(x=>x.id);
   out.heading=doc.querySelector("main h1")?.textContent?.slice(0,100);
   if(seed&&as==="guest")meta.push({path,title,canonical:canonical||"",description,robots:value("meta[name=robots]")||"",heading:out.heading});
   if(seed){
     for(const node of doc.querySelectorAll("a[href]"))add(node.getAttribute("href"),path,as);
     if(path==="/pricing")checkFragments(doc,as);
     if(path==="/pricing")for(const id of ids.filter(x=>x.startsWith("feature-")))add("#"+id,path,as);
   }
   if(path.startsWith("/product?")&&!doc.querySelector("[data-tool]"))generics.add(path);
 }
 cache.set(key,out);return out;
}
for(const path of seeds)await inspect(path,"guest",true);
for(const path of [...seeds.filter(p=>p==="/product"||p==="/pricing"||p.startsWith("/product/")),"/dashboard","/account/plan","/admin/plans"])await inspect(path,"owner",true);
for(const href of menu)add(href,"/product","guest");
for(const {as,path,from} of queue.values()){
 const v={as,path,from,result:"PASS"};
 result.push(v);
 let u=new URL(path,site),audience=as,finished=false;
 for(let depth=0;depth<6;depth++){
   if(u.origin!==site){v.result="NOT RUN";v.reason="provider";break;}
   if(u.pathname==="/signin-with-chatgpt"){
     const next=u.searchParams.get("return_to");
     if(!next||!next.startsWith("/")||next.startsWith("//")){v.result="FAIL";v.reason="sign-in return";break;}
     u=new URL(next,site);audience="owner";v.signIn=true;continue;
   }
   if(u.pathname==="/signout-with-chatgpt"){v.result="NOT RUN";v.reason="sign-out";break;}
   if(existsSync("public"+u.pathname)&&u.pathname.match(/\.(zip|apk|sha256|pdf|png|svg)$/)){v.http="asset";finished=true;break;}
   const dest=await inspect(u.pathname+u.search,audience);v.http=dest.http;
   if(dest.location&&dest.http>=300&&dest.http<400){v.redirect=true;u=new URL(dest.location,u);continue;}
   if(dest.http!==200||generics.has(u.pathname+u.search)){v.result="FAIL";v.reason=dest.http!==200?"destination":"empty finder";break;}
   if(u.hash){
     const id=decodeURIComponent(u.hash.slice(1));
     if(!dest.ids?.includes(id)){v.result="FAIL";v.reason="missing fragment";}
     else if(dest.hidden.includes(id)){fragments.push({path,as});v.collapsed=true;}
   }
   finished=true;
   break;
 }
 if(!finished&&v.result==="PASS"){v.result="FAIL";v.reason="redirect loop";}
}
const failed=result.filter(v=>v.result==="FAIL");
writeFileSync(directory+"/links.json",JSON.stringify({seeds,externalOrigins:[...external],meta,result,verified,collapsed:fragments.length,failed},null,2));
console.log("Links",result.length,"collapsed",fragments.length,"failure count",failed.length,"external origins",external.size);
console.log(failed.slice(0,14));
console.log("Missing canonicals",meta.filter(x=>!x.canonical).map(x=>x.path));
assert.equal(failed.length,0);
assert.equal(new Set(meta.map(x=>x.title)).size,meta.length);
assert.equal(verified.length,106);
for(const m of meta){
 assert.ok(m.title&&m.description,m.path);
 assert.equal(m.canonical,site+m.path,m.path);
}
for(const path of ["/robots.txt","/sitemap.xml"]){
 const response=await call(path);
 assert.equal(response.status,200);
 const text=await response.text();
 assert.ok(text.includes(site),path);
 if(path==="/sitemap.xml"){
   const links=[...text.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);
   assert.ok(links.includes(site+"/product/devices")&&links.includes(site+"/courses"));
   assert.equal(new Set(links).size,links.length);
   assert.ok(links.every(link=>link.startsWith(site+"/")&&!/\/(dashboard|account|admin|sharing)(\/|$)/.test(new URL(link).pathname)));
 }
}
