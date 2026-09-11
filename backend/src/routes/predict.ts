import { Router } from 'express';
import { get, all } from '../db/query.js';
import { getPrediction } from '../services/predictor.js';

const router = Router();

router.get('/best-time/:origin', (req, res) => {
  const origin = req.params.origin.toUpperCase();

  const rows = all(`
    SELECT r.id, r.destination, s.price, s.scraped_at
    FROM price_snapshots s
    JOIN routes r ON r.id = s.route_id
    WHERE r.origin = ? AND s.id IN (SELECT MAX(id) FROM price_snapshots GROUP BY route_id)
    ORDER BY s.price ASC
  `, [origin]) as any[];

  if (rows.length === 0) {
    res.json({ origin, recommendation: 'No hay datos suficientes' });
    return;
  }

  const cheapest = rows[0];
  const prediction = getPrediction(cheapest.id, 30);
  const minPrediction = prediction.reduce((min, p) => p.yhat < min.yhat ? p : min, prediction[0]);

  res.json({
    origin,
    cheapest_route: {
      destination: cheapest.destination,
      current_price: cheapest.price,
    },
    predicted_best_day: minPrediction.ds,
    predicted_best_price: Math.round(minPrediction.yhat),
    recommendation: cheapest.price <= minPrediction.yhat
      ? 'El precio actual es bueno, considera comprar ahora'
      : `Se espera mejor precio alrededor del ${minPrediction.ds}`,
  });
});

router.get('/:routeId', (req, res) => {
  const routeId = parseInt(req.params.routeId);
  if (isNaN(routeId)) {
    res.status(400).json({ error: 'Invalid routeId' });
    return;
  }

  const days = parseInt(req.query.days as string) || 30;
  const route = get('SELECT origin, destination FROM routes WHERE id = ?', [routeId]) as any;

  if (!route) {
    res.status(404).json({ error: 'Route not found' });
    return;
  }

  const prediction = getPrediction(routeId, days);

  res.json({
    route_id: routeId,
    origin: route.origin,
    destination: route.destination,
    days,
    prediction,
  });
});

export default router;
