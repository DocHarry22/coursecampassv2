import { env } from "cloudflare:workers";

const schemaStatements = [
  `CREATE TABLE IF NOT EXISTS user_accounts (
    id TEXT PRIMARY KEY NOT NULL,
    email TEXT NOT NULL UNIQUE,
    display_name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'learner' CHECK (role IN ('learner','parent','counsellor','editor','admin')),
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended')),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    last_login_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS user_accounts_role_idx ON user_accounts(role)`,
  `CREATE INDEX IF NOT EXISTS user_accounts_status_idx ON user_accounts(status)`,
  `CREATE TABLE IF NOT EXISTS admin_permissions (
    user_email TEXT PRIMARY KEY NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('super_admin','admin','content_admin','data_reviewer','community_moderator','support_admin','institution_admin','analyst')),
    institution_id TEXT,
    granted_by_email TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (user_email) REFERENCES user_accounts(email) ON DELETE CASCADE
  )`,
  `CREATE INDEX IF NOT EXISTS admin_permissions_role_idx ON admin_permissions(role)`,
  `CREATE INDEX IF NOT EXISTS admin_permissions_institution_idx ON admin_permissions(institution_id)`,
  `CREATE TABLE IF NOT EXISTS academic_profiles (
    id TEXT PRIMARY KEY NOT NULL,
    user_email TEXT NOT NULL,
    label TEXT NOT NULL,
    grade TEXT NOT NULL,
    exam_stage TEXT NOT NULL,
    subjects_json TEXT NOT NULL,
    interests_json TEXT NOT NULL DEFAULT '[]',
    preferences_json TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    archived_at TEXT,
    FOREIGN KEY (user_email) REFERENCES user_accounts(email) ON DELETE CASCADE,
    UNIQUE (user_email, label)
  )`,
  `CREATE INDEX IF NOT EXISTS academic_profiles_user_idx ON academic_profiles(user_email)`,
  `CREATE TABLE IF NOT EXISTS favourites (
    id TEXT PRIMARY KEY NOT NULL,
    user_email TEXT NOT NULL,
    item_type TEXT NOT NULL CHECK (item_type IN ('programme','career')),
    item_id TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_email) REFERENCES user_accounts(email) ON DELETE CASCADE,
    UNIQUE (user_email, item_type, item_id)
  )`,
  `CREATE INDEX IF NOT EXISTS favourites_user_idx ON favourites(user_email)`,
  `CREATE TABLE IF NOT EXISTS resource_bookmarks (
    owner_id TEXT NOT NULL,
    resource_id TEXT NOT NULL,
    created_at TEXT NOT NULL,
    PRIMARY KEY (owner_id, resource_id),
    FOREIGN KEY (owner_id) REFERENCES user_accounts(id) ON DELETE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS application_records (
    id TEXT PRIMARY KEY NOT NULL,
    user_email TEXT NOT NULL,
    institution_id TEXT NOT NULL,
    programme_id TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'considering',
    application_number TEXT,
    checklist_json TEXT NOT NULL DEFAULT '[]',
    notes TEXT NOT NULL DEFAULT '',
    submitted_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (user_email) REFERENCES user_accounts(email) ON DELETE CASCADE,
    UNIQUE (user_email, programme_id)
  )`,
  `CREATE INDEX IF NOT EXISTS application_records_user_idx ON application_records(user_email)`,
  `CREATE INDEX IF NOT EXISTS application_records_status_idx ON application_records(status)`,
  `CREATE TABLE IF NOT EXISTS content_records (
    id TEXT PRIMARY KEY NOT NULL,
    record_type TEXT NOT NULL,
    slug TEXT NOT NULL,
    title TEXT NOT NULL,
    payload_json TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','pending_verification','verified','archived')),
    is_active TEXT NOT NULL DEFAULT 'true',
    created_by_email TEXT NOT NULL,
    updated_by_email TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    UNIQUE (record_type, slug)
  )`,
  `CREATE INDEX IF NOT EXISTS content_records_type_status_idx ON content_records(record_type, status)`,
  `CREATE TABLE IF NOT EXISTS verification_records (
    id TEXT PRIMARY KEY NOT NULL,
    record_type TEXT NOT NULL,
    record_id TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending_verification' CHECK (status IN ('pending_verification','verified','rejected','expired')),
    source_title TEXT NOT NULL,
    source_url TEXT NOT NULL,
    source_organisation TEXT NOT NULL,
    academic_year TEXT NOT NULL,
    last_verified_at TEXT,
    verified_by_email TEXT,
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    UNIQUE (record_type, record_id)
  )`,
  `CREATE INDEX IF NOT EXISTS verification_records_status_idx ON verification_records(status)`,
  `CREATE INDEX IF NOT EXISTS verification_records_year_idx ON verification_records(academic_year)`,
  `CREATE TABLE IF NOT EXISTS correction_requests (
    id TEXT PRIMARY KEY NOT NULL,
    requester_email TEXT,
    record_type TEXT NOT NULL,
    record_id TEXT NOT NULL,
    message TEXT NOT NULL,
    source_url TEXT,
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','reviewing','resolved','closed')),
    assigned_to_email TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS correction_requests_status_idx ON correction_requests(status)`,
  `CREATE INDEX IF NOT EXISTS correction_requests_record_idx ON correction_requests(record_type, record_id)`,
  `CREATE TABLE IF NOT EXISTS audit_logs (
    id TEXT PRIMARY KEY NOT NULL,
    actor_email TEXT NOT NULL,
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    module TEXT NOT NULL DEFAULT 'system',
    previous_json TEXT NOT NULL DEFAULT '{}',
    new_json TEXT NOT NULL DEFAULT '{}',
    detail_json TEXT NOT NULL DEFAULT '{}',
    ip_address TEXT,
    user_agent TEXT,
    reason TEXT,
    result TEXT NOT NULL DEFAULT 'success',
    correlation_id TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS audit_logs_actor_idx ON audit_logs(actor_email)`,
  `CREATE INDEX IF NOT EXISTS audit_logs_entity_idx ON audit_logs(entity_type, entity_id)`,
  `CREATE INDEX IF NOT EXISTS audit_logs_created_idx ON audit_logs(created_at)`,
  `CREATE INDEX IF NOT EXISTS audit_logs_module_idx ON audit_logs(module)`,
  `CREATE INDEX IF NOT EXISTS audit_logs_correlation_idx ON audit_logs(correlation_id)`,
  `CREATE TABLE IF NOT EXISTS admin_alerts (
    id TEXT PRIMARY KEY NOT NULL,
    alert_type TEXT NOT NULL,
    title TEXT NOT NULL,
    affected_count INTEGER NOT NULL DEFAULT 1,
    severity TEXT NOT NULL CHECK (severity IN ('critical','high','medium','low')),
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','acknowledged','resolved')),
    assigned_to_email TEXT,
    record_type TEXT,
    record_id TEXT,
    detail_json TEXT NOT NULL DEFAULT '{}',
    detected_at TEXT NOT NULL,
    acknowledged_at TEXT,
    resolved_at TEXT,
    is_mock INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS admin_alerts_status_severity_idx ON admin_alerts(status,severity)`,
  `CREATE INDEX IF NOT EXISTS admin_alerts_assignee_idx ON admin_alerts(assigned_to_email)`,
  `CREATE INDEX IF NOT EXISTS admin_alerts_detected_idx ON admin_alerts(detected_at)`,
  `CREATE TABLE IF NOT EXISTS approval_requests (
    id TEXT PRIMARY KEY NOT NULL,
    queue_type TEXT NOT NULL,
    record_type TEXT NOT NULL,
    record_id TEXT NOT NULL,
    title TEXT NOT NULL,
    workflow_status TEXT NOT NULL DEFAULT 'submitted' CHECK (workflow_status IN ('draft','submitted','under_review','changes_requested','approved','published','archived','rejected')),
    priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('critical','high','medium','low')),
    assigned_to_email TEXT,
    submitted_by_email TEXT NOT NULL,
    notes_json TEXT NOT NULL DEFAULT '[]',
    previous_json TEXT NOT NULL DEFAULT '{}',
    proposed_json TEXT NOT NULL DEFAULT '{}',
    submitted_at TEXT NOT NULL,
    reviewed_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS approval_requests_status_idx ON approval_requests(workflow_status,priority)`,
  `CREATE INDEX IF NOT EXISTS approval_requests_queue_idx ON approval_requests(queue_type)`,
  `CREATE INDEX IF NOT EXISTS approval_requests_assignee_idx ON approval_requests(assigned_to_email)`,
  `CREATE TABLE IF NOT EXISTS import_jobs (
    id TEXT PRIMARY KEY NOT NULL,
    file_name TEXT NOT NULL,
    record_type TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'uploaded' CHECK (status IN ('uploaded','validating','ready','partially_valid','importing','completed','failed','rolled_back')),
    column_map_json TEXT NOT NULL DEFAULT '{}',
    rows_json TEXT NOT NULL DEFAULT '[]',
    validation_json TEXT NOT NULL DEFAULT '{}',
    imported_ids_json TEXT NOT NULL DEFAULT '[]',
    total_rows INTEGER NOT NULL DEFAULT 0,
    valid_rows INTEGER NOT NULL DEFAULT 0,
    invalid_rows INTEGER NOT NULL DEFAULT 0,
    created_by_email TEXT NOT NULL,
    completed_at TEXT,
    rolled_back_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS import_jobs_status_idx ON import_jobs(status)`,
  `CREATE INDEX IF NOT EXISTS import_jobs_creator_idx ON import_jobs(created_by_email)`,
  `CREATE INDEX IF NOT EXISTS import_jobs_created_idx ON import_jobs(created_at)`,
  `CREATE TABLE IF NOT EXISTS moderation_reports (
    id TEXT PRIMARY KEY NOT NULL,
    report_type TEXT NOT NULL,
    target_type TEXT NOT NULL,
    target_id TEXT NOT NULL,
    reporter_email TEXT,
    reason TEXT NOT NULL,
    severity TEXT NOT NULL DEFAULT 'medium' CHECK (severity IN ('critical','high','medium','low')),
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','assigned','resolved','dismissed','escalated')),
    assigned_to_email TEXT,
    resolution TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    resolved_at TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS moderation_reports_status_idx ON moderation_reports(status,severity)`,
  `CREATE INDEX IF NOT EXISTS moderation_reports_target_idx ON moderation_reports(target_type,target_id)`,
  `CREATE INDEX IF NOT EXISTS moderation_reports_assignee_idx ON moderation_reports(assigned_to_email)`,
  `CREATE TABLE IF NOT EXISTS support_tickets (
    id TEXT PRIMARY KEY NOT NULL,
    requester_email TEXT,
    category TEXT NOT NULL,
    subject TEXT NOT NULL,
    description TEXT NOT NULL,
    priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('urgent','high','normal','low')),
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','assigned','waiting','resolved','closed')),
    assigned_to_email TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    resolved_at TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS support_tickets_status_idx ON support_tickets(status,priority)`,
  `CREATE TABLE IF NOT EXISTS announcements (
    id TEXT PRIMARY KEY NOT NULL,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    channel TEXT NOT NULL DEFAULT 'in_app',
    audience_json TEXT NOT NULL DEFAULT '{}',
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','scheduled','sending','sent','failed','cancelled')),
    scheduled_at TEXT,
    sent_at TEXT,
    delivery_json TEXT NOT NULL DEFAULT '{}',
    created_by_email TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS announcements_status_idx ON announcements(status)`,
  `CREATE INDEX IF NOT EXISTS announcements_schedule_idx ON announcements(scheduled_at)`,
  `CREATE TABLE IF NOT EXISTS daily_user_metrics (
    metric_date TEXT PRIMARY KEY NOT NULL,
    registrations INTEGER NOT NULL DEFAULT 0,
    active_users INTEGER NOT NULL DEFAULT 0,
    returning_users INTEGER NOT NULL DEFAULT 0,
    is_mock INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS daily_user_metrics_date_idx ON daily_user_metrics(metric_date)`,
  `CREATE TABLE IF NOT EXISTS engagement_stats (
    id TEXT PRIMARY KEY NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    views INTEGER NOT NULL DEFAULT 0,
    saves INTEGER NOT NULL DEFAULT 0,
    applications INTEGER NOT NULL DEFAULT 0,
    previous_views INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL,
    UNIQUE(entity_type,entity_id)
  )`,
  `CREATE INDEX IF NOT EXISTS engagement_stats_views_idx ON engagement_stats(entity_type,views)`,
  `CREATE TABLE IF NOT EXISTS system_jobs (
    id TEXT PRIMARY KEY NOT NULL,
    job_name TEXT NOT NULL,
    job_type TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('scheduled','running','succeeded','failed','paused')),
    last_run_at TEXT,
    next_run_at TEXT,
    error_summary TEXT,
    updated_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS system_jobs_status_idx ON system_jobs(status)`,
  `CREATE TABLE IF NOT EXISTS platform_settings (
    key TEXT PRIMARY KEY NOT NULL,
    value_json TEXT NOT NULL,
    updated_by_email TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS feature_grants (
	id text PRIMARY KEY NOT NULL,
	owner_id text NOT NULL,
	feature text,
	plan text,
	source text NOT NULL,
	expires_at text,
	revoked_at text,
	FOREIGN KEY (owner_id) REFERENCES user_accounts(id) ON UPDATE no action ON DELETE cascade
)`,
  `CREATE INDEX IF NOT EXISTS benefit_owner ON feature_grants (owner_id)`,
  `CREATE TABLE IF NOT EXISTS plan_previews (
	digest text PRIMARY KEY NOT NULL,
	owner_id text NOT NULL,
	mode text NOT NULL,
	expires_at text NOT NULL,
	FOREIGN KEY (owner_id) REFERENCES user_accounts(id) ON UPDATE no action ON DELETE cascade
)`,
  `CREATE TABLE IF NOT EXISTS subscription_events (
	sequence integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	event_id text NOT NULL,
	owner_id text NOT NULL,
	plan text NOT NULL,
	status text NOT NULL,
	expires_at text,
	created_at text NOT NULL,
	revision text NOT NULL,
	FOREIGN KEY (owner_id) REFERENCES user_accounts(id) ON UPDATE no action ON DELETE cascade
)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS subscription_events_event_id_unique ON subscription_events (event_id)`,
  `CREATE INDEX IF NOT EXISTS subscription_owner ON subscription_events (owner_id,sequence)`,
] as const;

let schemaReady: Promise<void> | null = null;

export function getD1(): D1Database {
  if (!env.DB) {
    throw new Error("CourseCompass database binding is unavailable.");
  }
  return env.DB;
}

export async function ensureDatabaseSchema(): Promise<void> {
  if (schemaReady) return schemaReady;
  schemaReady = (async () => {
    const database = getD1();
    const result = await database.batch(
      schemaStatements.map((statement) => database.prepare(statement)),
    );
    if (result.some((item) => !item.success)) {
      throw new Error("CourseCompass database schema could not be prepared.");
    }
  })();

  try {
    await schemaReady;
  } catch (error) {
    schemaReady = null;
    throw error;
  }
}

export function getRuntimeSetting(name: "COURSECOMPASS_ADMIN_EMAILS" | "COURSECOMPASS_EDITOR_EMAILS" | "COURSECOMPASS_ADMIN_SEED_DATA" | "COURSECOMPASS_PROFILE_KEY" | "FUNDING_SEARCH_API_KEY" | "FUNDING_SEARCH_STORE_RESULTS" | "RESOURCE_CONTRIBUTION_DAILY_POINTS_CAP" | "RESOURCE_CONTRIBUTIONS_ENABLED"): string {
  const value = env[name];
  return typeof value === "string" ? value : "";
}

export function parseJson<T>(value: string, fallback: T): T {
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}
