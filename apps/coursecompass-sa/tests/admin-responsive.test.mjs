import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const adminSources = [
  "app/admin/components/AdminImportPage.tsx",
  "app/admin/components/AdminLayout.tsx",
  "app/admin/components/AdminManagementPage.tsx",
  "app/admin/components/AdminOverview.tsx",
  "app/admin/components/AdminPrimitives.tsx",
  "app/admin/components/AdminRecordDetail.tsx",
];

test("admin UI avoids cosmetic ad-blocker class prefixes", async () => {
  const source = (await Promise.all(adminSources.map((file) => readFile(file, "utf8")))).join("\n");
  const styles = `${await readFile("app/globals.css", "utf8")}\n${await readFile("app/admin/admin-portal.css", "utf8")}`;

  assert.doesNotMatch(source, /["'`]ad-[a-z0-9-]+/i);
  assert.doesNotMatch(styles, /\.ad-[a-z0-9-]+/i);
  assert.match(source, /cc-admin-sidebar/);
  assert.match(source, /cc-admin-panel/);
});

test("admin shell defines desktop, tablet and mobile layout contracts", async () => {
  const styles = `${await readFile("app/globals.css", "utf8")}\n${await readFile("app/admin/admin-portal.css", "utf8")}`;

  assert.match(styles, /\.cc-admin-app\s*\{[\s\S]*?width:\s*100%/);
  assert.match(styles, /\.cc-admin-main\s*\{[\s\S]*?flex:\s*1 1 0/);
  assert.match(styles, /@media \(max-width: 1180px\)[\s\S]*?\.cc-admin-sidebar/);
  assert.match(styles, /@media \(max-width: 1180px\) and \(min-width: 801px\)[\s\S]*?\.cc-admin-nav a span/);
  assert.match(styles, /\.cc-admin-portal \.cc-admin-nav a \{[^}]*min-height: 44px/);
  assert.match(styles, /@media \(max-width: 800px\)[\s\S]*?\.cc-admin-sidebar\.is-open/);
  assert.match(styles, /@media \(max-width: 520px\)[\s\S]*?\.cc-admin-summary-grid\s*\{\s*grid-template-columns:\s*1fr/);
});

test("admin theme control updates the full shell including its sidebar", async () => {
  const source = await readFile("app/admin/components/AdminLayout.tsx", "utf8");
  const styles = `${await readFile("app/globals.css", "utf8")}\n${await readFile("app/admin/admin-portal.css", "utf8")}`;

  assert.match(source, /localStorage\.setItem\("cc-admin-theme", next \? "dark" : "light"\)/);
  assert.match(source, /dark \? "is-dark" : ""/);
  assert.match(styles, /\.cc-admin-app \{[\s\S]*?--cc-admin-sidebar-start: #ffffff;[\s\S]*?--cc-admin-sidebar-ink: #17345f;/);
  assert.match(styles, /\.cc-admin-app\.is-dark \{[\s\S]*?--cc-admin-sidebar-start: #073d83;[\s\S]*?--cc-admin-sidebar-ink: #ffffff;/);
  assert.match(styles, /\.cc-admin-sidebar \{[\s\S]*?background: linear-gradient\(180deg, var\(--cc-admin-sidebar-start\)[\s\S]*?color: var\(--cc-admin-sidebar-ink\);/);
  assert.match(styles, /\.cc-admin-portal \.cc-admin-nav a:hover \{ background: var\(--cc-admin-sidebar-hover\);/);
});

test("admin compact select menus match light and dark dashboard themes", async () => {
  const source = await readFile("app/admin/components/AdminOverview.tsx", "utf8");
  const styles = await readFile("app/admin/admin-portal.css", "utf8");

  assert.match(source, /className="cc-admin-compact-select"/);
  assert.match(source, /slotProps: \{ paper: \{ className: "cc-admin-select-menu" \} \}/);
  assert.match(source, /"aria-label": "Alert severity"/);
  assert.match(styles, /\.cc-admin-compact-select \.MuiSelect-select \{[^}]*font-size: 8px/);
  assert.match(styles, /body:has\(\.cc-admin-app\) \.cc-admin-select-menu \{[\s\S]*?background: #fff;[\s\S]*?color: #0b2554;/);
  assert.match(styles, /body:has\(\.cc-admin-app\.is-dark\) \.cc-admin-select-menu \{[\s\S]*?background: #0e203a;[\s\S]*?color: #edf4ff;/);
  assert.match(styles, /\.cc-admin-select-menu \.MuiMenuItem-root \{[^}]*font-size: 9px/);
});

test("admin bulk actions keep readable theme-aware surfaces", async () => {
  const source = await readFile("app/admin/components/AdminManagementPage.tsx", "utf8");
  const styles = await readFile("app/admin/admin-portal.css", "utf8");

  assert.match(source, /aria-label="Bulk actions for selected records"/);
  assert.match(source, /className="cc-admin-bulk-archive"/);
  assert.match(source, /className="cc-admin-bulk-clear"/);
  assert.match(styles, /\.cc-admin-bulk-bar \{[^}]*background: color-mix\(in srgb, var\(--cc-admin-blue\) 9%, var\(--cc-admin-card\)\)[^}]*color: var\(--cc-admin-ink\)/);
  assert.match(styles, /\.cc-admin-bulk-bar \.cc-admin-bulk-archive \{[^}]*background: var\(--cc-admin-red-soft\)[^}]*color: var\(--cc-admin-red\)/);
  assert.match(styles, /\.cc-admin-bulk-bar \.cc-admin-bulk-clear \{[^}]*background: var\(--cc-admin-card\)[^}]*color: var\(--cc-admin-blue\)/);
});
