CREATE TABLE IF NOT EXISTS `feature_grants` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`feature` text,
	`plan` text,
	`source` text NOT NULL,
	`expires_at` text,
	`revoked_at` text,
	FOREIGN KEY (`owner_id`) REFERENCES `user_accounts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `benefit_owner` ON `feature_grants` (`owner_id`);--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `plan_previews` (
	`digest` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`mode` text NOT NULL,
	`expires_at` text NOT NULL,
	FOREIGN KEY (`owner_id`) REFERENCES `user_accounts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `subscription_events` (
	`sequence` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`event_id` text NOT NULL,
	`owner_id` text NOT NULL,
	`plan` text NOT NULL,
	`status` text NOT NULL,
	`expires_at` text,
	`created_at` text NOT NULL,
	`revision` text NOT NULL,
	FOREIGN KEY (`owner_id`) REFERENCES `user_accounts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `subscription_events_event_id_unique` ON `subscription_events` (`event_id`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `subscription_owner` ON `subscription_events` (`owner_id`,`sequence`);