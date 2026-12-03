import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import ts from "typescript";

const root = fileURLToPath(new URL("../", import.meta.url));
const nodeRequire = createRequire(import.meta.url);
const actor = (adminRole, institutionId = null) => ({ id: adminRole, email: `${adminRole}@example.test`, role: "learner", adminRole, institutionId });
const context = { ipAddress: null, userAgent: null, correlationId: "security-test" };

// Execute the real service functions against SQLite, with only the Cloudflare
// binding and identity/audit boundary replaced. SQL authorization is exercised.
function fixture() {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec(`
    CREATE TABLE user_accounts (id TEXT PRIMARY KEY, email TEXT, status TEXT, updated_at TEXT);
    CREATE TABLE admin_permissions (user_email TEXT PRIMARY KEY, role TEXT, institution_id TEXT, granted_by_email TEXT, created_at TEXT, updated_at TEXT);
    CREATE TABLE application_records (id TEXT PRIMARY KEY, user_email TEXT, institution_id TEXT, programme_id TEXT, status TEXT, application_number TEXT, submitted_at TEXT, created_at TEXT, updated_at TEXT, notes TEXT, checklist_json TEXT);
    CREATE TABLE content_records (id TEXT PRIMARY KEY, record_type TEXT, title TEXT, slug TEXT, payload_json TEXT, status TEXT, is_active TEXT, created_by_email TEXT, updated_by_email TEXT, created_at TEXT, updated_at TEXT);
    CREATE TABLE audit_logs (id TEXT PRIMARY KEY, actor_email TEXT, action TEXT, module TEXT, entity_type TEXT, entity_id TEXT, previous_json TEXT, new_json TEXT, detail_json TEXT, ip_address TEXT, user_agent TEXT, reason TEXT, result TEXT, correlation_id TEXT, created_at TEXT);
    INSERT INTO user_accounts VALUES ('learner','learner@example.test','active','2026-12-03');
    INSERT INTO user_accounts VALUES ('owner','owner@example.test','active','2026-12-03');
    INSERT INTO admin_permissions VALUES ('owner@example.test','super_admin',NULL,'owner@example.test','2026-12-03','2026-12-03');
    INSERT INTO application_records(id,user_email,institution_id,programme_id,status,created_at,updated_at) VALUES ('a','a@example.test','institution-a','course-a','considering','2026-12-03','2026-12-03'),('b','b@example.test','institution-b','course-b','considering','2026-12-03','2026-12-03');
    INSERT INTO content_records(id,record_type,title,payload_json,status) VALUES ('course-a','programme','Course A','{"institutionId":"institution-a"}','verified'),('course-b','programme','Course B','{"institutionId":"institution-b"}','verified');
    INSERT INTO audit_logs(id,action,entity_type,entity_id,result,created_at) VALUES ('audit-a','application.update','application','a','success','2026-12-03'),('audit-b','application.update','application','b','success','2026-12-03'),('global','system.setting','platform_setting','secret','success','2026-12-03');
  `);
  const db = { prepare(sql) { return { bind(...values) { return {
    async first() { return sqlite.prepare(sql).get(...values) ?? null; },
    async all() { return { results: sqlite.prepare(sql).all(...values) }; },
    async run() { const result = sqlite.prepare(sql).run(...values); return { success: true, meta: { changes: Number(result.changes) } }; },
  }; }, async first() { return sqlite.prepare(sql).get() ?? null; }, async all() { return { results: sqlite.prepare(sql).all() }; } }; } };
  const cache = new Map();
  let permissions;
  const overrides = {
    "@/db/runtime": { ensureDatabaseSchema: async () => {}, getD1: () => db, parseJson(value, fallback) { try { return JSON.parse(value); } catch { return fallback; } } },
    "@/db/admin-seed": { adminSeedEnabled: () => false, ensureAdminDevelopmentSeedData: async () => {} },
    "@/lib/server-auth": { can: (role, permission) => permissions.hasAdminPermission(role, permission), getEffectiveAdminRole: (user) => user.adminRole, writeAuditLog: async () => {} },
  };
  function load(name) {
    if (cache.has(name)) return cache.get(name);
    const exports = {};
    cache.set(name, exports);
    const filename = path.join(root, name);
    const js = ts.transpileModule(fs.readFileSync(filename, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
    const require = (specifier) => {
      if (specifier in overrides) return overrides[specifier];
      if (specifier.startsWith("@/")) return load(`${specifier.slice(2)}.ts`);
      if (specifier.startsWith(".")) return load(path.relative(root, path.resolve(path.dirname(filename), specifier + (path.extname(specifier) ? "" : ".ts"))));
      return nodeRequire(specifier);
    };
    new Function("exports", "require", js)(exports, require);
    return exports;
  }
  permissions = load("lib/admin-permissions.ts");
  return { sqlite, operations: load("lib/admin-operations-service.ts"), service: load("lib/admin-service.ts") };
}

test("ordinary admin cannot assign Super Admin or suspend an administrator", async () => {
  const { operations, sqlite } = fixture();
  await assert.rejects(operations.updateAdminUser("learner", { adminRole: "super_admin", status: "active" }, actor("admin"), context), { code: "PERMISSION_DENIED" });
  await assert.rejects(operations.updateAdminUser("owner", { status: "suspended" }, actor("admin"), context), { code: "PERMISSION_DENIED" });
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM admin_permissions").get().n, 1);
  assert.equal(sqlite.prepare("SELECT status FROM user_accounts WHERE id = 'owner'").get().status, "active");
});

test("role administrator can grant a role; account support does not create a role", async () => {
  const { operations, sqlite } = fixture();
  await operations.updateAdminUser("learner", { status: "suspended" }, actor("admin"), context);
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM admin_permissions").get().n, 1);
  const result = await operations.updateAdminUser("learner", { adminRole: "institution_admin", institutionId: "institution-a", status: "active" }, actor("super_admin"), context);
  assert.equal(result.adminRole, "institution_admin");
  assert.equal(result.institutionId, "institution-a");
});

test("institution application lists and counts exclude other institutions", async () => {
  const { operations } = fixture();
  const result = await operations.listOperationalResource("applications", actor("institution_admin", "institution-a"), new URLSearchParams());
  assert.deepEqual(result.items.map((item) => item.id), ["a"]);
  assert.equal(result.pagination.total, 1);
  const global = await operations.listOperationalResource("applications", actor("super_admin"), new URLSearchParams());
  assert.equal(global.pagination.total, 2);
});

test("institution admins cannot read, update or create another institution's applications", async () => {
  const { operations, sqlite } = fixture();
  const user = actor("institution_admin", "institution-a");
  await assert.rejects(operations.getOperationalResource("applications", "b", user), { code: "APPLICATION_NOT_FOUND" });
  await assert.rejects(operations.updateOperationalResource("applications", "b", { status: "accepted" }, user, context), { code: "APPLICATION_NOT_FOUND" });
  await assert.rejects(operations.createOperationalResource("applications", { userEmail: "new@example.test", institutionId: "institution-b", programmeId: "course-b" }, user, context), { code: "INSTITUTION_SCOPE_REQUIRED" });
  assert.equal(sqlite.prepare("SELECT status FROM application_records WHERE id = 'b'").get().status, "considering");
  await operations.updateOperationalResource("applications", "a", { status: "submitted" }, user, context);
  assert.equal(sqlite.prepare("SELECT status FROM application_records WHERE id = 'a'").get().status, "submitted");
});

test("institution audit queries exclude global and other-institution events", async () => {
  const { operations } = fixture();
  const result = await operations.listOperationalResource("audit-logs", actor("institution_admin", "institution-a"), new URLSearchParams());
  assert.deepEqual(result.items.map((item) => item.id), ["audit-a"]);
});

test("unassigned institution roles fail closed and global dashboard data is denied", async () => {
  const { operations, service } = fixture();
  await assert.rejects(operations.listOperationalResource("applications", actor("institution_admin"), new URLSearchParams()), { code: "INSTITUTION_SCOPE_REQUIRED" });
  await assert.rejects(service.getDashboardSection("activity", actor("institution_admin", "institution-a"), new URLSearchParams()), { code: "INSTITUTION_SCOPE_REQUIRED" });
  const summary = await service.getDashboardSection("summary", actor("institution_admin", "institution-a"), new URLSearchParams());
  assert.equal(summary.metrics.find((metric) => metric.key === "users").value, 1);
});
