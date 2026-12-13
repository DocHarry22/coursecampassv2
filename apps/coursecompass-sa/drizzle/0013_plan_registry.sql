CREATE TABLE `plan_preview_pins` (
	`digest` text PRIMARY KEY NOT NULL,
	`revision` integer NOT NULL,
	FOREIGN KEY (`digest`) REFERENCES `plan_previews`(`digest`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`revision`) REFERENCES `plan_revisions`(`sequence`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `plan_revisions` (
	`sequence` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`token` text NOT NULL,
	`action` text NOT NULL,
	`base` integer NOT NULL,
	`source` integer,
	`actor` text NOT NULL,
	`reason` text NOT NULL,
	`created_at` text NOT NULL,
	`policy` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `plan_revisions_token_unique` ON `plan_revisions` (`token`);--> statement-breakpoint
CREATE INDEX `plan_action_sequence` ON `plan_revisions` (`action`,`sequence`);--> statement-breakpoint
CREATE TABLE `retained_features` (
	`owner_id` text NOT NULL,
	`revision` integer NOT NULL,
	`feature` text NOT NULL,
	`minimum` text NOT NULL,
	`basis` text NOT NULL,
	`expires_at` text,
	PRIMARY KEY(`owner_id`, `revision`, `feature`, `basis`),
	FOREIGN KEY (`owner_id`) REFERENCES `user_accounts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`revision`) REFERENCES `plan_revisions`(`sequence`) ON UPDATE no action ON DELETE no action
);
