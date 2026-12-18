import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import dotenv from 'dotenv';

// Route imports
import authRoutes from './routes/auth.routes.js';
import noteRoutes from './routes/note.routes.js';
import courseRoutes from './routes/course.routes.js';
import flashcardRoutes from './routes/flashcard.routes.js';
import taskRoutes from './routes/task.routes.js';
import aiRoutes from './routes/ai.routes.js';
import statsRoutes from './routes/stats.routes.js';

import { notFound, errorHandler } from './middleware/errorMiddleware.js';
import { connectDB } from './config/db.js';
import { getAllowedOrigins, getJwtSecret, getRateLimitConfig } from './config/env.js';

dotenv.config();

const makeLimiter = ({ windowMs, limit, message, skipSuccessfulRequests = false }) =>
  rateLimit({
    windowMs,
    limit,
    skipSuccessfulRequests,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { success: false, message }
  });

/**
 * Build the Express app. `rateLimits` can override the env-derived limits (used by tests).
 *
 * Known limit: express-rate-limit uses an in-memory store. On serverless hosts (Vercel)
 * every function instance has its own counters, so the effective limit is per instance,
 * not global. A shared store (e.g. Redis) would be needed for a hard guarantee.
 */
export const createApp = ({ rateLimits } = {}) => {
  // Fail fast if the signing secret is missing (outside NODE_ENV=test).
  getJwtSecret();

  const limits = { ...getRateLimitConfig(), ...rateLimits };
  const app = express();

  // Trust the first proxy hop (Vercel/Cloudflare) so req.ip is the real client IP.
  // Default: 1 hop on Vercel, none elsewhere (so a client cannot spoof X-Forwarded-For); set TRUST_PROXY to override.
  const trustProxy = process.env.TRUST_PROXY;
  app.set('trust proxy', trustProxy === undefined || trustProxy === '' ? (process.env.VERCEL ? 1 : false) : Number(trustProxy) || false);

  // Normalize URL in serverless environments if /api prefix was stripped
  app.use((req, res, next) => {
    if (!req.url.startsWith('/api')) {
      req.url = `/api${req.url}`;
    }
    next();
  });

  // Security Headers
  app.use(
    helmet({
      crossOriginResourcePolicy: false,
      contentSecurityPolicy: false
    })
  );

  // CORS: exact allowlist (CLIENT_URL, comma-separated). Requests without an Origin
  // header (curl, server-to-server, same-origin) are not subject to CORS.
  const allowedOrigins = getAllowedOrigins();
  app.use(
    cors({
      origin: (origin, callback) => callback(null, !origin || allowedOrigins.includes(origin)),
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization']
    })
  );

  // Rate limiting: general per-IP limit plus stricter limits on credential endpoints.
  app.use(
    '/api',
    makeLimiter({
      windowMs: 15 * 60 * 1000,
      limit: limits.general,
      message: 'Too many requests from this IP, please try again after 15 minutes'
    })
  );
  app.post(
    '/api/auth/login',
    makeLimiter({
      windowMs: 15 * 60 * 1000,
      limit: limits.login,
      skipSuccessfulRequests: true, // only failed attempts count toward the brute-force limit
      message: 'Too many login attempts, please try again after 15 minutes'
    })
  );
  app.post(
    '/api/auth/register',
    makeLimiter({
      windowMs: 60 * 60 * 1000,
      limit: limits.register,
      message: 'Too many accounts created from this IP, please try again later'
    })
  );
  app.post(
    '/api/auth/newsletter',
    makeLimiter({
      windowMs: 60 * 60 * 1000,
      limit: limits.newsletter,
      message: 'Too many subscription requests from this IP, please try again later'
    })
  );

  // Body Parsers
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  // Logging
  if (process.env.NODE_ENV === 'development') {
    app.use(morgan('dev'));
  }

  // Health Check API (liveness; does not require the database)
  app.get('/api/health', (req, res) => {
    res.status(200).json({
      status: 'online',
      system: 'StudySync Platform API',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
      database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
    });
  });

  // Database connection for every other route. A failed attempt is not remembered:
  // the next request simply tries again.
  app.use('/api', async (req, res, next) => {
    try {
      await connectDB();
      next();
    } catch (err) {
      console.error('[DB Connect Middleware]:', err.message);
      res.status(503).json({ success: false, message: 'Database unavailable, please try again shortly' });
    }
  });

  // Mount Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/notes', noteRoutes);
  app.use('/api/courses', courseRoutes);
  app.use('/api/flashcards', flashcardRoutes);
  app.use('/api/tasks', taskRoutes);
  app.use('/api/ai', aiRoutes);
  app.use('/api/stats', statsRoutes);

  // Error Middleware
  app.use(notFound);
  app.use(errorHandler);

  return app;
};

const app = createApp();

export default app;
