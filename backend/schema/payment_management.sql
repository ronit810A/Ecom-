CREATE TABLE IF NOT EXISTS payment_refunds (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 payment_id INT UNSIGNED NOT NULL,
 order_id INT UNSIGNED NOT NULL,
 amount DECIMAL(16,2) NOT NULL CHECK(amount > 0),
 reason VARCHAR(255) NOT NULL,
 status ENUM('Succeeded') NOT NULL DEFAULT 'Succeeded',
 admin_id BIGINT UNSIGNED NULL,
 request_key VARCHAR(64) NOT NULL,
 created_at TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP(6),
 completed_at TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP(6),
 UNIQUE KEY refund_request(payment_id,request_key),
 FOREIGN KEY(payment_id) REFERENCES payment_transactions(id),
 FOREIGN KEY(order_id) REFERENCES orders(id),
 FOREIGN KEY(admin_id) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS payment_reviews (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 payment_id INT UNSIGNED NULL,
 order_id INT UNSIGNED NULL,
 event_status VARCHAR(32) NOT NULL,
 reason VARCHAR(100) NOT NULL,
 created_at TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP(6),
 FOREIGN KEY(payment_id) REFERENCES payment_transactions(id),
 FOREIGN KEY(order_id) REFERENCES orders(id)
) ENGINE=InnoDB;

INSERT INTO payment_refunds(payment_id,order_id,amount,reason,request_key,created_at,completed_at)
 SELECT p.id,p.order_id,IF(p.status='Refunded',p.amount,TRUNCATE(p.amount/2,2)),
 'Legacy simulated refund','legacy',p.updated_at,p.updated_at
 FROM payment_transactions p WHERE p.status IN ('Partially Refunded','Refunded')
 AND p.verified_at IS NOT NULL AND NOT EXISTS
 (SELECT 1 FROM payment_refunds f WHERE f.payment_id=p.id);
