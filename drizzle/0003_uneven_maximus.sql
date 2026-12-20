CREATE TABLE `attachments` (
	`id` text PRIMARY KEY NOT NULL,
	`mime` text NOT NULL,
	`content` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `clips` (
	`key` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`post` integer NOT NULL,
	`name` text NOT NULL,
	`title` text NOT NULL,
	`body` text NOT NULL,
	`saved` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `clipping_history` ON `clips` (`owner`,`saved`);--> statement-breakpoint
ALTER TABLE `board` ADD `asset` text;--> statement-breakpoint
ALTER TABLE `board` ADD `filename` text;--> statement-breakpoint
ALTER TABLE `letters` ADD `asset` text;--> statement-breakpoint
ALTER TABLE `letters` ADD `filename` text;