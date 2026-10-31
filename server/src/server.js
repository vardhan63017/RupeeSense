import { createApp } from './app.js';
import { config } from './config/index.js';
import { connectDb } from './config/db.js';
import { startDailySummaryJob } from './jobs/dailySummaryJob.js';
import { User } from '../models/User.js';
import { generateMissedSummaries } from './services/summaryService.js';

async function catchUpMissedSummaries() {
  try {
    const users = await User.find().lean();
    for (const user of users) {
      const doc = { id: String(user._id), settings: user.settings };
      const created = await generateMissedSummaries(doc, { days: 3 });
      if (created > 0) console.log(`[jobs] Backfilled ${created} missed daily summaries for ${user.email}`);
    }
  } catch (err) {
    console.warn('[jobs] Missed-summary catch-up failed:', err.message);
  }
}

async function main() {
  await connectDb();
  const app = createApp();
  const server = app.listen(config.port, () => {
    console.log(`[server] RupeeSense backend listening on http://localhost:${config.port} (${config.env})`);
    console.log('[server] Health: GET /health  |  API base: /api');
  });
  startDailySummaryJob();
  catchUpMissedSummaries();

  const shutdown = async (signal) => {
    console.log(`\n[server] ${signal} received, shutting down...`);
    server.close(async () => {
      const mongoose = await import('mongoose');
      await mongoose.default.connection.close();
      process.exit(0);
    });
    setTimeout(() => process.exit(0), 3000).unref();
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((err) => {
  console.error('[server] Fatal startup error:', err);
  process.exit(1);
});
