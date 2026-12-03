PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_content_records` (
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
	`updated_at` text NOT NULL,
	CONSTRAINT "content_records_status_check" CHECK("__new_content_records"."status" IN ('draft','pending_verification','verified','archived'))
);
--> statement-breakpoint
INSERT INTO `__new_content_records`("id", "record_type", "slug", "title", "payload_json", "status", "is_active", "created_by_email", "updated_by_email", "created_at", "updated_at") SELECT "id", "record_type", "slug", "title", "payload_json", "status", "is_active", "created_by_email", "updated_by_email", "created_at", "updated_at" FROM `content_records`;--> statement-breakpoint
DROP TABLE `content_records`;--> statement-breakpoint
ALTER TABLE `__new_content_records` RENAME TO `content_records`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE UNIQUE INDEX `content_records_type_slug_unique` ON `content_records` (`record_type`,`slug`);--> statement-breakpoint
CREATE INDEX `content_records_type_status_idx` ON `content_records` (`record_type`,`status`);--> statement-breakpoint
CREATE TABLE `__new_correction_requests` (
	`id` text PRIMARY KEY NOT NULL,
	`requester_email` text,
	`record_type` text NOT NULL,
	`record_id` text NOT NULL,
	`message` text NOT NULL,
	`source_url` text,
	`status` text DEFAULT 'open' NOT NULL,
	`assigned_to_email` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	CONSTRAINT "correction_requests_status_check" CHECK("__new_correction_requests"."status" IN ('open','reviewing','resolved','closed'))
);
--> statement-breakpoint
INSERT INTO `__new_correction_requests`("id", "requester_email", "record_type", "record_id", "message", "source_url", "status", "assigned_to_email", "created_at", "updated_at") SELECT "id", "requester_email", "record_type", "record_id", "message", "source_url", "status", "assigned_to_email", "created_at", "updated_at" FROM `correction_requests`;--> statement-breakpoint
DROP TABLE `correction_requests`;--> statement-breakpoint
ALTER TABLE `__new_correction_requests` RENAME TO `correction_requests`;--> statement-breakpoint
CREATE INDEX `correction_requests_status_idx` ON `correction_requests` (`status`);--> statement-breakpoint
CREATE INDEX `correction_requests_record_idx` ON `correction_requests` (`record_type`,`record_id`);--> statement-breakpoint
CREATE TABLE `__new_favourites` (
	`id` text PRIMARY KEY NOT NULL,
	`user_email` text NOT NULL,
	`item_type` text NOT NULL,
	`item_id` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_email`) REFERENCES `user_accounts`(`email`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "favourites_item_type_check" CHECK("__new_favourites"."item_type" IN ('programme','career'))
);
--> statement-breakpoint
INSERT INTO `__new_favourites`("id", "user_email", "item_type", "item_id", "created_at") SELECT "id", "user_email", "item_type", "item_id", "created_at" FROM `favourites`;--> statement-breakpoint
DROP TABLE `favourites`;--> statement-breakpoint
ALTER TABLE `__new_favourites` RENAME TO `favourites`;--> statement-breakpoint
CREATE INDEX `favourites_user_idx` ON `favourites` (`user_email`);--> statement-breakpoint
CREATE UNIQUE INDEX `favourites_user_item_unique` ON `favourites` (`user_email`,`item_type`,`item_id`);--> statement-breakpoint
CREATE TABLE `__new_user_accounts` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`display_name` text NOT NULL,
	`role` text DEFAULT 'learner' NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`last_login_at` text NOT NULL,
	CONSTRAINT "user_accounts_role_check" CHECK("__new_user_accounts"."role" IN ('learner','parent','counsellor','editor','admin')),
	CONSTRAINT "user_accounts_status_check" CHECK("__new_user_accounts"."status" IN ('active','suspended'))
);
--> statement-breakpoint
INSERT INTO `__new_user_accounts`("id", "email", "display_name", "role", "status", "created_at", "updated_at", "last_login_at") SELECT "id", "email", "display_name", "role", "status", "created_at", "updated_at", "last_login_at" FROM `user_accounts`;--> statement-breakpoint
DROP TABLE `user_accounts`;--> statement-breakpoint
ALTER TABLE `__new_user_accounts` RENAME TO `user_accounts`;--> statement-breakpoint
CREATE UNIQUE INDEX `user_accounts_email_unique` ON `user_accounts` (`email`);--> statement-breakpoint
CREATE INDEX `user_accounts_role_idx` ON `user_accounts` (`role`);--> statement-breakpoint
CREATE INDEX `user_accounts_status_idx` ON `user_accounts` (`status`);--> statement-breakpoint
CREATE TABLE `__new_verification_records` (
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
	`updated_at` text NOT NULL,
	CONSTRAINT "verification_records_status_check" CHECK("__new_verification_records"."status" IN ('pending_verification','verified','rejected','expired'))
);
--> statement-breakpoint
INSERT INTO `__new_verification_records`("id", "record_type", "record_id", "status", "source_title", "source_url", "source_organisation", "academic_year", "last_verified_at", "verified_by_email", "notes", "created_at", "updated_at") SELECT "id", "record_type", "record_id", "status", "source_title", "source_url", "source_organisation", "academic_year", "last_verified_at", "verified_by_email", "notes", "created_at", "updated_at" FROM `verification_records`;--> statement-breakpoint
DROP TABLE `verification_records`;--> statement-breakpoint
ALTER TABLE `__new_verification_records` RENAME TO `verification_records`;--> statement-breakpoint
CREATE UNIQUE INDEX `verification_records_record_unique` ON `verification_records` (`record_type`,`record_id`);--> statement-breakpoint
CREATE INDEX `verification_records_status_idx` ON `verification_records` (`status`);--> statement-breakpoint
CREATE INDEX `verification_records_year_idx` ON `verification_records` (`academic_year`);