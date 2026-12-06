-- Add optional location directions to an existing report schema.
USE inang_safe_pangkalpinang;

SET @has_location_description = (
  SELECT COUNT(*)
  FROM information_schema.columns
  WHERE table_schema = DATABASE()
    AND table_name = 'incident_logs'
    AND column_name = 'location_description'
);

SET @location_description_sql = IF(
  @has_location_description = 0,
  'ALTER TABLE incident_logs ADD COLUMN location_description VARCHAR(500) NULL AFTER chronological_notes',
  'SELECT 1'
);

PREPARE location_description_stmt FROM @location_description_sql;
EXECUTE location_description_stmt;
DEALLOCATE PREPARE location_description_stmt;
