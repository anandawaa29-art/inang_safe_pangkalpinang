-- Add donation requests to a new database or upgrade the previous
-- simulation-only donation table without treating old test rows as paid.
USE inang_safe_pangkalpinang;

CREATE TABLE IF NOT EXISTS donation_transactions (
  donation_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  transaction_code VARCHAR(32) NOT NULL,
  amount BIGINT UNSIGNED NOT NULL,
  payment_method ENUM('BNI', 'BRI', 'BCA', 'MANDIRI', 'QRIS') NOT NULL,
  transaction_status ENUM('WAITING_PAYMENT', 'PAID', 'CANCELLED') NOT NULL DEFAULT 'WAITING_PAYMENT',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  confirmed_at TIMESTAMP NULL DEFAULT NULL,
  processed_by_credential_id INT NULL,
  PRIMARY KEY (donation_id),
  UNIQUE KEY uq_donation_transaction_code (transaction_code),
  KEY idx_donation_created_at (created_at),
  KEY idx_donation_status_created (transaction_status, created_at),
  CONSTRAINT chk_donation_minimum CHECK (amount >= 1000),
  CONSTRAINT fk_donation_processed_by
    FOREIGN KEY (processed_by_credential_id) REFERENCES sys_credential (credential_id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

SET @has_simulation_column = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'donation_transactions'
    AND COLUMN_NAME = 'is_simulation'
);

SET @alter_status_sql = IF(
  @has_simulation_column > 0,
  "ALTER TABLE donation_transactions MODIFY transaction_status ENUM('SIMULATION_SUCCEEDED', 'WAITING_PAYMENT', 'PAID', 'CANCELLED') NOT NULL DEFAULT 'WAITING_PAYMENT'",
  "SELECT 1"
);
PREPARE alter_status_stmt FROM @alter_status_sql;
EXECUTE alter_status_stmt;
DEALLOCATE PREPARE alter_status_stmt;

SET @cancel_old_simulations_sql = IF(
  @has_simulation_column > 0,
  "UPDATE donation_transactions SET transaction_status = 'CANCELLED' WHERE transaction_status = 'SIMULATION_SUCCEEDED'",
  'SELECT 1'
);
PREPARE cancel_old_simulations_stmt FROM @cancel_old_simulations_sql;
EXECUTE cancel_old_simulations_stmt;
DEALLOCATE PREPARE cancel_old_simulations_stmt;

SET @has_simulation_constraint = (
  SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS
  WHERE CONSTRAINT_SCHEMA = DATABASE()
    AND TABLE_NAME = 'donation_transactions'
    AND CONSTRAINT_NAME = 'chk_donation_simulation'
);
SET @drop_simulation_constraint_sql = IF(
  @has_simulation_constraint > 0,
  'ALTER TABLE donation_transactions DROP CHECK chk_donation_simulation',
  'SELECT 1'
);
PREPARE drop_simulation_constraint_stmt FROM @drop_simulation_constraint_sql;
EXECUTE drop_simulation_constraint_stmt;
DEALLOCATE PREPARE drop_simulation_constraint_stmt;

SET @has_simulation_column = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'donation_transactions'
    AND COLUMN_NAME = 'is_simulation'
);
SET @drop_simulation_column_sql = IF(
  @has_simulation_column > 0,
  'ALTER TABLE donation_transactions DROP COLUMN is_simulation',
  'SELECT 1'
);
PREPARE drop_simulation_column_stmt FROM @drop_simulation_column_sql;
EXECUTE drop_simulation_column_stmt;
DEALLOCATE PREPARE drop_simulation_column_stmt;

SET @has_confirmed_at = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'donation_transactions'
    AND COLUMN_NAME = 'confirmed_at'
);
SET @add_confirmed_at_sql = IF(
  @has_confirmed_at = 0,
  'ALTER TABLE donation_transactions ADD COLUMN confirmed_at TIMESTAMP NULL DEFAULT NULL',
  'SELECT 1'
);
PREPARE add_confirmed_at_stmt FROM @add_confirmed_at_sql;
EXECUTE add_confirmed_at_stmt;
DEALLOCATE PREPARE add_confirmed_at_stmt;

SET @has_processed_by = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'donation_transactions'
    AND COLUMN_NAME = 'processed_by_credential_id'
);
SET @add_processed_by_sql = IF(
  @has_processed_by = 0,
  'ALTER TABLE donation_transactions ADD COLUMN processed_by_credential_id INT NULL',
  'SELECT 1'
);
PREPARE add_processed_by_stmt FROM @add_processed_by_sql;
EXECUTE add_processed_by_stmt;
DEALLOCATE PREPARE add_processed_by_stmt;

SET @has_donation_status_index = (
  SELECT COUNT(*) FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'donation_transactions'
    AND INDEX_NAME = 'idx_donation_status_created'
);
SET @add_donation_status_index_sql = IF(
  @has_donation_status_index = 0,
  'ALTER TABLE donation_transactions ADD INDEX idx_donation_status_created (transaction_status, created_at)',
  'SELECT 1'
);
PREPARE add_donation_status_index_stmt FROM @add_donation_status_index_sql;
EXECUTE add_donation_status_index_stmt;
DEALLOCATE PREPARE add_donation_status_index_stmt;

SET @has_donation_processor_fk = (
  SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS
  WHERE CONSTRAINT_SCHEMA = DATABASE()
    AND TABLE_NAME = 'donation_transactions'
    AND CONSTRAINT_NAME = 'fk_donation_processed_by'
);
SET @add_donation_processor_fk_sql = IF(
  @has_donation_processor_fk = 0,
  'ALTER TABLE donation_transactions ADD CONSTRAINT fk_donation_processed_by FOREIGN KEY (processed_by_credential_id) REFERENCES sys_credential (credential_id) ON DELETE SET NULL',
  'SELECT 1'
);
PREPARE add_donation_processor_fk_stmt FROM @add_donation_processor_fk_sql;
EXECUTE add_donation_processor_fk_stmt;
DEALLOCATE PREPARE add_donation_processor_fk_stmt;

ALTER TABLE donation_transactions
  MODIFY transaction_status ENUM('WAITING_PAYMENT', 'PAID', 'CANCELLED') NOT NULL DEFAULT 'WAITING_PAYMENT';
