import { Router } from 'express';
import { all } from '../db/query.js';

const router = Router();

const LIMIT_MAX = 100;
const LIMIT_DEFAULT = 20;

// Acepta solo YYYY-MM; cualquier otra cosa se ignora en vez de ir a la consulta.
function normalizeMonth(valor: unknown): string | null {
  const v = typeof valor === 'string' ? valor.trim() : '';
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(v) ? v : null;
}

function clampLimit(valor: unknown): number {
  const n = typeof valor === 'number' ? valor : parseInt(String(valor ?? ''), 10);
  if (!Number.isFinite(n)) return LIMIT_DEFAULT;
  return Math.min(LIMIT_MAX, Math.max(1, Math.trunc(n)));
}

router.get('/explore', (req, res) => {
  try {
    const mes = normalizeMonth(req.query.month);
    const porDefecto = new Date().toISOString().slice(0, 7);
    const mesEfectivo = mes ?? porDefecto;

    // Antes el parametro month se devolvia en la respuesta pero no se usaba en
    // el SQL: el filtro no existia. Se filtra por el mes de SALIDA (flight_date),
    // que es lo que el usuario quiere; las filas antiguas sin flight_date se
    // falling back al mes del scrape.
    const filtro = mes
      ? `AND strftime('%Y-%m', COALESCE(s.flight_date, s.scraped_at)) = ?`
      : '';
    const params = mes ? [mes] : [];

    const rows = all(`
      SELECT r.origin, r.destination, s.price, s.currency,
             COALESCE(s.flight_date, s.scraped_at) AS fecha
      FROM routes r
      LEFT JOIN price_snapshots s ON s.id = (
        SELECT MAX(id) FROM price_snapshots
        WHERE route_id = r.id AND price > 0
      )
      WHERE s.price IS NOT NULL ${filtro}
      ORDER BY r.origin, r.destination
    `, params) as { origin: string; destination: string; price: number; currency: string; fecha: string }[];

    const results = rows.map(r => ({
      origin: r.origin,
      destination: r.destination,
      price: r.price,
      currency: r.currency,
      flight_date: r.fecha,
    }));

    res.json({ month: mesEfectivo, filteredByMonth: mes !== null, results });
  } catch (err) {
    res.status(500).json({ error: 'Explore failed', details: String(err) });
  }
});

router.get('/top', (req, res) => {
  try {
    const limit = clampLimit(req.query.limit);

    const rows = all(`
      SELECT r.id as route_id, r.origin, r.destination, s.price, s.currency, s.scraped_at,
             COALESCE(s.flight_date, s.scraped_at) AS flight_date
      FROM price_snapshots s
      JOIN routes r ON r.id = s.route_id
      WHERE s.id IN (
        SELECT MAX(id) FROM price_snapshots
        WHERE price > 0
        GROUP BY route_id
      )
      ORDER BY s.price ASC
      LIMIT ?
    `, [limit]);

    res.json({ limit, results: rows });
  } catch (err) {
    res.status(500).json({ error: 'Top failed', details: String(err) });
  }
});

export default router;
