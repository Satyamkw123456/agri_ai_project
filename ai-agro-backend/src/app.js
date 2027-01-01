const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const { rateLimit } = require('express-rate-limit');
const path = require('path');

const { getConfig } = require('./config/env');
const { prisma } = require('./lib/prisma');
const { getAiStatus } = require('./services/aiService');
const { generateCorrelationId } = require('./lib/security');
const { recordRequestMetric } = require('./lib/telemetry');

// Route imports
const apiRoutes = require('./routes/api');
const authRoutes = require('./routes/auth');
const scanRoutes = require('./routes/scan');
const chatRoutes = require('./routes/chat');
const weatherRoutes = require('./routes/weather');
const marketRoutes = require('./routes/market');
const fertilizerRoutes = require('./routes/fertilizer');
const pestRoutes = require('./routes/pest');
const calendarRoutes = require('./routes/calendar');
const yieldRoutes = require('./routes/yield');
const schemeRoutes = require('./routes/scheme');
const notificationRoutes = require('./routes/notifications');
const adminRoutes = require('./routes/admin');
const farmRoutes = require('./routes/farm');
const farmRecordsRoutes = require('./routes/farmRecords');

function createApp() {
  const config = getConfig();
  const app = express();

  app.set('trust proxy', 1);

  // Correlation ID & lightweight latency/error telemetry
  app.use((req, res, next) => {
    const correlationId = generateCorrelationId(req);
    req.correlationId = correlationId;
    res.setHeader('X-Request-Id', correlationId);
    const start = Date.now();
    res.on('finish', () => {
      const route = req.route?.path ? `${req.baseUrl || ''}${req.route.path}` : req.path;
      recordRequestMetric({
        method: req.method,
        route,
        statusCode: res.statusCode,
        latencyMs: Date.now() - start,
      });
    });
    next();
  });

  // Security headers
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  // Strict CORS — NO wildcard bypass in production
  const corsOptions = {
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/+$/, '');
      if (config.allowedOrigins.includes(normalized)) {
        return callback(null, true);
      }
      if (!config.isProduction && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(normalized)) {
        return callback(null, true);
      }
      const corsErr = new Error(`Origin ${origin} not allowed by CORS`);
      corsErr.status = 403;
      return callback(corsErr);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id'],
    exposedHeaders: ['X-Request-Id', 'Content-Disposition'],
  };
  app.use(cors(corsOptions));

  app.use(cookieParser());

  // Rate limiters (relaxed in NODE_ENV=test)
  const skipRateLimit = config.isTest;
  const globalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 400,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => skipRateLimit,
    message: { error: 'Too many requests. Please try again later.' },
  });
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => skipRateLimit,
    message: { error: 'Too many authentication attempts. Please try again later.' },
  });
  const otpLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 15,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => skipRateLimit,
    message: { error: 'Too many OTP requests from this network. Please wait before trying again.' },
  });
  const aiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => skipRateLimit,
    message: { error: 'AI rate limit reached. Please wait a moment.' },
  });

  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Serve local user uploads (strictly exclude _private_exports!)
  if (config.storage.driver === 'local') {
    const uploadsRoot = path.join(__dirname, '../uploads');
    app.use('/uploads', (req, res, next) => {
      if (req.path.includes('_private_exports') || req.path.includes('..')) {
        return res.status(403).json({ error: 'Access denied' });
      }
      next();
    });
    app.use('/uploads', express.static(uploadsRoot, { dotfiles: 'deny', index: false }));
  }

  // Liveness Probe
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      service: 'ai-agro-backend',
      version: '3.0.0',
      storage: config.storage.driver,
      ai: getAiStatus(),
    });
  });

  // Readiness Probe
  app.get('/api/ready', async (req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.json({
        status: 'ready',
        timestamp: new Date().toISOString(),
        database: 'connected',
        storage: config.storage.driver,
        weather: config.openWeatherApiKey ? 'configured' : 'unconfigured',
        agmarknet: config.agmarknetApiKey ? 'configured' : 'unconfigured',
        ai: getAiStatus(),
      });
    } catch (err) {
      res.status(503).json({
        status: 'not_ready',
        database: 'disconnected',
        error: config.isProduction ? 'Database unavailable' : err.message,
      });
    }
  });

  // Mount routes
  app.use('/api', globalLimiter);
  app.use('/api', apiRoutes);
  app.use('/api/auth/send-otp', otpLimiter);
  app.use('/api/auth/send-email-otp', otpLimiter);
  app.use('/api/auth/resend-login-otp', otpLimiter);
  app.use('/api/auth/forgot-password', otpLimiter);
  app.use('/api/auth/forgot-password-email', otpLimiter);
  app.use('/api/auth', authLimiter, authRoutes);
  app.use('/api/scan', aiLimiter, scanRoutes);
  app.use('/api/chat', aiLimiter, chatRoutes);
  app.use('/api/weather', weatherRoutes);
  app.use('/api/market', marketRoutes);
  app.use('/api/fertilizer', aiLimiter, fertilizerRoutes);
  app.use('/api/pest', aiLimiter, pestRoutes);
  app.use('/api/calendar', aiLimiter, calendarRoutes);
  app.use('/api/yield', aiLimiter, yieldRoutes);
  app.use('/api/scheme', aiLimiter, schemeRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/farms', farmRoutes);
  app.use('/api/farm-records', farmRecordsRoutes);

  // 404 handler
  app.use((req, res) => {
    res.status(404).json({ error: 'Not Found', path: req.originalUrl });
  });

  // Global Error Handler
  app.use((err, req, res, _next) => {
    const status = err.status || (err.code === 'LIMIT_FILE_SIZE' ? 413 : 500);
    if (!config.isTest) {
      console.error(`❌ [${status}] [${req.correlationId}] ${req.method} ${req.originalUrl}: ${err.message}`);
    }
    res.status(status).json({
      error: status >= 500 && config.isProduction ? 'Internal Server Error' : err.message,
      correlationId: req.correlationId,
      ...(config.nodeEnv !== 'production' && config.nodeEnv !== 'test' && status >= 500 && { stack: err.stack }),
    });
  });

  return app;
}

module.exports = { createApp };
