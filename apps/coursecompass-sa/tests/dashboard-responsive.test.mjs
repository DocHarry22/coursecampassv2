import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const dashboardSource = await readFile(new URL("../app/dashboard/DashboardClient.tsx", import.meta.url), "utf8");
const switcherSource = await readFile(new URL("../app/components/DashboardSwitcher.tsx", import.meta.url), "utf8");
const styles = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");
const adminStyles = await readFile(new URL("../app/admin/admin-portal.css", import.meta.url), "utf8");

test("dashboard language preference is controlled and theme aware", () => {
  assert.match(dashboardSource, /select aria-label="Language"/);
  assert.match(dashboardSource, /value=\{language\}><option value="en">English/);
  assert.match(dashboardSource, /document\.documentElement\.lang = nextLanguage/);
  assert.match(styles, /\.cc-language select \{[^}]*background: var\(--cc-card\)[^}]*color: var\(--cc-ink\)[^}]*color-scheme: light/s);
  assert.match(styles, /\.cc-dark \.cc-language select \{ color-scheme: dark; \}/);
});

test("dashboard top bar switches throughout the reported laptop overflow range", () => {
  assert.match(styles, /@media \(max-width: 1440px\) \{[\s\S]*?\.cc-main-shell, \.cc-sidebar-collapsed \.cc-main-shell \{ margin-left: 0; \}/);
  assert.match(styles, /\.cc-topbar \{ grid-template-columns: minmax\(0,1fr\) minmax\(260px,\.8fr\) auto;/);
  assert.match(styles, /@media \(max-width: 1020px\) \{\s*\.cc-language \{ display: none !important; \}/);
  assert.match(styles, /\.cc-main-shell \{ min-width: 0;/);
});

test("student sidebar follows the selected light or dark dashboard theme", () => {
  assert.match(styles, /\.cc-dashboard \{[\s\S]*?--cc-sidebar-bg-start: #ffffff;[\s\S]*?--cc-sidebar-ink: #16315c;/);
  assert.match(styles, /\.cc-dashboard\.cc-dark \{[\s\S]*?--cc-sidebar-bg-start: #092d68;[\s\S]*?--cc-sidebar-ink: #ffffff;/);
  assert.match(styles, /\.cc-sidebar \{[\s\S]*?background: linear-gradient\(180deg, var\(--cc-sidebar-bg-start\)[\s\S]*?color: var\(--cc-sidebar-ink\);/);
  assert.match(styles, /\.cc-nav-item:hover \{ background: var\(--cc-sidebar-hover\);/);
  assert.match(styles, /\.cc-upgrade \{[^}]*background: var\(--cc-sidebar-surface\);/);
});

test("dashboard switcher follows both themes and animates its selected area", () => {
  assert.match(switcherSource, /data-active=\{selectedArea \?\? "none"\}/);
  assert.match(switcherSource, /setPendingSelection\(\{ from: pathname, area: "student" \}\)/);
  assert.match(switcherSource, /setPendingSelection\(\{ from: pathname, area: "admin" \}\)/);
  assert.match(adminStyles, /\.dashboard-switcher::before \{[\s\S]*?transition: transform 320ms cubic-bezier/);
  assert.match(adminStyles, /\.dashboard-switcher\[data-active="admin"\]::before \{[^}]*translateX\(calc\(100% \+ 3px\)\)/);
  assert.match(adminStyles, /\.cc-dashboard \.dashboard-switcher \{[\s\S]*?--dashboard-switcher-bg: color-mix\(in srgb, var\(--cc-card\)/);
  assert.match(adminStyles, /\.cc-admin-app \.dashboard-switcher \{[\s\S]*?--dashboard-switcher-bg: color-mix\(in srgb, var\(--cc-admin-card\)/);
  assert.match(adminStyles, /@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?\.dashboard-switcher::before/);
});
