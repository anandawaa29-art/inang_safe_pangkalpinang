const { Router } = require('express');
const pool = require('../config/db');
const { requireAuth, requireRole } = require('../middlewares/auth');
const { statuses } = require('./reports');

const router = Router();
router.use(requireAuth, requireRole('ADMIN_UPTD_PPA'));

const nextStatuses = {
  REPORTED: ['VERIFIED_URGENT', 'TEAM_DISPATCHED', 'CLOSED_RESOLVED'],
  VERIFIED_URGENT: ['TEAM_DISPATCHED', 'RESCUED_SAFE', 'CLOSED_RESOLVED'],
  TEAM_DISPATCHED: ['RESCUED_SAFE', 'CLOSED_RESOLVED'],
  RESCUED_SAFE: ['CLOSED_RESOLVED'],
  CLOSED_RESOLVED: [],
};

router.get('/overview', async (_req, res, next) => {
  try {
    const [statusCounts] = await pool.query(
      `SELECT process_status AS status, COUNT(*) AS total
       FROM incident_logs GROUP BY process_status`,
    );
    const [shelterCounts] = await pool.query(
      `SELECT COUNT(*) AS total,
              COALESCE(SUM(is_active = 1), 0) AS active,
              COALESCE(SUM(max_occupancy_limit - current_occupancy), 0) AS availableBeds
       FROM emergency_shelters`,
    );
    return res.json({ statusCounts, shelters: shelterCounts[0] });
  } catch (error) {
    return next(error);
  }
});

router.get('/donations', async (_req, res, next) => {
  try {
    const [donations] = await pool.query(
      `SELECT donation_id AS id, transaction_code AS donationCode, amount,
              payment_method AS paymentMethod, transaction_status AS status,
              created_at AS createdAt, confirmed_at AS confirmedAt
       FROM donation_transactions
       ORDER BY FIELD(transaction_status, 'WAITING_PAYMENT', 'PAID', 'CANCELLED'),
                created_at DESC
       LIMIT 200`,
    );
    return res.json({ donations });
  } catch (error) {
    return next(error);
  }
});

router.patch('/donations/:id/status', async (req, res, next) => {
  const id = Number(req.params.id);
  const { status } = req.body || {};
  if (!Number.isSafeInteger(id) || id < 1 || !['PAID', 'CANCELLED'].includes(status)) {
    return res.status(400).json({ error: 'Perubahan status donasi tidak valid.' });
  }

  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();
    const [donations] = await connection.execute(
      'SELECT transaction_status FROM donation_transactions WHERE donation_id = ? FOR UPDATE',
      [id],
    );
    if (!donations.length) {
      await connection.rollback();
      return res.status(404).json({ error: 'Data donasi tidak ditemukan.' });
    }
    if (donations[0].transaction_status !== 'WAITING_PAYMENT') {
      await connection.rollback();
      return res.status(409).json({ error: 'Donasi ini sudah diproses dan tidak dapat diubah lagi.' });
    }

    await connection.execute(
      `UPDATE donation_transactions
       SET transaction_status = ?,
           confirmed_at = IF(? = 'PAID', CURRENT_TIMESTAMP, NULL),
           processed_by_credential_id = ?
       WHERE donation_id = ?`,
      [status, status, req.user.id, id],
    );
    await connection.commit();
    return res.json({ donationId: id, status });
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error('Failed to roll back donation status update:', rollbackError);
      }
    }
    return next(error);
  } finally {
    if (connection) connection.release();
  }
});

router.get('/shelters', async (_req, res, next) => {
  try {
    const [shelters] = await pool.query(
      `SELECT ref_shelter_id AS id, shelter_title AS title, hotline_number AS hotline,
              max_occupancy_limit AS capacity, current_occupancy AS occupied,
              is_active AS isActive,
              ST_Longitude(coordinate_point) AS lng, ST_Latitude(coordinate_point) AS lat
       FROM emergency_shelters ORDER BY shelter_title`,
    );
    return res.json({ shelters });
  } catch (error) {
    return next(error);
  }
});

router.get('/service-points', async (_req, res, next) => {
  try {
    const [servicePoints] = await pool.query(
      `SELECT service_point_id AS id, service_point_name AS name,
              service_point_type AS type, public_address AS address,
              hotline_number AS hotline, official_url AS officialUrl,
              is_active AS isActive,
              ST_Longitude(coordinate_point) AS lng, ST_Latitude(coordinate_point) AS lat
       FROM public_service_points ORDER BY service_point_name`,
    );
    return res.json({ servicePoints });
  } catch (error) {
    return next(error);
  }
});

router.get('/reports', async (req, res, next) => {
  const { status } = req.query;
  if (status && !statuses.has(status)) return res.status(400).json({ error: 'Filter status tidak valid.' });
  try {
    const [rows] = await pool.execute(
      `SELECT i.log_id AS id, i.category_type AS category, i.urgency_level AS urgency,
              i.process_status AS status, i.chronological_notes AS notes,
              i.location_description AS locationDescription,
              i.timestamp_recorded AS reportedAt, i.updated_at AS updatedAt,
              ST_Longitude(i.precise_location_point) AS lng,
              ST_Latitude(i.precise_location_point) AS lat,
              c.full_name AS reporterName, c.login_username AS reporterUsername
       FROM incident_logs i
       LEFT JOIN sys_credential c ON c.credential_id = i.reporter_credential_id
       WHERE (? IS NULL OR i.process_status = ?)
       ORDER BY FIELD(i.urgency_level, 'URGENT', 'NORMAL'), i.timestamp_recorded DESC
       LIMIT 200`,
      [status || null, status || null],
    );
    return res.json({ reports: rows });
  } catch (error) {
    return next(error);
  }
});

router.get('/reports/:id', async (req, res, next) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ error: 'Nomor laporan tidak valid.' });
  try {
    const [reports] = await pool.execute(
      `SELECT i.log_id AS id, i.category_type AS category, i.urgency_level AS urgency,
              i.process_status AS status, i.chronological_notes AS notes,
              i.location_description AS locationDescription,
              i.timestamp_recorded AS reportedAt, i.updated_at AS updatedAt,
              ST_Longitude(i.precise_location_point) AS lng,
              ST_Latitude(i.precise_location_point) AS lat,
              c.full_name AS reporterName, c.login_username AS reporterUsername
       FROM incident_logs i
       LEFT JOIN sys_credential c ON c.credential_id = i.reporter_credential_id
       WHERE i.log_id = ?`,
      [id],
    );
    if (!reports.length) return res.status(404).json({ error: 'Laporan tidak ditemukan.' });
    const [history] = await pool.execute(
      `SELECT h.new_status AS status, h.staff_note AS note, h.changed_at AS changedAt,
              c.full_name AS changedBy
       FROM incident_status_history h
       LEFT JOIN sys_credential c ON c.credential_id = h.changed_by_credential_id
       WHERE h.log_id = ? ORDER BY h.changed_at DESC`,
      [id],
    );
    const [operations] = await pool.execute(
      `SELECT o.operation_id AS id, o.rescue_team_name AS teamName,
              o.dispatched_at AS dispatchedAt, o.resolved_at AS resolvedAt,
              o.field_report_summary AS summary, s.shelter_title AS shelterName
       FROM rescue_operations o
       LEFT JOIN emergency_shelters s ON s.ref_shelter_id = o.assigned_shelter_id
       WHERE o.log_id = ? ORDER BY o.dispatched_at DESC`,
      [id],
    );
    return res.json({ report: reports[0], history, operations });
  } catch (error) {
    return next(error);
  }
});

router.patch('/reports/:id/status', async (req, res, next) => {
  const id = Number(req.params.id);
  const { status, note } = req.body || {};
  if (!Number.isSafeInteger(id) || id < 1 || !statuses.has(status)
    || (note !== undefined && (typeof note !== 'string' || note.length > 1000))) {
    return res.status(400).json({ error: 'Perubahan status tidak valid.' });
  }
  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();
    const [reports] = await connection.execute(
      'SELECT process_status FROM incident_logs WHERE log_id = ? FOR UPDATE',
      [id],
    );
    if (!reports.length) {
      await connection.rollback();
      return res.status(404).json({ error: 'Laporan tidak ditemukan.' });
    }
    const previous = reports[0].process_status;
    if (!nextStatuses[previous].includes(status)) {
      await connection.rollback();
      return res.status(409).json({ error: `Perubahan status dari ${previous} ke ${status} tidak diizinkan.` });
    }
    await connection.execute('UPDATE incident_logs SET process_status = ? WHERE log_id = ?', [status, id]);
    await connection.execute(
      `INSERT INTO incident_status_history
        (log_id, changed_by_credential_id, previous_status, new_status, staff_note)
       VALUES (?, ?, ?, ?, ?)`,
      [id, req.user.id, previous, status, note ? note.trim() : null],
    );
    await connection.commit();
    return res.json({ reportId: id, status });
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error('Failed to roll back report status update:', rollbackError);
      }
    }
    return next(error);
  } finally {
    if (connection) connection.release();
  }
});

router.post('/reports/:id/dispatch', async (req, res, next) => {
  const id = Number(req.params.id);
  const { teamName, shelterId, summary } = req.body || {};
  if (!Number.isSafeInteger(id) || id < 1
    || typeof teamName !== 'string' || teamName.trim().length < 2 || teamName.length > 100
    || (summary !== undefined && (typeof summary !== 'string' || summary.length > 5000))
    || (shelterId !== undefined && shelterId !== null && !Number.isSafeInteger(Number(shelterId)))) {
    return res.status(400).json({ error: 'Informasi penugasan tidak valid.' });
  }
  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();
    const [reports] = await connection.execute(
      'SELECT process_status FROM incident_logs WHERE log_id = ? FOR UPDATE',
      [id],
    );
    if (!reports.length) {
      await connection.rollback();
      return res.status(404).json({ error: 'Laporan tidak ditemukan.' });
    }
    const previous = reports[0].process_status;
    if (!nextStatuses[previous].includes('TEAM_DISPATCHED')) {
      await connection.rollback();
      return res.status(409).json({ error: `Laporan berstatus ${previous} tidak dapat ditugaskan.` });
    }
    if (shelterId) {
      const [shelters] = await connection.execute(
        'SELECT ref_shelter_id FROM emergency_shelters WHERE ref_shelter_id = ? AND is_active = 1',
        [shelterId],
      );
      if (!shelters.length) {
        await connection.rollback();
        return res.status(400).json({ error: 'Shelter aktif tidak ditemukan.' });
      }
    }
    await connection.execute(
      `INSERT INTO rescue_operations
        (log_id, assigned_shelter_id, rescue_team_name, field_report_summary)
       VALUES (?, ?, ?, ?)`,
      [id, shelterId || null, teamName.trim(), summary ? summary.trim() : null],
    );
    await connection.execute(
      'UPDATE incident_logs SET process_status = ? WHERE log_id = ?',
      ['TEAM_DISPATCHED', id],
    );
    await connection.execute(
      `INSERT INTO incident_status_history
        (log_id, changed_by_credential_id, previous_status, new_status, staff_note)
       VALUES (?, ?, ?, 'TEAM_DISPATCHED', ?)`,
      [id, req.user.id, previous, summary ? summary.trim() : null],
    );
    await connection.commit();
    return res.status(201).json({ reportId: id, status: 'TEAM_DISPATCHED' });
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error('Failed to roll back report dispatch:', rollbackError);
      }
    }
    return next(error);
  } finally {
    if (connection) connection.release();
  }
});

router.get('/map/incidents', async (_req, res, next) => {
  try {
    const [incidents] = await pool.query(
      `SELECT log_id AS id, category_type AS category, urgency_level AS urgency,
              process_status AS status, timestamp_recorded AS reportedAt,
              ST_Longitude(precise_location_point) AS lng,
              ST_Latitude(precise_location_point) AS lat
       FROM incident_logs ORDER BY timestamp_recorded DESC LIMIT 500`,
    );
    return res.json({ incidents });
  } catch (error) {
    return next(error);
  }
});

router.post('/shelters', async (req, res, next) => {
  const { title, hotline, maxOccupancy, currentOccupancy, lat, lng, clusterId } = req.body || {};
  const max = Number(maxOccupancy);
  const occupied = Number(currentOccupancy || 0);
  if (typeof title !== 'string' || title.trim().length < 3 || title.length > 120
    || typeof hotline !== 'string' || hotline.trim().length < 5 || hotline.length > 20
    || !Number.isInteger(max) || max < 1 || !Number.isInteger(occupied) || occupied < 0 || occupied > max
    || !Number.isFinite(lat) || lat < -90 || lat > 90
    || !Number.isFinite(lng) || lng < -180 || lng > 180
    || (clusterId !== undefined && clusterId !== null && !Number.isSafeInteger(Number(clusterId)))) {
    return res.status(400).json({ error: 'Informasi shelter atau koordinat tidak valid.' });
  }
  try {
    const [result] = await pool.execute(
      `INSERT INTO emergency_shelters
        (cluster_id, shelter_title, hotline_number, max_occupancy_limit,
         current_occupancy, coordinate_point)
       VALUES (?, ?, ?, ?, ?, ST_SRID(POINT(?, ?), 4326))`,
      [clusterId || null, title.trim(), hotline.trim(), max, occupied, lng, lat],
    );
    return res.status(201).json({ shelterId: result.insertId });
  } catch (error) {
    return next(error);
  }
});

router.patch('/shelters/:id', async (req, res, next) => {
  const id = Number(req.params.id);
  const { isActive, currentOccupancy } = req.body || {};
  if (!Number.isSafeInteger(id) || id < 1
    || (isActive !== undefined && typeof isActive !== 'boolean')
    || (currentOccupancy !== undefined && (!Number.isInteger(currentOccupancy) || currentOccupancy < 0))) {
    return res.status(400).json({ error: 'Perubahan shelter tidak valid.' });
  }
  try {
    const [result] = await pool.execute(
      `UPDATE emergency_shelters
       SET is_active = COALESCE(?, is_active),
           current_occupancy = COALESCE(?, current_occupancy)
       WHERE ref_shelter_id = ?`,
      [isActive === undefined ? null : Number(isActive), currentOccupancy ?? null, id],
    );
    if (!result.affectedRows) return res.status(404).json({ error: 'Shelter tidak ditemukan.' });
    return res.json({ shelterId: id, updated: true });
  } catch (error) {
    if (error.code === 'ER_CHECK_CONSTRAINT_VIOLATED') {
      return res.status(400).json({ error: 'Jumlah penghuni melebihi kapasitas shelter.' });
    }
    return next(error);
  }
});

router.post('/service-points', async (req, res, next) => {
  const { name, type, address, hotline, officialUrl, lat, lng, confirmedPublicLocation } = req.body || {};
  const validTypes = new Set(['DPPPAKB', 'UPTD_PPA', 'POLICE', 'HOSPITAL', 'OTHER']);
  const hotlineProvided = hotline === undefined || hotline === null || typeof hotline === 'string';
  const hotlineValue = typeof hotline === 'string' ? hotline.trim() : '';
  let url;
  try {
    if (typeof officialUrl !== 'string' || officialUrl.length > 500) throw new Error('URL must be a string of at most 500 characters.');
    const parsed = new URL(officialUrl);
    if (parsed.protocol !== 'https:') throw new Error('URL must use HTTPS.');
    url = parsed.toString();
  } catch {
    return res.status(400).json({ error: 'Sumber resmi wajib berupa tautan HTTPS yang valid.' });
  }
  if (typeof name !== 'string' || name.trim().length < 3 || name.length > 120
    || !validTypes.has(type)
    || typeof address !== 'string' || address.trim().length < 5 || address.length > 255
    || !hotlineProvided
    || (hotlineValue.length > 0 && (hotlineValue.length < 5 || hotlineValue.length > 20))
    || confirmedPublicLocation !== true
    || !Number.isFinite(lat) || lat < -90 || lat > 90
    || !Number.isFinite(lng) || lng < -180 || lng > 180) {
    return res.status(400).json({ error: 'Data tidak valid. Pastikan titik layanan memang publik dan konfirmasi sumber resminya.' });
  }
  try {
    const [result] = await pool.execute(
      `INSERT INTO public_service_points
        (service_point_name, service_point_type, public_address, hotline_number,
         official_url, coordinate_point)
       VALUES (?, ?, ?, ?, ?, ST_SRID(POINT(?, ?), 4326))`,
      [name.trim(), type, address.trim(), hotlineValue || null, url, lng, lat],
    );
    return res.status(201).json({ servicePointId: result.insertId });
  } catch (error) {
    return next(error);
  }
});

router.patch('/service-points/:id', async (req, res, next) => {
  const id = Number(req.params.id);
  const { isActive } = req.body || {};
  if (!Number.isSafeInteger(id) || id < 1 || typeof isActive !== 'boolean') {
    return res.status(400).json({ error: 'Perubahan titik layanan tidak valid.' });
  }
  try {
    const [result] = await pool.execute(
      'UPDATE public_service_points SET is_active = ? WHERE service_point_id = ?',
      [Number(isActive), id],
    );
    if (!result.affectedRows) return res.status(404).json({ error: 'Titik layanan tidak ditemukan.' });
    return res.json({ servicePointId: id, updated: true });
  } catch (error) {
    return next(error);
  }
});

router.post('/zones', async (req, res, next) => {
  const { label, riskLevel, coordinates } = req.body || {};
  const validLevels = new Set(['LOW_RISK', 'MEDIUM_RISK', 'HIGH_ALERT_HOTSPOT']);
  const validRing = Array.isArray(coordinates) && coordinates.length >= 4
    && coordinates.every((point) => Array.isArray(point) && point.length === 2
      && Number.isFinite(point[0]) && Number.isFinite(point[1])
      && point[0] >= -180 && point[0] <= 180 && point[1] >= -90 && point[1] <= 90)
    && coordinates[0][0] === coordinates[coordinates.length - 1][0]
    && coordinates[0][1] === coordinates[coordinates.length - 1][1];
  if (typeof label !== 'string' || label.trim().length < 3 || label.length > 100
    || !validLevels.has(riskLevel) || !validRing) {
    return res.status(400).json({ error: 'Nama, tingkat risiko, atau batas zona tidak valid.' });
  }
  try {
    const ring = coordinates.map(([longitude, latitude]) => `${longitude} ${latitude}`).join(', ');
    const [result] = await pool.execute(
      `INSERT INTO spatial_cluster_zones (cluster_label, hazard_level_status, territorial_polygon)
       VALUES (?, ?, ST_GeomFromText(?, 4326, 'axis-order=long-lat'))`,
      [label.trim(), riskLevel, `POLYGON((${ring}))`],
    );
    return res.status(201).json({ zoneId: result.insertId });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
