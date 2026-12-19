CREATE TABLE IF NOT EXISTS customer_addresses (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  customer_id BIGINT UNSIGNED NOT NULL,
  address JSON NOT NULL,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  default_owner BIGINT UNSIGNED GENERATED ALWAYS AS (IF(is_default,customer_id,NULL)) STORED UNIQUE,
  INDEX (customer_id,id),
  FOREIGN KEY (customer_id) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS orders (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_number VARCHAR(40) NOT NULL UNIQUE,
  customer_id BIGINT UNSIGNED NOT NULL,
  request_key CHAR(36) NOT NULL,
  request_hash CHAR(64) NOT NULL,
  subtotal DECIMAL(16,2) NOT NULL,
  shipping DECIMAL(16,2) NOT NULL,
  tax DECIMAL(16,2) NOT NULL DEFAULT 0,
  discount DECIMAL(16,2) NOT NULL DEFAULT 0,
  total DECIMAL(16,2) NOT NULL,
  payment_method VARCHAR(32) NOT NULL DEFAULT 'Cash on Delivery',
  payment_status ENUM('Unpaid','Paid','Refunded') NOT NULL DEFAULT 'Unpaid',
  status ENUM('Pending','Confirmed','Processing','Shipped','Delivered','Cancelled') NOT NULL DEFAULT 'Pending',
  is_test BOOLEAN NOT NULL DEFAULT TRUE,
  shipping_address JSON NOT NULL,
  billing_address JSON NOT NULL,
  notes VARCHAR(500) NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE (customer_id,request_key),
  INDEX (customer_id,id),
  INDEX (status,payment_status,id),
  INDEX (created_at),
  FOREIGN KEY (customer_id) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS order_items (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id INT UNSIGNED NOT NULL,
  product_id INT NULL,
  name VARCHAR(255) NOT NULL,
  image VARCHAR(500),
  unit_price DECIMAL(10,2) NOT NULL,
  quantity INT UNSIGNED NOT NULL,
  line_total DECIMAL(16,2) NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id),
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
) ENGINE=InnoDB;
