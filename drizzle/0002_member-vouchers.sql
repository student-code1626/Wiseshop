ALTER TABLE `orders` ADD `shipping_discount` int unsigned DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `orders` ADD `cashback` int unsigned DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `vouchers` ADD `benefit` enum('discount','shipping','cashback') DEFAULT 'discount' NOT NULL;--> statement-breakpoint
ALTER TABLE `vouchers` ADD `member_tier` tinyint unsigned DEFAULT 0 NOT NULL;