import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const DATA_SOURCES = ['google_flights', 'mock'] as const;
type DataSource = typeof DATA_SOURCES[number];

function readPort(valor: string | undefined): number {
  const n = parseInt(valor || '', 10);
  return Number.isInteger(n) && n > 0 && n < 65536 ? n : 3001;
}

function readDataSource(valor: string | undefined): DataSource {
  const v = (valor || '').trim().toLowerCase();
  return (DATA_SOURCES as readonly string[]).includes(v) ? (v as DataSource) : 'google_flights';
}

function readInt(valor: string | undefined, def: number): number {
  const n = parseInt(valor || '', 10);
  return Number.isInteger(n) && n > 0 ? n : def;
}

export const config = {
  port: readPort(process.env.PORT),
  dbPath: process.env.DB_PATH || path.resolve(__dirname, '../../data/flights.db'),
  dataSource: readDataSource(process.env.DATA_SOURCE),
  cronSchedule: process.env.CRON_SCHEDULE || '0 3 * * *',
  // Sin CORS_ORIGIN no se habilita CORS: el backend sirve el frontend, asi que
  // el default '*' solo hacia falta para desarrollo y exponia la API a cualquier origen.
  corsOrigin: process.env.CORS_ORIGIN?.trim() || null,
  backup: {
    repo: process.env.BACKUP_REPO,
    token: process.env.BACKUP_TOKEN,
    path: process.env.BACKUP_PATH || 'backup/flights.db.gz',
    branch: process.env.BACKUP_BRANCH || 'main',
    intervalHours: readInt(process.env.BACKUP_INTERVAL_HOURS, 6),
  },
} as const;

export type { DataSource };
