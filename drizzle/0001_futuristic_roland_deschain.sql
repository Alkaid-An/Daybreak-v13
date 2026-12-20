CREATE TABLE `board` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`thread` integer NOT NULL,
	`author` text NOT NULL,
	`title` text NOT NULL,
	`body` text NOT NULL,
	`sent` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `discussion` ON `board` (`thread`,`id`);--> statement-breakpoint
CREATE TABLE `gates` (
	`key` text PRIMARY KEY NOT NULL,
	`since` integer NOT NULL,
	`hits` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `letters` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`pair` text NOT NULL,
	`author` text NOT NULL,
	`body` text NOT NULL,
	`sent` integer NOT NULL,
	`seen` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE INDEX `chat_history` ON `letters` (`pair`,`id`);--> statement-breakpoint
CREATE TABLE `links` (
	`pair` text PRIMARY KEY NOT NULL,
	`sender` text NOT NULL,
	`receiver` text NOT NULL,
	`accepted` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE INDEX `link_to` ON `links` (`receiver`);--> statement-breakpoint
CREATE INDEX `link_from` ON `links` (`sender`);--> statement-breakpoint
CREATE TABLE `officers` (
	`id` text PRIMARY KEY NOT NULL,
	`login` text NOT NULL,
	`name` text NOT NULL,
	`salt` text NOT NULL,
	`verifier` text NOT NULL,
	`access` text NOT NULL,
	`payload` text NOT NULL,
	`rev` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `officers_login_unique` ON `officers` (`login`);--> statement-breakpoint
CREATE TABLE `shifts` (
	`digest` text PRIMARY KEY NOT NULL,
	`officer` text NOT NULL,
	`audience` text NOT NULL,
	`expires` integer NOT NULL
);
