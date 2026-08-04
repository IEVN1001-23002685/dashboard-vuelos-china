import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { config } from './config.js';
import { initDb } from './db/database.js';
import { seedDatabase } from './db/seed.js';
import { startScheduler } from './services/scheduler.js';
import airportsRouter from './routes/airports.js';
import flightsRouter from './routes/flights.js';
import historyRouter from './routes/history.js';
import predictRouter from './routes/predict.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function main() {
  await initDb();
  seedDatabase();

  const app = express();

  app.use(cors({ origin: config.corsOrigin }));
  app.use(express.json());

  app.use('/api/airports', airportsRouter);
  app.use('/api', flightsRouter);
  app.use('/api/history', historyRouter);
  app.use('/api/predict', predictRouter);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', dataSource: config.dataSource });
  });

  app.use(express.static(path.join(__dirname, '../../frontend/dist')));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(__dirname, '../../frontend/dist/index.html'));
  });

  startScheduler();

  app.listen(config.port, () => {
    console.log(`Backend running on http://localhost:${config.port}`);
  });
}

main().catch(console.error);
