import { Router } from 'express';
import { all } from '../db/query.js';

const router = Router();

router.get('/explore', async (req, res) => {
  try {
    const month = (req.query.month as string) || new Date().toISOString().slice(0, 7);

    const rows = all(`
      SELECT r.origin, r.destination, s.price, s.currency
      FROM routes r
      LEFT JOIN price_snapshots s ON s.id = (
        SELECT MAX(id) FROM price_snapshots
        WHERE route_id = r.id AND price > 0 AND flights_json LIKE '%google_flights%'
      )
      WHERE s.price IS NOT NULL
      ORDER BY r.origin, r.destination
    `) as { origin: string; destination: string; price: number; currency: string }[];

    const results = rows.map(r => ({
      origin: r.origin,
      destination: r.destination,
      price: r.price,
      currency: r.currency,
    }));

    res.json({ month, results });
  } catch (err) {
    res.status(500).json({ error: 'Explore failed', details: String(err) });
  }
});

router.get('/top', (req, res) => {
  const limit = parseInt(req.query.limit as string) || 20;

  const rows = all(`
    SELECT r.id as route_id, r.origin, r.destination, s.price, s.currency, s.scraped_at
    FROM price_snapshots s
    JOIN routes r ON r.id = s.route_id
    WHERE s.id IN (
      SELECT MAX(id) FROM price_snapshots
      WHERE price > 0 AND flights_json LIKE '%google_flights%'
      GROUP BY route_id
    )
    ORDER BY s.price ASC
    LIMIT ?
  `, [limit]);

  res.json(rows);
});

export default router;
