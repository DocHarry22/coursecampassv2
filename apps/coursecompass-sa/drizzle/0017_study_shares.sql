CREATE TABLE `study_review_codes` (
	`recipient_id` text PRIMARY KEY NOT NULL,
	`code_hash` text NOT NULL,
	`expires_at` text NOT NULL,
	FOREIGN KEY (`recipient_id`) REFERENCES `user_accounts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `study_review_codes_code_hash_unique` ON `study_review_codes` (`code_hash`);--> statement-breakpoint
CREATE TABLE `study_shares` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`plan_id` text NOT NULL,
	`recipient_id` text NOT NULL,
	`code_hash` text NOT NULL,
	`code_end` text NOT NULL,
	`snapshot` text NOT NULL,
	`permission` text NOT NULL,
	`consent_version` text NOT NULL,
	`created_at` text NOT NULL,
	`expires_at` text NOT NULL,
	`revoked_at` text,
	FOREIGN KEY (`owner_id`) REFERENCES `user_accounts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`plan_id`) REFERENCES `planning_scenarios`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`recipient_id`) REFERENCES `user_accounts`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "study_share_different_accounts" CHECK("study_shares"."owner_id" <> "study_shares"."recipient_id"),
	CONSTRAINT "study_share_end" CHECK("study_shares"."expires_at" > "study_shares"."created_at")
);
--> statement-breakpoint
CREATE UNIQUE INDEX `study_shares_code_hash_unique` ON `study_shares` (`code_hash`);--> statement-breakpoint
CREATE INDEX `study_share_sender_idx` ON `study_shares` (`owner_id`,`expires_at`);--> statement-breakpoint
CREATE INDEX `study_share_reader_idx` ON `study_shares` (`recipient_id`,`expires_at`);