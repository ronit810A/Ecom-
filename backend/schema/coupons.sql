-- Apply after orders.sql. Schedule fields are UTC.
CREATE TABLE IF NOT EXISTS coupons (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(40) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  description VARCHAR(500) NOT NULL DEFAULT '',
  discount_type ENUM('percentage','fixed') NOT NULL,
  discount_value DECIMAL(16,2) NOT NULL,
  minimum DECIMAL(16,2) NOT NULL DEFAULT 0,
  maximum DECIMAL(16,2) NULL,
  total_limit INT UNSIGNED NULL,
  customer_limit INT UNSIGNED NULL,
  starts_at DATETIME NOT NULL,
  expires_at DATETIME NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  revision INT UNSIGNED NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX (active,starts_at,expires_at),
  CHECK (discount_value > 0 AND (discount_type <> 'percentage' OR discount_value <= 100)),
  CHECK (minimum >= 0 AND maximum > 0),
  CHECK (total_limit > 0 AND customer_limit > 0),
  CHECK (expires_at > starts_at)
) ENGINE=InnoDB;

-- One immutable coupon snapshot per order. Retain restored rows for history.
CREATE TABLE IF NOT EXISTS coupon_redemptions (
  order_id INT UNSIGNED PRIMARY KEY,
  coupon_id INT UNSIGNED NOT NULL,
  customer_id BIGINT UNSIGNED NOT NULL,
  code VARCHAR(40) NOT NULL,
  discount_type ENUM('percentage','fixed') NOT NULL,
  discount_value DECIMAL(16,2) NOT NULL,
  amount DECIMAL(16,2) NOT NULL,
  redeemed_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  restored_at TIMESTAMP(6) NULL,
  INDEX (coupon_id,restored_at,customer_id),
  FOREIGN KEY (order_id) REFERENCES orders(id),
  FOREIGN KEY (customer_id) REFERENCES users(id),
  FOREIGN KEY (coupon_id) REFERENCES coupons(id) ON DELETE RESTRICT
) ENGINE=InnoDB;
