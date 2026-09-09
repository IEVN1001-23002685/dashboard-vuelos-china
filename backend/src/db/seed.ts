import { mexicoAirports, chinaAirports } from './airports-data.js';
import { all, run } from './query.js';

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
}
