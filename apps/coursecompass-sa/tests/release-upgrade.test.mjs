import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readdirSync,readFileSync,writeFileSync} from "node:fs";
import {createHash} from "node:crypto";
test("v44 schema to review · synthetic saved data and a benefit survive upgrade and rollback",()=>{
 const db=new DatabaseSync(":memory:");
 const files=readdirSync("drizzle").filter(x=>x.endsWith(".sql")).sort();
 const run=file=>db.exec(readFileSync("drizzle/"+file,"utf8"));
 const tables=()=>db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all().map(t=>t.name);
 for(const file of files.filter(f=>f<"0012"))run(file);
 db.exec(`PRAGMA foreign_keys=ON;
 INSERT INTO user_accounts VALUES('u','fixture@example.test','Example','learner','active','now','now','now');
 INSERT INTO academic_profiles(id,user_email,label,grade,exam_stage,subjects_json,created_at,updated_at) VALUES('a','fixture@example.test','Trial','12','Trial','[]','now','now');
 INSERT INTO favourites VALUES('f','fixture@example.test','programme','cc-nwu-potchefstroom-chemical-contact-2027','now');
 INSERT INTO feature_grants(id,owner_id,plan,source) VALUES('g','u','plus','test');`);
 const snapshot=()=>Object.fromEntries(["user_accounts","academic_profiles","favourites","feature_grants"].map(name=>{
   const rows=db.prepare("SELECT * FROM "+name).all();
   assert.equal(rows.length,1);
   return [name,createHash('sha256').update(JSON.stringify(rows)).digest("hex")];
 }));
 const before=snapshot(),initial=tables(),changes=[];
 db.exec("BEGIN");
 const pending=files.filter(f=>f>="0012"&&f<"0018");
 assert.equal(pending.length,6);
 for(const file of pending){
   const prior=tables();
   run(file);
   changes.push({file,tables:tables().filter(t=>!prior.includes(t))});
 }
 assert.deepEqual(snapshot(),before);
 assert.equal(tables().length-initial.length,11);
 db.exec("ROLLBACK");
 assert.deepEqual(tables(),initial);
 assert.deepEqual(snapshot(),before);
 for(const file of pending)run(file);
 const after=snapshot();
 assert.deepEqual(after,before);
 assert.equal(db.prepare("PRAGMA integrity_check").get().integrity_check,"ok");
 assert.equal(db.prepare("PRAGMA foreign_key_check").all().length,0);
 if(process.env.CC_RESULTS)writeFileSync(process.env.CC_RESULTS+"/upgrade.json",JSON.stringify({environment:"Synthetic SQLite only",initial,changes,before,after,rollback:"PASS",integrity:"PASS",foreignKeys:"PASS"},null,2));
 db.close();
});
test("release · Products, menu and pricing respect motion preferences in source",()=>{
 const css=readFileSync("app/globals.css","utf8").split("@media (prefers-reduced-motion: reduce)").at(-1);
 for(const rule of [".pricing-page",".tf-entry",".public-mega-menu","transition: none","animation: none","scroll-behavior: auto"])assert.ok(css.includes(rule));
 assert.match(readFileSync("app/product/finder.css","utf8"),/prefers-reduced-motion:reduce/);
 assert.match(readFileSync("lib/access/fragments.ts","utf8"),/behavior: "instant"/);
});
