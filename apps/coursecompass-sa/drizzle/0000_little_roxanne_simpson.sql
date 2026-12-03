CREATE TABLE `academic_profiles` (
	`id` text PRIMARY KEY NOT NULL,
	`user_email` text NOT NULL,
	`label` text NOT NULL,
	`grade` text NOT NULL,
	`exam_stage` text NOT NULL,
	`subjects_json` text NOT NULL,
	`interests_json` text DEFAULT '[]' NOT NULL,
	`preferences_json` text DEFAULT '{}' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`archived_at` text,
	FOREIGN KEY (`user_email`) REFERENCES `user_accounts`(`email`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `academic_profiles_user_idx` ON `academic_profiles` (`user_email`);--> statement-breakpoint
CREATE UNIQUE INDEX `academic_profiles_user_label_unique` ON `academic_profiles` (`user_email`,`label`);--> statement-breakpoint
CREATE TABLE `application_records` (
	`id` text PRIMARY KEY NOT NULL,
	`user_email` text NOT NULL,
	`institution_id` text NOT NULL,
	`programme_id` text NOT NULL,
	`status` text DEFAULT 'considering' NOT NULL,
	`application_number` text,
	`checklist_json` text DEFAULT '[]' NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	`submitted_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`user_email`) REFERENCES `user_accounts`(`email`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `application_records_user_idx` ON `application_records` (`user_email`);--> statement-breakpoint
CREATE INDEX `application_records_status_idx` ON `application_records` (`status`);--> statement-breakpoint
CREATE UNIQUE INDEX `application_records_user_programme_unique` ON `application_records` (`user_email`,`programme_id`);--> statement-breakpoint
CREATE TABLE `audit_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`actor_email` text NOT NULL,
	`action` text NOT NULL,
	`entity_type` text NOT NULL,
	`entity_id` text NOT NULL,
	`detail_json` text DEFAULT '{}' NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `audit_logs_actor_idx` ON `audit_logs` (`actor_email`);--> statement-breakpoint
CREATE INDEX `audit_logs_entity_idx` ON `audit_logs` (`entity_type`,`entity_id`);--> statement-breakpoint
CREATE INDEX `audit_logs_created_idx` ON `audit_logs` (`created_at`);--> statement-breakpoint
CREATE TABLE `content_records` (
	`id` text PRIMARY KEY NOT NULL,
	`record_type` text NOT NULL,
	`slug` text NOT NULL,
	`title` text NOT NULL,
	`payload_json` text NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`is_active` text DEFAULT 'true' NOT NULL,
	`created_by_email` text NOT NULL,
	`updated_by_email` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `content_records_type_slug_unique` ON `content_records` (`record_type`,`slug`);--> statement-breakpoint
CREATE INDEX `content_records_type_status_idx` ON `content_records` (`record_type`,`status`);--> statement-breakpoint
CREATE TABLE `correction_requests` (
	`id` text PRIMARY KEY NOT NULL,
	`requester_email` text,
	`record_type` text NOT NULL,
	`record_id` text NOT NULL,
	`message` text NOT NULL,
	`source_url` text,
	`status` text DEFAULT 'open' NOT NULL,
	`assigned_to_email` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `correction_requests_status_idx` ON `correction_requests` (`status`);--> statement-breakpoint
CREATE INDEX `correction_requests_record_idx` ON `correction_requests` (`record_type`,`record_id`);--> statement-breakpoint
CREATE TABLE `favourites` (
	`id` text PRIMARY KEY NOT NULL,
	`user_email` text NOT NULL,
	`item_type` text NOT NULL,
	`item_id` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_email`) REFERENCES `user_accounts`(`email`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `favourites_user_idx` ON `favourites` (`user_email`);--> statement-breakpoint
CREATE UNIQUE INDEX `favourites_user_item_unique` ON `favourites` (`user_email`,`item_type`,`item_id`);--> statement-breakpoint
CREATE TABLE `platform_settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value_json` text NOT NULL,
	`updated_by_email` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `user_accounts` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`display_name` text NOT NULL,
	`role` text DEFAULT 'learner' NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`last_login_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `user_accounts_email_unique` ON `user_accounts` (`email`);--> statement-breakpoint
CREATE INDEX `user_accounts_role_idx` ON `user_accounts` (`role`);--> statement-breakpoint
CREATE INDEX `user_accounts_status_idx` ON `user_accounts` (`status`);--> statement-breakpoint
CREATE TABLE `verification_records` (
	`id` text PRIMARY KEY NOT NULL,
	`record_type` text NOT NULL,
	`record_id` text NOT NULL,
	`status` text DEFAULT 'pending_verification' NOT NULL,
	`source_title` text NOT NULL,
	`source_url` text NOT NULL,
	`source_organisation` text NOT NULL,
	`academic_year` text NOT NULL,
	`last_verified_at` text,
	`verified_by_email` text,
	`notes` text DEFAULT '' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `verification_records_record_unique` ON `verification_records` (`record_type`,`record_id`);--> statement-breakpoint
CREATE INDEX `verification_records_status_idx` ON `verification_records` (`status`);--> statement-breakpoint
CREATE INDEX `verification_records_year_idx` ON `verification_records` (`academic_year`);