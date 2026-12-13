import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
const root = fileURLToPath(new URL('../', import.meta.url));
const nativeRequire = createRequire(import.meta.url);
export function catalogueFixture() {
  const settings = new Map();
  const sqlite = new DatabaseSync(':memory:');
  const schema = fs.readFileSync(path.join(root,'db/runtime.ts'),'utf8');
  for (const match of schema.matchAll(/`(CREATE[\s\S]*?)`/g)) sqlite.exec(match[1]);
  for (const file of fs.readdirSync(path.join(root,'drizzle')).filter(x=>x.endsWith('.sql')).sort()) {
    const sql=fs.readFileSync(path.join(root,'drizzle',file),'utf8');
    if (/CREATE TABLE [`"]?(study_review_codes|study_shares|alert_details|application_plans|funding_|companion_|learner_application_profiles|guided_application_records|resource_contribution|plan_preview_pins|planning_scenarios|library_)/.test(sql)) sqlite.exec(sql);
  }
  function statement(sql, values = []) { return {
    bind(...bound) { return statement(sql,bound); },
    async first() { return sqlite.prepare(sql).get(...values) ?? null; },
    async all() { return { results: sqlite.prepare(sql).all(...values) }; },
    async run() { return this.execute(); },
    execute() { const r = sqlite.prepare(sql).run(...values); return { success: true, meta: { changes: Number(r.changes) } }; },
  }; }
  const db = { prepare: statement, async batch(statements) { sqlite.exec('BEGIN'); try { const results = statements.map(s=>s.execute()); sqlite.exec('COMMIT'); return results; } catch(e) { sqlite.exec('ROLLBACK'); throw e; } } };
  let currentUser = null;
  const cache = new Map();
  function load(file) {
    const filename = path.resolve(root,file);
    if(filename.endsWith('.json')) return JSON.parse(fs.readFileSync(filename,'utf8'));
    if(cache.has(filename)) return cache.get(filename);
    const exports={}; cache.set(filename,exports);
    const code=ts.transpileModule(fs.readFileSync(filename,'utf8'), {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
    const require=(specifier)=>{
      if(specifier==='next/headers') return {headers:async()=>new Headers()};
      if(specifier==='cloudflare:workers') return {env:{DB:db}};
      if(specifier==='@/db/runtime') return { getD1:()=>db, getRuntimeSetting:(name)=>settings.get(name)??"", ensureDatabaseSchema:async()=>{}, parseJson:(value,fallback)=>{try{return JSON.parse(value);}catch{return fallback;}} };
      if(specifier==='@/lib/server-auth') return { getApiUser:async()=>currentUser, getApiAccountForRead:async()=>currentUser, writeAuditLog:async()=>{}, can:(role,permission)=>load("lib/admin-permissions.ts").hasAdminPermission(role,permission), getEffectiveAdminRole:(user)=>load("lib/admin-permissions.ts").normaliseAdminRole(user.role) };
      if(specifier.startsWith('@/')) return load(specifier.slice(2)+(path.extname(specifier)?'':'.ts'));
      if(specifier.startsWith('.')) return load(path.relative(root,path.resolve(path.dirname(filename),specifier+(path.extname(specifier)?'':'.ts'))));
      return nativeRequire(specifier);
    };
    new Function('exports','require',code)(exports,require); return exports;
  }
  return {sqlite,db,load,setSetting(key,value){settings.set(key,value);},setUser(user){currentUser=user;}};
}
