import { mexicoAirports, chinaAirports } from './airports-data.js';
import { all, run } from './query.js';

function seedPriceSnapshots(): void {
  const existing = all('SELECT COUNT(*) as count FROM price_snapshots')[0].count as number;
  if (existing > 0) return;

  const routes = all('SELECT id, origin, destination FROM routes') as { id: number; origin: string; destination: string }[];

  const DAYS = 30;
  const now = Date.now();
  const stmt = 'INSERT INTO price_snapshots (route_id, price, currency, scraped_at) VALUES (?, ?, ?, ?)';

  for (const route of routes) {
    const basePrice = 8000 + Math.floor(Math.random() * 22000);
    let currentPrice = basePrice;

    for (let d = DAYS - 1; d >= 0; d--) {
      const date = new Date(now - d * 86400000).toISOString().split('T')[0];
      const drift = (Math.random() - 0.48) * 1200;
      currentPrice = Math.round(Math.max(5000, Math.min(45000, currentPrice + drift)));
      currentPrice = Math.round(currentPrice / 100) * 100;
      run(stmt, [route.id, currentPrice, 'MXN', date]);
    }
  }

  const snapshotCount = all('SELECT COUNT(*) as count FROM price_snapshots')[0].count as number;
  console.log(`Seeded ${snapshotCount} mock price snapshots (${DAYS} per route)`);
}

export function seedDatabase(): void {
  const existing = all('SELECT code FROM airports');
  if (existing.length > 0) return;

  for (const a of [...mexicoAirports, ...chinaAirports]) {
    run('INSERT INTO airports (code, name, city, country, region) VALUES (?, ?, ?, ?, ?)',
      [a.code, a.name, a.city, a.country, a.region || null]);
  }

  for (const mx of mexicoAirports) {
    for (const cn of chinaAirports) {
      run('INSERT OR IGNORE INTO routes (origin, destination) VALUES (?, ?)',
        [mx.code, cn.code]);
    }
  }

  const airportCount = all('SELECT COUNT(*) as count FROM airports')[0].count as number;
  const routeCount = all('SELECT COUNT(*) as count FROM routes')[0].count as number;
  console.log(`Seeded ${airportCount} airports, ${routeCount} routes`);

  seedPriceSnapshots();
}
