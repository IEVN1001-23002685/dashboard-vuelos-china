import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const config = {
  port: parseInt(process.env.PORT || '3001'),
  dbPath: process.env.DB_PATH || path.resolve(__dirname, '../../data/flights.db'),
  dataSource: (process.env.DATA_SOURCE || 'google_flights') as 'google_flights',
  cronSchedule: process.env.CRON_SCHEDULE || '0 3 * * *',
  corsOrigin: process.env.CORS_ORIGIN || '*',
};
