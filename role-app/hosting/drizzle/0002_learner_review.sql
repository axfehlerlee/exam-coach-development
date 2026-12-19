CREATE TABLE `role_practice_drafts` (
	`owner` text NOT NULL,
	`id` text NOT NULL,
	`value` text NOT NULL,
	`updated_at` integer NOT NULL,
	`expires_at` integer NOT NULL,
	PRIMARY KEY(`owner`, `id`)
);
--> statement-breakpoint
CREATE INDEX `role_drafts_expiry` ON `role_practice_drafts` (`expires_at`);--> statement-breakpoint
CREATE TABLE `role_question_sets` (
	`version` text NOT NULL,
	`subject` text NOT NULL,
	`set_no` integer NOT NULL,
	`items` text NOT NULL,
	PRIMARY KEY(`version`, `subject`, `set_no`)
);
--> statement-breakpoint
ALTER TABLE `role_attempts` ADD `retries` text;