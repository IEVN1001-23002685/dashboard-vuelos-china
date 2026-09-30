import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { all } from '../db/query.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const DAYS_MIN = 1;
export const DAYS_MAX = 90;
export const DAYS_DEFAULT = 30;

export function clampDays(valor: unknown): number {
  const n = typeof valor === 'number' ? valor : parseInt(String(valor ?? ''), 10);
  if (!Number.isFinite(n)) return DAYS_DEFAULT;
  return Math.min(DAYS_MAX, Math.max(DAYS_MIN, Math.trunc(n)));
}

export interface PredictionPoint {
  ds: string
  yhat: number
  yhat_lower: number
  yhat_upper: number
}

export interface PredictionResult {
  points: PredictionPoint[]
  isMock: boolean
  reason?: string
}

// spawnSync bloquea el event loop hasta 30s por peticion: con una sola
// peticion a /api/predict el servidor entero deja de responder. Ademas cada
// llamada lanza un interprete de Python, asi que hace falta limitar la tasa.
function runPython(scriptPath: string, payload: unknown, timeoutMs: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const proc = spawn('python3', [scriptPath], { stdio: ['pipe', 'pipe', 'pipe'] });

    let stdout = '';
    let stderr = '';
    let settled = false;

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      proc.kill('SIGKILL');
      reject(new Error(`predict.py excedio ${timeoutMs}ms`));
    }, timeoutMs);

    proc.stdout.on('data', d => { stdout += d.toString(); });
    proc.stderr.on('data', d => { stderr += d.toString(); });

    proc.on('error', err => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(err);
    });

    proc.on('close', code => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (code === 0) {
        resolve(stdout);
      } else {
        reject(new Error(stderr || `predict.py salio con codigo ${code}`));
      }
    });

    proc.stdin.end(JSON.stringify(payload));
  });
}

export async function getPrediction(routeId: number, days: number = DAYS_DEFAULT): Promise<PredictionResult> {
  const dias = clampDays(days);

  const rows = all(
    'SELECT scraped_at, price FROM price_snapshots WHERE route_id = ? ORDER BY scraped_at ASC',
    [routeId]
  ) as { scraped_at: string; price: number }[];

  if (rows.length < 7) {
    return {
      points: mockPrediction(rows, dias),
      isMock: true,
      reason: `Solo hay ${rows.length} snapshots; Prophet necesita al menos 7`,
    };
  }

  // predict.py espera las claves 'ds' e 'y'.
  const history = rows.map(r => ({ ds: r.scraped_at, y: r.price }));
  const scriptPath = path.join(__dirname, '..', '..', 'predictor', 'predict.py');

  if (!fs.existsSync(scriptPath)) {
    return { points: mockPrediction(rows, dias), isMock: true, reason: 'predict.py no encontrado' };
  }

  try {
    const stdout = await runPython(scriptPath, { history, days: dias }, 30000);
    const puntos = JSON.parse(stdout);
    if (!Array.isArray(puntos) || puntos.length === 0) {
      return { points: mockPrediction(rows, dias), isMock: true, reason: 'predict.py devolvio vacio' };
    }
    return { points: puntos, isMock: false };
  } catch (err: any) {
    console.error('Prophet fallo, se usa prediccion aproximada:', err?.message || err);
    return { points: mockPrediction(rows, dias), isMock: true, reason: 'Prophet no disponible' };
  }
}

function mockPrediction(
  history: { scraped_at: string; price: number }[],
  days: number
): PredictionPoint[] {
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
