import { offeringKeys, offeringSchema } from "@/lib/catalogue/model";
import { existingKeys } from "@/lib/catalogue/server";
import { reviewBatch } from "@/lib/catalogue/study-routes";
import { ensureDatabaseSchema, getD1, parseJson } from "@/db/runtime";
import { adminSeedEnabled, ensureAdminDevelopmentSeedData } from "@/db/admin-seed";
import {
  adminResourceConfig,
  calculateCompleteness,
  type AdminResourceName,
  validateAdminRecord,
  validateImportRows,
} from "@/lib/admin-domain";
import { can, getEffectiveAdminRole, writeAuditLog, type AppUser } from "@/lib/server-auth";
import { fundingSchema } from "@/lib/funding/model";

export class AdminServiceError extends Error {
  constructor(public status: number, public code: string, message: string) { super(message); }
}

export interface RequestAuditContext {
  ipAddress: string | null;
  userAgent: string | null;
  correlationId: string;
}

interface AdminResourceDetail {
  id: string;
  recordType: string;
  slug: string;
  title: string;
  status: string;
  payload: Record<string, unknown>;
  verification: Record<string, unknown> | null;
  auditHistory: Array<Record<string, unknown>>;
  [key: string]: unknown;
}

export function auditContextFromRequest(request: Request): RequestAuditContext {
  return {
    ipAddress: request.headers.get("cf-connecting-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
    userAgent: request.headers.get("user-agent"),
    correlationId: request.headers.get("x-correlation-id") ?? crypto.randomUUID(),
  };
}

function cleanString(value: unknown, max = 500) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function slugify(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 140);
}

function allowedPayload(resource: AdminResourceName, value: unknown): Record<string, unknown> {
  const source = value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
  if ((resource === "bursaries" || resource === "scholarships") && source.fundingVersion === 1) return fundingSchema.parse(source);
  const fields = new Set(adminResourceConfig[resource].fields);
  return Object.fromEntries(Object.entries(source).filter(([key]) => fields.has(key)));
}

function assertPermission(user: AppUser, permission: Parameters<typeof can>[1]) {
  if (!can(getEffectiveAdminRole(user), permission)) throw new AdminServiceError(403, "PERMISSION_DENIED", "Your administrator role does not allow this action.");
}

export function institutionScope(user: AppUser): string | null {
  if (getEffectiveAdminRole(user) !== "institution_admin") return null;
  if (!user.institutionId?.trim()) throw new AdminServiceError(403, "INSTITUTION_SCOPE_REQUIRED", "An assigned institution is required for this administrator account.");
  return user.institutionId;
}

export async function listAdminResources(resource: AdminResourceName, user: AppUser, searchParams: URLSearchParams) {
  const config = adminResourceConfig[resource];
  assertPermission(user, config.readPermission);
  await ensureDatabaseSchema();
  const database = getD1();
  const page = Math.max(1, Math.min(10_000, Number(searchParams.get("page")) || 1));
  const pageSize = Math.max(1, Math.min(100, Number(searchParams.get("pageSize")) || 20));
  const query = cleanString(searchParams.get("q"), 100).toLowerCase();
  const status = cleanString(searchParams.get("status"), 40);
  const sort = ["title", "created_at", "updated_at", "status"].includes(searchParams.get("sort") ?? "") ? searchParams.get("sort")! : "updated_at";
  const direction = searchParams.get("direction") === "asc" ? "ASC" : "DESC";
  const where = ["record_type = ?"];
  const bindings: unknown[] = [config.recordType];
  if (query) { where.push("(LOWER(title) LIKE ? OR LOWER(slug) LIKE ?)"); bindings.push(`%${query}%`, `%${query}%`); }
  if (status && status !== "all") { where.push("status = ?"); bindings.push(status); }
  const scope = institutionScope(user);
  if (scope) { where.push("(id = ? OR json_extract(payload_json, '$.institutionId') = ?)"); bindings.push(scope, scope); }
  const whereSql = where.join(" AND ");
  const [rows, total] = await Promise.all([
    database.prepare(
      `SELECT id, record_type AS recordType, slug, title, payload_json AS payloadJson,
        status, is_active AS isActive, created_by_email AS createdByEmail,
        updated_by_email AS updatedByEmail, created_at AS createdAt, updated_at AS updatedAt
       FROM content_records WHERE ${whereSql} ORDER BY ${sort} ${direction} LIMIT ? OFFSET ?`,
    ).bind(...bindings, pageSize, (page - 1) * pageSize).all<Record<string, string>>(),
    database.prepare(`SELECT COUNT(*) AS total FROM content_records WHERE ${whereSql}`).bind(...bindings).first<{ total: number }>(),
  ]);
  return {
    items: rows.results.map((row) => ({ ...row, payload: parseJson(row.payloadJson, {}), payloadJson: undefined })),
    pagination: { page, pageSize, total: total?.total ?? 0, pages: Math.max(1, Math.ceil((total?.total ?? 0) / pageSize)) },
    resource: { name: resource, label: config.label, fields: config.fields, requiredFields: config.requiredFields },
  };
}

export async function getAdminResource(resource: AdminResourceName, id: string, user: AppUser): Promise<AdminResourceDetail> {
  const config = adminResourceConfig[resource];
  assertPermission(user, config.readPermission);
  await ensureDatabaseSchema();
  const row = await getD1().prepare(
    `SELECT id, record_type AS recordType, slug, title, payload_json AS payloadJson,
      status, is_active AS isActive, created_by_email AS createdByEmail,
      updated_by_email AS updatedByEmail, created_at AS createdAt, updated_at AS updatedAt
     FROM content_records WHERE id = ? AND record_type = ? LIMIT 1`,
  ).bind(id, config.recordType).first<Record<string, string>>();
  if (!row) throw new AdminServiceError(404, "RECORD_NOT_FOUND", "That record was not found.");
  const payload = parseJson<Record<string, unknown>>(row.payloadJson, {});
  const scope = institutionScope(user);
  if (scope && id !== scope && payload.institutionId !== scope) throw new AdminServiceError(403, "INSTITUTION_SCOPE_REQUIRED", "This record belongs to another institution.");
  const [verification, audits] = await Promise.all([
    getD1().prepare("SELECT * FROM verification_records WHERE record_type = ? AND record_id = ? LIMIT 1").bind(config.recordType, id).first<Record<string, unknown>>(),
    getD1().prepare("SELECT id, actor_email AS actorEmail, action, module, detail_json AS detailJson, created_at AS createdAt FROM audit_logs WHERE entity_id = ? ORDER BY created_at DESC LIMIT 20").bind(id).all<Record<string, string>>(),
  ]);
  return { ...(row as Record<string, unknown>), payload, payloadJson: undefined, verification: verification ?? null, auditHistory: audits.results.map((audit) => ({ ...audit, detail: parseJson(audit.detailJson, {}) })) } as unknown as AdminResourceDetail;
}

export async function createAdminResource(resource: AdminResourceName, input: Record<string, unknown>, user: AppUser, requestContext: RequestAuditContext) {
  const config = adminResourceConfig[resource];
  assertPermission(user, config.writePermission);
  await ensureDatabaseSchema();
  const payload = allowedPayload(resource, input.payload ?? input);
  const scope = institutionScope(user);
  if (scope && resource !== "institutions") payload.institutionId = scope;
  if (scope && resource === "institutions" && input.id !== scope) throw new AdminServiceError(403, "INSTITUTION_SCOPE_REQUIRED", "Institution administrators may only manage their assigned institution.");
  const title = cleanString(input.title ?? payload.name, 180);
  const slug = slugify(cleanString(input.slug, 140) || title);
  const issues = validateAdminRecord(resource, { ...payload, name: payload.name ?? title });
  if (!title || !slug || issues.length) throw new AdminServiceError(422, "VALIDATION_ERROR", issues[0]?.message ?? "A title and valid slug are required.");
  const id = payload.catalogueVersion === 1 || payload.fundingVersion === 1 ? String(payload.id) : crypto.randomUUID();
  const now = new Date().toISOString();
  try {
    await getD1().prepare(
      `INSERT INTO content_records
        (id, record_type, slug, title, payload_json, status, is_active,
         created_by_email, updated_by_email, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 'pending_verification', 'true', ?, ?, ?, ?)`,
    ).bind(id, config.recordType, slug, title, JSON.stringify({ ...payload, name: payload.name ?? title }), user.email, user.email, now, now).run();
  } catch { throw new AdminServiceError(409, "DUPLICATE_RECORD", `A ${config.singular} with that slug already exists.`); }
  await getD1().prepare(
    `INSERT INTO approval_requests (id, queue_type, record_type, record_id, title,
      workflow_status, priority, submitted_by_email, previous_json, proposed_json,
      submitted_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 'submitted', 'medium', ?, '{}', ?, ?, ?, ?)`,
  ).bind(crypto.randomUUID(), `${config.recordType}_submission`, config.recordType, id, title, user.email, JSON.stringify(payload), now, now, now).run();
  await writeAuditLog(user.email, `${config.recordType}.create`, config.recordType, id, { slug }, { ...requestContext, module: resource, next: payload });
  return getAdminResource(resource, id, user);
}

export async function updateAdminResource(resource: AdminResourceName, id: string, input: Record<string, unknown>, user: AppUser, requestContext: RequestAuditContext) {
  const config = adminResourceConfig[resource];
  assertPermission(user, config.writePermission);
  const existing = await getAdminResource(resource, id, user);
  const previous = existing.payload as Record<string, unknown>;
  if (previous.fundingVersion === 1) throw new AdminServiceError(422,"FUNDING_REVIEW_REQUIRED","Edit this record through Funding source review so applicant windows and eligibility stay together.");
  const payload = { ...previous, ...allowedPayload(resource, input.payload ?? input) };
  if (previous.catalogueVersion === 1) { payload.id = id; payload.catalogueVersion = 1; }
  const title = cleanString(input.title ?? payload.name ?? existing.title, 180);
  payload.name = payload.name ?? title;
  const issues = validateAdminRecord(resource, payload);
  if (!title || issues.length) throw new AdminServiceError(422, "VALIDATION_ERROR", issues[0]?.message ?? "The record is invalid.");
  const now = new Date().toISOString();
  await getD1().prepare(
    `UPDATE content_records SET title = ?, payload_json = ?, status = 'pending_verification',
      updated_by_email = ?, updated_at = ? WHERE id = ? AND record_type = ?`,
  ).bind(title, JSON.stringify(payload), user.email, now, id, config.recordType).run();
  await getD1().prepare(
    `INSERT INTO approval_requests (id, queue_type, record_type, record_id, title,
      workflow_status, priority, submitted_by_email, previous_json, proposed_json,
      submitted_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 'submitted', 'medium', ?, ?, ?, ?, ?, ?)`,
  ).bind(crypto.randomUUID(), `${config.recordType}_edit`, config.recordType, id, title, user.email, JSON.stringify(previous), JSON.stringify(payload), now, now, now).run();
  await getD1().prepare("UPDATE verification_records SET status = 'pending_verification', last_verified_at = NULL, verified_by_email = NULL, updated_at = ? WHERE record_type = ? AND record_id = ?").bind(now, config.recordType, id).run();
  await writeAuditLog(user.email, `${config.recordType}.update`, config.recordType, id, {}, { ...requestContext, module: resource, previous, next: payload, reason: cleanString(input.reason, 500) || null });
  return getAdminResource(resource, id, user);
}

export async function archiveAdminResource(resource: AdminResourceName, id: string, archived: boolean, user: AppUser, requestContext: RequestAuditContext) {
  const config = adminResourceConfig[resource];
  assertPermission(user, config.writePermission);
  const existing = await getAdminResource(resource, id, user);
  const status = archived ? "archived" : "pending_verification";
  const now = new Date().toISOString();
  await getD1().prepare("UPDATE content_records SET status = ?, is_active = ?, updated_by_email = ?, updated_at = ? WHERE id = ? AND record_type = ?").bind(status, archived ? "false" : "true", user.email, now, id, config.recordType).run();
  await writeAuditLog(user.email, `${config.recordType}.${archived ? "archive" : "restore"}`, config.recordType, id, {}, { ...requestContext, module: resource, previous: { status: existing.status }, next: { status } });
  return { id, status, archived };
}

export async function verifyAdminResource(resource: AdminResourceName, id: string, input: Record<string, unknown>, user: AppUser, requestContext: RequestAuditContext) {
  assertPermission(user, "data.verify");
  const config = adminResourceConfig[resource];
  const existing = await getAdminResource(resource, id, user);
  if (existing.payload.fundingVersion === 1) throw new AdminServiceError(422,"FUNDING_REVIEW_REQUIRED","Review and publish this record through Funding source review.");
  const sourceUrl = cleanString(input.sourceUrl ?? (existing.payload as Record<string, unknown>).officialSourceUrl ?? (existing.payload as Record<string, unknown>).officialCourseUrl, 500);
  const academicYear = cleanString(input.academicYear ?? (existing.payload as Record<string, unknown>).academicYear, 12);
  if (!/^https:\/\//i.test(sourceUrl) || !/^20\d{2}$/.test(academicYear)) throw new AdminServiceError(422, "VERIFICATION_SOURCE_REQUIRED", "Verification requires an official HTTPS source and academic year.");
  if (resource==="courses" && existing.payload.catalogueVersion===1) {
    const parsed=offeringSchema.safeParse(existing.payload);
    if (!parsed.success || parsed.data.id!==id || academicYear!==String(parsed.data.intakeYear) ||
        !parsed.data.sources.some(s=>s.kind==="requirements" && s.year===parsed.data.intakeYear &&
          (s.url===sourceUrl || parsed.data.officialCourseUrl===sourceUrl)))
      throw new AdminServiceError(422,"CATALOGUE_SOURCE_REQUIRED","Check the offering, intake and official requirements URL.");
    if (parsed.data.confidence) {
      try { reviewBatch([parsed.data]); }
      catch { throw new AdminServiceError(422,"CATALOGUE_REVIEW_REQUIRED","Recheck source details, dates and field confidence."); }
    }
    const keys=await existingKeys(getD1(),parsed.data.intakeYear,id);
    if (offeringKeys(parsed.data).some(k=>keys.has(k)))
      throw new AdminServiceError(409,"DUPLICATE_OFFERING","Review the existing programme for this intake, campus and study mode.");
  }
  const now = new Date().toISOString();
  const verificationId = crypto.randomUUID();
  await getD1().prepare(
    `INSERT INTO verification_records
      (id, record_type, record_id, status, source_title, source_url, source_organisation,
       academic_year, last_verified_at, verified_by_email, notes, created_at, updated_at)
     VALUES (?, ?, ?, 'verified', ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(record_type, record_id) DO UPDATE SET status = 'verified', source_title = excluded.source_title,
       source_url = excluded.source_url, source_organisation = excluded.source_organisation,
       academic_year = excluded.academic_year, last_verified_at = excluded.last_verified_at,
       verified_by_email = excluded.verified_by_email, notes = excluded.notes, updated_at = excluded.updated_at`,
  ).bind(verificationId, config.recordType, id, cleanString(input.sourceTitle, 240) || existing.title, sourceUrl, cleanString(input.sourceOrganisation, 180) || "Official source", academicYear, now, user.email, cleanString(input.notes, 2000), now, now).run();
  const nextStatus = can(getEffectiveAdminRole(user), "content.publish") && input.publish === true ? "verified" : "pending_verification";
  await getD1().prepare("UPDATE content_records SET status = ?, updated_by_email = ?, updated_at = ? WHERE id = ?").bind(nextStatus, user.email, now, id).run();
  await writeAuditLog(user.email, `${config.recordType}.verify`, config.recordType, id, { sourceUrl, academicYear }, { ...requestContext, module: "verification", next: { verificationStatus: "verified", status: nextStatus } });
  return { id, verificationStatus: "verified", status: nextStatus, verifiedAt: now, verifiedBy: user.email };
}

export async function getDashboardSection(section: string, user: AppUser, searchParams: URLSearchParams) {
  assertPermission(user, "dashboard.read");
  const scope = institutionScope(user);
  if (scope) {
    // Global operational overviews are not an institution administrator surface.
    if (section !== "summary") throw new AdminServiceError(403, "INSTITUTION_SCOPE_REQUIRED", "Use the scoped content and application views for your institution.");
    await ensureDatabaseSchema();
    const counts = await getD1().prepare(
      `SELECT
        (SELECT COUNT(DISTINCT user_email) FROM application_records WHERE institution_id = ?) AS applicants,
        (SELECT COUNT(*) FROM content_records WHERE record_type = 'programme' AND status = 'verified' AND json_extract(payload_json, '$.institutionId') = ?) AS courses,
        (SELECT COUNT(*) FROM application_records WHERE institution_id = ?) AS applications`,
    ).bind(scope, scope, scope).first<Record<string, number>>();
    return { metrics: [
      { key: "users", label: "Applicants", value: counts?.applicants ?? 0, detail: "Applicants to your institution", change: 0, direction: "neutral" },
      { key: "courses", label: "Published courses", value: counts?.courses ?? 0, detail: "Your institution only", change: 0, direction: "neutral" },
      { key: "reviews", label: "Applications", value: counts?.applications ?? 0, detail: "Your institution only", change: 0, direction: "neutral" },
    ], source: "live" };
  }
  await ensureDatabaseSchema();
  await ensureAdminDevelopmentSeedData();
  const database = getD1();
  if (section === "summary") {
    const counts = await database.prepare(
      `SELECT
        (SELECT COUNT(*) FROM user_accounts WHERE status = 'active') AS totalUsers,
        (SELECT COUNT(*) FROM content_records WHERE record_type = 'institution' AND status = 'verified') AS institutions,
        (SELECT COUNT(*) FROM content_records WHERE record_type = 'programme' AND status = 'verified') AS publishedCourses,
        (SELECT COUNT(*) FROM approval_requests WHERE workflow_status IN ('submitted','under_review','changes_requested')) +
          (SELECT COUNT(*) FROM content_records WHERE status = 'pending_verification') AS pendingReviews,
        (SELECT COUNT(*) FROM content_records WHERE record_type = 'deadline' AND status != 'archived' AND
          date(json_extract(payload_json, '$.closingDate')) BETWEEN date('now') AND date('now','+30 days')) AS upcomingDeadlines,
        (SELECT COUNT(*) FROM moderation_reports WHERE status IN ('open','assigned','escalated')) +
          (SELECT COUNT(*) FROM correction_requests WHERE status IN ('open','reviewing')) AS communityReports`,
    ).first<Record<string, number>>();
    return { metrics: [
      { key: "users", label: "Total users", value: counts?.totalUsers ?? 0, detail: "Active registered users", change: 0, direction: "neutral" },
      { key: "institutions", label: "Institutions", value: counts?.institutions ?? 0, detail: "Verified institutions", change: 0, direction: "neutral" },
      { key: "courses", label: "Published courses", value: counts?.publishedCourses ?? 0, detail: "Live on the platform", change: 0, direction: "neutral" },
      { key: "reviews", label: "Pending reviews", value: counts?.pendingReviews ?? 0, detail: "Awaiting administrator review", change: 0, direction: "neutral" },
      { key: "deadlines", label: "Upcoming deadlines", value: counts?.upcomingDeadlines ?? 0, detail: "Within the next 30 days", change: 0, direction: "neutral" },
      { key: "reports", label: "Community reports", value: counts?.communityReports ?? 0, detail: "Open moderation items", change: 0, direction: "neutral" },
    ], source: adminSeedEnabled() ? "development_seed" : "live" };
  }
  if (section === "alerts") {
    const severity = cleanString(searchParams.get("severity"), 20);
    const result = await database.prepare(
      `SELECT id, alert_type AS alertType, title, affected_count AS affectedCount, severity,
        status, assigned_to_email AS assignedToEmail, record_type AS recordType,
        record_id AS recordId, detail_json AS detailJson, detected_at AS detectedAt,
        is_mock AS isMock FROM admin_alerts WHERE status != 'resolved'
        ${severity && severity !== "all" ? "AND severity = ?" : ""}
       ORDER BY CASE severity WHEN 'critical' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 ELSE 4 END, detected_at DESC LIMIT 50`,
    ).bind(...(severity && severity !== "all" ? [severity] : [])).all<Record<string, string | number>>();
    return { items: result.results.map((row) => ({ ...row, detail: parseJson(String(row.detailJson), {}), detailJson: undefined })) };
  }
  if (section === "approvals") {
    const result = await database.prepare(
      `SELECT queue_type AS queueType, COUNT(*) AS pending, MIN(submitted_at) AS oldestSubmittedAt,
        assigned_to_email AS assignedReviewer, priority
       FROM approval_requests WHERE workflow_status IN ('submitted','under_review','changes_requested')
       GROUP BY queue_type, assigned_to_email, priority ORDER BY pending DESC`,
    ).all<Record<string, string | number>>();
    return { items: result.results };
  }
  if (section === "completeness") {
    const year = cleanString(searchParams.get("academicYear"), 12);
    const rows = await database.prepare(
      `SELECT payload_json AS payloadJson FROM content_records WHERE record_type = 'programme' AND status != 'archived'
       ${year ? "AND json_extract(payload_json, '$.academicYear') = ?" : ""} LIMIT 5000`,
    ).bind(...(year ? [year] : [])).all<{ payloadJson: string }>();
    const records = rows.results.map((row) => parseJson<Record<string, unknown>>(row.payloadJson, {}));
    const required = ["name", "institutionId", "duration", "tuitionFee", "apsRequirement", "academicYear", "officialCourseUrl"];
    const overall = calculateCompleteness(records, required);
    const categories = [
      { key: "verified", label: "Verified records", count: records.filter((record) => record.verificationStatus === "verified").length },
      { key: "fees", label: "Missing fees", count: records.filter((record) => !record.tuitionFee).length },
      { key: "aps", label: "Missing APS", count: records.filter((record) => !record.apsRequirement).length },
      { key: "duration", label: "Missing duration", count: records.filter((record) => !record.duration).length },
      { key: "sources", label: "Missing source links", count: records.filter((record) => !record.officialCourseUrl).length },
      { key: "outdated", label: "Outdated records", count: records.filter((record) => Number(record.academicYear) < new Date().getFullYear()).length },
    ];
    return { overall, totalRecords: records.length, categories };
  }
  if (section === "deadlines") {
    const result = await database.prepare(
      `SELECT id, title, payload_json AS payloadJson, status FROM content_records
       WHERE record_type = 'deadline' AND status != 'archived' AND json_extract(payload_json, '$.closingDate') IS NOT NULL
       ORDER BY date(json_extract(payload_json, '$.closingDate')) ASC LIMIT 50`,
    ).all<Record<string, string>>();
    return { items: result.results.map((row) => { const payload = parseJson<Record<string, unknown>>(row.payloadJson, {}); const closingDate = typeof payload.closingDate === "string" ? payload.closingDate : null; return { id: row.id, title: row.title, status: row.status, ...payload, daysRemaining: closingDate ? Math.ceil((new Date(closingDate).getTime() - Date.now()) / 86_400_000) : null }; }) };
  }
  if (section === "user-growth") {
    const range = Math.max(7, Math.min(365, Number(searchParams.get("days")) || 180));
    const result = await database.prepare(
      `SELECT metric_date AS date, registrations, active_users AS activeUsers,
        returning_users AS returningUsers, is_mock AS isMock
       FROM daily_user_metrics WHERE date(metric_date) >= date('now', ?) ORDER BY metric_date ASC`,
    ).bind(`-${range} days`).all<Record<string, string | number>>();
    return { items: result.results, rangeDays: range };
  }
  if (section === "popular") {
    const sort = ["views", "saves", "applications"].includes(searchParams.get("sort") ?? "") ? searchParams.get("sort")! : "views";
    const result = await database.prepare(
      `SELECT e.entity_type AS entityType, e.entity_id AS entityId, c.title,
        c.payload_json AS payloadJson, e.views, e.saves, e.applications, e.previous_views AS previousViews
       FROM engagement_stats e JOIN content_records c ON c.id = e.entity_id
       WHERE e.entity_type IN ('programme','institution') AND c.status != 'archived'
       ORDER BY e.${sort} DESC LIMIT 20`,
    ).all<Record<string, string | number>>();
    return { items: result.results.map((row) => ({ ...row, payload: parseJson(String(row.payloadJson), {}), payloadJson: undefined })) };
  }
  if (section === "moderation") {
    const result = await database.prepare(
      `SELECT report_type AS reportType, COUNT(*) AS count, MIN(created_at) AS oldestAt,
        severity, assigned_to_email AS assignedModerator
       FROM moderation_reports WHERE status IN ('open','assigned','escalated')
       GROUP BY report_type, severity, assigned_to_email ORDER BY count DESC`,
    ).all<Record<string, string | number>>();
    return { items: result.results };
  }
  if (section === "activity") {
    assertPermission(user, "audit.read");
    const result = await database.prepare(
      `SELECT id, actor_email AS actorEmail, action, module, entity_type AS entityType,
        entity_id AS entityId, previous_json AS previousJson, new_json AS newJson,
        detail_json AS detailJson, ip_address AS ipAddress, result, created_at AS createdAt
       FROM audit_logs ORDER BY created_at DESC LIMIT 100`,
    ).all<Record<string, string>>();
    return { items: result.results.map((row) => ({ ...row, previous: parseJson(row.previousJson, {}), next: parseJson(row.newJson, {}), detail: parseJson(row.detailJson, {}) })) };
  }
  if (section === "system-health") {
    const [failedJobs, integrations, lastAudit] = await Promise.all([
      database.prepare("SELECT COUNT(*) AS count FROM system_jobs WHERE status = 'failed'").first<{ count: number }>(),
      database.prepare("SELECT value_json AS valueJson FROM platform_settings WHERE key = 'integrations.health' LIMIT 1").first<{ valueJson: string }>(),
      database.prepare("SELECT created_at AS createdAt FROM audit_logs ORDER BY created_at DESC LIMIT 1").first<{ createdAt: string }>(),
    ]);
    const integrationHealth = parseJson<Record<string, unknown>>(integrations?.valueJson ?? "{}", {});
    return { database: "healthy", api: "healthy", serverUptime: "not measured", backupStatus: "not verified", lastBackup: null, activeIntegrations: Number(integrationHealth.active ?? 0), failedScheduledJobs: failedJobs?.count ?? 0, emailDelivery: String(integrationHealth.email ?? "not configured"), pushNotifications: String(integrationHealth.push ?? "not configured"), lastActivityAt: lastAudit?.createdAt ?? null };
  }
  if (section === "search") {
    const query = cleanString(searchParams.get("q"), 100).toLowerCase();
    if (query.length < 2) return { groups: [] };
    const pattern = `%${query}%`;
    const [content, users, reports] = await Promise.all([
      database.prepare("SELECT id, record_type AS type, title, slug AS subtitle FROM content_records WHERE LOWER(title) LIKE ? AND status != 'archived' LIMIT 12").bind(pattern).all<Record<string, string>>(),
      can(getEffectiveAdminRole(user), "users.read") ? database.prepare("SELECT id, 'user' AS type, display_name AS title, email AS subtitle FROM user_accounts WHERE LOWER(display_name) LIKE ? OR LOWER(email) LIKE ? LIMIT 8").bind(pattern, pattern).all<Record<string, string>>() : Promise.resolve({ results: [] } as unknown as D1Result<Record<string, string>>),
      can(getEffectiveAdminRole(user), "community.read") ? database.prepare("SELECT id, report_type AS type, reason AS title, target_id AS subtitle FROM moderation_reports WHERE LOWER(reason) LIKE ? LIMIT 8").bind(pattern).all<Record<string, string>>() : Promise.resolve({ results: [] } as unknown as D1Result<Record<string, string>>),
    ]);
    return { groups: [{ label: "Content", items: content.results }, { label: "Users", items: users.results }, { label: "Reports", items: reports.results }].filter((group) => group.items.length) };
  }
  throw new AdminServiceError(404, "DASHBOARD_SECTION_NOT_FOUND", "That dashboard section does not exist.");
}

export async function createImportJob(resource: AdminResourceName, fileName: string, rows: Array<Record<string, unknown>>, columnMap: Record<string, string>, user: AppUser, requestContext: RequestAuditContext) {
  assertPermission(user, "data.import");
  await ensureDatabaseSchema();
  if (!rows.length || rows.length > 5000) throw new AdminServiceError(422, "IMPORT_SIZE_INVALID", "Import between 1 and 5,000 rows at a time.");
  const mappedRows = Object.keys(columnMap).length ? rows.map((row) => Object.fromEntries(Object.entries(columnMap).filter(([, target]) => target).map(([source, target]) => [target, row[source]]))) : rows;
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  await getD1().prepare(
    `INSERT INTO import_jobs (id, file_name, record_type, status, column_map_json, rows_json,
      validation_json, imported_ids_json, total_rows, valid_rows, invalid_rows, created_by_email,
      created_at, updated_at) VALUES (?, ?, ?, 'uploaded', ?, ?, '{}', '[]', ?, 0, 0, ?, ?, ?)`,
  ).bind(id, cleanString(fileName, 180) || "import.csv", resource, JSON.stringify(columnMap), JSON.stringify(mappedRows), mappedRows.length, user.email, now, now).run();
  await writeAuditLog(user.email, "import.upload", "import_job", id, { fileName, rows: rows.length }, { ...requestContext, module: "data" });
  return { id, status: "uploaded", totalRows: rows.length };
}

export async function validateImportJob(id: string, user: AppUser, requestContext: RequestAuditContext) {
  assertPermission(user, "data.import");
  await ensureDatabaseSchema();
  const job = await getD1().prepare("SELECT record_type AS recordType, rows_json AS rowsJson FROM import_jobs WHERE id = ? LIMIT 1").bind(id).first<{ recordType: AdminResourceName; rowsJson: string }>();
  if (!job || !(job.recordType in adminResourceConfig)) throw new AdminServiceError(404, "IMPORT_NOT_FOUND", "That import was not found.");
  const rows = parseJson<Array<Record<string, unknown>>>(job.rowsJson, []);
  const validated = validateImportRows(job.recordType, rows);
  const existingSlugs = new Set<string>();
  const recordType = adminResourceConfig[job.recordType].recordType;
  for (let index = 0; index < validated.length; index += 90) {
    const slugs = validated.slice(index, index + 90).map((row) => row.slug).filter(Boolean);
    if (!slugs.length) continue;
    const placeholders = slugs.map(() => "?").join(",");
    const existing = await getD1().prepare(`SELECT slug FROM content_records WHERE record_type = ? AND slug IN (${placeholders})`).bind(recordType, ...slugs).all<{ slug: string }>();
    existing.results.forEach((row) => existingSlugs.add(row.slug));
  }
  validated.forEach((row) => { if (existingSlugs.has(row.slug)) row.issues.push({ row: row.index + 2, field: "slug", message: "A record with this slug already exists." }); });
  const valid = validated.filter((row) => !row.issues.length).length;
  const invalid = validated.length - valid;
  const status = invalid ? valid ? "partially_valid" : "failed" : "ready";
  const now = new Date().toISOString();
  await getD1().prepare("UPDATE import_jobs SET status = ?, validation_json = ?, valid_rows = ?, invalid_rows = ?, updated_at = ? WHERE id = ?").bind(status, JSON.stringify(validated), valid, invalid, now, id).run();
  await writeAuditLog(user.email, "import.validate", "import_job", id, { valid, invalid, status }, { ...requestContext, module: "data" });
  return { id, status, total: validated.length, valid, invalid, rows: validated };
}

export async function executeImportJob(id: string, user: AppUser, requestContext: RequestAuditContext) {
  assertPermission(user, "data.import");
  await ensureDatabaseSchema();
  const job = await getD1().prepare("SELECT record_type AS recordType, status, validation_json AS validationJson FROM import_jobs WHERE id = ? LIMIT 1").bind(id).first<{ recordType: AdminResourceName; status: string; validationJson: string }>();
  if (!job) throw new AdminServiceError(404, "IMPORT_NOT_FOUND", "That import was not found.");
  if (!["ready", "partially_valid"].includes(job.status)) throw new AdminServiceError(409, "IMPORT_NOT_READY", "Validate the import before execution.");
  const config = adminResourceConfig[job.recordType];
  const rows = parseJson<Array<{ slug: string; name: string; payload: Record<string, unknown>; issues: unknown[] }>>(job.validationJson, []).filter((row) => !row.issues.length);
  const now = new Date().toISOString();
  const ids = rows.map((row) => row.payload.catalogueVersion === 1 ? String(row.payload.id) : crypto.randomUUID());
  const statements = rows.map((row, index) => getD1().prepare(
    `INSERT INTO content_records (id, record_type, slug, title, payload_json, status, is_active,
      created_by_email, updated_by_email, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 'pending_verification', 'true', ?, ?, ?, ?)`,
  ).bind(ids[index], config.recordType, row.slug, row.name, JSON.stringify(row.payload), user.email, user.email, now, now));
  try { if (statements.length) await getD1().batch(statements); }
  catch { throw new AdminServiceError(409, "IMPORT_CONFLICT", "One or more valid rows conflict with existing records."); }
  await getD1().prepare("UPDATE import_jobs SET status = 'completed', imported_ids_json = ?, completed_at = ?, updated_at = ? WHERE id = ?").bind(JSON.stringify(ids), now, now, id).run();
  await writeAuditLog(user.email, "import.execute", "import_job", id, { imported: ids.length }, { ...requestContext, module: "data", next: { importedIds: ids } });
  return { id, status: "completed", imported: ids.length, skipped: rows.length - ids.length };
}

export async function rollbackImportJob(id: string, user: AppUser, requestContext: RequestAuditContext) {
  assertPermission(user, "data.import");
  await ensureDatabaseSchema();
  const job = await getD1().prepare("SELECT status, imported_ids_json AS importedIdsJson FROM import_jobs WHERE id = ? LIMIT 1").bind(id).first<{ status: string; importedIdsJson: string }>();
  if (!job) throw new AdminServiceError(404, "IMPORT_NOT_FOUND", "That import was not found.");
  if (job.status !== "completed") throw new AdminServiceError(409, "IMPORT_NOT_ROLLBACKABLE", "Only completed imports can be rolled back.");
  const ids = parseJson<string[]>(job.importedIdsJson, []);
  const now = new Date().toISOString();
  if (ids.length) await getD1().batch(ids.map((recordId) => getD1().prepare("UPDATE content_records SET status = 'archived', is_active = 'false', updated_by_email = ?, updated_at = ? WHERE id = ?").bind(user.email, now, recordId)));
  await getD1().prepare("UPDATE import_jobs SET status = 'rolled_back', rolled_back_at = ?, updated_at = ? WHERE id = ?").bind(now, now, id).run();
  await writeAuditLog(user.email, "import.rollback", "import_job", id, { archived: ids.length }, { ...requestContext, module: "data" });
  return { id, status: "rolled_back", archived: ids.length };
}
