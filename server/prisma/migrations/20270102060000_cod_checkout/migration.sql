ALTER TABLE `carts`
  ADD COLUMN `revision` VARCHAR(191) NULL,
  ADD COLUMN `gift_bag` JSON NULL,
  ADD UNIQUE INDEX `carts_revision_key` (`revision`),
  ADD INDEX `carts_user_id_status_idx` (`user_id`, `status`);

ALTER TABLE `orders`
  ADD COLUMN `checkout_key` VARCHAR(191) NULL,
  ADD COLUMN `session_id` VARCHAR(191) NULL,
  ADD COLUMN `contact_email` VARCHAR(191) NULL,
  ADD COLUMN `gift_bag` JSON NULL,
  ADD UNIQUE INDEX `orders_checkout_key_key` (`checkout_key`);

ALTER TABLE `order_items` ADD COLUMN `product_name` VARCHAR(191) NULL;
