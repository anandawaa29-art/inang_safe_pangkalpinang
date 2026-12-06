-- Run once on an existing installation to add public service locations.
-- Confidential emergency_shelters are intentionally not exposed on the public map.
USE inang_safe_pangkalpinang;

CREATE TABLE IF NOT EXISTS public_service_points (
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

ALTER TABLE public_service_points
  MODIFY hotline_number VARCHAR(20) NULL;

-- Public facility locations sourced from OpenStreetMap; public phone numbers were not listed.
-- Confirm details with each facility before relying on them for real-world referrals.
-- DPPPAKB coordinates were supplied by the project owner; the reverse-geocoded address is city-level only.
-- Belitung agency coordinates/address were supplied by the project owner.
-- https://www.openstreetmap.org/node/14075890701
-- https://www.openstreetmap.org/node/8959714547
INSERT INTO public_service_points
  (service_point_name, service_point_type, public_address, hotline_number, official_url, coordinate_point)
SELECT 'Dinas Pemberdayaan Perempuan, Perlindungan Anak, dan Keluarga Berencana (DPPPAKB) Kota Pangkalpinang',
       'DPPPAKB', 'Pangkalpinang, Kepulauan Bangka Belitung 33684',
       NULL, NULL, ST_SRID(POINT(106.117308322315, -2.143320349924224), 4326)
FROM DUAL
WHERE NOT EXISTS (
  SELECT 1 FROM public_service_points
  WHERE service_point_name = 'Dinas Pemberdayaan Perempuan, Perlindungan Anak, dan Keluarga Berencana (DPPPAKB) Kota Pangkalpinang'
    AND public_address = 'Pangkalpinang, Kepulauan Bangka Belitung 33684'
);

INSERT INTO public_service_points
  (service_point_name, service_point_type, public_address, hotline_number, official_url, coordinate_point)
SELECT 'RSUD Depati Hamzah', 'HOSPITAL',
       'Jalan Soekarno - Hatta, Pangkalpinang, Kepulauan Bangka Belitung 33684',
       NULL, NULL, ST_SRID(POINT(106.1257430, -2.1435648), 4326)
FROM DUAL
WHERE NOT EXISTS (
  SELECT 1 FROM public_service_points
  WHERE service_point_name = 'RSUD Depati Hamzah'
    AND public_address = 'Jalan Soekarno - Hatta, Pangkalpinang, Kepulauan Bangka Belitung 33684'
);

INSERT INTO public_service_points
  (service_point_name, service_point_type, public_address, hotline_number, official_url, coordinate_point)
SELECT 'Puskesmas Melintang', 'OTHER',
       'Jalan Gegading, Pangkalpinang, Kepulauan Bangka Belitung 33125',
       NULL, NULL, ST_SRID(POINT(106.1047144, -2.1365838), 4326)
FROM DUAL
WHERE NOT EXISTS (
  SELECT 1 FROM public_service_points
  WHERE service_point_name = 'Puskesmas Melintang'
    AND public_address = 'Jalan Gegading, Pangkalpinang, Kepulauan Bangka Belitung 33125'
);

INSERT INTO public_service_points
  (service_point_name, service_point_type, public_address, hotline_number, official_url, coordinate_point)
SELECT 'Puskesmas Taman Sari', 'OTHER',
       'Jalan Ahmad Yani, Pangkalpinang, Kepulauan Bangka Belitung 33125',
       NULL, NULL, ST_SRID(POINT(106.1093617, -2.1217654), 4326)
FROM DUAL
WHERE NOT EXISTS (
  SELECT 1 FROM public_service_points
  WHERE service_point_name = 'Puskesmas Taman Sari'
    AND public_address = 'Jalan Ahmad Yani, Pangkalpinang, Kepulauan Bangka Belitung 33125'
);

INSERT INTO public_service_points
  (service_point_name, service_point_type, public_address, hotline_number, official_url, coordinate_point)
SELECT 'Dinas Sosial, Pemberdayaan Perempuan dan Perlindungan Anak Kabupaten Belitung',
       'DPPPAKB',
       'Jl. A. Yani, Lesung Batang, Kec. Tj. Pandan, Kabupaten Belitung, Kepulauan Bangka Belitung 33411',
       NULL, NULL, ST_SRID(POINT(107.65707005189438, -2.726363692711302), 4326)
FROM DUAL
WHERE NOT EXISTS (
  SELECT 1 FROM public_service_points
  WHERE service_point_name = 'Dinas Sosial, Pemberdayaan Perempuan dan Perlindungan Anak Kabupaten Belitung'
);

INSERT INTO public_service_points
  (service_point_name, service_point_type, public_address, hotline_number, official_url, coordinate_point)
SELECT 'Polres Belitung sektor Tanjung Pandan', 'POLICE',
       'Jalan Endek, Tanjung Pandan, Belitung, Kepulauan Bangka Belitung 33412',
       NULL, NULL, ST_SRID(POINT(107.6309321, -2.7434985), 4326)
FROM DUAL
WHERE NOT EXISTS (
  SELECT 1 FROM public_service_points
  WHERE service_point_name = 'Polres Belitung sektor Tanjung Pandan'
);

INSERT INTO public_service_points
  (service_point_name, service_point_type, public_address, hotline_number, official_url, coordinate_point)
SELECT 'Puskesmas Tanjung Pandan', 'HOSPITAL',
       'Jalan Kamboja, Tanjung Pandan, Belitung, Kepulauan Bangka Belitung 33411',
       NULL, NULL, ST_SRID(POINT(107.6388303, -2.7390674), 4326)
FROM DUAL
WHERE NOT EXISTS (
  SELECT 1 FROM public_service_points
  WHERE service_point_name = 'Puskesmas Tanjung Pandan'
);
