import assert from "node:assert/strict";
import test from "node:test";

import {
  calculateCompleteness,
  nextApprovalStatus,
  nextModerationStatus,
  parseCsv,
  safeCsvValue,
  validateAdminRecord,
  validateImportRows,
} from "../lib/admin-domain.ts";
import {
  hasAdminPermission,
  normaliseAdminRole,
  permissionsForRole,
} from "../lib/admin-permissions.ts";

test("enforces the expanded administrator role matrix", () => {
  assert.equal(hasAdminPermission("super_admin", "system.write"), true);
  assert.equal(hasAdminPermission("admin", "system.write"), false);
  assert.equal(hasAdminPermission("content_admin", "content.write"), true);
  assert.equal(hasAdminPermission("data_reviewer", "data.verify"), true);
  assert.equal(hasAdminPermission("community_moderator", "community.moderate"), true);
  assert.equal(hasAdminPermission("support_admin", "support.write"), true);
  assert.equal(hasAdminPermission("institution_admin", "roles.write"), false);
  assert.deepEqual(permissionsForRole(null), []);
  assert.equal(normaliseAdminRole("Data Reviewer"), "data_reviewer");
  assert.equal(normaliseAdminRole("Moderator"), "community_moderator");
});

test("validates institution and course source data", () => {
  const institutionIssues = validateAdminRecord("institutions", { name: "Example University", institutionType: "University", province: "Gauteng", academicYear: "2027", officialSourceUrl: "http://unsafe.example" });
  assert.ok(institutionIssues.some((issue) => issue.field === "officialSourceUrl"));
  const courseIssues = validateAdminRecord("courses", { name: "BSc Data Science", institutionId: "uct", qualificationType: "Degree", academicYear: "2027", officialCourseUrl: "https://uct.ac.za/course", apsRequirement: 99, nqfLevel: 12 });
  assert.ok(courseIssues.some((issue) => issue.field === "apsRequirement"));
  assert.ok(courseIssues.some((issue) => issue.field === "nqfLevel"));
});

test("parses quoted CSV, detects duplicate imports, and blocks spreadsheet formulas", () => {
  const rows = parseCsv('name,provider,officialSourceUrl\n"Science, Technology",NSFAS,https://www.nsfas.org.za\n"Science, Technology",NSFAS,https://www.nsfas.org.za');
  assert.equal(rows.length, 2);
  assert.equal(rows[0].name, "Science, Technology");
  const validated = validateImportRows("bursaries", rows);
  assert.equal(validated[0].issues.length, 0);
  assert.ok(validated[1].issues.some((issue) => /Duplicate/.test(issue.message)));
  assert.equal(safeCsvValue("=HYPERLINK(\"bad\")").startsWith("\"'="), true);
});

test("calculates completeness from required record fields", () => {
  const result = calculateCompleteness([{ name: "One", fee: 20 }, { name: "Two", fee: "" }], ["name", "fee"]);
  assert.deepEqual(result, { percent: 75, completedFields: 3, totalFields: 4 });
  assert.deepEqual(calculateCompleteness([], ["name"]), { percent: 0, completedFields: 0, totalFields: 0 });
});

test("keeps approval and moderation workflow transitions explicit", () => {
  assert.equal(nextApprovalStatus("request-changes"), "changes_requested");
  assert.equal(nextApprovalStatus("publish"), "published");
  assert.equal(nextApprovalStatus("invented"), null);
  assert.equal(nextModerationStatus("suspend"), "resolved");
  assert.equal(nextModerationStatus("invented"), null);
});

