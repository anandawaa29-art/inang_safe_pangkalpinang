const jwt = require('jsonwebtoken');
const pool = require('../config/db');

async function optionalAuth(req, _res, next) {
  const header = req.get('authorization');
  if (!header) return next();

  try {
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) {
      return next(Object.assign(new Error('Format token autentikasi tidak valid.'), { status: 401 }));
    }
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const [rows] = await pool.execute(
      `SELECT credential_id, login_username, user_level_type, account_status,
              full_name, phone_number, age_years
       FROM sys_credential WHERE credential_id = ?`,
      [payload.sub],
    );
    if (!rows.length || rows[0].account_status !== 'ACTIVE') {
      return next(Object.assign(new Error('Akun tidak aktif atau sesi tidak berlaku.'), { status: 401 }));
    }
    req.user = {
      id: rows[0].credential_id,
      role: rows[0].user_level_type,
      name: rows[0].full_name,
      username: rows[0].login_username,
      phoneNumber: rows[0].phone_number,
      ageYears: rows[0].age_years,
    };
    return next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return next(Object.assign(new Error('Sesi tidak berlaku. Silakan masuk kembali.'), { status: 401 }));
    }
    return next(error);
  }
}

function requireAuth(req, res, next) {
  optionalAuth(req, res, (error) => {
    if (error) return next(error);
    if (!req.user) {
      return next(Object.assign(new Error('Silakan masuk untuk melanjutkan.'), { status: 401 }));
    }
    return next();
  });
}

function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(Object.assign(new Error('Anda tidak memiliki akses ke fitur ini.'), { status: 403 }));
    }
    return next();
  };
}

module.exports = { optionalAuth, requireAuth, requireRole };
