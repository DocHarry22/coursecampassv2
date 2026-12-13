CREATE TABLE `alert_details` (
	`notification_id` text PRIMARY KEY NOT NULL,
	`evidence` text NOT NULL,
	`dismissed_at` text,
	FOREIGN KEY (`notification_id`) REFERENCES `funding_notifications`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `alert_hours` (
	`owner_id` text PRIMARY KEY NOT NULL,
	`start_hour` integer NOT NULL,
	`end_hour` integer NOT NULL,
	FOREIGN KEY (`owner_id`) REFERENCES `user_accounts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `alert_rules` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`kind` text NOT NULL,
	`selector` text NOT NULL,
	`enabled` integer DEFAULT 1 NOT NULL,
	`baseline` text NOT NULL,
	`revision` integer DEFAULT 1 NOT NULL,
	`created_at` text NOT NULL,
	`checked_at` text,
	FOREIGN KEY (`owner_id`) REFERENCES `user_accounts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `alert_rule_scope` ON `alert_rules` (`owner_id`,`kind`,`selector`);