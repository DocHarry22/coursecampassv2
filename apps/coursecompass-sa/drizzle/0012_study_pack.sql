CREATE TABLE `library_pack_progress` (
	`owner_id` text NOT NULL,
	`resource_id` text NOT NULL,
	`language` text NOT NULL,
	`completed_json` text NOT NULL,
	`updated_at` text NOT NULL,
	PRIMARY KEY(`owner_id`, `resource_id`, `language`),
	FOREIGN KEY (`owner_id`,`resource_id`) REFERENCES `resource_bookmarks`(`owner_id`,`resource_id`) ON UPDATE no action ON DELETE cascade
);
