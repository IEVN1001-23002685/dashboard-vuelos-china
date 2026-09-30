import { mexicoAirports, chinaAirports } from './airports-data.js';
import { all, runMany } from './query.js';

export function seedDatabase(): void {
  const existing = all('SELECT code FROM airports');
  if (existing.length > 0) return;

  runMany(
    'INSERT OR IGNORE INTO airports (code, name, city, country, region) VALUES',
    [...mexicoAirports, ...chinaAirports].map(a => [
      a.code,
      a.name,
      a.city,
      a.country,
      a.region || null,
    ])
  );

  // Cientos de pares origen/destino: un INSERT multi-fila en vez de miles de statements.
  const rutas: unknown[][] = [];
  for (const mx of mexicoAirports) {
    for (const cn of chinaAirports) {
      rutas.push([mx.code, cn.code]);
    }
  }
  runMany('INSERT OR IGNORE INTO routes (origin, destination) VALUES', rutas);

  const airportCount = all('SELECT COUNT(*) as count FROM airports')[0].count as number;
  const routeCount = all('SELECT COUNT(*) as count FROM routes')[0].count as number;
  console.log(`Seeded ${airportCount} airports, ${routeCount} routes`);
}

// Con DATA_SOURCE=mock no se puede llamar a discoverRoutes(): discovery usa
// google-flights-ts directamente (no la data source), asi que en modo mock se
// seguian consultando Google Flights reales. Se habilitan las rutas sembradas.
export function seedScrapeConfigFromRoutes(limit = 200): void {
  const rutas = all(
    'SELECT id FROM routes ORDER BY origin, destination LIMIT ?',
    [limit]
  ) as { id: number }[];

  runMany(
    'INSERT OR IGNORE INTO scrape_config (route_id, priority, enabled) VALUES',
    rutas.map((r, i) => [r.id, i + 1, 1])
  );

  console.log(`scrape_config: ${rutas.length} rutas habilitadas`);
}
