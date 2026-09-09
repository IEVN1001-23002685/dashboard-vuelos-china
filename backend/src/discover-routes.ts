import { FlightData, Passengers, createFilter, getFlightsFromFilter } from 'google-flights-ts';
import { all, run, get } from './db/query.js';

const DELAY_MS = 5000;
const TOP_N = 20;

const PRIORITY_AIRPORTS = ['MEX', 'GDL', 'MTY', 'CUN', 'TIJ', 'QRO', 'SJD', 'PVR', 'VER', 'MLM'];

function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function parsePrice(priceStr: string): number {
  const cleaned = priceStr.replace(/[^0-9]/g, '');
  return parseInt(cleaned, 10) || 0;
}

async function searchFlights(origin: string, destination: string, date: string): Promise<number> {
  const flightData = new FlightData({
    date,
    from_airport: origin,
    to_airport: destination,
    max_stops: 2,
  });

  const filter = createFilter({
    flight_data: [flightData],
    trip: 'one-way',
    passengers: new Passengers({ adults: 1 }),
    seat: 'economy',
  });

  try {
    const result = await getFlightsFromFilter(filter, {
      currency: 'MXN',
      mode: 'common',
      data_source: 'html',
    });

    const r = result as any;
    if (!r || !r.flights || r.flights.length === 0) {
      return 0;
    }

    const prices = r.flights
      .map((f: any) => parsePrice(f.price || '0'))
      .filter((p: number) => p > 0);

    return prices.length > 0 ? Math.min(...prices) : 0;
  } catch (err: any) {
    if (err.message?.includes('No flights found') || err.message?.includes('No options matching')) {
      return 0;
    }
    throw err;
  }
}

function getTargetDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  return d.toISOString().split('T')[0];
}

export async function discoverRoutes(): Promise<boolean> {
  const existing = all('SELECT id FROM scrape_config LIMIT 1');
  if (existing.length > 0) {
    console.log('Discovery: ya existe configuración, saltando');
    return false;
  }

  const routes = all(
    `SELECT id, origin, destination FROM routes WHERE origin IN (${PRIORITY_AIRPORTS.map(() => '?').join(',')})`,
    PRIORITY_AIRPORTS
  ) as { id: number; origin: string; destination: string }[];

  const targetDate = getTargetDate();
  console.log(`Discovery: ${routes.length} rutas, fecha objetivo: ${targetDate}`);

  const results: { routeId: number; origin: string; destination: string; price: number }[] = [];

  for (let i = 0; i < routes.length; i++) {
    const route = routes[i];
    const progress = `[${i + 1}/${routes.length}]`;

    try {
      const price = await searchFlights(route.origin, route.destination, targetDate);

      if (price > 0) {
        let routeRow = get('SELECT id FROM routes WHERE origin = ? AND destination = ?', [route.origin, route.destination]);
        if (!routeRow) {
          run('INSERT INTO routes (origin, destination) VALUES (?, ?)', [route.origin, route.destination]);
          routeRow = get('SELECT id FROM routes WHERE origin = ? AND destination = ?', [route.origin, route.destination]);
        }

        run(
          'INSERT INTO price_snapshots (route_id, price, currency, flights_json) VALUES (?, ?, ?, ?)',
          [routeRow.id, price, 'MXN', JSON.stringify({ source: 'google_flights', discovery: true })]
        );

        results.push({ routeId: routeRow.id, origin: route.origin, destination: route.destination, price });
        console.log(`${progress} ${route.origin}→${route.destination}: MX$${price.toLocaleString()}`);
      } else {
        console.log(`${progress} ${route.origin}→${route.destination}: sin vuelos`);
      }
    } catch (err: any) {
      console.error(`${progress} ${route.origin}→${route.destination}: error - ${err.message}`);
    }

    if (i < routes.length - 1) {
      await sleep(DELAY_MS);
    }
  }

  if (results.length === 0) {
    console.log('Discovery: no se encontraron vuelos');
    return false;
  }

  const sorted = results.sort((a, b) => a.price - b.price);
  const top = sorted.slice(0, TOP_N);

  for (let i = 0; i < top.length; i++) {
    const r = top[i];
    run(
      'INSERT OR IGNORE INTO scrape_config (route_id, priority) VALUES (?, ?)',
      [r.routeId, i + 1]
    );
  }

  console.log(`\nDiscovery completo: ${results.length} rutas con vuelos, top ${TOP_N} guardadas en scrape_config`);
  console.log('Top rutas:');
  top.forEach((r, i) => console.log(`  ${i + 1}. ${r.origin}→${r.destination}: MX$${r.price.toLocaleString()}`));

  return true;
}
