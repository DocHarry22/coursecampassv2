CREATE TABLE `library_demand` (
	`day` text NOT NULL,
	`topic` text NOT NULL,
	`count` integer NOT NULL,
	PRIMARY KEY(`day`, `topic`)
);
--> statement-breakpoint
CREATE TABLE `library_source_checks` (
	`id` text PRIMARY KEY NOT NULL,
	`url` text NOT NULL,
	`host` text NOT NULL,
	`status` text NOT NULL,
	`http_code` integer,
	`fingerprint` text,
	`baseline` text,
	`started_at` text NOT NULL,
	`retry_at` text NOT NULL,
	`actor_id` text,
	`reviewed_at` text,
	`reviewer_id` text,
	`review_note` text,
	FOREIGN KEY (`actor_id`) REFERENCES `user_accounts`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`reviewer_id`) REFERENCES `user_accounts`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `library_checks_url` ON `library_source_checks` (`url`,`started_at`);--> statement-breakpoint
CREATE INDEX `library_checks_host` ON `library_source_checks` (`host`,`started_at`);