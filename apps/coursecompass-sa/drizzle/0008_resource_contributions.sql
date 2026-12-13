CREATE TABLE `resource_contribution_editions` (
	`contribution_id` text PRIMARY KEY NOT NULL,
	`resource_id` text NOT NULL,
	`public_json` text NOT NULL,
	`published_at` text NOT NULL,
	FOREIGN KEY (`contribution_id`) REFERENCES `resource_contributions`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `resource_contribution_editions_idx` ON `resource_contribution_editions` (`resource_id`,`published_at`);--> statement-breakpoint
CREATE TABLE `resource_contribution_events` (
	`id` text PRIMARY KEY NOT NULL,
	`contribution_id` text NOT NULL,
	`actor_id` text,
	`action` text NOT NULL,
	`status` text NOT NULL,
	`detail_json` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`contribution_id`) REFERENCES `resource_contributions`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`actor_id`) REFERENCES `user_accounts`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `resource_contribution_events_idx` ON `resource_contribution_events` (`contribution_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `resource_contribution_ledger` (
	`id` text PRIMARY KEY NOT NULL,
	`contribution_id` text NOT NULL,
	`owner_id` text,
	`points` integer NOT NULL,
	`reason` text NOT NULL,
	`day` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`contribution_id`) REFERENCES `resource_contributions`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`owner_id`) REFERENCES `user_accounts`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "resource_contribution_ledger_nonzero" CHECK("resource_contribution_ledger"."points" != 0)
);
--> statement-breakpoint
CREATE INDEX `resource_contribution_ledger_owner_idx` ON `resource_contribution_ledger` (`owner_id`,`day`);--> statement-breakpoint
CREATE INDEX `resource_contribution_ledger_event_idx` ON `resource_contribution_ledger` (`contribution_id`);--> statement-breakpoint
CREATE TABLE `resource_contributions` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text,
	`kind` text NOT NULL,
	`status` text NOT NULL,
	`resource_id` text,
	`payload_json` text NOT NULL,
	`source_key` text,
	`revision` integer NOT NULL,
	`last_event_id` text NOT NULL,
	`feedback` text NOT NULL,
	`consent_version` text,
	`created_at` text NOT NULL,
	`submitted_at` text,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`owner_id`) REFERENCES `user_accounts`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "resource_contribution_kind_check" CHECK("resource_contributions"."kind" IN ('link','correction','request','report')),
	CONSTRAINT "resource_contribution_status_check" CHECK("resource_contributions"."status" IN ('draft','submitted','in_review','changes_requested','published','declined','withdrawn','resolved'))
);
--> statement-breakpoint
CREATE INDEX `resource_contribution_owner_idx` ON `resource_contributions` (`owner_id`,`updated_at`);--> statement-breakpoint
CREATE INDEX `resource_contribution_status_idx` ON `resource_contributions` (`status`,`updated_at`);--> statement-breakpoint
CREATE INDEX `resource_contribution_source_idx` ON `resource_contributions` (`source_key`);--> statement-breakpoint
CREATE INDEX `resource_contribution_target_idx` ON `resource_contributions` (`resource_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `resource_contribution_published_link_idx` ON `resource_contributions` (`source_key`) WHERE "resource_contributions"."kind" = 'link' AND "resource_contributions"."status" = 'published';