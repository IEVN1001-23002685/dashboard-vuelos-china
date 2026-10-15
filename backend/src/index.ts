import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { config } from './config.js';
import { initDb } from './db/database.js';
import { seedDatabase } from './db/seed.js';
import { startScheduler } from './services/scheduler.js';
import { restoreIfMissing, startBackupSchedule } from './services/backup.js';
import airportsRouter from './routes/airports.js';
import flightsRouter from './routes/flights.js';
import historyRouter from './routes/history.js';
import predictRouter from './routes/predict.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function main() {
  await restoreIfMissing();
  await initDb();
  seedDatabase();

  const app = express();

  // Solo se aplica CORS si hay origen configurado.
  if (config.corsOrigin) {
    app.use(cors({ origin: config.corsOrigin }));
  }
  app.use(express.json());

  app.use('/api/airports', airportsRouter);
  app.use('/api', flightsRouter);
  app.use('/api/history', historyRouter);
  app.use('/api/predict', predictRouter);

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      dataSource: config.dataSource,
      isMockData: config.dataSource === 'mock',
    });
  });

  // Debe ir antes del catch-all del SPA: si no, una ruta /api inexistente
  // devuelve el index.html con 200 en vez de un 404 JSON.
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  app.use(express.static(path.join(__dirname, '../../frontend/dist')));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(__dirname, '../../frontend/dist/index.html'));
  });

  // Escuchar antes de arrancar el scheduler: el scrape inicial puede tardar
  // minutos y Railway da el despliegue por fallido si no responde /api/health.
  const server = app.listen(config.port, () => {
    console.log(`Backend running on http://localhost:${config.port}`);
    startBackupSchedule();
  });
  server.on('error', (err: any) => {
    if (err?.code === 'EADDRINUSE') {
      console.error(`El puerto ${config.port} ya esta ocupado. Sube PORT o libera el proceso que lo usa.`);
    } else {
      console.error('Error al arrancar el servidor:', err);
    }
    process.exit(1);
  });

  startScheduler().catch(err => {
    console.error('Scheduler fallo al arrancar:', err);
  });

  const apagar = () => {
    server.close(() => process.exit(0));
  };
  process.on('SIGTERM', apagar);
  process.on('SIGINT', apagar);
}

main().catch(err => {
  console.error('Fatal:', err);
  process.exit(1);
});
