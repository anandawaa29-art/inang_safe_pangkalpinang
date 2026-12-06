const { Router } = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const pool = require('../config/db');
const { requireAuth } = require('../middlewares/auth');

const router = Router();
const MAX_PROFILE_PHOTO_BYTES = 512 * 1024;
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Terlalu banyak percobaan masuk. Coba kembali beberapa menit lagi.' },
});

function isValidProfilePhoto(value) {
  if (value === null) return true;
  if (typeof value !== 'string') return false;
  const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) return false;
  const bytes = Buffer.from(match[2], 'base64');
  if (!bytes.length || bytes.length > MAX_PROFILE_PHOTO_BYTES || bytes.toString('base64') !== match[2]) {
    return false;
  }
  if (match[1] === 'jpeg') return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (match[1] === 'png') return bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  return bytes.length >= 12
    && bytes.toString('ascii', 0, 4) === 'RIFF'
    && bytes.toString('ascii', 8, 12) === 'WEBP';
}

function issueToken(account) {
  return jwt.sign(
    { role: account.user_level_type },
    process.env.JWT_SECRET,
    { subject: String(account.credential_id), expiresIn: process.env.JWT_EXPIRES_IN || '8h' },
  );
}

router.post('/register', async (req, res, next) => {
  const { username, password, fullName, phoneNumber } = req.body || {};
  if (
    typeof username !== 'string' || !/^[a-zA-Z0-9_.-]{3,50}$/.test(username)
    || typeof password !== 'string' || password.length < 12
    || typeof fullName !== 'string' || fullName.trim().length < 2 || fullName.trim().length > 100
    || (phoneNumber !== undefined && phoneNumber !== null
      && (typeof phoneNumber !== 'string' || phoneNumber.length > 20))
  ) {
    return res.status(400).json({
      error: 'Periksa nama pengguna, nama lengkap, nomor telepon, dan kata sandi minimal 12 karakter.',
    });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 12);
    const [result] = await pool.execute(
      `INSERT INTO sys_credential
        (login_username, hashed_secret_key, user_level_type, account_status, full_name, phone_number)
       VALUES (?, ?, 'CITIZEN', 'ACTIVE', ?, ?)`,
      [username, passwordHash, fullName.trim(), phoneNumber || null],
    );
    const account = {
      credential_id: result.insertId,
      user_level_type: 'CITIZEN',
      full_name: fullName.trim(),
      login_username: username,
    };
    return res.status(201).json({
      token: issueToken(account),
      user: {
        id: account.credential_id,
        name: account.full_name,
        username,
        phoneNumber: phoneNumber || null,
        ageYears: null,
        role: account.user_level_type,
      },
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      const duplicate = `${error.sqlMessage || ''} ${error.message || ''}`;
      const message = /phone_number|uq_credential_phone/i.test(duplicate)
        ? 'Nomor telepon sudah digunakan. Gunakan nomor lain atau kosongkan kolom nomor telepon.'
        : 'Nama pengguna sudah digunakan. Pilih nama pengguna lain.';
      return res.status(409).json({ error: message });
    }
    return next(error);
  }
});

router.post('/login', loginLimiter, async (req, res, next) => {
  const { username, password } = req.body || {};
  if (typeof username !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ error: 'Nama pengguna dan kata sandi wajib diisi.' });
  }
  try {
    const [rows] = await pool.execute(
      `SELECT credential_id, login_username, hashed_secret_key, user_level_type,
              account_status, full_name, phone_number, age_years
       FROM sys_credential WHERE login_username = ? LIMIT 1`,
      [username],
    );
    const account = rows[0];
    if (!account || account.account_status !== 'ACTIVE'
      || !(await bcrypt.compare(password, account.hashed_secret_key))) {
      return res.status(401).json({ error: 'Nama pengguna atau kata sandi tidak cocok.' });
    }
    return res.json({
      token: issueToken(account),
      user: {
        id: account.credential_id,
        name: account.full_name,
        username: account.login_username,
        phoneNumber: account.phone_number,
        ageYears: account.age_years,
        role: account.user_level_type,
      },
    });
  } catch (error) {
    return next(error);
  }
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `SELECT credential_id, login_username, full_name, phone_number, age_years, user_level_type
       FROM sys_credential WHERE credential_id = ? LIMIT 1`,
      [req.user.id],
    );
    if (!rows.length) return res.status(404).json({ error: 'Akun tidak ditemukan.' });
    const account = rows[0];
    return res.json({
      user: {
        id: account.credential_id,
        name: account.full_name,
        username: account.login_username,
        phoneNumber: account.phone_number,
        ageYears: account.age_years,
        role: account.user_level_type,
      },
    });
  } catch (error) {
    return next(error);
  }
});

router.get('/me/profile', requireAuth, async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `SELECT credential_id, login_username, full_name, phone_number,
              age_years, profile_photo_data, user_level_type
       FROM sys_credential WHERE credential_id = ? LIMIT 1`,
      [req.user.id],
    );
    if (!rows.length) return res.status(404).json({ error: 'Akun tidak ditemukan.' });
    const account = rows[0];
    return res.json({
      user: {
        id: account.credential_id,
        name: account.full_name,
        username: account.login_username,
        phoneNumber: account.phone_number,
        ageYears: account.age_years,
        profilePhotoData: account.profile_photo_data,
        role: account.user_level_type,
      },
    });
  } catch (error) {
    return next(error);
  }
});

router.patch('/me', requireAuth, async (req, res, next) => {
  const { name, username, phoneNumber, ageYears, profilePhotoData } = req.body || {};
  const normalizedName = typeof name === 'string' ? name.trim() : '';
  const normalizedUsername = typeof username === 'string' ? username.trim() : '';
  const normalizedPhone = typeof phoneNumber === 'string' ? phoneNumber.trim() : phoneNumber;
  if (
    normalizedName.length < 2 || normalizedName.length > 100
    || !/^[a-zA-Z0-9_.-]{3,50}$/.test(normalizedUsername)
    || (normalizedPhone !== null && normalizedPhone !== undefined
      && (typeof normalizedPhone !== 'string' || normalizedPhone.length > 20))
    || (ageYears !== null && ageYears !== undefined
      && (!Number.isInteger(ageYears) || ageYears < 1 || ageYears > 120))
    || !isValidProfilePhoto(profilePhotoData)
  ) {
    return res.status(400).json({ error: 'Periksa nama, nama pengguna, nomor handphone, umur, dan foto profil.' });
  }

  try {
    await pool.execute(
      `UPDATE sys_credential
       SET full_name = ?, login_username = ?, phone_number = ?, age_years = ?, profile_photo_data = ?
       WHERE credential_id = ?`,
      [
        normalizedName,
        normalizedUsername,
        normalizedPhone || null,
        ageYears ?? null,
        profilePhotoData,
        req.user.id,
      ],
    );
    const [rows] = await pool.execute(
      `SELECT credential_id, login_username, full_name, phone_number, age_years, user_level_type
       FROM sys_credential WHERE credential_id = ? LIMIT 1`,
      [req.user.id],
    );
    if (!rows.length) return res.status(404).json({ error: 'Akun tidak ditemukan.' });
    const account = rows[0];
    return res.json({
      user: {
        id: account.credential_id,
        name: account.full_name,
        username: account.login_username,
        phoneNumber: account.phone_number,
        ageYears: account.age_years,
        role: account.user_level_type,
      },
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      const duplicate = `${error.sqlMessage || ''} ${error.message || ''}`;
      const message = /phone_number|uq_credential_phone/i.test(duplicate)
        ? 'Nomor handphone sudah digunakan oleh akun lain.'
        : 'Nama pengguna sudah digunakan. Pilih nama pengguna lain.';
      return res.status(409).json({ error: message });
    }
    return next(error);
  }
});

module.exports = router;
