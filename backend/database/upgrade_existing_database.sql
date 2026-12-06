-- One-time, additive upgrade for databases created from the original attached SQL dump.
-- New installations should use inang_safe_pangkalpinang.sql instead.

ALTER TABLE sys_credential
  MODIFY phone_number VARCHAR(20) NULL;

ALTER TABLE emergency_shelters
  ADD current_occupancy INT NOT NULL DEFAULT 0,
  ADD CONSTRAINT chk_shelter_occupancy
    CHECK (current_occupancy >= 0 AND current_occupancy <= max_occupancy_limit);

ALTER TABLE incident_logs
  MODIFY reporter_credential_id INT NULL,
  ADD anonymous_access_code_hash CHAR(64) NULL,
  ADD urgency_level ENUM('NORMAL', 'URGENT') NOT NULL DEFAULT 'NORMAL',
  ADD updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  ADD UNIQUE KEY uq_incident_anonymous_code (anonymous_access_code_hash);

CREATE TABLE incident_status_history (
  history_id INT NOT NULL AUTO_INCREMENT,
  log_id INT NOT NULL,
  changed_by_credential_id INT NULL,
  previous_status ENUM(
    'REPORTED',
    'VERIFIED_URGENT',
    'TEAM_DISPATCHED',
    'RESCUED_SAFE',
    'CLOSED_RESOLVED'
  ) NULL,
  new_status ENUM(
    'REPORTED',
    'VERIFIED_URGENT',
    'TEAM_DISPATCHED',
    'RESCUED_SAFE',
    'CLOSED_RESOLVED'
  ) NOT NULL,
  staff_note VARCHAR(1000) NULL,
  changed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (history_id),
  KEY idx_status_history_log (log_id, changed_at),
  CONSTRAINT fk_status_history_log
    FOREIGN KEY (log_id) REFERENCES incident_logs (log_id) ON DELETE CASCADE,
  CONSTRAINT fk_status_history_credential
    FOREIGN KEY (changed_by_credential_id) REFERENCES sys_credential (credential_id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT INTO incident_status_history (log_id, previous_status, new_status, changed_at)
SELECT log_id, NULL, process_status, COALESCE(timestamp_recorded, CURRENT_TIMESTAMP)
FROM incident_logs;
