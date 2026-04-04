// src/index.js
require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const { sequelize } = require('./models');
const routes = require('./routes');
const { startSyncJobs, startSMSPolling, startExpiryJob } = require('./utils/scheduler');
const fivesim = require('./services/fivesim.service');

const app = express();

// ─── Security ─────────────────────────────────────────────────────────────────
app.use(helmet());

// Allow both development and production frontend URLs
const allowedOrigins = [
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  process.env.FRONTEND_URL,
  'https://vphone-psi.vercel.app',
  'https://vphone.vercel.app',
];

// Add regex pattern to allow all Vercel preview URLs (*.vercel.app)
app.use(cors({ 
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    // Check if origin is in allowed list
    if (allowedOrigins.includes(origin)) return callback(null, true);
    
    // Allow all Vercel deployment URLs
    if (origin.includes('vercel.app')) return callback(null, true);
    
    // Allow localhost variants
    if (origin.includes('localhost') || origin.includes('127.0.0.1')) return callback(null, true);
    
    callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// ─── Rate limiting ────────────────────────────────────────────────────────────
app.use('/api/', rateLimit({ windowMs: 15 * 60 * 1000, max: 200, message: { error: 'Too many requests' } }));
app.use('/api/auth/', rateLimit({ windowMs: 15 * 60 * 1000, max: 30, message: { error: 'Too many auth attempts' } }));

// ─── Body parsing ────────────────────────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ─── Routes ──────────────────────────────────────────────────────────────────
app.use('/api', routes);

app.get('/health', (_, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

// ─── 404 ─────────────────────────────────────────────────────────────────────
app.use((req, res) => res.status(404).json({ error: 'Route not found' }));

// ─── Error handler ────────────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

// ─── Boot ─────────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;

(async () => {
  try {
    await sequelize.authenticate();
    console.log('✅ Database connected');
    await sequelize.sync({ alter: true });
    console.log('✅ Database synced');

    app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));

    // Start background jobs
    startSyncJobs();
    startSMSPolling();
    startExpiryJob();
    console.log('✅ Background jobs started');

    // Initial 5sim data sync (non-blocking)
    setImmediate(() => {
      fivesim.syncCountries().then(() => fivesim.syncPrices()).catch(err => console.error('❌ Data sync error:', err));
    });
  } catch (err) {
    console.error('❌ Failed to start server:', err);
    process.exit(1);
  }
})();
