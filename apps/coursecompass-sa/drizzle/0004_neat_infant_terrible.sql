CREATE TABLE `funding_applications` (
	`id` text PRIMARY KEY NOT NULL,
	`user_email` text NOT NULL,
	`funding_id` text NOT NULL,
	`window_id` text NOT NULL,
	`status` text DEFAULT 'shortlisted' NOT NULL,
	`reference` text DEFAULT '' NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	`checklist_json` text DEFAULT '[]' NOT NULL,
	`sponsor_status` text DEFAULT 'not_started' NOT NULL,
	`residence_status` text DEFAULT 'not_needed' NOT NULL,
	`award_cents` integer,
	`submitted_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`user_email`) REFERENCES `user_accounts`(`email`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "funding_applications_status_check" CHECK("funding_applications"."status" IN ('shortlisted','preparing','submitted','awaiting_response','offered','accepted','declined','unsuccessful','paid','renewal_due'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `funding_applications_user_window_idx` ON `funding_applications` (`user_email`,`funding_id`,`window_id`);--> statement-breakpoint
CREATE INDEX `funding_applications_user_idx` ON `funding_applications` (`user_email`);--> statement-breakpoint
CREATE TABLE `funding_discoveries` (
	`id` text PRIMARY KEY NOT NULL,
	`source_id` text NOT NULL,
	`url` text NOT NULL,
	`title` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`detected_at` text NOT NULL,
	`reviewed_by` text,
	`notes` text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `funding_discoveries_url_idx` ON `funding_discoveries` (`url`);--> statement-breakpoint
CREATE INDEX `funding_discoveries_status_idx` ON `funding_discoveries` (`status`);--> statement-breakpoint
CREATE TABLE `funding_notifications` (
	`id` text PRIMARY KEY NOT NULL,
	`user_email` text NOT NULL,
	`event_key` text NOT NULL,
	`title` text NOT NULL,
	`href` text NOT NULL,
	`read_at` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_email`) REFERENCES `user_accounts`(`email`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `funding_notifications_user_event_idx` ON `funding_notifications` (`user_email`,`event_key`);--> statement-breakpoint
CREATE INDEX `funding_notifications_user_idx` ON `funding_notifications` (`user_email`);--> statement-breakpoint
CREATE TABLE `funding_source_checks` (
	`source_id` text PRIMARY KEY NOT NULL,
	`url` text NOT NULL,
	`title` text NOT NULL,
	`fingerprint` text,
	`checked_at` text,
	`next_check_at` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`excerpt` text DEFAULT '' NOT NULL,
	`error` text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE INDEX `funding_source_checks_due_idx` ON `funding_source_checks` (`next_check_at`);--> statement-breakpoint
CREATE TABLE `funding_watches` (
	`id` text PRIMARY KEY NOT NULL,
	`user_email` text NOT NULL,
	`filters_json` text NOT NULL,
	`enabled` integer DEFAULT 1 NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_email`) REFERENCES `user_accounts`(`email`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `funding_watches_user_filter_idx` ON `funding_watches` (`user_email`,`filters_json`);