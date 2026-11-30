const express = require('express');
const cors = require('cors');
const config = require('./config/environment');
const routes = require('./routes');
const { errorHandler, notFoundHandler } = require('./middlewares/error.middleware');

const app = express();

// CORS Configuration (Allow frontend origin, including Vercel deployments)
const envOrigins = (config.CORS_ORIGIN || '')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const allowedOrigins = [
  ...new Set([
    ...envOrigins,
    'http://localhost:3000',
    'http://127.0.0.1:3000'
  ])
];

app.use(
  cors({
    origin: (origin, callback) => {
      // allow requests with no origin (like mobile apps, curl, Midtrans webhooks, or server-side requests)
      if (!origin) return callback(null, true);
      const normalizedOrigin = origin.replace(/\/+$/, '');
      if (
        allowedOrigins.includes(normalizedOrigin) ||
        normalizedOrigin.endsWith('.vercel.app') ||
        config.NODE_ENV === 'development'
      ) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
  })
);

// Body Parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Root welcome route
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Selamat datang di REST API Kopiyoo - Sistem Informasi Marketplace Kopi Gayo',
    version: '1.0.0',
    documentation: '/api/v1/health'
  });
});

// API Routes (Mounted under /api/v1 and /api)
app.use('/api/v1', routes);
app.use('/api', routes);

// 404 Route Not Found Handler
app.use(notFoundHandler);

// Global Error Handler
app.use(errorHandler);

module.exports = app;
