import { Router } from 'express';
import { all } from '../db/query.js';

const router = Router();

router.get('/:routeId', (req, res) => {
  const routeId = parseInt(req.params.routeId);
  if (isNaN(routeId)) {
    res.status(400).json({ error: 'Invalid routeId' });
    return;
  }

  const rows = all(
    'SELECT scraped_at, price, currency FROM price_snapshots WHERE route_id = ? ORDER BY scraped_at ASC',
    [routeId]
  );

  res.json({ route_id: routeId, snapshots: rows });
});

export default router;
