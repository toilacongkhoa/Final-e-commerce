-- CreateTable
CREATE TABLE `agg_daily_sales` (
    `date` DATE NOT NULL,
    `category_id` INTEGER NOT NULL,
    `utm_source` VARCHAR(191) NOT NULL,
    `skin_type` VARCHAR(16) NOT NULL,
    `order_count` INTEGER NOT NULL,
    `revenue` BIGINT NOT NULL,
    `cost` BIGINT NOT NULL,
    `units_sold` INTEGER NOT NULL,

    PRIMARY KEY (`date`, `category_id`, `utm_source`, `skin_type`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `agg_sales_by_skin_concern` (
    `date` DATE NOT NULL,
    `category_id` INTEGER NOT NULL,
    `utm_source` VARCHAR(191) NOT NULL,
    `skin_type` VARCHAR(16) NOT NULL,
    `concern` VARCHAR(64) NOT NULL,
    `product_id` INTEGER NOT NULL,
    `revenue` BIGINT NOT NULL,
    `units_sold` INTEGER NOT NULL,

    PRIMARY KEY (`date`, `category_id`, `utm_source`, `skin_type`, `concern`, `product_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `agg_funnel_daily` (
    `date` DATE NOT NULL,
    `category_id` INTEGER NOT NULL,
    `utm_source` VARCHAR(191) NOT NULL,
    `skin_type` VARCHAR(16) NOT NULL,
    `took_quiz` BOOLEAN NOT NULL,
    `page_views` INTEGER NOT NULL,
    `product_views` INTEGER NOT NULL,
    `quiz_starts` INTEGER NOT NULL,
    `quiz_completions` INTEGER NOT NULL,
    `add_to_carts` INTEGER NOT NULL,
    `checkouts` INTEGER NOT NULL,
    `purchases` INTEGER NOT NULL,

    PRIMARY KEY (`date`, `category_id`, `utm_source`, `skin_type`, `took_quiz`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `agg_kol_performance` (
    `date` DATE NOT NULL,
    `category_id` INTEGER NOT NULL,
    `utm_source` VARCHAR(191) NOT NULL,
    `skin_type` VARCHAR(16) NOT NULL,
    `kol_id` INTEGER NOT NULL,
    `order_count` INTEGER NOT NULL,
    `revenue` BIGINT NOT NULL,
    `cost` BIGINT NOT NULL,
    `commission` BIGINT NOT NULL,

    INDEX `agg_kol_performance_kol_id_date_idx`(`kol_id`, `date`),
    PRIMARY KEY (`date`, `category_id`, `utm_source`, `skin_type`, `kol_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `agg_customer_orders` (
    `date` DATE NOT NULL,
    `category_id` INTEGER NOT NULL,
    `utm_source` VARCHAR(191) NOT NULL,
    `skin_type` VARCHAR(16) NOT NULL,
    `user_id` INTEGER NOT NULL,
    `first_order_date` DATE NOT NULL,
    `order_count` INTEGER NOT NULL,
    `revenue` BIGINT NOT NULL,

    INDEX `agg_customer_orders_user_id_date_idx`(`user_id`, `date`),
    INDEX `agg_customer_orders_first_order_date_date_idx`(`first_order_date`, `date`),
    PRIMARY KEY (`date`, `category_id`, `utm_source`, `skin_type`, `user_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `agg_security_daily` (
    `date` DATE NOT NULL,
    `hour` TINYINT UNSIGNED NOT NULL,
    `login_attempts` INTEGER NOT NULL,
    `failed_logins` INTEGER NOT NULL,
    `payment_attempts` INTEGER NOT NULL,
    `failed_payments` INTEGER NOT NULL,
    `invalid_signatures` INTEGER NOT NULL,
    `order_count` INTEGER NOT NULL,
    `cancelled_orders` INTEGER NOT NULL,
    `voucher_attempts` INTEGER NOT NULL,
    `failed_vouchers` INTEGER NOT NULL,

    PRIMARY KEY (`date`, `hour`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
