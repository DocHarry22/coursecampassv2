CREATE TABLE `library_documents` (
	`id` text PRIMARY KEY NOT NULL,
	`object_key` text NOT NULL,
	`owner_id` text,
	`content_hash` text NOT NULL,
	`file_hash` text,
	`pages` integer NOT NULL,
	`state` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`owner_id`) REFERENCES `user_accounts`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `library_documents_object_key_unique` ON `library_documents` (`object_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `library_documents_hash` ON `library_documents` (`content_hash`);--> statement-breakpoint
CREATE INDEX `library_documents_owner` ON `library_documents` (`owner_id`,`created_at`);