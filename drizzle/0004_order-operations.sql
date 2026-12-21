CREATE TABLE `order_returns` (
	`order_id` int unsigned NOT NULL,
	`reason` text NOT NULL,
	`evidence` mediumtext,
	`status` enum('requested','approved','rejected','refunded') NOT NULL DEFAULT 'requested',
	`seller_note` text,
	`admin_note` text,
	`refund_started_at` datetime(3),
	`refund_reference` varchar(120),
	`refunded_at` datetime(3),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `order_returns_order_id` PRIMARY KEY(`order_id`),
	CONSTRAINT `order_returns_refund_reference_uq` UNIQUE(`refund_reference`)
);
--> statement-breakpoint
CREATE TABLE `seller_payouts` (
	`id` int unsigned AUTO_INCREMENT NOT NULL,
	`store_id` int unsigned NOT NULL,
	`amount` int unsigned NOT NULL,
	`status` enum('requested','processing','paid','rejected') NOT NULL DEFAULT 'requested',
	`bank` varchar(80) NOT NULL,
	`account_number` varchar(32) NOT NULL,
	`account_holder` varchar(120) NOT NULL,
	`transfer_reference` varchar(120),
	`note` varchar(500),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `seller_payouts_id` PRIMARY KEY(`id`),
	CONSTRAINT `seller_payouts_transfer_uq` UNIQUE(`transfer_reference`),
	CONSTRAINT `seller_payouts_amount_positive` CHECK(`seller_payouts`.`amount` > 0)
);
--> statement-breakpoint
ALTER TABLE `ai_conversations` ADD `deleted_at` datetime(3);--> statement-breakpoint
ALTER TABLE `orders` ADD `checkout_request_id` varchar(36);--> statement-breakpoint
ALTER TABLE `payments` ADD `environment` enum('sandbox','production','demo') DEFAULT 'sandbox' NOT NULL;--> statement-breakpoint
UPDATE `payments` SET `environment` = 'demo' WHERE `reference` LIKE 'demo-%';--> statement-breakpoint
UPDATE `orders` AS o
JOIN `payments` AS p ON p.id = o.payment_id
SET o.checkout_request_id = SUBSTRING(p.reference, IF(p.environment = 'demo', 6, 1), 36)
WHERE p.reference REGEXP '^(demo-)?[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}-[0-9]+$'
  AND CAST(SUBSTRING_INDEX(p.reference, '-', -1) AS BINARY) = CAST(CAST(o.store_id AS CHAR) AS BINARY);--> statement-breakpoint
ALTER TABLE `shipments` ADD `tracking_checked_at` datetime(3);--> statement-breakpoint
ALTER TABLE `shipments` ADD `courier_history` json;--> statement-breakpoint
ALTER TABLE `orders` ADD CONSTRAINT `orders_checkout_store_uq` UNIQUE(`user_id`,`checkout_request_id`,`store_id`);--> statement-breakpoint
ALTER TABLE `order_returns` ADD CONSTRAINT `order_returns_order_id_orders_id_fk` FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `seller_payouts` ADD CONSTRAINT `seller_payouts_store_id_stores_id_fk` FOREIGN KEY (`store_id`) REFERENCES `stores`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `order_returns_status_idx` ON `order_returns` (`status`);--> statement-breakpoint
CREATE INDEX `seller_payouts_store_status_idx` ON `seller_payouts` (`store_id`,`status`);
