import { sql } from "drizzle-orm";
import { check, foreignKey, index, integer, primaryKey, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import { adminRoleValues, type AdminRole } from "@/lib/admin-permissions";

// New application data is owned by the authenticated account ID. Sensitive
// profile fields are encrypted together and never copied into tracking rows.
export const learnerApplicationProfiles = sqliteTable("learner_application_profiles", {
  ownerId: text("owner_id").primaryKey().references(() => userAccounts.id, { onDelete: "cascade" }),
  encryptedPayload: text("encrypted_payload").notNull(),
  consentVersion: text("consent_version").notNull(),
  completedAt: text("completed_at"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});
export const guidedApplicationRecords = sqliteTable("guided_application_records", {
  id: text("id").primaryKey(), ownerId: text("owner_id").notNull().references(() => userAccounts.id, { onDelete: "cascade" }),
  targetType: text("target_type").notNull(), targetId: text("target_id").notNull(), windowId: text("window_id").notNull().default(""), cycle: text("cycle").notNull(),
  title: text("title").notNull(), provider: text("provider").notNull(), state: text("state").notNull().default("preparing"),
  checklistJson: text("checklist_json").notNull().default("[]"), reference: text("reference").notNull().default(""),
  officialUrl: text("official_url"), openedAt: text("opened_at"), reportedSubmittedAt: text("reported_submitted_at"),
  createdAt: text("created_at").notNull(), updatedAt: text("updated_at").notNull(),
}, t => [uniqueIndex("guided_application_owner_target_idx").on(t.ownerId, t.targetType, t.targetId, t.windowId, t.cycle), index("guided_application_owner_idx").on(t.ownerId), check("guided_application_state_check", sql`${t.state} IN ('preparing','portal_opened','reported_submitted','awaiting_response','conditional_offer','accepted','unsuccessful')`)]);

export const userRoles = ["learner", "parent", "counsellor", "editor", "admin"] as const;
export type UserRole = (typeof userRoles)[number];
export const adminRoles = adminRoleValues;
export type { AdminRole };

export const userAccounts = sqliteTable(
  "user_accounts",
  {
    id: text("id").primaryKey(),
    email: text("email").notNull(),
    displayName: text("display_name").notNull(),
    role: text("role", { enum: userRoles }).notNull().default("learner"),
    status: text("status", { enum: ["active", "suspended"] }).notNull().default("active"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
    lastLoginAt: text("last_login_at").notNull(),
  },
  (table) => [
    uniqueIndex("user_accounts_email_unique").on(table.email),
    index("user_accounts_role_idx").on(table.role),
    index("user_accounts_status_idx").on(table.status),
    check("user_accounts_role_check", sql`${table.role} IN ('learner','parent','counsellor','editor','admin')`),
    check("user_accounts_status_check", sql`${table.status} IN ('active','suspended')`),
  ],
);

export const resourceBookmarks = sqliteTable("resource_bookmarks", {
  ownerId: text("owner_id").notNull().references(() => userAccounts.id, { onDelete: "cascade" }),
  resourceId: text("resource_id").notNull(),
  createdAt: text("created_at").notNull(),
}, (table) => [primaryKey({ columns: [table.ownerId, table.resourceId] })]);

// Hypothetical plans keep their own snapshots; they never update real marks or favourites.
export const planningScenarios = sqliteTable("planning_scenarios", {
  id: text("id").primaryKey(),
  ownerId: text("owner_id").notNull().references(() => userAccounts.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  kind: text("kind", { enum: ["preferred", "backup", "lower-cost"] }).notNull(),
  revision: integer("revision").notNull().default(1),
  choicesJson: text("choices_json").notNull(),
  baselineJson: text("baseline_json"),
  scenarioJson: text("scenario_json"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
}, (table) => [
  index("planning_scenarios_owner_idx").on(table.ownerId, table.updatedAt),
  check("planning_scenarios_kind_check", sql`${table.kind} IN ('preferred','backup','lower-cost')`),
  check("planning_scenarios_revision_check", sql`${table.revision} >= 1`),
]);

export const libraryPackProgress = sqliteTable("library_pack_progress", {
  ownerId: text("owner_id").notNull(),
  resourceId: text("resource_id").notNull(),
  language: text("language").notNull(),
  completed: text("completed_json").notNull(),
  updatedAt: text("updated_at").notNull(),
}, (table) => [
  primaryKey({ columns: [table.ownerId, table.resourceId, table.language] }),
  foreignKey({
    columns: [table.ownerId, table.resourceId],
    foreignColumns: [resourceBookmarks.ownerId, resourceBookmarks.resourceId],
  }).onDelete("cascade"),
]);

export const resourceContributions = sqliteTable("resource_contributions", {
  id: text("id").primaryKey(),
  ownerId: text("owner_id").references(() => userAccounts.id, { onDelete: "set null" }),
  kind: text("kind").notNull(),
  status: text("status").notNull(),
  resourceId: text("resource_id"),
  payload: text("payload_json").notNull(),
  sourceKey: text("source_key"),
  revision: integer("revision").notNull(),
  lastEventId: text("last_event_id").notNull(),
  feedback: text("feedback").notNull(),
  consentVersion: text("consent_version"),
  createdAt: text("created_at").notNull(),
  submittedAt: text("submitted_at"),
  updatedAt: text("updated_at").notNull(),
}, (table) => [
  index("resource_contribution_owner_idx").on(table.ownerId, table.updatedAt),
  index("resource_contribution_status_idx").on(table.status, table.updatedAt),
  index("resource_contribution_source_idx").on(table.sourceKey),
  index("resource_contribution_target_idx").on(table.resourceId),
  uniqueIndex("resource_contribution_published_link_idx").on(table.sourceKey)
    .where(sql`${table.kind} = 'link' AND ${table.status} = 'published'`),
  check("resource_contribution_kind_check", sql`${table.kind} IN ('link','correction','request','report')`),
  check("resource_contribution_status_check", sql`${table.status} IN ('draft','submitted','in_review','changes_requested','published','declined','withdrawn','resolved')`),
]);

export const resourceContributionEvents = sqliteTable("resource_contribution_events", {
  id: text("id").primaryKey(),
  contributionId: text("contribution_id").notNull().references(() => resourceContributions.id, { onDelete: "cascade" }),
  actorId: text("actor_id").references(() => userAccounts.id, { onDelete: "set null" }),
  action: text("action").notNull(),
  status: text("status").notNull(),
  detail: text("detail_json").notNull(),
  createdAt: text("created_at").notNull(),
}, (table) => [index("resource_contribution_events_idx").on(table.contributionId, table.createdAt)]);

export const resourceContributionEditions = sqliteTable("resource_contribution_editions", {
  contributionId: text("contribution_id").primaryKey().references(() => resourceContributions.id, { onDelete: "cascade" }),
  resourceId: text("resource_id").notNull(),
  publicData: text("public_json").notNull(),
  publishedAt: text("published_at").notNull(),
}, (table) => [index("resource_contribution_editions_idx").on(table.resourceId, table.publishedAt)]);

export const resourceContributionLedger = sqliteTable("resource_contribution_ledger", {
  id: text("id").primaryKey(),
  contributionId: text("contribution_id").notNull().references(() => resourceContributions.id, { onDelete: "cascade" }),
  ownerId: text("owner_id").references(() => userAccounts.id, { onDelete: "set null" }),
  points: integer("points").notNull(),
  reason: text("reason").notNull(),
  day: text("day").notNull(),
  createdAt: text("created_at").notNull(),
}, (table) => [
  index("resource_contribution_ledger_owner_idx").on(table.ownerId, table.day),
  index("resource_contribution_ledger_event_idx").on(table.contributionId),
  check("resource_contribution_ledger_nonzero", sql`${table.points} != 0`),
]);

export const adminPermissions = sqliteTable(
  "admin_permissions",
  {
    userEmail: text("user_email").primaryKey().references(() => userAccounts.email, { onDelete: "cascade" }),
    role: text("role", { enum: adminRoles }).notNull(),
    institutionId: text("institution_id"),
    grantedByEmail: text("granted_by_email").notNull(),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    index("admin_permissions_role_idx").on(table.role),
    index("admin_permissions_institution_idx").on(table.institutionId),
    check("admin_permissions_role_check", sql`${table.role} IN ('super_admin','admin','content_admin','data_reviewer','community_moderator','support_admin','institution_admin','analyst')`),
  ],
);

export const academicProfiles = sqliteTable(
  "academic_profiles",
  {
    id: text("id").primaryKey(),
    userEmail: text("user_email").notNull().references(() => userAccounts.email, { onDelete: "cascade" }),
    label: text("label").notNull(),
    grade: text("grade").notNull(),
    examStage: text("exam_stage").notNull(),
    subjectsJson: text("subjects_json").notNull(),
    interestsJson: text("interests_json").notNull().default("[]"),
    preferencesJson: text("preferences_json").notNull().default("{}"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
    archivedAt: text("archived_at"),
  },
  (table) => [
    index("academic_profiles_user_idx").on(table.userEmail),
    uniqueIndex("academic_profiles_user_label_unique").on(table.userEmail, table.label),
  ],
);

export const favourites = sqliteTable(
  "favourites",
  {
    id: text("id").primaryKey(),
    userEmail: text("user_email").notNull().references(() => userAccounts.email, { onDelete: "cascade" }),
    itemType: text("item_type", { enum: ["programme", "career"] }).notNull(),
    itemId: text("item_id").notNull(),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    index("favourites_user_idx").on(table.userEmail),
    uniqueIndex("favourites_user_item_unique").on(table.userEmail, table.itemType, table.itemId),
    check("favourites_item_type_check", sql`${table.itemType} IN ('programme','career')`),
  ],
);

export const applicationRecords = sqliteTable(
  "application_records",
  {
    id: text("id").primaryKey(),
    userEmail: text("user_email").notNull().references(() => userAccounts.email, { onDelete: "cascade" }),
    institutionId: text("institution_id").notNull(),
    programmeId: text("programme_id").notNull(),
    status: text("status").notNull().default("considering"),
    applicationNumber: text("application_number"),
    checklistJson: text("checklist_json").notNull().default("[]"),
    notes: text("notes").notNull().default(""),
    submittedAt: text("submitted_at"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    index("application_records_user_idx").on(table.userEmail),
    index("application_records_status_idx").on(table.status),
    uniqueIndex("application_records_user_programme_unique").on(table.userEmail, table.programmeId),
  ],
);

export const contentRecords = sqliteTable(
  "content_records",
  {
    id: text("id").primaryKey(),
    recordType: text("record_type").notNull(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    payloadJson: text("payload_json").notNull(),
    status: text("status", { enum: ["draft", "pending_verification", "verified", "archived"] }).notNull().default("draft"),
    isActive: text("is_active").notNull().default("true"),
    createdByEmail: text("created_by_email").notNull(),
    updatedByEmail: text("updated_by_email").notNull(),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    uniqueIndex("content_records_type_slug_unique").on(table.recordType, table.slug),
    index("content_records_type_status_idx").on(table.recordType, table.status),
    check("content_records_status_check", sql`${table.status} IN ('draft','pending_verification','verified','archived')`),
  ],
);

export const verificationRecords = sqliteTable(
  "verification_records",
  {
    id: text("id").primaryKey(),
    recordType: text("record_type").notNull(),
    recordId: text("record_id").notNull(),
    status: text("status", { enum: ["pending_verification", "verified", "rejected", "expired"] }).notNull().default("pending_verification"),
    sourceTitle: text("source_title").notNull(),
    sourceUrl: text("source_url").notNull(),
    sourceOrganisation: text("source_organisation").notNull(),
    academicYear: text("academic_year").notNull(),
    lastVerifiedAt: text("last_verified_at"),
    verifiedByEmail: text("verified_by_email"),
    notes: text("notes").notNull().default(""),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    uniqueIndex("verification_records_record_unique").on(table.recordType, table.recordId),
    index("verification_records_status_idx").on(table.status),
    index("verification_records_year_idx").on(table.academicYear),
    check("verification_records_status_check", sql`${table.status} IN ('pending_verification','verified','rejected','expired')`),
  ],
);

export const correctionRequests = sqliteTable(
  "correction_requests",
  {
    id: text("id").primaryKey(),
    requesterEmail: text("requester_email"),
    recordType: text("record_type").notNull(),
    recordId: text("record_id").notNull(),
    message: text("message").notNull(),
    sourceUrl: text("source_url"),
    status: text("status", { enum: ["open", "reviewing", "resolved", "closed"] }).notNull().default("open"),
    assignedToEmail: text("assigned_to_email"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    index("correction_requests_status_idx").on(table.status),
    index("correction_requests_record_idx").on(table.recordType, table.recordId),
    check("correction_requests_status_check", sql`${table.status} IN ('open','reviewing','resolved','closed')`),
  ],
);

export const auditLogs = sqliteTable(
  "audit_logs",
  {
    id: text("id").primaryKey(),
    actorEmail: text("actor_email").notNull(),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id").notNull(),
    module: text("module").notNull().default("system"),
    previousJson: text("previous_json").notNull().default("{}"),
    newJson: text("new_json").notNull().default("{}"),
    detailJson: text("detail_json").notNull().default("{}"),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    reason: text("reason"),
    result: text("result").notNull().default("success"),
    correlationId: text("correlation_id").notNull().default(""),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    index("audit_logs_actor_idx").on(table.actorEmail),
    index("audit_logs_entity_idx").on(table.entityType, table.entityId),
    index("audit_logs_created_idx").on(table.createdAt),
    index("audit_logs_module_idx").on(table.module),
    index("audit_logs_correlation_idx").on(table.correlationId),
  ],
);

export const adminAlerts = sqliteTable(
  "admin_alerts",
  {
    id: text("id").primaryKey(),
    alertType: text("alert_type").notNull(),
    title: text("title").notNull(),
    affectedCount: integer("affected_count").notNull().default(1),
    severity: text("severity", { enum: ["critical", "high", "medium", "low"] }).notNull(),
    status: text("status", { enum: ["open", "acknowledged", "resolved"] }).notNull().default("open"),
    assignedToEmail: text("assigned_to_email"),
    recordType: text("record_type"),
    recordId: text("record_id"),
    detailJson: text("detail_json").notNull().default("{}"),
    detectedAt: text("detected_at").notNull(),
    acknowledgedAt: text("acknowledged_at"),
    resolvedAt: text("resolved_at"),
    isMock: integer("is_mock", { mode: "boolean" }).notNull().default(false),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    index("admin_alerts_status_severity_idx").on(table.status, table.severity),
    index("admin_alerts_assignee_idx").on(table.assignedToEmail),
    index("admin_alerts_detected_idx").on(table.detectedAt),
  ],
);

export const approvalRequests = sqliteTable(
  "approval_requests",
  {
    id: text("id").primaryKey(),
    queueType: text("queue_type").notNull(),
    recordType: text("record_type").notNull(),
    recordId: text("record_id").notNull(),
    title: text("title").notNull(),
    workflowStatus: text("workflow_status", { enum: ["draft", "submitted", "under_review", "changes_requested", "approved", "published", "archived", "rejected"] }).notNull().default("submitted"),
    priority: text("priority", { enum: ["critical", "high", "medium", "low"] }).notNull().default("medium"),
    assignedToEmail: text("assigned_to_email"),
    submittedByEmail: text("submitted_by_email").notNull(),
    notesJson: text("notes_json").notNull().default("[]"),
    previousJson: text("previous_json").notNull().default("{}"),
    proposedJson: text("proposed_json").notNull().default("{}"),
    submittedAt: text("submitted_at").notNull(),
    reviewedAt: text("reviewed_at"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    index("approval_requests_status_idx").on(table.workflowStatus, table.priority),
    index("approval_requests_queue_idx").on(table.queueType),
    index("approval_requests_assignee_idx").on(table.assignedToEmail),
  ],
);

export const importJobs = sqliteTable(
  "import_jobs",
  {
    id: text("id").primaryKey(),
    fileName: text("file_name").notNull(),
    recordType: text("record_type").notNull(),
    status: text("status", { enum: ["uploaded", "validating", "ready", "partially_valid", "importing", "completed", "failed", "rolled_back"] }).notNull().default("uploaded"),
    columnMapJson: text("column_map_json").notNull().default("{}"),
    rowsJson: text("rows_json").notNull().default("[]"),
    validationJson: text("validation_json").notNull().default("{}"),
    importedIdsJson: text("imported_ids_json").notNull().default("[]"),
    totalRows: integer("total_rows").notNull().default(0),
    validRows: integer("valid_rows").notNull().default(0),
    invalidRows: integer("invalid_rows").notNull().default(0),
    createdByEmail: text("created_by_email").notNull(),
    completedAt: text("completed_at"),
    rolledBackAt: text("rolled_back_at"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    index("import_jobs_status_idx").on(table.status),
    index("import_jobs_creator_idx").on(table.createdByEmail),
    index("import_jobs_created_idx").on(table.createdAt),
  ],
);

export const moderationReports = sqliteTable(
  "moderation_reports",
  {
    id: text("id").primaryKey(),
    reportType: text("report_type").notNull(),
    targetType: text("target_type").notNull(),
    targetId: text("target_id").notNull(),
    reporterEmail: text("reporter_email"),
    reason: text("reason").notNull(),
    severity: text("severity", { enum: ["critical", "high", "medium", "low"] }).notNull().default("medium"),
    status: text("status", { enum: ["open", "assigned", "resolved", "dismissed", "escalated"] }).notNull().default("open"),
    assignedToEmail: text("assigned_to_email"),
    resolution: text("resolution"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
    resolvedAt: text("resolved_at"),
  },
  (table) => [
    index("moderation_reports_status_idx").on(table.status, table.severity),
    index("moderation_reports_target_idx").on(table.targetType, table.targetId),
    index("moderation_reports_assignee_idx").on(table.assignedToEmail),
  ],
);

export const supportTickets = sqliteTable(
  "support_tickets",
  {
    id: text("id").primaryKey(),
    requesterEmail: text("requester_email"),
    category: text("category").notNull(),
    subject: text("subject").notNull(),
    description: text("description").notNull(),
    priority: text("priority", { enum: ["urgent", "high", "normal", "low"] }).notNull().default("normal"),
    status: text("status", { enum: ["open", "assigned", "waiting", "resolved", "closed"] }).notNull().default("open"),
    assignedToEmail: text("assigned_to_email"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
    resolvedAt: text("resolved_at"),
  },
  (table) => [index("support_tickets_status_idx").on(table.status, table.priority)],
);

export const announcements = sqliteTable(
  "announcements",
  {
    id: text("id").primaryKey(),
    title: text("title").notNull(),
    message: text("message").notNull(),
    channel: text("channel").notNull().default("in_app"),
    audienceJson: text("audience_json").notNull().default("{}"),
    status: text("status", { enum: ["draft", "scheduled", "sending", "sent", "failed", "cancelled"] }).notNull().default("draft"),
    scheduledAt: text("scheduled_at"),
    sentAt: text("sent_at"),
    deliveryJson: text("delivery_json").notNull().default("{}"),
    createdByEmail: text("created_by_email").notNull(),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [index("announcements_status_idx").on(table.status), index("announcements_schedule_idx").on(table.scheduledAt)],
);

export const dailyUserMetrics = sqliteTable(
  "daily_user_metrics",
  {
    metricDate: text("metric_date").primaryKey(),
    registrations: integer("registrations").notNull().default(0),
    activeUsers: integer("active_users").notNull().default(0),
    returningUsers: integer("returning_users").notNull().default(0),
    isMock: integer("is_mock", { mode: "boolean" }).notNull().default(false),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [index("daily_user_metrics_date_idx").on(table.metricDate)],
);

export const engagementStats = sqliteTable(
  "engagement_stats",
  {
    id: text("id").primaryKey(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id").notNull(),
    views: integer("views").notNull().default(0),
    saves: integer("saves").notNull().default(0),
    applications: integer("applications").notNull().default(0),
    previousViews: integer("previous_views").notNull().default(0),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [uniqueIndex("engagement_stats_entity_unique").on(table.entityType, table.entityId), index("engagement_stats_views_idx").on(table.entityType, table.views)],
);

export const systemJobs = sqliteTable(
  "system_jobs",
  {
    id: text("id").primaryKey(),
    jobName: text("job_name").notNull(),
    jobType: text("job_type").notNull(),
    status: text("status", { enum: ["scheduled", "running", "succeeded", "failed", "paused"] }).notNull(),
    lastRunAt: text("last_run_at"),
    nextRunAt: text("next_run_at"),
    errorSummary: text("error_summary"),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [index("system_jobs_status_idx").on(table.status)],
);

export const platformSettings = sqliteTable(
  "platform_settings",
  {
    key: text("key").primaryKey(),
    valueJson: text("value_json").notNull(),
    updatedByEmail: text("updated_by_email").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
);

export const fundingApplications = sqliteTable("funding_applications", {
  id: text("id").primaryKey(), userEmail: text("user_email").notNull().references(() => userAccounts.email, { onDelete: "cascade" }),
  fundingId: text("funding_id").notNull(), windowId: text("window_id").notNull(), status: text("status").notNull().default("shortlisted"),
  reference: text("reference").notNull().default(""), notes: text("notes").notNull().default(""), checklistJson: text("checklist_json").notNull().default("[]"),
  sponsorStatus: text("sponsor_status").notNull().default("not_started"), residenceStatus: text("residence_status").notNull().default("not_needed"),
  awardCents: integer("award_cents"), submittedAt: text("submitted_at"), createdAt: text("created_at").notNull(), updatedAt: text("updated_at").notNull(),
}, t => [uniqueIndex("funding_applications_user_window_idx").on(t.userEmail,t.fundingId,t.windowId), index("funding_applications_user_idx").on(t.userEmail), check("funding_applications_status_check", sql`${t.status} IN ('shortlisted','preparing','submitted','awaiting_response','offered','accepted','declined','unsuccessful','paid','renewal_due')`)]);

export const fundingWatches = sqliteTable("funding_watches", {
  id: text("id").primaryKey(), userEmail: text("user_email").notNull().references(() => userAccounts.email, { onDelete: "cascade" }),
  filtersJson: text("filters_json").notNull(), enabled: integer("enabled").notNull().default(1), createdAt: text("created_at").notNull(),
}, t=>[uniqueIndex("funding_watches_user_filter_idx").on(t.userEmail,t.filtersJson)]);

export const fundingNotifications = sqliteTable("funding_notifications", {
  id: text("id").primaryKey(), userEmail: text("user_email").notNull().references(() => userAccounts.email, { onDelete: "cascade" }),
  eventKey: text("event_key").notNull(), title: text("title").notNull(), href: text("href").notNull(), readAt: text("read_at"), createdAt: text("created_at").notNull(),
}, t=>[uniqueIndex("funding_notifications_user_event_idx").on(t.userEmail,t.eventKey),index("funding_notifications_user_idx").on(t.userEmail)]);

export const fundingSourceChecks = sqliteTable("funding_source_checks", {
  sourceId: text("source_id").primaryKey(), url: text("url").notNull(), title: text("title").notNull(),
  fingerprint: text("fingerprint"), checkedAt: text("checked_at"), nextCheckAt: text("next_check_at").notNull(),
  status: text("status").notNull().default("pending"), excerpt: text("excerpt").notNull().default(""), error: text("error").notNull().default(""),
}, t=>[index("funding_source_checks_due_idx").on(t.nextCheckAt)]);

export const fundingDiscoveries = sqliteTable("funding_discoveries", {
  id: text("id").primaryKey(), sourceId: text("source_id").notNull(), url: text("url").notNull(), title: text("title").notNull(),
  status: text("status").notNull().default("pending"), detectedAt: text("detected_at").notNull(), reviewedBy: text("reviewed_by"), notes: text("notes").notNull().default(""),
}, t=>[uniqueIndex("funding_discoveries_url_idx").on(t.url),index("funding_discoveries_status_idx").on(t.status)]);

export const companionPlans=sqliteTable("companion_plans",{
 id:text("id").primaryKey(),ownerId:text("owner_id").notNull().references(()=>userAccounts.id,{onDelete:"cascade"}),title:text("title").notNull(),channel:text("channel").notNull(),cycle:text("cycle").notNull(),selectionJson:text("selection_json").notNull(),encryptedSnapshot:text("encrypted_snapshot").notNull(),synthetic:integer("synthetic").notNull().default(0),createdAt:text("created_at").notNull(),updatedAt:text("updated_at").notNull(),revokedAt:text("revoked_at")
},t=>[index("companion_plan_owner_idx").on(t.ownerId)]);
export const companionDevices=sqliteTable("companion_devices",{
 id:text("id").primaryKey(),ownerId:text("owner_id").notNull().references(()=>userAccounts.id,{onDelete:"cascade"}),keyHash:text("key_hash").notNull(),name:text("name").notNull(),createdAt:text("created_at").notNull(),revokedAt:text("revoked_at")
},t=>[index("companion_device_owner_idx").on(t.ownerId)]);
export const companionGrants=sqliteTable("companion_grants",{
 id:text("id").primaryKey(),ownerId:text("owner_id").notNull().references(()=>userAccounts.id,{onDelete:"cascade"}),planId:text("plan_id").notNull().references(()=>companionPlans.id,{onDelete:"cascade"}),deviceId:text("device_id").notNull().references(()=>companionDevices.id,{onDelete:"cascade"}),tokenHash:text("token_hash").notNull(),adapterJson:text("adapter_json").notNull(),keysJson:text("keys_json").notNull(),consentVersion:text("consent_version").notNull(),expiresAt:text("expires_at").notNull(),createdAt:text("created_at").notNull(),consumedAt:text("consumed_at")
},t=>[uniqueIndex("companion_grant_token_idx").on(t.tokenHash),index("companion_grant_owner_idx").on(t.ownerId)]);

// Only confirmed changes enter this ledger. The last sequence is authoritative.
const accountOwner = () => text("owner_id").notNull().references(() => userAccounts.id, { onDelete: "cascade" });
export const subscriptionEvents = sqliteTable("subscription_events", {
  sequence: integer("sequence").primaryKey({ autoIncrement: true }),
  eventId: text("event_id").notNull().unique(), owner: accountOwner(),
  plan: text("plan").notNull(), status: text("status").notNull(),
  expires: text("expires_at"), created: text("created_at").notNull(),
  revision: text("revision").notNull(),
}, t => [index("subscription_owner").on(t.owner, t.sequence)]);
export const featureGrants = sqliteTable("feature_grants", {
  id: text("id").primaryKey(), owner: accountOwner(), feature: text("feature"),
  plan: text("plan"), source: text("source").notNull(),
  expires: text("expires_at"), revoked: text("revoked_at"),
}, t => [index("benefit_owner").on(t.owner)]);
export const planPreviews = sqliteTable("plan_previews", {
  digest: text("digest").primaryKey(), owner: accountOwner(),
  mode: text("mode").notNull(), expires: text("expires_at").notNull(),
});

// Each check keeps its own result and the last accepted fingerprint.
// Publisher locks bound concurrent requests across Worker instances.
export const librarySourceChecks = sqliteTable("library_source_checks", {
  id: text("id").primaryKey(),
  url: text("url").notNull(),
  host: text("host").notNull(),
  status: text("status").notNull(),
  code: integer("http_code"),
  fingerprint: text("fingerprint"),
  baseline: text("baseline"),
  started: text("started_at").notNull(),
  retryAt: text("retry_at").notNull(),
  actor: text("actor_id").references(() => userAccounts.id, { onDelete: "set null" }),
  reviewedAt: text("reviewed_at"),
  reviewer: text("reviewer_id").references(() => userAccounts.id, { onDelete: "set null" }),
  note: text("review_note"),
}, t => [
  index("library_checks_url").on(t.url, t.started),
  index("library_checks_host").on(t.host, t.started),
]);

export const libraryDemand = sqliteTable("library_demand", {
  day: text("day").notNull(),
  topic: text("topic").notNull(),
  count: integer("count").notNull(),
}, t => [primaryKey({ columns: [t.day, t.topic] })]);

// Track staged objects independently so an interrupted write or account removal
// leaves a deletion job even after its contribution row disappears.
export const libraryDocuments = sqliteTable("library_documents", {
  id: text("id").primaryKey(),
  objectKey: text("object_key").notNull().unique(),
  ownerId: text("owner_id").references(() => userAccounts.id, { onDelete: "set null" }),
  contentHash: text("content_hash").notNull(),
  fileHash: text("file_hash"),
  pages: integer("pages").notNull(),
  state: text("state").notNull(),
  createdAt: text("created_at").notNull(),
}, (t) => [
  uniqueIndex("library_documents_hash").on(t.contentHash),
  index("library_documents_owner").on(t.ownerId, t.createdAt),
]);

// Append-only staff journal. Publication is the newest publish/restore row.
// A draft's sequence is also the optimistic concurrency token.
export const planRevisions = sqliteTable("plan_revisions", {
  sequence: integer("sequence").primaryKey({autoIncrement:true}),
  token: text("token").notNull().unique(),
  action: text("action").notNull(),
  base: integer("base").notNull(),
  source: integer("source"),
  actor: text("actor").notNull(),
  reason: text("reason").notNull(),
  created: text("created_at").notNull(),
  policy: text("policy").notNull(),
}, t => [index("plan_action_sequence").on(t.action,t.sequence)]);
export const planPreviewPins = sqliteTable("plan_preview_pins", {
  digest: text("digest").primaryKey().references(()=>planPreviews.digest,{onDelete:"cascade"}),
  revision: integer("revision").notNull().references(()=>planRevisions.sequence),
});
// Private continuity rights are separate from staff-visible audit data.
export const retainedFeatures = sqliteTable("retained_features", {
  owner: accountOwner(), revision: integer("revision").notNull().references(()=>planRevisions.sequence),
  feature: text("feature").notNull(), minimum: text("minimum").notNull(),
  basis: text("basis").notNull(), expires: text("expires_at"),
}, t=>[primaryKey({columns:[t.owner,t.revision,t.feature,t.basis]})]);

// One versioned workspace per owner. Tracker rows remain authoritative for application status.
export const applicationPlans=sqliteTable("application_plans",{
  owner:accountOwner().primaryKey(),
  revision:integer("revision").notNull(),
  data:text("data_json").notNull(),
  updated:text("updated_at").notNull(),
});

// Only opt-in rules hold baselines. Evidence is attached to the existing private inbox.
export const alertRules=sqliteTable("alert_rules",{
  id:text("id").primaryKey(),owner:accountOwner(),kind:text("kind").notNull(),
  selector:text("selector").notNull(),enabled:integer("enabled").notNull().default(1),
  baseline:text("baseline").notNull(),revision:integer("revision").notNull().default(1),
  created:text("created_at").notNull(),checked:text("checked_at"),
},t=>[uniqueIndex("alert_rule_scope").on(t.owner,t.kind,t.selector)]);
export const alertHours=sqliteTable("alert_hours",{
  owner:accountOwner().primaryKey(),start:integer("start_hour").notNull(),end:integer("end_hour").notNull(),
});
export const alertDetails=sqliteTable("alert_details",{
  id:text("notification_id").primaryKey().references(()=>fundingNotifications.id,{onDelete:"cascade"}),
  evidence:text("evidence").notNull(),dismissed:text("dismissed_at"),
});

// A code identifies a willing reader. It is never an access credential.
export const studyReviewCodes = sqliteTable("study_review_codes", {
  recipientId:text("recipient_id").primaryKey().references(()=>userAccounts.id,{onDelete:"cascade"}),
  codeHash:text("code_hash").notNull().unique(),
  expiresAt:text("expires_at").notNull(),
});

export const studyShares = sqliteTable("study_shares", {
  id:text("id").primaryKey(),
  ownerId:text("owner_id").notNull().references(()=>userAccounts.id,{onDelete:"cascade"}),
  planId:text("plan_id").notNull().references(()=>planningScenarios.id,{onDelete:"cascade"}),
  recipientId:text("recipient_id").notNull().references(()=>userAccounts.id,{onDelete:"cascade"}),
  codeHash:text("code_hash").notNull().unique(),
  codeEnd:text("code_end").notNull(),
  snapshot:text("snapshot").notNull(),
  permission:text("permission").notNull(),
  consentVersion:text("consent_version").notNull(),
  createdAt:text("created_at").notNull(),
  expiresAt:text("expires_at").notNull(),
  revokedAt:text("revoked_at"),
}, t=>[
  index("study_share_sender_idx").on(t.ownerId,t.expiresAt),
  index("study_share_reader_idx").on(t.recipientId,t.expiresAt),
  check("study_share_different_accounts",sql`${t.ownerId} <> ${t.recipientId}`),
  check("study_share_end",sql`${t.expiresAt} > ${t.createdAt}`),
]);
