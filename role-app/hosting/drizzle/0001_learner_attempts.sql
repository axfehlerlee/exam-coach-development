CREATE TABLE `role_attempts` (
	`owner` text NOT NULL,
	`id` text NOT NULL,
	`value` text NOT NULL,
	`created_at` integer NOT NULL,
	`expires_at` integer NOT NULL,
	PRIMARY KEY(`owner`, `id`)
);
--> statement-breakpoint
CREATE INDEX `role_attempts_owner` ON `role_attempts` (`owner`,`created_at`);--> statement-breakpoint
CREATE INDEX `role_attempts_expiry` ON `role_attempts` (`expires_at`);