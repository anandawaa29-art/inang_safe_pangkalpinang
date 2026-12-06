const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const authRoutes = require('./routes/auth');
const reportRoutes = require('./routes/reports');
const adminRoutes = require('./routes/admin');
const publicRoutes = require('./routes/public');
const donationRoutes = require('./routes/donations');
const healthRoutes = require('./routes/health');

function normalizeOrigin(value) {
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(`Invalid FRONTEND_ORIGIN entry: ${value}`);
  }
  if (!['http:', 'https:'].includes(parsed.protocol)
    || parsed.username || parsed.password
    || (parsed.pathname !== '/' && parsed.pathname !== '')
    || parsed.search || parsed.hash) {
    throw new Error(`FRONTEND_ORIGIN must contain only an HTTP(S) origin: ${value}`);
  }
  return parsed.origin;
}

const allowedOrigins = new Set([
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  ...(process.env.FRONTEND_ORIGIN || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
    .map(normalizeOrigin),
]);

const app = express();
app.disable('x-powered-by');
app.use(helmet());
app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    try {
      return callback(null, allowedOrigins.has(normalizeOrigin(origin)));
    } catch (error) {
      return callback(error);
    }
  },
  methods: ['GET', 'POST', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json({ limit: '2mb' }));

app.use('/api/auth', authRoutes);
app.use('/api/reports', reportRoutes.router);
app.use('/api/map', publicRoutes);
app.use('/api/donations', donationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/health', healthRoutes);

app.use((req, res) => res.status(404).json({ error: `Rute ${req.method} ${req.path} tidak ditemukan.` }));
app.use((error, _req, res, _next) => {
  console.error(error);
  const status = Number.isInteger(error.status) ? error.status : 500;
  res.status(status).json({
    error: status >= 500 ? 'Terjadi kesalahan server. Silakan coba kembali.' : error.message,
  });
});

module.exports = app;
