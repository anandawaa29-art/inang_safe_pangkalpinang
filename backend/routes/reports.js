const { Router } = require('express');
const rateLimit = require('express-rate-limit');
const pool = require('../config/db');
const { optionalAuth, requireAuth } = require('../middlewares/auth');

const router = Router();
const categories = new Set([
  'DOMESTIC_VIOLENCE',
  'CHILD_ABUSE',
  'SEXUAL_HARASSMENT',
  'PHYSICAL_ASSAULT',
  'EMERGENCY_PANIC_BUTTON',
]);
const statuses = new Set([
  'REPORTED',
  'VERIFIED_URGENT',
  'TEAM_DISPATCHED',
  'RESCUED_SAFE',
  'CLOSED_RESOLVED',
]);

const reportLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Batas pengiriman laporan tercapai. Jika dalam bahaya langsung, hubungi layanan darurat.' },
});
function validLocation(location) {
  return location && Number.isFinite(location.lat) && Number.isFinite(location.lng)
    && location.lat >= -90 && location.lat <= 90
    && location.lng >= -180 && location.lng <= 180;
}

router.post('/', reportLimiter, optionalAuth, async (req, res, next) => {
  const { category, notes, location, urgency, locationDescription } = req.body || {};
  const validLocationDescription = locationDescription === undefined
    || locationDescription === null
    || typeof locationDescription === 'string';
  const trimmedLocationDescription = typeof locationDescription === 'string'
    ? locationDescription.trim()
    : '';
  if (!categories.has(category) || typeof notes !== 'string'
    || notes.trim().length < 10 || notes.length > 10000 || !validLocation(location)
    || !validLocationDescription || trimmedLocationDescription.length > 500
    || (urgency !== undefined && !['NORMAL', 'URGENT'].includes(urgency))) {
    return res.status(400).json({ error: 'Data laporan tidak lengkap atau tidak valid.' });
  }

  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();
    const [result] = await connection.execute(
      `INSERT INTO incident_logs
        (reporter_credential_id, anonymous_access_code_hash, category_type,
         urgency_level, precise_location_point, chronological_notes, location_description, process_status)
       VALUES (?, ?, ?, ?, ST_SRID(POINT(?, ?), 4326), ?, ?, 'REPORTED')`,
      [
        req.user ? req.user.id : null,
        null,
        category,
        urgency || 'NORMAL',
        location.lng,
        location.lat,
        notes.trim(),
        trimmedLocationDescription || null,
      ],
    );
    await connection.execute(
      `INSERT INTO incident_status_history (log_id, changed_by_credential_id, previous_status, new_status)
       VALUES (?, ?, NULL, 'REPORTED')`,
      [result.insertId, req.user ? req.user.id : null],
    );
    await connection.commit();
    return res.status(201).json({
      reportId: result.insertId,
      status: 'REPORTED',
      message: req.user
        ? 'Laporan berhasil dikirim dan tersimpan di akun Anda.'
        : 'Laporan anonim berhasil dikirim. Ringkasan status tersedia di halaman ini selama sesi berlangsung. Untuk memantau riwayat tanpa kode, kirim laporan saat masuk ke akun.',
    });
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error('Failed to roll back report submission:', rollbackError);
      }
    }
    return next(error);
  } finally {
    if (connection) connection.release();
  }
});

router.get('/mine', requireAuth, async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `SELECT log_id AS id, category_type AS category, urgency_level AS urgency,
              process_status AS status, timestamp_recorded AS reportedAt, updated_at AS updatedAt
       FROM incident_logs WHERE reporter_credential_id = ?
       ORDER BY timestamp_recorded DESC LIMIT 100`,
      [req.user.id],
    );
    return res.json({ reports: rows });
  } catch (error) {
    return next(error);
  }
});

module.exports = { router, categories, statuses };
