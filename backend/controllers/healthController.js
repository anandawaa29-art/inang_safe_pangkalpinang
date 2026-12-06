const pool = require('../config/db');

const requiredColumns = {
  sys_credential: [
    'credential_id', 'login_username', 'hashed_secret_key', 'user_level_type',
    'account_status', 'full_name', 'phone_number', 'age_years', 'profile_photo_data',
  ],
  incident_logs: [
    'log_id', 'reporter_credential_id', 'anonymous_access_code_hash', 'category_type',
    'urgency_level', 'precise_location_point', 'chronological_notes', 'process_status',
    'timestamp_recorded', 'updated_at',
  ],
  incident_status_history: [
    'log_id', 'changed_by_credential_id', 'previous_status', 'new_status', 'staff_note', 'changed_at',
  ],
  rescue_operations: [
    'operation_id', 'log_id', 'assigned_shelter_id', 'rescue_team_name', 'dispatched_at',
    'resolved_at', 'field_report_summary',
  ],
  emergency_shelters: [
    'ref_shelter_id', 'cluster_id', 'shelter_title', 'hotline_number',
    'max_occupancy_limit', 'current_occupancy', 'coordinate_point', 'is_active',
  ],
  public_service_points: [
    'service_point_id', 'service_point_name', 'service_point_type', 'public_address',
    'hotline_number', 'official_url', 'coordinate_point', 'is_active',
  ],
  donation_transactions: [
    'donation_id', 'transaction_code', 'amount', 'payment_method',
    'transaction_status', 'created_at', 'confirmed_at', 'processed_by_credential_id',
  ],
  spatial_cluster_zones: [
    'cluster_id', 'cluster_label', 'hazard_level_status', 'territorial_polygon',
  ],
};

async function checkDatabase(_req, res, next) {
  try {
    const tables = Object.keys(requiredColumns);
    const [columns] = await pool.query(
      `SELECT TABLE_NAME AS tableName, COLUMN_NAME AS columnName
       FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME IN (?)`,
      [tables],
    );
    const existing = new Set(columns.map((column) => `${column.tableName}.${column.columnName}`));
    const missing = tables.flatMap((table) => requiredColumns[table]
      .filter((column) => !existing.has(`${table}.${column}`))
      .map((column) => `${table}.${column}`));
    if (missing.length) {
      return res.status(503).json({
        status: 'error',
        database: 'connected',
        schema: 'incomplete',
        missing,
      });
    }
    return res.json({ status: 'ok', database: 'connected', schema: 'ready' });
  } catch (error) {
    return next(error);
  }
}

module.exports = { checkDatabase };
