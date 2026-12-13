CREATE TABLE `planning_scenarios` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`name` text NOT NULL,
	`kind` text NOT NULL,
	`revision` integer DEFAULT 1 NOT NULL,
	`choices_json` text NOT NULL,
	`baseline_json` text,
	`scenario_json` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`owner_id`) REFERENCES `user_accounts`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "planning_scenarios_kind_check" CHECK("planning_scenarios"."kind" IN ('preferred','backup','lower-cost')),
	CONSTRAINT "planning_scenarios_revision_check" CHECK("planning_scenarios"."revision" >= 1)
);
--> statement-breakpoint
CREATE INDEX `planning_scenarios_owner_idx` ON `planning_scenarios` (`owner_id`,`updated_at`);