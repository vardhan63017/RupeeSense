import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

dotenv.config({ path: path.resolve(__dirname, '..', '.env'), override: true });

export const config = {
  env: process.env.NODE_ENV || 'development',
  isProduction: (process.env.NODE_ENV || 'development') === 'production',
  port: parseInt(process.env.PORT || '5000', 10),
  mongoUri: process.env.MONGODB_URI || process.env.MONGO_URI || '',
  jwtSecret: process.env.JWT_SECRET || 'rupeesense_dev_jwt_secret_change_in_production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  defaultTimezone: process.env.DEFAULT_TIMEZONE || 'Asia/Kolkata',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  dataDir: process.env.DATA_DIR || path.resolve(__dirname, '..', '..', '.data'),
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: parseInt(process.env.SMTP_PORT || '465', 10),
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || process.env.SMTP_USER || '',
  },
  llm: {
    provider: (process.env.LLM_PROVIDER || '').toLowerCase(),
    geminiKey: process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '',
    openaiKey: process.env.OPENAI_API_KEY || '',
    geminiModel: process.env.GEMINI_MODEL || 'gemini-2.0-flash',
    openaiModel: process.env.OPENAI_MODEL || 'gpt-4o-mini',
  },
};

export function activeLlmProvider() {
  const { provider, geminiKey, openaiKey } = config.llm;
  if (geminiKey && (!provider || provider === 'gemini')) return 'gemini';
  if (openaiKey && (!provider || provider === 'openai')) return 'openai';
  return null;
}
