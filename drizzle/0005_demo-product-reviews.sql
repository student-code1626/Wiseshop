CREATE TABLE `demo_product_reviews` (
	`id` int unsigned AUTO_INCREMENT NOT NULL,
	`product_id` int unsigned NOT NULL,
	`position` tinyint unsigned NOT NULL,
	`reviewer_name` varchar(100) NOT NULL,
	`rating` tinyint unsigned NOT NULL,
	`body` text NOT NULL,
	CONSTRAINT `demo_product_reviews_id` PRIMARY KEY(`id`),
	CONSTRAINT `demo_product_reviews_position_uq` UNIQUE(`product_id`,`position`),
	CONSTRAINT `demo_product_reviews_rating_range` CHECK(`demo_product_reviews`.`rating` between 1 and 5)
);
--> statement-breakpoint
ALTER TABLE `demo_product_reviews` ADD CONSTRAINT `demo_product_reviews_product_id_products_id_fk` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE cascade ON UPDATE no action;