const { Router } = require('express');
const pool = require('../config/db');

const router = Router();

router.get('/', async (_req, res, next) => {
  try {
    const [servicePoints] = await pool.query(
      `SELECT service_point_id AS id, service_point_name AS name,
              service_point_type AS type, public_address AS address,
              hotline_number AS hotline, official_url AS officialUrl,
              ST_Longitude(coordinate_point) AS lng, ST_Latitude(coordinate_point) AS lat
       FROM public_service_points WHERE is_active = 1 ORDER BY service_point_name`,
    );
    const [zones] = await pool.query(
      `SELECT cluster_id AS id, cluster_label AS label, hazard_level_status AS riskLevel,
              ST_AsGeoJSON(territorial_polygon, 6) AS geometry
       FROM spatial_cluster_zones ORDER BY cluster_label`,
    );
    return res.json({
      servicePoints,
      zones: zones.map((zone) => ({
        ...zone,
        geometry: typeof zone.geometry === 'string' ? JSON.parse(zone.geometry) : zone.geometry,
      })),
    });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
