import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { config, activeLlmProvider } from './config/index.js';
import { requireAuth } from './middleware/auth.js';
import { notFoundHandler, errorHandler } from './middleware/errors.js';
import authRoutes from './routes/authRoutes.js';
import transactionRoutes from './routes/transactions.js';
import categoryRoutes from './routes/categories.js';
import budgetRoutes from './routes/budget.js';
import dashboardRoutes from './routes/dashboard.js';
import aiRoutes from './routes/ai.js';
import notificationRoutes from './routes/notifications.js';

// Allowed origins: the deployed frontend, any extra origins from CLIENT_ORIGINS
// (comma-separated), and the local dev ports. Trailing slashes are trimmed so
// "https://rupee-sense-chi.vercel.app/" matches the same as without it.
function allowedOrigins() {
  const normalize = (o) => String(o).trim().replace(/\/+$/, '');
  const origins = new Set([
    'https://rupee-sense-chi.vercel.app',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:4173',
    'http://127.0.0.1:4173',
  ]);
  if (config.clientOrigin && config.clientOrigin !== '*') origins.add(normalize(config.clientOrigin));
  for (const o of (process.env.CLIENT_ORIGINS || '').split(',')) {
    if (o.trim()) origins.add(normalize(o));
  }
  return [...origins];
}

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '100kb' }));
  const origins = allowedOrigins();
  app.use(
    cors({
      // Echo back the exact request origin when it is allowed (required for
      // credentials), and never use "*" together with credentials.
      origin: (origin, cb) => {
        const normalized = origin ? origin.replace(/\/+$/, '') : origin;
        if (!origin || origins.includes(normalized)) return cb(null, normalized || true);
        return cb(new Error(`Origin ${origin} not allowed by CORS`));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    }),
  );

  app.get('/health', (req, res) => {
    res.json({
      success: true,
      data: {
        status: 'ok',
        uptimeSeconds: Math.round(process.uptime()),
        dbState: mongoose.connection.readyState,
        llmConfigured: Boolean(activeLlmProvider()),
        env: config.env,
      },
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api', transactionRoutes);
  app.use('/api', categoryRoutes);
  app.use('/api', budgetRoutes);
  app.use('/api', dashboardRoutes);
  app.use('/api/ai', aiRoutes);
  app.use('/api/notifications', notificationRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
