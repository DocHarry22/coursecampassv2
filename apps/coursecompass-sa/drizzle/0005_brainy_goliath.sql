CREATE TABLE `guided_application_records` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`target_type` text NOT NULL,
	`target_id` text NOT NULL,
	`window_id` text DEFAULT '' NOT NULL,
	`cycle` text NOT NULL,
	`title` text NOT NULL,
	`provider` text NOT NULL,
	`state` text DEFAULT 'preparing' NOT NULL,
	`checklist_json` text DEFAULT '[]' NOT NULL,
	`reference` text DEFAULT '' NOT NULL,
	`official_url` text,
	`opened_at` text,
	`reported_submitted_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`owner_id`) REFERENCES `user_accounts`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "guided_application_state_check" CHECK("guided_application_records"."state" IN ('preparing','portal_opened','reported_submitted','awaiting_response','conditional_offer','accepted','unsuccessful'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `guided_application_owner_target_idx` ON `guided_application_records` (`owner_id`,`target_type`,`target_id`,`window_id`,`cycle`);--> statement-breakpoint
CREATE INDEX `guided_application_owner_idx` ON `guided_application_records` (`owner_id`);--> statement-breakpoint
CREATE TABLE `learner_application_profiles` (
	`owner_id` text PRIMARY KEY NOT NULL,
	`encrypted_payload` text NOT NULL,
	`consent_version` text NOT NULL,
	`completed_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`owner_id`) REFERENCES `user_accounts`(`id`) ON UPDATE no action ON DELETE cascade
);
