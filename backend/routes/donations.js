const { Router } = require('express');
const crypto = require('node:crypto');
const rateLimit = require('express-rate-limit');
const pool = require('../config/db');

const router = Router();
const minimumDonation = 1000;
const paymentMethods = ['BNI', 'BRI', 'BCA', 'MANDIRI', 'QRIS'];
const transactionLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Batas permintaan donasi tercapai. Silakan coba kembali nanti.' },
});

router.get('/methods', (_req, res) => {
  return res.json({ methods: paymentMethods });
});

router.post('/transactions', transactionLimiter, async (req, res, next) => {
  const { amount, paymentMethod } = req.body || {};
  if (!Number.isSafeInteger(amount) || amount < minimumDonation
    || !paymentMethods.includes(paymentMethod)) {
    return res.status(400).json({ error: 'Nominal minimal Rp1.000 dan metode donasi yang valid wajib dipilih.' });
  }

  const transactionCode = `INANG-${crypto.randomBytes(8).toString('hex').toUpperCase()}`;
  try {
    await pool.execute(
      `INSERT INTO donation_transactions
        (transaction_code, amount, payment_method, transaction_status)
       VALUES (?, ?, ?, 'WAITING_PAYMENT')`,
      [transactionCode, amount, paymentMethod],
    );
    return res.status(201).json({
      transactionCode,
      amount,
      paymentMethod,
      status: 'WAITING_PAYMENT',
    });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
