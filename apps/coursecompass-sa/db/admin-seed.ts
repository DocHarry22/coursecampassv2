import { getD1, getRuntimeSetting, parseJson } from "@/db/runtime";

const seedOwner = "mock-seed@coursecompass.local";
const institutions = [
  ["mock-uct", "university-of-cape-town", "University of Cape Town", "Western Cape"],
  ["mock-wits", "university-of-the-witwatersrand", "University of the Witwatersrand", "Gauteng"],
  ["mock-up", "university-of-pretoria", "University of Pretoria", "Gauteng"],
  ["mock-uj", "university-of-johannesburg", "University of Johannesburg", "Gauteng"],
  ["mock-su", "stellenbosch-university", "Stellenbosch University", "Western Cape"],
  ["mock-unisa", "university-of-south-africa", "University of South Africa", "National"],
  ["mock-spu", "sol-plaatje-university", "Sol Plaatje University", "Northern Cape"],
  ["mock-tshwane-tvet", "tshwane-south-tvet-college", "Tshwane South TVET College", "Gauteng"],
] as const;

const courses = [
  ["mock-course-data", "bsc-data-science", "BSc Data Science", "mock-uct", 12840, 3180, 1260],
  ["mock-course-eng", "beng-electrical-engineering", "BEng Electrical Engineering", "mock-up", 9420, 2440, 980],
  ["mock-course-cs", "bsc-computer-science", "BSc Computer Science", "mock-wits", 8710, 2180, 910],
  ["mock-course-business", "bcom-business-analytics", "BCom Business Analytics", "mock-uj", 7230, 1640, 720],
] as const;

export function adminSeedEnabled() {
  return getRuntimeSetting("COURSECOMPASS_ADMIN_SEED_DATA").toLowerCase() === "true";
}

export async function ensureAdminDevelopmentSeedData() {
  if (!adminSeedEnabled()) return false;
  const database = getD1();
  const seeded = await database.prepare("SELECT value_json AS valueJson FROM platform_settings WHERE key = 'development.admin_seed' LIMIT 1").first<{ valueJson: string }>();
  if (parseJson<{ version?: number }>(seeded?.valueJson ?? "{}", {}).version === 1) return true;
  const now = new Date().toISOString();
  const year = String(new Date().getFullYear() + 1);
  const statements: D1PreparedStatement[] = [];
  for (const [id, slug, title, province] of institutions) {
    statements.push(database.prepare(
      `INSERT OR IGNORE INTO content_records (id, record_type, slug, title, payload_json, status,
        is_active, created_by_email, updated_by_email, created_at, updated_at)
       VALUES (?, 'institution', ?, ?, ?, 'pending_verification', 'true', ?, ?, ?, ?)`,
    ).bind(id, slug, title, JSON.stringify({ name: title, shortName: slug.split("-").map((part) => part[0]).join("").toUpperCase(), institutionType: id.includes("tvet") ? "Public TVET college" : "Public university", sector: "public", province, academicYear: year, officialSourceUrl: "https://www.gov.za/about-sa/education", verificationStatus: "unverified", isMock: true, mockDataNotice: "Development seed only — confirm all facts with the institution." }), seedOwner, seedOwner, now, now));
  }
  for (const [id, slug, title, institutionId, views, saves, applications] of courses) {
    statements.push(database.prepare(
      `INSERT OR IGNORE INTO content_records (id, record_type, slug, title, payload_json, status,
        is_active, created_by_email, updated_by_email, created_at, updated_at)
       VALUES (?, 'programme', ?, ?, ?, 'pending_verification', 'true', ?, ?, ?, ?)`,
    ).bind(id, slug, title, JSON.stringify({ name: title, institutionId, qualificationType: "Degree", academicYear: year, officialCourseUrl: "https://www.gov.za/about-sa/education", verificationStatus: "unverified", isMock: true, mockDataNotice: "Development seed only — fees, APS and dates are intentionally omitted until verified." }), seedOwner, seedOwner, now, now));
    statements.push(database.prepare("INSERT OR IGNORE INTO engagement_stats (id, entity_type, entity_id, views, saves, applications, previous_views, updated_at) VALUES (?, 'programme', ?, ?, ?, ?, ?, ?)").bind(`eng-${id}`, id, views, saves, applications, Math.max(0, views - 900), now));
  }
  institutions.forEach(([id], index) => statements.push(database.prepare("INSERT OR IGNORE INTO engagement_stats (id, entity_type, entity_id, views, saves, applications, previous_views, updated_at) VALUES (?, 'institution', ?, ?, ?, ?, ?, ?)").bind(`eng-${id}`, id, 45_000 - index * 3_100, 8_400 - index * 570, 3_900 - index * 280, 40_000 - index * 2_900, now)));
  for (let offset = 179; offset >= 0; offset -= 1) {
    const date = new Date(); date.setUTCDate(date.getUTCDate() - offset);
    const wave = Math.round(Math.sin(offset / 12) * 25);
    statements.push(database.prepare("INSERT OR IGNORE INTO daily_user_metrics (metric_date, registrations, active_users, returning_users, is_mock, updated_at) VALUES (?, ?, ?, ?, 1, ?)").bind(date.toISOString().slice(0, 10), 55 + wave + Math.round((179 - offset) / 8), 680 + wave * 4 + (179 - offset) * 3, 310 + wave * 2 + (179 - offset), now));
  }
  const alertRows = [
    ["mock-alert-links", "broken_links", "Broken links detected", 24, "critical"],
    ["mock-alert-deadlines", "expired_deadlines", "Expired deadlines require review", 17, "high"],
    ["mock-alert-imports", "failed_imports", "Failed CSV imports", 5, "high"],
    ["mock-alert-notifications", "failed_notifications", "Notification deliveries failed", 9, "medium"],
  ];
  for (const [id, type, title, count, severity] of alertRows) statements.push(database.prepare("INSERT OR IGNORE INTO admin_alerts (id, alert_type, title, affected_count, severity, status, detail_json, detected_at, is_mock, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 'open', ?, ?, 1, ?, ?)").bind(id, type, title, count, severity, JSON.stringify({ mockDataNotice: "Development seed alert" }), now, now, now));
  statements.push(database.prepare("INSERT INTO platform_settings (key, value_json, updated_by_email, updated_at) VALUES ('development.admin_seed', ?, ?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_by_email = excluded.updated_by_email, updated_at = excluded.updated_at").bind(JSON.stringify({ version: 1, mock: true }), seedOwner, now));
  for (let index = 0; index < statements.length; index += 75) await database.batch(statements.slice(index, index + 75));
  return true;
}
