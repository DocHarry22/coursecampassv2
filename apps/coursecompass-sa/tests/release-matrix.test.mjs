import {call,user,sqlite,uid} from "./assistance-fixture.mjs";
import {catalogueFixture} from "./catalogue-fixture.mjs";
import {candidate,expected,audiences,historical,checkFixture} from "./reviewed-plans.mjs";
import {parseHTML} from "linkedom";
import {writeFileSync} from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";
const {load}=catalogueFixture();
const {destination,notes}=load("lib/access/directory.ts");
const {dependencies}=load("lib/access/policy.ts");
const {learnerFeatures}=load("lib/learner-features.ts");
async function page(path,h){
  const response=await call(path,h);
  assert.equal(response.status,200);
  return parseHTML(await response.text()).document;
}
test("release matrix · all 49 IDs in Products and Pricing against six independent decision sets",async()=>{
  checkFixture();
  const matrix=[];
  for(const mode of audiences){
    const h=await user(mode==="guest"?mode:"ledger-"+mode,mode==="inspection"?"free":mode);
    if(mode==="inspection"){
      sqlite.prepare("UPDATE user_accounts SET role='admin' WHERE id=?").run(uid(h));
      const enter=await call("/api/plan-preview",h,{mode});
      assert.equal(enter.status,200);
      h.cookie=enter.headers.get("set-cookie").split(";")[0];
      const write=await call("/api/v1/me/favourites",h,{itemType:"programme",itemId:"cc-nwu-potchefstroom-chemical-contact-2027"});
      assert.equal(write.status,403);
    }
    const tools=await page("/product",h),pricing=await page("/pricing",h);
    assert.equal(tools.querySelectorAll("[data-tool]").length,49);
    for(const id of Object.keys(candidate)){
      const e=expected(mode,id);
      const action=e.status==="planned"?"planned":!e.included?"locked":e.allowed?"open":"signin";
      const item=tools.querySelector('[data-tool="'+id+'"]'),row=pricing.getElementById("feature-"+id);
      const observed={action:item.dataset.action,status:item.dataset.release,minimumPlan:item.dataset.minimum,
        code:(await call("/api/v1/me/features/"+id,h)).status};
      assert.deepEqual(observed,{action,status:e.status,minimumPlan:e.minimumPlan,code:e.code},mode+" "+id);
      assert.equal(row.closest(".pricing-feature-groups").id,"features-"+e.minimumPlan);
      assert.equal(row.querySelector(".pricing-feature-status").textContent,{available:"Available now",preview:"Preview",planned:"Planned"}[e.status]);
      const link=item.querySelector(".tf-open")?.getAttribute("href")||"";
      if(action==="open")assert.equal(link,destination(id),mode+" "+id);
      if(action==="planned"||action==="locked")assert.equal(link,"");
      matrix.push({mode,id,title:item.querySelector("h3").textContent,description:learnerFeatures[id].description,notes:notes[id]||"",
        original:!!historical[id],route:destination(id),dependencies:dependencies[id]||[],expected:{...e,action},observed,link,result:"PASS"});
    }
  }
  assert.equal(matrix.length,294);
  if(process.env.CC_RESULTS)writeFileSync(process.env.CC_RESULTS+"/matrix.json",JSON.stringify(matrix,null,2));
});
