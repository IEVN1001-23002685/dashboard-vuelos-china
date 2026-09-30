import { Router } from 'express';
import { get, all } from '../db/query.js';
import { getPrediction, clampDays, DAYS_DEFAULT } from '../services/predictor.js';

const router = Router();

// Cada peticion lanza un interprete de Python: sin limite, unos pocos clientes
// pueden agotar la CPU del contenedor.
const MAX_PREDICCIONES_POR_MINUTO = 10;
const fechaPeticiones = new Map<string, number[]>();

function limitarPorIp(ip: string): boolean {
  const ahora = Date.now();
  const previo = fechaPeticiones.get(ip) ?? [];
  const reciente = previo.filter(t => ahora - t < 60_000);
  if (reciente.length >= MAX_PREDICCIONES_POR_MINUTO) {
    fechaPeticiones.set(ip, reciente);
    return false;
  }
  reciente.push(ahora);
  fechaPeticiones.set(ip, reciente);
  return true;
}

// El mapa crece con cada IP distinta; se poda a partir de cierto tamaño.
function podarCache(): void {
  if (fechaPeticiones.size < 5000) return;
  const ahora = Date.now();
  for (const [ip, fechas] of fechaPeticiones) {
    const reciente = fechas.filter(t => ahora - t < 60_000);
    if (reciente.length === 0) {
      fechaPeticiones.delete(ip);
    } else {
      fechaPeticiones.set(ip, reciente);
    }
  }
}

router.get('/best-time/:origin', async (req, res) => {
  if (!limitarPorIp(req.ip || req.socket.remoteAddress || 'desconocida')) {
    podarCache();
    res.status(429).json({ error: 'Demasiadas consultas, espera un momento' });
    return;
  }

  try {
    const origin = req.params.origin.toUpperCase();

    const rows = all(`
      SELECT r.id, r.destination, s.price, s.scraped_at
      FROM price_snapshots s
      JOIN routes r ON r.id = s.route_id
      WHERE r.origin = ? AND s.id IN (SELECT MAX(id) FROM price_snapshots GROUP BY route_id)
      ORDER BY s.price ASC
    `, [origin]) as { id: number; destination: string; price: number; scraped_at: string }[];

    if (rows.length === 0) {
      res.json({ origin, recommendation: 'No hay datos suficientes' });
      return;
    }

    const cheapest = rows[0];
    const { points, isMock, reason } = await getPrediction(cheapest.id, DAYS_DEFAULT);

    // Sin puntos, prediction[0] era undefined y el reduce reventaba.
    if (points.length === 0) {
      res.json({
        origin,
        cheapest_route: { destination: cheapest.destination, current_price: cheapest.price },
        recommendation: 'No hay datos suficientes para predecir',
        isMock,
      });
      return;
    }

    const minPrediction = points.reduce((min, p) => (p.yhat < min.yhat ? p : min), points[0]);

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
      // El frontend debe avisar cuando la proyeccion no viene de Prophet.
      isMock,
      mockReason: reason,
    });
  } catch (err) {
    res.status(500).json({ error: 'Prediccion fallida', details: String(err) });
  }
});

router.get('/:routeId', async (req, res) => {
  if (!limitarPorIp(req.ip || req.socket.remoteAddress || 'desconocida')) {
    podarCache();
    res.status(429).json({ error: 'Demasiadas consultas, espera un momento' });
    return;
  }

  try {
    const routeId = parseInt(req.params.routeId, 10);
    if (!Number.isInteger(routeId) || routeId <= 0) {
      res.status(400).json({ error: 'Invalid routeId' });
      return;
    }

    const days = clampDays(req.query.days);
    const route = get('SELECT origin, destination FROM routes WHERE id = ?', [routeId]) as
      { origin: string; destination: string } | null;

    if (!route) {
      res.status(404).json({ error: 'Route not found' });
      return;
    }

    const { points, isMock, reason } = await getPrediction(routeId, days);

    res.json({
      route_id: routeId,
      origin: route.origin,
      destination: route.destination,
      days,
      prediction: points,
      isMock,
      mockReason: reason,
    });
  } catch (err) {
    res.status(500).json({ error: 'Prediccion fallida', details: String(err) });
  }
});

export default router;
