import mongoose from 'mongoose';
import { config } from './index.js';

const CONNECTION_TIMEOUT_MS = 5000;

export async function connectDb() {
  if (mongoose.connection.readyState === 1) return mongoose.connection;

  if (config.mongoUri) {
    try {
      await mongoose.connect(config.mongoUri, {
        serverSelectionTimeoutMS: CONNECTION_TIMEOUT_MS,
        autoIndex: true,
      });
      console.log(`[db] Connected to MongoDB at ${config.mongoUri}`);
      return mongoose.connection;
    } catch (err) {
      console.error(`[db] Could not connect to MongoDB (${err.message}).`);
      if (config.isProduction) throw err;
      throw err;
    }
  }

  // Production must never fall back to the embedded database: Render's disk
  // is ephemeral and all data would be lost on every deploy/restart.
  if (config.isProduction) {
    throw new Error(
      '[db] MONGODB_URI is required in production. Set it to a MongoDB Atlas connection string (e.g. mongodb+srv://...). Neon/PostgreSQL DATABASE_URL is not supported — this backend uses MongoDB/Mongoose.',
    );
  }

  const { MongoMemoryServer } = await import('mongodb-memory-server');
  const fs = await import('fs');
  fs.mkdirSync(config.dataDir, { recursive: true });
  const instance = await MongoMemoryServer.create({
    instance: { port: 27077, dbPath: config.dataDir, storageEngine: 'wiredTiger' },
  });
  await mongoose.connect(instance.getUri('rupeesense'), { autoIndex: true });
  console.log(`[db] Embedded MongoDB running at ${instance.getUri('rupeesense')}`);
  console.log('[db] NOTE: MONGODB_URI not configured; using embedded MongoDB with local file storage in server/.data');
  return mongoose.connection;
}
