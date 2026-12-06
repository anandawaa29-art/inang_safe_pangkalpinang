-- Run once on an existing database after upgrade_existing_database.sql.
-- New installations already include these fields in inang_safe_pangkalpinang.sql.
USE inang_safe_pangkalpinang;

ALTER TABLE sys_credential
  ADD age_years TINYINT UNSIGNED NULL,
  ADD profile_photo_data MEDIUMTEXT NULL,
  ADD CONSTRAINT chk_credential_age
    CHECK (age_years IS NULL OR age_years BETWEEN 1 AND 120);
