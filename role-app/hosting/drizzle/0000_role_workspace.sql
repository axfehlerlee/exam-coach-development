CREATE TABLE `role_memory` (
	`owner` text NOT NULL,
	`kind` text NOT NULL,
	`session_key` text NOT NULL,
	`id` text NOT NULL,
	`text` text NOT NULL,
	`created_at` integer NOT NULL,
	`expires_at` integer,
	PRIMARY KEY(`owner`, `kind`, `session_key`, `id`),
	CONSTRAINT "owner_bounds" CHECK(length("role_memory"."owner") BETWEEN 1 AND 256),
	CONSTRAINT "kind_values" CHECK("role_memory"."kind" IN ('short', 'long')),
	CONSTRAINT "id_bounds" CHECK(length("role_memory"."id") BETWEEN 1 AND 128),
	CONSTRAINT "text_bounds" CHECK(length("role_memory"."text") BETWEEN 1 AND 2000),
	CONSTRAINT "valid_retention" CHECK(("role_memory"."kind" = 'short' AND length("role_memory"."session_key") BETWEEN 1 AND 256 AND "role_memory"."expires_at" IS NOT NULL AND "role_memory"."expires_at" > "role_memory"."created_at") OR ("role_memory"."kind" = 'long' AND "role_memory"."session_key" = '' AND "role_memory"."expires_at" IS NULL))
);
--> statement-breakpoint
CREATE INDEX `role_memory_scope_order` ON `role_memory` (`owner`,`kind`,`session_key`,"created_at" DESC);--> statement-breakpoint
CREATE INDEX `role_memory_expiry` ON `role_memory` (`expires_at`) WHERE "role_memory"."expires_at" IS NOT NULL;--> statement-breakpoint
CREATE TABLE `role_study_sessions` (
	`token_hash` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`expires_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `role_study_sessions_expiry` ON `role_study_sessions` (`expires_at`);