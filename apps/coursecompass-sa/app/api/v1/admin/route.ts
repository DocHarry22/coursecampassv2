import { ensureDatabaseSchema, getD1, parseJson } from "@/db/runtime";
import { apiError, apiSuccess, cleanText, readJsonObject } from "@/lib/api-response";
import { can, canAccessAdmin, canManageContent, canManageUsers, getApiUser, writeAuditLog } from "@/lib/server-auth";

export const runtime = "edge";

const recordTypes = ["institution", "programme", "aps_rule", "career", "bursary", "learnership", "deadline", "guide"];
const contentStatuses = ["draft", "pending_verification", "verified", "archived"];
const adminRoleMap: Record<string, string> = {
  "Super Admin": "super_admin",
  Admin: "admin",
  "Content Admin": "content_admin",
  "Data Reviewer": "data_reviewer",
  Reviewer: "data_reviewer",
  "Community Moderator": "community_moderator",
  Moderator: "community_moderator",
  "Support Admin": "support_admin",
  "Institution Admin": "institution_admin",
  Analyst: "analyst",
  super_admin: "super_admin",
  admin: "admin",
  content_admin: "content_admin",
  data_reviewer: "data_reviewer",
  reviewer: "data_reviewer",
  community_moderator: "community_moderator",
  moderator: "community_moderator",
  support_admin: "support_admin",
  institution_admin: "institution_admin",
  analyst: "analyst",
};

function effectiveRole(user: { role: string; adminRole?: string | null }): string {
  return user.adminRole ?? user.role;
}

function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(",")}]`;
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b));
    return `{${entries.map(([key, item]) => `${JSON.stringify(key)}:${stableJson(item)}`).join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}

export async function GET(): Promise<Response> {
  const user = await getApiUser();
  if (!user || !canAccessAdmin(effectiveRole(user))) return apiError(403, "ADMIN_REQUIRED", "Administrator access is required.");
  if (effectiveRole(user) === "institution_admin") return apiError(403, "SCOPED_ADMIN_REQUIRED", "Use the institution-scoped administration endpoints.");
  await ensureDatabaseSchema();
  const database = getD1();
  const [content, verifications, corrections, audits, counts, users] = await Promise.all([
    database.prepare(
      `SELECT id, record_type AS recordType, slug, title, payload_json AS payloadJson,
        status, is_active AS isActive, created_by_email AS createdByEmail,
        updated_by_email AS updatedByEmail, created_at AS createdAt, updated_at AS updatedAt
       FROM content_records ORDER BY updated_at DESC LIMIT 250`,
    ).all<Record<string, string>>(),
    database.prepare(
      `SELECT id, record_type AS recordType, record_id AS recordId, status,
        source_title AS sourceTitle, source_url AS sourceUrl, source_organisation AS sourceOrganisation,
        academic_year AS academicYear, last_verified_at AS lastVerifiedAt,
        verified_by_email AS verifiedByEmail, notes, updated_at AS updatedAt
       FROM verification_records ORDER BY updated_at DESC LIMIT 250`,
    ).all<Record<string, string>>(),
    database.prepare(
      `SELECT id, record_type AS recordType,
        record_id AS recordId, message, source_url AS sourceUrl, status,
        assigned_to_email AS assignedToEmail, created_at AS createdAt, updated_at AS updatedAt
       FROM correction_requests ORDER BY created_at DESC LIMIT 100`,
    ).all<Record<string, string>>(),
    database.prepare(
      `SELECT id, actor_email AS actorEmail, action, entity_type AS entityType,
        entity_id AS entityId, detail_json AS detailJson, created_at AS createdAt
       FROM audit_logs
       ${canManageUsers(effectiveRole(user)) ? "" : "WHERE action LIKE 'content.%' OR action LIKE 'verification.%' OR action LIKE 'import.%' OR action LIKE 'correction.%' OR action LIKE 'review.%'"}
       ORDER BY created_at DESC LIMIT 100`,
    ).all<Record<string, string>>(),
    database.prepare(
      `SELECT
        (SELECT COUNT(*) FROM user_accounts) AS users,
        (SELECT COUNT(*) FROM academic_profiles WHERE archived_at IS NULL) AS profiles,
        (SELECT COUNT(*) FROM application_records) AS applications,
        (SELECT COUNT(*) FROM content_records WHERE status = 'pending_verification') AS pendingContent,
        (SELECT COUNT(*) FROM verification_records WHERE status = 'pending_verification') AS pendingVerification,
        (SELECT COUNT(*) FROM correction_requests WHERE status IN ('open','reviewing')) AS openCorrections`,
    ).first<Record<string, number>>(),
    ["admin", "super_admin", "community_moderator", "support_admin"].includes(effectiveRole(user))
      ? database.prepare(
          `SELECT u.id, u.email, u.display_name AS displayName, u.role, u.status,
            p.role AS adminRole, p.institution_id AS institutionId,
            u.created_at AS createdAt, u.last_login_at AS lastLoginAt
           FROM user_accounts u LEFT JOIN admin_permissions p ON p.user_email = u.email
           ORDER BY u.created_at DESC LIMIT 250`,
        ).all<Record<string, string>>()
      : Promise.resolve({ results: [], success: true, meta: {} } as D1Result<Record<string, string>>),
  ]);

  return apiSuccess({
    actor: { email: user.email, displayName: user.displayName, role: effectiveRole(user), adminRole: user.adminRole },
    counts: counts ?? {},
    content: content.results.map((row) => ({ ...row, payload: parseJson(row.payloadJson, {}), payloadJson: undefined })),
    verifications: verifications.results,
    corrections: corrections.results,
    audits: audits.results.map((row) => ({ ...row, detail: parseJson(row.detailJson, {}), detailJson: undefined })),
    users: users.results,
  });
}

export async function POST(request: Request): Promise<Response> {
  const user = await getApiUser();
  if (!user || !canAccessAdmin(effectiveRole(user))) return apiError(403, "ADMIN_REQUIRED", "Administrator access is required.");
  if (effectiveRole(user) === "institution_admin") return apiError(403, "SCOPED_ADMIN_REQUIRED", "Use the institution-scoped administration endpoints.");
  const body = await readJsonObject(request);
  if (!body.ok) return body.response;
  const action = cleanText(body.value.action, 80);
  await ensureDatabaseSchema();
  const database = getD1();
  const now = new Date().toISOString();

  if (action === "content.create") {
    if (!canManageContent(effectiveRole(user))) return apiError(403, "CONTENT_ADMIN_REQUIRED", "Content administration access is required.");
    const recordType = cleanText(body.value.recordType, 40);
    const slug = cleanText(body.value.slug, 140).toLowerCase();
    const title = cleanText(body.value.title, 180);
    const status = cleanText(body.value.status, 40) || "draft";
    const payload = body.value.payload && typeof body.value.payload === "object" ? body.value.payload : {};
    if (!recordTypes.includes(recordType) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || !title || !contentStatuses.includes(status)) {
      return apiError(422, "VALIDATION_ERROR", "Choose a supported record type, kebab-case slug, title and status.");
    }
    if (status === "verified") {
      return apiError(409, "VERIFICATION_REQUIRED", "Create the record in a review state, attach a verified official source, then publish it.");
    }
    const id = crypto.randomUUID();
    try {
      await database.prepare(
        `INSERT INTO content_records
          (id, record_type, slug, title, payload_json, status, is_active,
           created_by_email, updated_by_email, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 'true', ?, ?, ?, ?)`,
      ).bind(id, recordType, slug, title, JSON.stringify(payload), status, user.email, user.email, now, now).run();
    } catch {
      return apiError(409, "DUPLICATE_RECORD", "A record with this type and slug already exists.");
    }
    await writeAuditLog(user.email, "content.create", recordType, id, { slug, status });
    return apiSuccess({ id, recordType, slug, title, status, payload }, 201);
  }

  if (action === "content.update") {
    if (!canManageContent(effectiveRole(user))) return apiError(403, "CONTENT_ADMIN_REQUIRED", "Content administration access is required.");
    const id = cleanText(body.value.id, 80);
    const title = cleanText(body.value.title, 180);
    const status = cleanText(body.value.status, 40);
    const payload = body.value.payload && typeof body.value.payload === "object" ? body.value.payload : {};
    if (!id || !title || !contentStatuses.includes(status)) return apiError(422, "VALIDATION_ERROR", "Record id, title and valid status are required.");
    const existing = await database.prepare(
      "SELECT record_type AS recordType, title, payload_json AS payloadJson, status FROM content_records WHERE id = ? LIMIT 1",
    ).bind(id).first<{ recordType: string; title: string; payloadJson: string; status: string }>();
    if (!existing) return apiError(404, "CONTENT_NOT_FOUND", "That content record was not found.");
    const factsChanged = existing.title !== title || stableJson(parseJson(existing.payloadJson, {})) !== stableJson(payload);
    const nextStatus = factsChanged && status === "verified" ? "pending_verification" : status;
    if (nextStatus === "verified") {
      if (!canManageUsers(effectiveRole(user))) return apiError(403, "ADMIN_REQUIRED", "Only a Super Admin can publish a verified record.");
      const evidence = await database.prepare(
        `SELECT v.id FROM content_records c
         JOIN verification_records v ON v.record_type = c.record_type AND v.record_id = c.id
         WHERE c.id = ? AND v.status = 'verified' LIMIT 1`,
      ).bind(id).first<{ id: string }>();
      if (!evidence) return apiError(409, "VERIFICATION_REQUIRED", "Attach and verify an official source for this record before publishing it.");
    }
    const result = await database.prepare(
      `UPDATE content_records SET title = ?, payload_json = ?, status = ?,
        is_active = ?, updated_by_email = ?, updated_at = ? WHERE id = ?`,
    ).bind(title, JSON.stringify(payload), nextStatus, nextStatus === "archived" ? "false" : "true", user.email, now, id).run();
    if (!result.meta.changes) return apiError(404, "CONTENT_NOT_FOUND", "That content record was not found.");
    if (factsChanged) {
      await database.prepare(
        `UPDATE verification_records SET status = 'pending_verification',
          last_verified_at = NULL, verified_by_email = NULL, updated_at = ?
         WHERE record_type = ? AND record_id = ?`,
      ).bind(now, existing.recordType, id).run();
    }
    await writeAuditLog(user.email, "content.update", "content_record", id, { requestedStatus: status, status: nextStatus, factsChanged });
    return apiSuccess({ id, title, status: nextStatus, payload, verificationReset: factsChanged });
  }

  if (action === "verification.upsert") {
    if (!canManageContent(effectiveRole(user))) return apiError(403, "REVIEWER_REQUIRED", "Reviewer access is required.");
    const recordType = cleanText(body.value.recordType, 40);
    const recordId = cleanText(body.value.recordId, 120);
    const sourceTitle = cleanText(body.value.sourceTitle, 240);
    const sourceUrl = cleanText(body.value.sourceUrl, 500);
    const sourceOrganisation = cleanText(body.value.sourceOrganisation, 180);
    const academicYear = cleanText(body.value.academicYear, 12);
    const status = cleanText(body.value.status, 40) || "pending_verification";
    const notes = cleanText(body.value.notes, 3000);
    if (!recordTypes.includes(recordType) || !recordId || !sourceTitle || !sourceOrganisation || !/^https:\/\//i.test(sourceUrl) || !/^20\d{2}$/.test(academicYear) || !["pending_verification", "verified", "rejected", "expired"].includes(status)) {
      return apiError(422, "VALIDATION_ERROR", "Verification needs a record, official HTTPS source, organisation, academic year and valid status.");
    }
    const existing = await database.prepare("SELECT id FROM verification_records WHERE record_type = ? AND record_id = ?").bind(recordType, recordId).first<{ id: string }>();
    const id = existing?.id ?? crypto.randomUUID();
    await database.prepare(
      `INSERT INTO verification_records
        (id, record_type, record_id, status, source_title, source_url, source_organisation,
         academic_year, last_verified_at, verified_by_email, notes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(record_type, record_id) DO UPDATE SET
         status = excluded.status, source_title = excluded.source_title,
         source_url = excluded.source_url, source_organisation = excluded.source_organisation,
         academic_year = excluded.academic_year, last_verified_at = excluded.last_verified_at,
         verified_by_email = excluded.verified_by_email, notes = excluded.notes,
         updated_at = excluded.updated_at`,
    ).bind(id, recordType, recordId, status, sourceTitle, sourceUrl, sourceOrganisation, academicYear, status === "verified" ? now : null, status === "verified" ? user.email : null, notes, now, now).run();
    await writeAuditLog(user.email, "verification.upsert", recordType, recordId, { status, academicYear, sourceUrl });
    return apiSuccess({ id, recordType, recordId, status, sourceTitle, sourceUrl, sourceOrganisation, academicYear });
  }

  if (action === "user.update") {
    if (!can(effectiveRole(user), "roles.write")) return apiError(403, "ADMIN_REQUIRED", "Super Admin access is required to change roles.");
    const email = cleanText(body.value.email, 320).toLowerCase();
    const requestedRole = cleanText(body.value.role, 40);
    const role = adminRoleMap[requestedRole];
    const status = cleanText(body.value.status, 40);
    if (!email || !role || !["active", "suspended"].includes(status)) return apiError(422, "VALIDATION_ERROR", "Choose a valid user, administrator role and status.");
    if (email === user.email && (role !== "super_admin" || status !== "active")) return apiError(409, "SELF_LOCKOUT_BLOCKED", "You cannot remove your own active Super Admin access.");
    const result = await database.prepare("UPDATE user_accounts SET status = ?, updated_at = ? WHERE email = ?").bind(status, now, email).run();
    if (!result.meta.changes) return apiError(404, "USER_NOT_FOUND", "That user was not found.");
    await database.prepare(
      `INSERT INTO admin_permissions (user_email, role, granted_by_email, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(user_email) DO UPDATE SET role = excluded.role,
         granted_by_email = excluded.granted_by_email, updated_at = excluded.updated_at`,
    ).bind(email, role, user.email, now, now).run();
    await writeAuditLog(user.email, "user.update", "user", email, { role, status });
    return apiSuccess({ email, role, status });
  }

  if (action === "correction.update") {
    const id = cleanText(body.value.id, 80);
    const status = cleanText(body.value.status, 40);
    if (!id || !["open", "reviewing", "resolved", "closed"].includes(status)) return apiError(422, "VALIDATION_ERROR", "Choose a valid correction status.");
    const result = await database.prepare("UPDATE correction_requests SET status = ?, assigned_to_email = ?, updated_at = ? WHERE id = ?").bind(status, user.email, now, id).run();
    if (!result.meta.changes) return apiError(404, "CORRECTION_NOT_FOUND", "That correction request was not found.");
    await writeAuditLog(user.email, "correction.update", "correction", id, { status });
    return apiSuccess({ id, status, assignedToEmail: user.email });
  }

  if (action === "import.preview" || action === "import.commit") {
    if (!canManageContent(effectiveRole(user))) return apiError(403, "CONTENT_ADMIN_REQUIRED", "Content administration access is required.");
    const rows = Array.isArray(body.value.rows) ? body.value.rows.slice(0, 250) : [];
    const validated = rows.map((candidate, index) => {
      const row = candidate && typeof candidate === "object" && !Array.isArray(candidate) ? candidate as Record<string, unknown> : {};
      const recordType = cleanText(row.recordType, 40);
      const slug = cleanText(row.slug, 140).toLowerCase();
      const title = cleanText(row.title, 180);
      const errors = [
        ...(!recordTypes.includes(recordType) ? ["Unsupported recordType"] : []),
        ...(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ? ["Invalid slug"] : []),
        ...(!title ? ["Missing title"] : []),
      ];
      return { index, recordType, slug, title, payload: row.payload && typeof row.payload === "object" ? row.payload : {}, errors };
    });
    const invalid = validated.filter((row) => row.errors.length);
    const duplicateKeys = validated.map((row) => `${row.recordType}:${row.slug}`).filter((key, index, values) => values.indexOf(key) !== index);
    if (action === "import.preview") return apiSuccess({ total: validated.length, valid: validated.length - invalid.length, invalid, duplicateKeys: Array.from(new Set(duplicateKeys)) });
    if (invalid.length || duplicateKeys.length) return apiError(422, "IMPORT_INVALID", "Fix invalid or duplicate rows before committing the import.");
    const statements = validated.map((row) => database.prepare(
      `INSERT INTO content_records
        (id, record_type, slug, title, payload_json, status, is_active,
         created_by_email, updated_by_email, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 'pending_verification', 'true', ?, ?, ?, ?)`,
    ).bind(crypto.randomUUID(), row.recordType, row.slug, row.title, JSON.stringify(row.payload), user.email, user.email, now, now));
    try {
      await database.batch(statements);
    } catch {
      return apiError(409, "IMPORT_CONFLICT", "One or more imported records already exist.");
    }
    await writeAuditLog(user.email, "import.commit", "content_records", "batch", { count: validated.length });
    return apiSuccess({ imported: validated.length }, 201);
  }

  if (action === "audit.record") {
    const auditAction = cleanText(body.value.auditAction, 100);
    const entityType = cleanText(body.value.entityType, 80);
    const entityId = cleanText(body.value.entityId, 180);
    if (!auditAction || !entityType || !entityId) return apiError(422, "VALIDATION_ERROR", "Audit action, entity type and entity id are required.");
    await writeAuditLog(user.email, auditAction, entityType, entityId, { adminRole: effectiveRole(user) });
    return apiSuccess({ action: auditAction, entityType, entityId, createdAt: now }, 201);
  }

  return apiError(400, "UNKNOWN_ACTION", "Choose a supported administrator action.");
}
