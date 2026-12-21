ALTER TABLE `payments` ADD `method` enum('bca','bni','bri','local');--> statement-breakpoint
ALTER TABLE `payments` ADD `payment_code` varchar(32);