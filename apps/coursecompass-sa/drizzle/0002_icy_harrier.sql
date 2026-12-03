CREATE TABLE `admin_permissions` (
	`user_email` text PRIMARY KEY NOT NULL,
	`role` text NOT NULL,
	`granted_by_email` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`user_email`) REFERENCES `user_accounts`(`email`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "admin_permissions_role_check" CHECK("admin_permissions"."role" IN ('super_admin','content_admin','reviewer','moderator','analyst'))
);
--> statement-breakpoint
CREATE INDEX `admin_permissions_role_idx` ON `admin_permissions` (`role`);