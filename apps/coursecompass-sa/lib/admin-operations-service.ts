import { ensureDatabaseSchema, getD1, parseJson } from "@/db/runtime";
import { adminRoleValues, normaliseAdminRole } from "@/lib/admin-permissions";
import { AdminServiceError, institutionScope, type RequestAuditContext } from "@/lib/admin-service";
import { can, getEffectiveAdminRole, writeAuditLog, type AppUser } from "@/lib/server-auth";

function requirePermission(user: AppUser, permission: Parameters<typeof can>[1]) {
  if (!can(getEffectiveAdminRole(user), permission)) throw new AdminServiceError(403, "PERMISSION_DENIED", "Your administrator role does not allow this action.");
}

function pageOptions(params: URLSearchParams) {
  return { page: Math.max(1, Number(params.get("page")) || 1), pageSize: Math.max(1, Math.min(100, Number(params.get("pageSize")) || 20)), query: (params.get("q") ?? "").trim().toLowerCase().slice(0, 100) };
}

export async function listOperationalResource(resource: string, user: AppUser, params: URLSearchParams) {
  await ensureDatabaseSchema();
  const database = getD1();
  const { page, pageSize, query } = pageOptions(params);
  const offset = (page - 1) * pageSize;
  const pattern = `%${query}%`;
  const scope = institutionScope(user) ?? "";

  if (resource === "users") {
    requirePermission(user, "users.read");
    const [rows, total] = await Promise.all([
      database.prepare(
        `SELECT u.id, u.email, u.display_name AS displayName, u.role AS accountRole,
          u.status, u.created_at AS createdAt, u.last_login_at AS lastLoginAt,
          p.role AS adminRole, p.institution_id AS institutionId
         FROM user_accounts u LEFT JOIN admin_permissions p ON p.user_email = u.email
         WHERE (? = '' OR LOWER(u.email) LIKE ? OR LOWER(u.display_name) LIKE ?)
         ORDER BY u.created_at DESC LIMIT ? OFFSET ?`,
      ).bind(query, pattern, pattern, pageSize, offset).all<Record<string, string>>(),
      database.prepare("SELECT COUNT(*) AS total FROM user_accounts WHERE (? = '' OR LOWER(email) LIKE ? OR LOWER(display_name) LIKE ?)").bind(query, pattern, pattern).first<{ total: number }>(),
    ]);
    return { items: rows.results, pagination: { page, pageSize, total: total?.total ?? 0, pages: Math.max(1, Math.ceil((total?.total ?? 0) / pageSize)) } };
  }

  if (resource === "applications") {
    requirePermission(user, "applications.read");
    const [rows, total] = await Promise.all([
      database.prepare(
        `SELECT id, user_email AS userEmail, institution_id AS institutionId,
          programme_id AS programmeId, status, application_number AS applicationNumber,
          submitted_at AS submittedAt, created_at AS createdAt, updated_at AS updatedAt
         FROM application_records WHERE (? = '' OR institution_id = ?) AND (? = '' OR LOWER(user_email) LIKE ? OR LOWER(status) LIKE ?)
         ORDER BY updated_at DESC LIMIT ? OFFSET ?`,
      ).bind(scope, scope, query, pattern, pattern, pageSize, offset).all<Record<string, string>>(),
      database.prepare("SELECT COUNT(*) AS total FROM application_records WHERE (? = '' OR institution_id = ?) AND (? = '' OR LOWER(user_email) LIKE ? OR LOWER(status) LIKE ?)").bind(scope, scope, query, pattern, pattern).first<{ total: number }>(),
    ]);
    return { items: rows.results, pagination: { page, pageSize, total: total?.total ?? 0, pages: Math.max(1, Math.ceil((total?.total ?? 0) / pageSize)) } };
  }

  if (resource === "moderation-reports") {
    requirePermission(user, "community.read");
    const status = params.get("status") ?? "";
    const rows = await database.prepare(
      `SELECT id, report_type AS reportType, target_type AS targetType, target_id AS targetId,
        reporter_email AS reporterEmail, reason, severity, status,
        assigned_to_email AS assignedToEmail, resolution, created_at AS createdAt,
        updated_at AS updatedAt FROM moderation_reports
       WHERE (? = '' OR status = ?) AND (? = '' OR LOWER(reason) LIKE ?)
       ORDER BY created_at DESC LIMIT ? OFFSET ?`,
    ).bind(status, status, query, pattern, pageSize, offset).all<Record<string, string>>();
    return { items: rows.results, pagination: { page, pageSize, total: rows.results.length, pages: rows.results.length === pageSize ? page + 1 : page } };
  }

  if (resource === "approvals") {
    requirePermission(user, "content.approve");
    const rows = await database.prepare(
      `SELECT id, queue_type AS queueType, record_type AS recordType, record_id AS recordId,
        title, workflow_status AS workflowStatus, priority, assigned_to_email AS assignedToEmail,
        submitted_by_email AS submittedByEmail, notes_json AS notesJson, submitted_at AS submittedAt,
        reviewed_at AS reviewedAt, updated_at AS updatedAt FROM approval_requests
       WHERE (? = '' OR LOWER(title) LIKE ?) ORDER BY submitted_at ASC LIMIT ? OFFSET ?`,
    ).bind(query, pattern, pageSize, offset).all<Record<string, string>>();
    return { items: rows.results.map((row) => ({ ...row, status: row.workflowStatus, notes: parseJson(row.notesJson, []) })), pagination: { page, pageSize, total: rows.results.length, pages: rows.results.length === pageSize ? page + 1 : page } };
  }

  if (resource === "alerts") {
    requirePermission(user, "system.read");
    const rows = await database.prepare("SELECT id, alert_type AS alertType, title, affected_count AS affectedCount, severity, status, assigned_to_email AS assignedToEmail, detected_at AS detectedAt, updated_at AS updatedAt FROM admin_alerts ORDER BY detected_at DESC LIMIT ? OFFSET ?").bind(pageSize, offset).all<Record<string, string>>();
    return { items: rows.results, pagination: { page, pageSize, total: rows.results.length, pages: rows.results.length === pageSize ? page + 1 : page } };
  }

  if (resource === "audit-logs") {
    requirePermission(user, "audit.read");
    const moduleFilter = params.get("module") ?? "";
    const rows = await database.prepare(
      `SELECT id, actor_email AS actorEmail, action, module, entity_type AS entityType,
        entity_id AS entityId, previous_json AS previousJson, new_json AS newJson,
        detail_json AS detailJson, ip_address AS ipAddress, user_agent AS userAgent,
        reason, result, correlation_id AS correlationId, created_at AS createdAt
       FROM audit_logs WHERE
       (? = '' OR (entity_type = 'application' AND entity_id IN (SELECT id FROM application_records WHERE institution_id = ?))
         OR entity_id IN (SELECT id FROM content_records WHERE id = ? OR json_extract(payload_json, '$.institutionId') = ?))
       AND (? = '' OR module = ?) AND (? = '' OR LOWER(action) LIKE ? OR LOWER(actor_email) LIKE ?)
       ORDER BY created_at DESC LIMIT ? OFFSET ?`,
    ).bind(scope, scope, scope, scope, moduleFilter, moduleFilter, query, pattern, pattern, pageSize, offset).all<Record<string, string>>();
    return { items: rows.results.map((row) => ({ ...row, status: row.result, previous: parseJson(row.previousJson, {}), next: parseJson(row.newJson, {}), detail: parseJson(row.detailJson, {}) })), pagination: { page, pageSize, total: rows.results.length, pages: rows.results.length === pageSize ? page + 1 : page } };
  }

  if (resource === "imports") {
    requirePermission(user, "data.import");
    const rows = await database.prepare(
      `SELECT id, file_name AS fileName, record_type AS recordType, status,
        total_rows AS totalRows, valid_rows AS validRows, invalid_rows AS invalidRows,
        created_by_email AS createdByEmail, completed_at AS completedAt,
        rolled_back_at AS rolledBackAt, created_at AS createdAt, updated_at AS updatedAt
       FROM import_jobs ORDER BY created_at DESC LIMIT ? OFFSET ?`,
    ).bind(pageSize, offset).all<Record<string, string | number>>();
    return { items: rows.results, pagination: { page, pageSize, total: rows.results.length, pages: rows.results.length === pageSize ? page + 1 : page } };
  }

  if (resource === "announcements") {
    requirePermission(user, "communications.read");
    const rows = await database.prepare("SELECT id, title, message, channel, audience_json AS audienceJson, status, scheduled_at AS scheduledAt, sent_at AS sentAt, delivery_json AS deliveryJson, created_by_email AS createdByEmail, created_at AS createdAt, updated_at AS updatedAt FROM announcements WHERE (? = '' OR LOWER(title) LIKE ?) ORDER BY created_at DESC LIMIT ? OFFSET ?").bind(query, pattern, pageSize, offset).all<Record<string, string>>();
    return { items: rows.results.map((row) => ({ ...row, audience: parseJson(row.audienceJson, {}), delivery: parseJson(row.deliveryJson, {}) })), pagination: { page, pageSize, total: rows.results.length, pages: rows.results.length === pageSize ? page + 1 : page } };
  }

  if (resource === "support-tickets") {
    requirePermission(user, "support.read");
    const rows = await database.prepare("SELECT id, requester_email AS requesterEmail, category, subject, description, priority, status, assigned_to_email AS assignedToEmail, created_at AS createdAt, updated_at AS updatedAt FROM support_tickets WHERE (? = '' OR LOWER(subject) LIKE ? OR LOWER(requester_email) LIKE ?) ORDER BY created_at DESC LIMIT ? OFFSET ?").bind(query, pattern, pattern, pageSize, offset).all<Record<string, string>>();
    return { items: rows.results, pagination: { page, pageSize, total: rows.results.length, pages: rows.results.length === pageSize ? page + 1 : page } };
  }

  if (resource === "system-jobs") {
    requirePermission(user, "system.read");
    const rows = await database.prepare("SELECT id, job_name AS jobName, job_type AS jobType, status, last_run_at AS lastRunAt, next_run_at AS nextRunAt, error_summary AS errorSummary, updated_at AS updatedAt FROM system_jobs ORDER BY updated_at DESC LIMIT ? OFFSET ?").bind(pageSize, offset).all<Record<string, string>>();
    return { items: rows.results, pagination: { page, pageSize, total: rows.results.length, pages: rows.results.length === pageSize ? page + 1 : page } };
  }

  if (resource === "settings") {
    requirePermission(user, "system.read");
    const rows = await database.prepare("SELECT key AS id, key AS title, value_json AS valueJson, updated_by_email AS updatedByEmail, updated_at AS updatedAt, 'active' AS status FROM platform_settings WHERE (? = '' OR LOWER(key) LIKE ?) ORDER BY key LIMIT ? OFFSET ?").bind(query, pattern, pageSize, offset).all<Record<string, string>>();
    return { items: rows.results.map((row) => ({ ...row, payload: parseJson(row.valueJson, {}) })), pagination: { page, pageSize, total: rows.results.length, pages: rows.results.length === pageSize ? page + 1 : page } };
  }

  throw new AdminServiceError(404, "RESOURCE_NOT_FOUND", "That administrator resource does not exist.");
}

export async function createOperationalResource(resource: string, input: Record<string, unknown>, user: AppUser, context: RequestAuditContext) {
  await ensureDatabaseSchema();
  const database = getD1();
  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  if (resource === "announcements") {
    requirePermission(user, "communications.write");
    const title = String(input.title ?? "").trim().slice(0, 180);
    const message = String(input.message ?? "").trim().slice(0, 5000);
    if (!title || !message) throw new AdminServiceError(422, "VALIDATION_ERROR", "Announcement title and message are required.");
    const status = input.status === "scheduled" ? "scheduled" : "draft";
    await database.prepare("INSERT INTO announcements (id, title, message, channel, audience_json, status, scheduled_at, delivery_json, created_by_email, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, '{}', ?, ?, ?)").bind(id, title, message, String(input.channel ?? "in_app"), JSON.stringify(input.audience ?? {}), status, input.scheduledAt ?? null, user.email, now, now).run();
    await writeAuditLog(user.email, "announcement.create", "announcement", id, { title, status }, { ...context, module: "communications", next: { title, message, status } });
    return { id, title, status };
  }
  if (resource === "moderation-reports") {
    requirePermission(user, "community.moderate");
    await database.prepare("INSERT INTO moderation_reports (id, report_type, target_type, target_id, reporter_email, reason, severity, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, 'open', ?, ?)").bind(id, String(input.reportType ?? "other"), String(input.targetType ?? "content"), String(input.targetId ?? "unknown"), input.reporterEmail ?? null, String(input.reason ?? "").slice(0, 2000), String(input.severity ?? "medium"), now, now).run();
    await writeAuditLog(user.email, "moderation.report.create", "moderation_report", id, {}, { ...context, module: "community", next: input });
    return { id, status: "open" };
  }
  if (resource === "support-tickets") {
    requirePermission(user, "support.write");
    await database.prepare("INSERT INTO support_tickets (id, requester_email, category, subject, description, priority, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 'open', ?, ?)").bind(id, input.requesterEmail ?? null, String(input.category ?? "general"), String(input.subject ?? "").slice(0, 180), String(input.description ?? "").slice(0, 5000), String(input.priority ?? "normal"), now, now).run();
    await writeAuditLog(user.email, "support.ticket.create", "support_ticket", id, {}, { ...context, module: "support", next: input });
    return { id, status: "open" };
  }
  if (resource === "applications") {
    requirePermission(user, "applications.write");
    const userEmail = String(input.userEmail ?? "").trim().toLowerCase();
    const institutionId = String(input.institutionId ?? "").trim();
    const programmeId = String(input.programmeId ?? "").trim();
    if (!userEmail || !institutionId || !programmeId) throw new AdminServiceError(422, "VALIDATION_ERROR", "User email, institution and programme are required.");
    const scope = institutionScope(user);
    if (scope && institutionId !== scope) throw new AdminServiceError(403, "INSTITUTION_SCOPE_REQUIRED", "Applications must belong to your assigned institution.");
    await database.prepare("INSERT INTO application_records (id, user_email, institution_id, programme_id, status, checklist_json, notes, created_at, updated_at) VALUES (?, ?, ?, ?, ?, '[]', ?, ?, ?)").bind(id, userEmail, institutionId, programmeId, String(input.status ?? "considering"), String(input.notes ?? "").slice(0, 2000), now, now).run();
    await writeAuditLog(user.email, "application.create", "application", id, {}, { ...context, module: "applications", next: input });
    return { id, status: input.status ?? "considering" };
  }
  if (resource === "system-jobs") {
    requirePermission(user, "system.write");
    const jobName = String(input.jobName ?? input.title ?? "").trim().slice(0, 180);
    if (!jobName) throw new AdminServiceError(422, "VALIDATION_ERROR", "Job name is required.");
    await database.prepare("INSERT INTO system_jobs (id, job_name, job_type, status, next_run_at, updated_at) VALUES (?, ?, ?, 'scheduled', ?, ?)").bind(id, jobName, String(input.jobType ?? "maintenance"), input.nextRunAt ?? null, now).run();
    await writeAuditLog(user.email, "system.job.create", "system_job", id, {}, { ...context, module: "system", next: input });
    return { id, status: "scheduled" };
  }
  if (resource === "settings") {
    requirePermission(user, "system.write");
    const key = String(input.key ?? input.title ?? "").trim().toLowerCase().replace(/[^a-z0-9._-]+/g, ".").slice(0, 120);
    if (!key) throw new AdminServiceError(422, "VALIDATION_ERROR", "Setting key is required.");
    const value = input.value ?? input.payload ?? {};
    await database.prepare("INSERT INTO platform_settings (key, value_json, updated_by_email, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_by_email = excluded.updated_by_email, updated_at = excluded.updated_at").bind(key, JSON.stringify(value), user.email, now).run();
    await writeAuditLog(user.email, "system.setting.update", "platform_setting", key, {}, { ...context, module: "system", next: value });
    return { id: key, status: "active" };
  }
  throw new AdminServiceError(405, "CREATE_NOT_SUPPORTED", "Creation is not supported for that resource.");
}

export async function getOperationalResource(resource: string, id: string, user: AppUser) {
  await ensureDatabaseSchema();
  const database = getD1();
  if (resource === "applications") {
    requirePermission(user, "applications.read");
    const scope = institutionScope(user) ?? "";
    const row = await database.prepare("SELECT id, user_email AS userEmail, institution_id AS institutionId, programme_id AS programmeId, status, notes, application_number AS applicationNumber, updated_at AS updatedAt FROM application_records WHERE id = ? AND (? = '' OR institution_id = ?) LIMIT 1").bind(id, scope, scope).first<Record<string, string>>();
    if (!row) throw new AdminServiceError(404, "APPLICATION_NOT_FOUND", "That application was not found.");
    return row;
  }
  if (resource === "users") {
    requirePermission(user, "users.read");
    const row = await database.prepare(
      `SELECT u.id, u.email, u.display_name AS displayName, u.role AS accountRole, u.status,
        u.created_at AS createdAt, u.last_login_at AS lastLoginAt, p.role AS adminRole,
        p.institution_id AS institutionId FROM user_accounts u
       LEFT JOIN admin_permissions p ON p.user_email = u.email WHERE u.id = ? LIMIT 1`,
    ).bind(id).first<Record<string, string>>();
    if (!row) throw new AdminServiceError(404, "USER_NOT_FOUND", "That user was not found.");
    const [applications, audits] = await Promise.all([
      database.prepare("SELECT id, institution_id AS institutionId, programme_id AS programmeId, status, updated_at AS updatedAt FROM application_records WHERE user_email = ? ORDER BY updated_at DESC LIMIT 20").bind(row.email).all<Record<string, string>>(),
      database.prepare("SELECT id, action, module, detail_json AS detailJson, created_at AS createdAt FROM audit_logs WHERE actor_email = ? OR entity_id = ? ORDER BY created_at DESC LIMIT 20").bind(row.email, id).all<Record<string, string>>(),
    ]);
    return { ...row, applications: applications.results, auditHistory: audits.results.map((audit) => ({ ...audit, detail: parseJson(audit.detailJson, {}) })) };
  }
  if (resource === "imports") {
    requirePermission(user, "data.import");
    const row = await database.prepare("SELECT id, file_name AS fileName, record_type AS recordType, status, column_map_json AS columnMapJson, validation_json AS validationJson, total_rows AS totalRows, valid_rows AS validRows, invalid_rows AS invalidRows, created_by_email AS createdByEmail, created_at AS createdAt, updated_at AS updatedAt FROM import_jobs WHERE id = ? LIMIT 1").bind(id).first<Record<string, string | number>>();
    if (!row) throw new AdminServiceError(404, "IMPORT_NOT_FOUND", "That import was not found.");
    return { ...row, columnMap: parseJson(String(row.columnMapJson), {}), validation: parseJson(String(row.validationJson), {}) };
  }
  if (resource === "moderation-reports") {
    requirePermission(user, "community.read");
    const row = await database.prepare("SELECT id, report_type AS reportType, target_type AS targetType, target_id AS targetId, reporter_email AS reporterEmail, reason, severity, status, assigned_to_email AS assignedToEmail, resolution, created_at AS createdAt, updated_at AS updatedAt FROM moderation_reports WHERE id = ? LIMIT 1").bind(id).first<Record<string, string>>();
    if (!row) throw new AdminServiceError(404, "REPORT_NOT_FOUND", "That moderation report was not found.");
    return row;
  }
  throw new AdminServiceError(404, "RESOURCE_NOT_FOUND", "That administrator record was not found.");
}

export async function updateAdminUser(id: string, input: Record<string, unknown>, user: AppUser, context: RequestAuditContext) {
  requirePermission(user, "users.write");
  // Role and institution assignments are privileged separately from account support.
  if ("adminRole" in input || "institutionId" in input) requirePermission(user, "roles.write");
  await ensureDatabaseSchema();
  const database = getD1();
  const existing = await database.prepare("SELECT u.email, u.status, p.role AS adminRole, p.institution_id AS institutionId FROM user_accounts u LEFT JOIN admin_permissions p ON p.user_email = u.email WHERE u.id = ? LIMIT 1").bind(id).first<{ email: string; status: string; adminRole: string | null; institutionId: string | null }>();
  if (!existing) throw new AdminServiceError(404, "USER_NOT_FOUND", "That user was not found.");
  if (existing.adminRole && !can(getEffectiveAdminRole(user), "roles.write")) throw new AdminServiceError(403, "PERMISSION_DENIED", "Only a role administrator can change administrator accounts.");
  const role = "adminRole" in input ? normaliseAdminRole(String(input.adminRole)) : normaliseAdminRole(existing.adminRole ?? "");
  const status = "status" in input ? String(input.status) : existing.status;
  if (!["active", "suspended"].includes(status)) throw new AdminServiceError(422, "STATUS_INVALID", "Choose an active or suspended account status.");
  if ("adminRole" in input && (!role || !adminRoleValues.includes(role))) throw new AdminServiceError(422, "ROLE_INVALID", "Choose a supported administrator role.");
  if (existing.email === user.email && (role !== "super_admin" || status !== "active")) throw new AdminServiceError(409, "SELF_LOCKOUT_BLOCKED", "You cannot remove your own active Super Admin access.");
  const institutionId = "institutionId" in input ? String(input.institutionId ?? "").trim() : existing.institutionId;
  if (role === "institution_admin" && !institutionId) throw new AdminServiceError(422, "INSTITUTION_REQUIRED", "Institution Admin requires an assigned institution.");
  const now = new Date().toISOString();
  await database.prepare("UPDATE user_accounts SET status = ?, updated_at = ? WHERE id = ?").bind(status, now, id).run();
  if ("adminRole" in input || "institutionId" in input) await database.prepare(
    `INSERT INTO admin_permissions (user_email, role, institution_id, granted_by_email, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_email) DO UPDATE SET role = excluded.role, institution_id = excluded.institution_id,
       granted_by_email = excluded.granted_by_email, updated_at = excluded.updated_at`,
  ).bind(existing.email, role, role === "institution_admin" ? institutionId : null, user.email, now, now).run();
  await writeAuditLog(user.email, "user.permissions.update", "user", id, {}, { ...context, module: "users", previous: { status: existing.status }, next: { role, status, institutionId: input.institutionId ?? null } });
  return { id, email: existing.email, adminRole: role, status, institutionId: role === "institution_admin" ? institutionId : null };
}

export async function updateOperationalResource(resource: string, id: string, input: Record<string, unknown>, user: AppUser, context: RequestAuditContext) {
  await ensureDatabaseSchema();
  const database = getD1();
  const now = new Date().toISOString();
  if (resource === "applications") {
    requirePermission(user, "applications.write");
    const status = String(input.status ?? "considering").slice(0, 40);
    if (!["considering", "preparing_documents", "ready_to_apply", "submitted", "awaiting_response", "conditional_offer", "accepted", "rejected", "waitlisted", "registered"].includes(status)) throw new AdminServiceError(422, "STATUS_INVALID", "Choose a supported application status.");
    const scope = institutionScope(user) ?? "";
    const existing = await database.prepare("SELECT status FROM application_records WHERE id = ? AND (? = '' OR institution_id = ?) LIMIT 1").bind(id, scope, scope).first<{ status: string }>();
    if (!existing) throw new AdminServiceError(404, "APPLICATION_NOT_FOUND", "That application was not found.");
    await database.prepare("UPDATE application_records SET status = ?, notes = COALESCE(?, notes), updated_at = ? WHERE id = ? AND (? = '' OR institution_id = ?)").bind(status, input.notes ?? null, now, id, scope, scope).run();
    await writeAuditLog(user.email, "application.update", "application", id, {}, { ...context, module: "applications", previous: existing, next: { status, notes: input.notes } });
    return { id, status };
  }
  if (resource === "announcements") {
    requirePermission(user, "communications.write");
    const existing = await database.prepare("SELECT title, message, status FROM announcements WHERE id = ? LIMIT 1").bind(id).first<Record<string, string>>();
    if (!existing) throw new AdminServiceError(404, "ANNOUNCEMENT_NOT_FOUND", "That announcement was not found.");
    const title = String(input.title ?? existing.title).slice(0, 180);
    const message = String(input.message ?? existing.message).slice(0, 5000);
    const status = String(input.status ?? existing.status);
    await database.prepare("UPDATE announcements SET title = ?, message = ?, status = ?, scheduled_at = ?, updated_at = ? WHERE id = ?").bind(title, message, status, input.scheduledAt ?? null, now, id).run();
    await writeAuditLog(user.email, "announcement.update", "announcement", id, {}, { ...context, module: "communications", previous: existing, next: { title, message, status } });
    return { id, title, status };
  }
  throw new AdminServiceError(405, "UPDATE_NOT_SUPPORTED", "Updating is not supported for that resource.");
}

export async function actOnOperationalResource(resource: string, id: string, action: string, input: Record<string, unknown>, user: AppUser, context: RequestAuditContext) {
  await ensureDatabaseSchema();
  const database = getD1();
  const now = new Date().toISOString();
  if (resource === "alerts") {
    requirePermission(user, "system.read");
    if (!can(getEffectiveAdminRole(user), "system.write") && action !== "acknowledge") throw new AdminServiceError(403, "PERMISSION_DENIED", "Only system administrators can resolve or assign alerts.");
    const status = action === "resolve" ? "resolved" : action === "acknowledge" ? "acknowledged" : "open";
    const assignee = action === "assign" ? String(input.assignedToEmail ?? user.email) : null;
    await database.prepare("UPDATE admin_alerts SET status = ?, assigned_to_email = COALESCE(?, assigned_to_email), acknowledged_at = CASE WHEN ? = 'acknowledged' THEN ? ELSE acknowledged_at END, resolved_at = CASE WHEN ? = 'resolved' THEN ? ELSE resolved_at END, updated_at = ? WHERE id = ?").bind(status, assignee, status, now, status, now, now, id).run();
    await writeAuditLog(user.email, `alert.${action}`, "admin_alert", id, { status, assignee }, { ...context, module: "system" });
    return { id, status, assignedToEmail: assignee };
  }
  if (resource === "approvals") {
    requirePermission(user, "content.approve");
    const statusMap: Record<string, string> = { approve: "approved", reject: "rejected", "request-changes": "changes_requested", assign: "under_review", publish: "published", archive: "archived" };
    const status = statusMap[action];
    if (!status) throw new AdminServiceError(422, "APPROVAL_ACTION_INVALID", "Choose a valid approval action.");
    const existing = await database.prepare("SELECT record_type AS recordType, record_id AS recordId, notes_json AS notesJson, workflow_status AS workflowStatus FROM approval_requests WHERE id = ? LIMIT 1").bind(id).first<{ recordType: string; recordId: string; notesJson: string; workflowStatus: string }>();
    if (!existing) throw new AdminServiceError(404, "APPROVAL_NOT_FOUND", "That approval request was not found.");
    const notes = parseJson<Array<Record<string, unknown>>>(existing.notesJson, []);
    if (input.note) notes.push({ text: String(input.note).slice(0, 2000), author: user.email, createdAt: now });
    await database.prepare("UPDATE approval_requests SET workflow_status = ?, assigned_to_email = COALESCE(?, assigned_to_email), notes_json = ?, reviewed_at = ?, updated_at = ? WHERE id = ?").bind(status, action === "assign" ? input.assignedToEmail ?? user.email : null, JSON.stringify(notes), now, now, id).run();
    if (status === "published") {
      requirePermission(user, "content.publish");
      await database.prepare("UPDATE content_records SET status = 'verified', updated_by_email = ?, updated_at = ? WHERE id = ?").bind(user.email, now, existing.recordId).run();
    }
    await writeAuditLog(user.email, `approval.${action}`, existing.recordType, existing.recordId, { note: input.note ?? null }, { ...context, module: "approvals", previous: { status: existing.workflowStatus }, next: { status } });
    return { id, status, notes };
  }
  if (resource === "moderation-reports") {
    requirePermission(user, "community.moderate");
    const statusMap: Record<string, string> = { assign: "assigned", dismiss: "dismissed", resolve: "resolved", escalate: "escalated", remove: "resolved", warn: "resolved", suspend: "resolved" };
    const status = statusMap[action];
    if (!status) throw new AdminServiceError(422, "MODERATION_ACTION_INVALID", "Choose a valid moderation action.");
    await database.prepare("UPDATE moderation_reports SET status = ?, assigned_to_email = COALESCE(?, assigned_to_email), resolution = ?, resolved_at = CASE WHEN ? IN ('resolved','dismissed') THEN ? ELSE resolved_at END, updated_at = ? WHERE id = ?").bind(status, action === "assign" ? input.assignedToEmail ?? user.email : user.email, String(input.note ?? action).slice(0, 1000), status, now, now, id).run();
    await writeAuditLog(user.email, `moderation.${action}`, "moderation_report", id, { note: input.note ?? null }, { ...context, module: "community", next: { status } });
    return { id, status, action };
  }
  if (resource === "support-tickets") {
    requirePermission(user, "support.write");
    const status = ["assign", "waiting", "resolve", "close"].includes(action) ? ({ assign: "assigned", waiting: "waiting", resolve: "resolved", close: "closed" } as Record<string, string>)[action] : null;
    if (!status) throw new AdminServiceError(422, "SUPPORT_ACTION_INVALID", "Choose a valid support action.");
    await database.prepare("UPDATE support_tickets SET status = ?, assigned_to_email = COALESCE(?, assigned_to_email), resolved_at = CASE WHEN ? IN ('resolved','closed') THEN ? ELSE resolved_at END, updated_at = ? WHERE id = ?").bind(status, action === "assign" ? input.assignedToEmail ?? user.email : null, status, now, now, id).run();
    await writeAuditLog(user.email, `support.${action}`, "support_ticket", id, {}, { ...context, module: "support", next: { status } });
    return { id, status };
  }
  throw new AdminServiceError(404, "ACTION_NOT_FOUND", "That administrator action does not exist.");
}
