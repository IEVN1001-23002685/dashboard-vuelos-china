import { spawnSync } from 'child_process';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { all } from '../db/query.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export interface PredictionPoint {
  ds: string
  yhat: number
  yhat_lower: number
  yhat_upper: number
}

export function getPrediction(routeId: number, days: number = 30): PredictionPoint[] {
  const rows = all(
    'SELECT scraped_at, price FROM price_snapshots WHERE route_id = ? ORDER BY scraped_at ASC',
    [routeId]
  ) as { scraped_at: string; price: number }[];

  if (rows.length < 7) {
    return mockPrediction(rows, days);
  }

  const history = rows.map(r => ({ ds: r.scraped_at, y: r.price }));
  const scriptPath = path.join(__dirname, '..', '..', 'predictor', 'predict.py');

  if (!fs.existsSync(scriptPath)) {
    return mockPrediction(rows, days);
  }

  const result = spawnSync('python3', [scriptPath], {
    input: JSON.stringify({ history, days }),
    encoding: 'utf-8',
    timeout: 30000,
  });

  if (result.status !== 0) {
    console.error('Prophet error:', result.stderr);
    return mockPrediction(rows, days);
  }

  return JSON.parse(result.stdout);
}

function mockPrediction(history: { scraped_at: string; price: number }[], days: number): PredictionPoint[] {
  const points: PredictionPoint[] = [];
  const lastPrice = history.length > 0 ? history[history.length - 1].price : 800;
  const lastDate = history.length > 0
    ? new Date(history[history.length - 1].scraped_at)
    : new Date();

  for (let i = 1; i <= days; i++) {
    const date = new Date(lastDate);
    date.setDate(date.getDate() + i);
    const trend = Math.sin(i / 7 * Math.PI) * 50;
    const noise = (Math.random() - 0.5) * 100;
    const yhat = lastPrice + trend + noise;
    points.push({
      ds: date.toISOString().split('T')[0],
      yhat: Math.round(yhat),
      yhat_lower: Math.round(yhat - 100),
      yhat_upper: Math.round(yhat + 100),
    });
  }

  return points;
}
