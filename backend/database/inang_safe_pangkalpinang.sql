CREATE DATABASE IF NOT EXISTS inang_safe_pangkalpinang
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;
USE inang_safe_pangkalpinang;

CREATE TABLE sys_credential (
  credential_id INT NOT NULL AUTO_INCREMENT,
  login_username VARCHAR(50) NOT NULL,
  hashed_secret_key VARCHAR(255) NOT NULL,
  user_level_type ENUM('CITIZEN', 'VICTIM_ADVOCATE', 'RESCUE_OFFICER', 'ADMIN_UPTD_PPA')
    NOT NULL DEFAULT 'CITIZEN',
  account_status ENUM('ACTIVE', 'SUSPENDED', 'PENDING_VERIFICATION')
    NOT NULL DEFAULT 'ACTIVE',
  full_name VARCHAR(100) NOT NULL,
  phone_number VARCHAR(20) NULL,
  age_years TINYINT UNSIGNED NULL,
  profile_photo_data MEDIUMTEXT NULL,
  registered_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (credential_id),
  UNIQUE KEY uq_credential_username (login_username),
  UNIQUE KEY uq_credential_phone (phone_number),
  CONSTRAINT chk_credential_age CHECK (age_years IS NULL OR age_years BETWEEN 1 AND 120)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE spatial_cluster_zones (
  cluster_id INT NOT NULL AUTO_INCREMENT,
  cluster_label VARCHAR(100) NOT NULL,
  hazard_level_status ENUM('LOW_RISK', 'MEDIUM_RISK', 'HIGH_ALERT_HOTSPOT')
    NOT NULL DEFAULT 'LOW_RISK',
  territorial_polygon POLYGON NOT NULL SRID 4326,
  last_modified_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (cluster_id),
  SPATIAL INDEX idx_territorial_polygon (territorial_polygon)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE emergency_shelters (
  ref_shelter_id INT NOT NULL AUTO_INCREMENT,
  cluster_id INT NULL,
  shelter_title VARCHAR(120) NOT NULL,
  max_occupancy_limit INT NOT NULL DEFAULT 10,
  current_occupancy INT NOT NULL DEFAULT 0,
  coordinate_point POINT NOT NULL SRID 4326,
  hotline_number VARCHAR(20) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (ref_shelter_id),
  KEY idx_shelter_cluster (cluster_id),
  SPATIAL INDEX idx_shelter_coordinate (coordinate_point),
  CONSTRAINT fk_shelter_cluster
    FOREIGN KEY (cluster_id) REFERENCES spatial_cluster_zones (cluster_id) ON DELETE SET NULL,
  CONSTRAINT chk_shelter_occupancy
    CHECK (current_occupancy >= 0 AND current_occupancy <= max_occupancy_limit)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE public_service_points (
  service_point_id INT NOT NULL AUTO_INCREMENT,
  service_point_name VARCHAR(120) NOT NULL,
  service_point_type ENUM('DPPPAKB', 'UPTD_PPA', 'POLICE', 'HOSPITAL', 'OTHER') NOT NULL,
  public_address VARCHAR(255) NOT NULL,
  hotline_number VARCHAR(20) NULL,
  official_url VARCHAR(500) NULL,
  coordinate_point POINT NOT NULL SRID 4326,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (service_point_id),
  SPATIAL INDEX idx_public_service_point_coordinate (coordinate_point)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Public facility locations sourced from OpenStreetMap; public phone numbers were not listed.
-- Confirm details with each facility before relying on them for real-world referrals.
-- DPPPAKB coordinates below were supplied by the project owner; the reverse-geocoded address is city-level only.
-- https://www.openstreetmap.org/way/130359217
-- https://www.openstreetmap.org/way/625476934
-- https://www.openstreetmap.org/node/14097941615
-- Belitung agency coordinates/address were supplied by the project owner.
-- https://www.openstreetmap.org/node/14075890701
-- https://www.openstreetmap.org/node/8959714547
INSERT INTO public_service_points
  (service_point_name, service_point_type, public_address, hotline_number, official_url, coordinate_point)
VALUES
  ('Dinas Pemberdayaan Perempuan, Perlindungan Anak, dan Keluarga Berencana (DPPPAKB) Kota Pangkalpinang', 'DPPPAKB', 'Pangkalpinang, Kepulauan Bangka Belitung 33684', NULL, NULL, ST_SRID(POINT(106.117308322315, -2.143320349924224), 4326)),
  ('RSUD Depati Hamzah', 'HOSPITAL', 'Jalan Soekarno - Hatta, Pangkalpinang, Kepulauan Bangka Belitung 33684', NULL, NULL, ST_SRID(POINT(106.1257430, -2.1435648), 4326)),
  ('Puskesmas Melintang', 'OTHER', 'Jalan Gegading, Pangkalpinang, Kepulauan Bangka Belitung 33125', NULL, NULL, ST_SRID(POINT(106.1047144, -2.1365838), 4326)),
  ('Puskesmas Taman Sari', 'OTHER', 'Jalan Ahmad Yani, Pangkalpinang, Kepulauan Bangka Belitung 33125', NULL, NULL, ST_SRID(POINT(106.1093617, -2.1217654), 4326)),
  ('Dinas Sosial, Pemberdayaan Perempuan dan Perlindungan Anak Kabupaten Belitung', 'DPPPAKB', 'Jl. A. Yani, Lesung Batang, Kec. Tj. Pandan, Kabupaten Belitung, Kepulauan Bangka Belitung 33411', NULL, NULL, ST_SRID(POINT(107.65707005189438, -2.726363692711302), 4326)),
  ('Polres Belitung sektor Tanjung Pandan', 'POLICE', 'Jalan Endek, Tanjung Pandan, Belitung, Kepulauan Bangka Belitung 33412', NULL, NULL, ST_SRID(POINT(107.6309321, -2.7434985), 4326)),
  ('Puskesmas Tanjung Pandan', 'HOSPITAL', 'Jalan Kamboja, Tanjung Pandan, Belitung, Kepulauan Bangka Belitung 33411', NULL, NULL, ST_SRID(POINT(107.6388303, -2.7390674), 4326));

CREATE TABLE incident_logs (
  log_id INT NOT NULL AUTO_INCREMENT,
  reporter_credential_id INT NULL,
  anonymous_access_code_hash CHAR(64) NULL,
  category_type ENUM(
    'DOMESTIC_VIOLENCE',
    'CHILD_ABUSE',
    'SEXUAL_HARASSMENT',
    'PHYSICAL_ASSAULT',
    'EMERGENCY_PANIC_BUTTON'
  ) NOT NULL,
  urgency_level ENUM('NORMAL', 'URGENT') NOT NULL DEFAULT 'NORMAL',
  precise_location_point POINT NOT NULL SRID 4326,
  chronological_notes TEXT NOT NULL,
  location_description VARCHAR(500) NULL,
  process_status ENUM(
    'REPORTED',
    'VERIFIED_URGENT',
    'TEAM_DISPATCHED',
    'RESCUED_SAFE',
    'CLOSED_RESOLVED'
  ) NOT NULL DEFAULT 'REPORTED',
  timestamp_recorded TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (log_id),
  UNIQUE KEY uq_incident_anonymous_code (anonymous_access_code_hash),
  KEY idx_incident_reporter (reporter_credential_id),
  SPATIAL INDEX idx_incident_location (precise_location_point),
  CONSTRAINT fk_incident_reporter
    FOREIGN KEY (reporter_credential_id) REFERENCES sys_credential (credential_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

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

CREATE TABLE rescue_operations (
  operation_id INT NOT NULL AUTO_INCREMENT,
  log_id INT NOT NULL,
  assigned_shelter_id INT NULL,
  rescue_team_name VARCHAR(100) NOT NULL,
  dispatched_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  resolved_at TIMESTAMP NULL DEFAULT NULL,
  field_report_summary TEXT NULL,
  PRIMARY KEY (operation_id),
  KEY idx_operation_log (log_id),
  KEY idx_operation_shelter (assigned_shelter_id),
  CONSTRAINT fk_operation_log
    FOREIGN KEY (log_id) REFERENCES incident_logs (log_id) ON DELETE CASCADE,
  CONSTRAINT fk_operation_shelter
    FOREIGN KEY (assigned_shelter_id) REFERENCES emergency_shelters (ref_shelter_id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE donation_transactions (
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
