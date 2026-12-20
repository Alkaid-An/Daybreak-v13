CREATE TABLE `tributes` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`author` text NOT NULL,
	`body` text NOT NULL,
	`sent` integer NOT NULL,
	`edited` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE INDEX `tribute_by_author` ON `tributes` (`author`,`id`);