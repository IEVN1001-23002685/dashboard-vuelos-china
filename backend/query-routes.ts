import { initDb } from './src/db/database.js';
import { all } from './src/db/query.js';
import { mexicoAirports, chinaAirports } from './src/db/airports-data.js';

interface AirportResult {
  code: string;
  name: string;
  city: string;
  tested: number;
  withFlights: number;
  destinations: string[];
  noFlightDestinations: string[];
}

async function main() {
  await initDb();

  const filter = process.argv[2]; // --valid o --invalid

  // Obtener rutas que tienen vuelos REALES (con price_snapshots de google_flights y price > 0)
  const routesWithFlights = all(`
    SELECT DISTINCT r.origin, r.destination
    FROM routes r
    JOIN price_snapshots ps ON r.id = ps.route_id
    WHERE r.origin IN (${mexicoAirports.map(() => '?').join(',')})
    AND ps.price > 0
    AND ps.flights_json LIKE '%google_flights%'
  `, mexicoAirports.map(a => a.code)) as { origin: string; destination: string }[];

  // Agrupar por aeropuerto mexicano
  const flightMap = new Map<string, Set<string>>();
  for (const r of routesWithFlights) {
    if (!flightMap.has(r.origin)) flightMap.set(r.origin, new Set());
    flightMap.get(r.origin)!.add(r.destination);
  }

  // Construir resultados
  const results: AirportResult[] = mexicoAirports.map(airport => {
    const destinations = flightMap.get(airport.code) || new Set();
    const allDestinations = chinaAirports.map(a => a.code);
    const noFlightDestinations = allDestinations.filter(d => !destinations.has(d));

    return {
      code: airport.code,
      name: airport.name,
      city: airport.city,
      tested: allDestinations.length,
      withFlights: destinations.size,
      destinations: Array.from(destinations),
      noFlightDestinations,
    };
  });

  const valid = results.filter(r => r.withFlights > 0);
  const invalid = results.filter(r => r.withFlights === 0);

  // Output
  console.log('\n📋 RESUMEN DE RUTAS VERIFICADAS');
  console.log('━'.repeat(50));

  if (filter !== '--invalid') {
    console.log(`\n✅ AEROPUERTOS VÁLIDOS (${valid.length}):`);
    for (const r of valid.sort((a, b) => b.withFlights - a.withFlights)) {
      const noFlights = r.noFlightDestinations.length > 0
        ? ` (sin: ${r.noFlightDestinations.join(', ')})`
        : '';
      console.log(`   ${r.code} (${r.city})${' '.repeat(Math.max(0, 22 - r.city.length))}→ ${r.withFlights}/${r.tested} destinos${noFlights}`);
    }
  }

  if (filter !== '--valid') {
    console.log(`\n❌ AEROPUERTOS DESCARTADOS (${invalid.length}):`);
    for (const r of invalid) {
      console.log(`   ${r.code} (${r.city})${' '.repeat(Math.max(0, 22 - r.city.length))}→ 0/${r.tested} destinos`);
    }
  }

  console.log('\n📊 ESTADÍSTICAS:');
  console.log(`   Total aeropuertos mexicanos: ${mexicoAirports.length}`);
  console.log(`   Válidos: ${valid.length} (${Math.round(valid.length / mexicoAirports.length * 100)}%)`);
  console.log(`   Descartados: ${invalid.length} (${Math.round(invalid.length / mexicoAirports.length * 100)}%)`);

  const totalRoutes = valid.reduce((sum, r) => sum + r.withFlights, 0);
  const totalPossible = mexicoAirports.length * chinaAirports.length;
  console.log(`   Total rutas con vuelos: ${totalRoutes}/${totalPossible} (${Math.round(totalRoutes / totalPossible * 100)}%)`);
  console.log('━'.repeat(50));
  console.log('');
}

main().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
