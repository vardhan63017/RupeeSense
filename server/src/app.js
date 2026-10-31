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

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '100kb' }));
  app.use(
    cors({
      origin: config.clientOrigin === '*' ? true : [config.clientOrigin, 'http://localhost:5173', 'http://127.0.0.1:5173'],
      credentials: true,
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
