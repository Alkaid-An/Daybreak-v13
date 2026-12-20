ALTER TABLE `links` ADD `outgoing` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `links` ADD `incoming` integer DEFAULT 0 NOT NULL;