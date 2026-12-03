CREATE TABLE `admin_alerts` (
	`id` text PRIMARY KEY NOT NULL,
	`alert_type` text NOT NULL,
	`title` text NOT NULL,
	`affected_count` integer DEFAULT 1 NOT NULL,
	`severity` text NOT NULL,
	`status` text DEFAULT 'open' NOT NULL,
	`assigned_to_email` text,
	`record_type` text,
	`record_id` text,
	`detail_json` text DEFAULT '{}' NOT NULL,
	`detected_at` text NOT NULL,
	`acknowledged_at` text,
	`resolved_at` text,
	`is_mock` integer DEFAULT false NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `admin_alerts_status_severity_idx` ON `admin_alerts` (`status`,`severity`);--> statement-breakpoint
CREATE INDEX `admin_alerts_assignee_idx` ON `admin_alerts` (`assigned_to_email`);--> statement-breakpoint
CREATE INDEX `admin_alerts_detected_idx` ON `admin_alerts` (`detected_at`);--> statement-breakpoint
CREATE TABLE `announcements` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`message` text NOT NULL,
	`channel` text DEFAULT 'in_app' NOT NULL,
	`audience_json` text DEFAULT '{}' NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`scheduled_at` text,
	`sent_at` text,
	`delivery_json` text DEFAULT '{}' NOT NULL,
	`created_by_email` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `announcements_status_idx` ON `announcements` (`status`);--> statement-breakpoint
CREATE INDEX `announcements_schedule_idx` ON `announcements` (`scheduled_at`);--> statement-breakpoint
CREATE TABLE `approval_requests` (
	`id` text PRIMARY KEY NOT NULL,
	`queue_type` text NOT NULL,
	`record_type` text NOT NULL,
	`record_id` text NOT NULL,
	`title` text NOT NULL,
	`workflow_status` text DEFAULT 'submitted' NOT NULL,
	`priority` text DEFAULT 'medium' NOT NULL,
	`assigned_to_email` text,
	`submitted_by_email` text NOT NULL,
	`notes_json` text DEFAULT '[]' NOT NULL,
	`previous_json` text DEFAULT '{}' NOT NULL,
	`proposed_json` text DEFAULT '{}' NOT NULL,
	`submitted_at` text NOT NULL,
	`reviewed_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `approval_requests_status_idx` ON `approval_requests` (`workflow_status`,`priority`);--> statement-breakpoint
CREATE INDEX `approval_requests_queue_idx` ON `approval_requests` (`queue_type`);--> statement-breakpoint
CREATE INDEX `approval_requests_assignee_idx` ON `approval_requests` (`assigned_to_email`);--> statement-breakpoint
CREATE TABLE `daily_user_metrics` (
	`metric_date` text PRIMARY KEY NOT NULL,
	`registrations` integer DEFAULT 0 NOT NULL,
	`active_users` integer DEFAULT 0 NOT NULL,
	`returning_users` integer DEFAULT 0 NOT NULL,
	`is_mock` integer DEFAULT false NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `daily_user_metrics_date_idx` ON `daily_user_metrics` (`metric_date`);--> statement-breakpoint
CREATE TABLE `engagement_stats` (
	`id` text PRIMARY KEY NOT NULL,
	`entity_type` text NOT NULL,
	`entity_id` text NOT NULL,
	`views` integer DEFAULT 0 NOT NULL,
	`saves` integer DEFAULT 0 NOT NULL,
	`applications` integer DEFAULT 0 NOT NULL,
	`previous_views` integer DEFAULT 0 NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `engagement_stats_entity_unique` ON `engagement_stats` (`entity_type`,`entity_id`);--> statement-breakpoint
CREATE INDEX `engagement_stats_views_idx` ON `engagement_stats` (`entity_type`,`views`);--> statement-breakpoint
CREATE TABLE `import_jobs` (
	`id` text PRIMARY KEY NOT NULL,
	`file_name` text NOT NULL,
	`record_type` text NOT NULL,
	`status` text DEFAULT 'uploaded' NOT NULL,
	`column_map_json` text DEFAULT '{}' NOT NULL,
	`rows_json` text DEFAULT '[]' NOT NULL,
	`validation_json` text DEFAULT '{}' NOT NULL,
	`imported_ids_json` text DEFAULT '[]' NOT NULL,
	`total_rows` integer DEFAULT 0 NOT NULL,
	`valid_rows` integer DEFAULT 0 NOT NULL,
	`invalid_rows` integer DEFAULT 0 NOT NULL,
	`created_by_email` text NOT NULL,
	`completed_at` text,
	`rolled_back_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `import_jobs_status_idx` ON `import_jobs` (`status`);--> statement-breakpoint
CREATE INDEX `import_jobs_creator_idx` ON `import_jobs` (`created_by_email`);--> statement-breakpoint
CREATE INDEX `import_jobs_created_idx` ON `import_jobs` (`created_at`);--> statement-breakpoint
CREATE TABLE `moderation_reports` (
	`id` text PRIMARY KEY NOT NULL,
	`report_type` text NOT NULL,
	`target_type` text NOT NULL,
	`target_id` text NOT NULL,
	`reporter_email` text,
	`reason` text NOT NULL,
	`severity` text DEFAULT 'medium' NOT NULL,
	`status` text DEFAULT 'open' NOT NULL,
	`assigned_to_email` text,
	`resolution` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`resolved_at` text
);
--> statement-breakpoint
CREATE INDEX `moderation_reports_status_idx` ON `moderation_reports` (`status`,`severity`);--> statement-breakpoint
CREATE INDEX `moderation_reports_target_idx` ON `moderation_reports` (`target_type`,`target_id`);--> statement-breakpoint
CREATE INDEX `moderation_reports_assignee_idx` ON `moderation_reports` (`assigned_to_email`);--> statement-breakpoint
CREATE TABLE `support_tickets` (
	`id` text PRIMARY KEY NOT NULL,
	`requester_email` text,
	`category` text NOT NULL,
	`subject` text NOT NULL,
	`description` text NOT NULL,
	`priority` text DEFAULT 'normal' NOT NULL,
	`status` text DEFAULT 'open' NOT NULL,
	`assigned_to_email` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`resolved_at` text
);
--> statement-breakpoint
CREATE INDEX `support_tickets_status_idx` ON `support_tickets` (`status`,`priority`);--> statement-breakpoint
CREATE TABLE `system_jobs` (
	`id` text PRIMARY KEY NOT NULL,
	`job_name` text NOT NULL,
	`job_type` text NOT NULL,
	`status` text NOT NULL,
	`last_run_at` text,
	`next_run_at` text,
	`error_summary` text,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `system_jobs_status_idx` ON `system_jobs` (`status`);--> statement-breakpoint
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_admin_permissions` (
	`user_email` text PRIMARY KEY NOT NULL,
	`role` text NOT NULL,
	`institution_id` text,
	`granted_by_email` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`user_email`) REFERENCES `user_accounts`(`email`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "admin_permissions_role_check" CHECK("__new_admin_permissions"."role" IN ('super_admin','admin','content_admin','data_reviewer','community_moderator','support_admin','institution_admin','analyst'))
);
--> statement-breakpoint
INSERT INTO `__new_admin_permissions`("user_email", "role", "institution_id", "granted_by_email", "created_at", "updated_at")
SELECT "user_email",
  CASE "role" WHEN 'reviewer' THEN 'data_reviewer' WHEN 'moderator' THEN 'community_moderator' ELSE "role" END,
  NULL, "granted_by_email", "created_at", "updated_at" FROM `admin_permissions`;--> statement-breakpoint
DROP TABLE `admin_permissions`;--> statement-breakpoint
ALTER TABLE `__new_admin_permissions` RENAME TO `admin_permissions`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `admin_permissions_role_idx` ON `admin_permissions` (`role`);--> statement-breakpoint
CREATE INDEX `admin_permissions_institution_idx` ON `admin_permissions` (`institution_id`);--> statement-breakpoint
ALTER TABLE `audit_logs` ADD `module` text DEFAULT 'system' NOT NULL;--> statement-breakpoint
ALTER TABLE `audit_logs` ADD `previous_json` text DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE `audit_logs` ADD `new_json` text DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE `audit_logs` ADD `ip_address` text;--> statement-breakpoint
ALTER TABLE `audit_logs` ADD `user_agent` text;--> statement-breakpoint
ALTER TABLE `audit_logs` ADD `reason` text;--> statement-breakpoint
ALTER TABLE `audit_logs` ADD `result` text DEFAULT 'success' NOT NULL;--> statement-breakpoint
ALTER TABLE `audit_logs` ADD `correlation_id` text DEFAULT '' NOT NULL;--> statement-breakpoint
CREATE INDEX `audit_logs_module_idx` ON `audit_logs` (`module`);--> statement-breakpoint
CREATE INDEX `audit_logs_correlation_idx` ON `audit_logs` (`correlation_id`);
