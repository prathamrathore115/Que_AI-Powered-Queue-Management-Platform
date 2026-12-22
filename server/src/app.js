import { fileURLToPath } from 'node:url';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import env from './config/env.js';
import { requestId, requestLogger, errorHandler, notFoundHandler } from './middleware/common.js';
import { csrfProtection } from './middleware/csrf.js';
import { getConnectionStatus } from './config/database.js';
import authRoutes from './modules/auth/auth.routes.js';
import usersRoutes from './modules/users/users.routes.js';
import devRoutes from './modules/dev/dev.routes.js';
import businessesRoutes from './modules/businesses/businesses.routes.js';
import servicesRoutes from './modules/services/services.routes.js';
import membershipsRoutes from './modules/memberships/memberships.routes.js';
import auditRoutes from './modules/audit/audit.routes.js';
import queuesRoutes from './modules/queues/queues.routes.js';
import notificationsRoutes from './modules/notifications/notifications.routes.js';
import appointmentsRoutes from './modules/appointments/appointments.routes.js';
import discoveryRoutes from './modules/discovery/discovery.routes.js';
import analyticsRoutes from './modules/analytics/analytics.routes.js';
import reviewsRoutes from './modules/reviews/reviews.routes.js';
import adminRoutes from './modules/admin/admin.routes.js';
import { membershipsController } from './modules/memberships/memberships.controller.js';
import { authenticate } from './middleware/authenticate.js';

const app = express();
if (env.TRUST_PROXY_HOPS) app.set('trust proxy', env.TRUST_PROXY_HOPS);

// ── Security Headers ──
app.use(helmet({
  contentSecurityPolicy: env.NODE_ENV === 'production' ? {
    directives: { imgSrc: ["'self'", 'data:', 'https:'] },
  } : false,
  crossOriginEmbedderPolicy: false,
}));

// ── CORS ──
app.use(cors({
  origin: env.CLIENT_ORIGIN.split(',').map(o => o.trim()),
  credentials: true,
  methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token', 'X-Request-Id', 'X-Idempotency-Key', 'X-Booking-Code'],
}));

// ── Body Parsing ──
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(cookieParser());

// ── Request ID & Logging ──
app.use(requestId);
app.use(requestLogger);

// ── Global Rate Limit ──
app.use(rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.NODE_ENV === 'development' ? 10000 : env.RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many requests. Please try again later.',
    },
  },
}));

// ── Health Check ──
if (env.NODE_ENV === 'production') {
  app.use(['/api/v1/auth/login', '/api/v1/auth/register', '/api/v1/auth/forgot-password'],
    rateLimit({ windowMs: 15 * 60 * 1000, max: 30, standardHeaders: true, legacyHeaders: false }));
}

app.get('/api/v1/health', (req, res) => {
  const db = getConnectionStatus();
  res.json({
    success: true,
    data: {
      status: 'ok',
      timestamp: new Date().toISOString(),
      environment: env.NODE_ENV,
      database: {
        connected: db.isConnected,
        readyState: db.readyState,
      },
    },
  });
});

app.get('/api/v1/ready', (req, res) => {
  const db = getConnectionStatus();
  if (!db.isConnected) {
    return res.status(503).json({
      success: false,
      error: { code: 'NOT_READY', message: 'Database not connected' },
    });
  }
  res.json({ success: true, data: { status: 'ready' } });
});

// ── CSRF Protection ──
app.use(csrfProtection);

// ── API Routes ──
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', usersRoutes);
app.use('/api/v1/dev', devRoutes);
app.use('/api/v1/businesses/:businessId/services', servicesRoutes);
app.use('/api/v1/businesses/:businessId/members', membershipsRoutes);
app.use('/api/v1/businesses/:businessId/audit', auditRoutes);
app.use('/api/v1/businesses/:businessId/analytics', analyticsRoutes);
app.use('/api/v1/businesses/:businessId/reviews', reviewsRoutes);
app.use('/api/v1/businesses', businessesRoutes);
app.use('/api/v1', queuesRoutes);
app.use('/api/v1', appointmentsRoutes);
app.use('/api/v1', discoveryRoutes);
app.use('/api/v1/notifications', notificationsRoutes);
app.use('/api/v1/admin', adminRoutes);
app.post('/api/v1/invitations/:token/accept', authenticate, membershipsController.accept);

// ── 404 & Error Handler ──
app.use('/api', notFoundHandler);
if (env.SERVE_CLIENT) {
  const dist = fileURLToPath(new URL('../../client/dist/', import.meta.url));
  app.use(express.static(dist));
  app.get('/{*route}', (req, res, next) => {
    if (!req.accepts('html') || req.path.startsWith('/assets/')) return next();
    res.sendFile(path.join(dist, 'index.html'));
  });
}
app.use(errorHandler);

export default app;
