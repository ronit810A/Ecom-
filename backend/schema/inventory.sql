-- Apply after orders.sql. No backfill: earlier orders never consumed inventory.
CREATE TABLE IF NOT EXISTS inventory_movements (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id INT UNSIGNED NULL,
  product_id INT NOT NULL,
  pending_product_id INT NULL,
  actor_id BIGINT UNSIGNED NOT NULL,
  kind ENUM('deduct','restore','manual') NOT NULL,
  stock_before INT NULL,
  stock_after INT UNSIGNED NOT NULL,
  created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  UNIQUE KEY once_per_order (order_id,product_id,kind),
  INDEX (product_id,id),
  FOREIGN KEY (order_id) REFERENCES orders(id),
  -- Keep product_id as history. Only a restorable deduction pins the live row.
  FOREIGN KEY (pending_product_id) REFERENCES products(id) ON DELETE RESTRICT
) ENGINE=InnoDB;
