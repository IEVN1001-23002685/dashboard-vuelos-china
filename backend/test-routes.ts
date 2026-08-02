import { initDb } from './src/db/database.js';
import { all, run, get } from './src/db/query.js';
import { mexicoAirports, chinaAirports } from './src/db/airports-data.js';
import { FlightData, Passengers, createFilter, getFlightsFromFilter } from 'google-flights-ts';

const DELAY_MS = 3000;
const DATE = '2026-09-15';

function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function parsePrice(priceStr: string): number {
  const cleaned = priceStr.replace(/[^0-9]/g, '');
  return parseInt(cleaned, 10) || 0;
}

async function searchFlights(origin: string, destination: string): Promise<{ hasFlights: boolean; cheapestPrice: number; flightCount: number }> {
  const flightData = new FlightData({
    date: DATE,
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
      mode: 'local',
      data_source: 'html',
    });

    if (!result || !result.flights || result.flights.length === 0) {
      return { hasFlights: false, cheapestPrice: 0, flightCount: 0 };
    }

    const prices = result.flights
      .map((f: any) => parsePrice(f.price || '0'))
      .filter((p: number) => p > 0);

    const cheapestPrice = prices.length > 0 ? Math.min(...prices) : 0;

    return {
      hasFlights: true,
      cheapestPrice,
      flightCount: result.flights.length,
    };
  } catch (err: any) {
    if (err.message?.includes('No flights found') || err.message?.includes('No options matching')) {
      return { hasFlights: false, cheapestPrice: 0, flightCount: 0 };
    }
    throw err;
  }
}

async function main() {
  const airportCode = process.argv[2]?.toUpperCase();

  if (!airportCode) {
    console.error('Uso: npx tsx test-routes.ts <CODIGO_AEROPUERTO>');
    console.error('Ejemplo: npx tsx test-routes.ts MEX');
    process.exit(1);
  }

  const airport = mexicoAirports.find(a => a.code === airportCode);
  if (!airport) {
    console.error(`Aeropuerto "${airportCode}" no encontrado.`);
    console.error(`Aeropuertos disponibles: ${mexicoAirports.map(a => a.code).join(', ')}`);
    process.exit(1);
  }

  await initDb();

  console.log(`\n🔍 Verificando vuelos desde: ${airport.code} (${airport.city})`);
  console.log(`📅 Fecha: ${DATE}`);
  console.log(`🎯 Destinos: ${chinaAirports.length} aeropuertos chinos\n`);

  let flightsCount = 0;
  let noFlightsCount = 0;
  const destinationsWithFlights: string[] = [];
  const destinationsWithoutFlights: string[] = [];

  for (let i = 0; i < chinaAirports.length; i++) {
    const dest = chinaAirports[i];
    const progress = `[${i + 1}/${chinaAirports.length}]`;

    console.log(`${progress} ${airport.code} → ${dest.code} (${dest.city})`);
    console.log('─'.repeat(50));

    const result = await searchFlights(airport.code, dest.code);

    if (result.hasFlights && result.cheapestPrice > 0) {
      flightsCount++;
      destinationsWithFlights.push(dest.code);

      // Buscar o crear ruta
      let route = get('SELECT id FROM routes WHERE origin = ? AND destination = ?', [airport.code, dest.code]);
      if (!route) {
        run('INSERT INTO routes (origin, destination) VALUES (?, ?)', [airport.code, dest.code]);
        route = get('SELECT id FROM routes WHERE origin = ? AND destination = ?', [airport.code, dest.code]);
      }

      // Guardar snapshot
      run(
        'INSERT INTO price_snapshots (route_id, price, currency, flights_json) VALUES (?, ?, ?, ?)',
        [route.id, result.cheapestPrice, 'MXN', JSON.stringify({ flightCount: result.flightCount, source: 'google_flights' })]
      );

      console.log(`  ✅ ${result.flightCount} vuelos encontrados`);
      console.log(`  💰 Más barato: MX$${result.cheapestPrice.toLocaleString()}`);
      console.log(`  💾 Guardado en DB\n`);
    } else {
      noFlightsCount++;
      destinationsWithoutFlights.push(dest.code);
      console.log(`  ❌ Sin vuelos\n`);
    }

    if (i < chinaAirports.length - 1) {
      await sleep(DELAY_MS);
    }
  }

  console.log('━'.repeat(50));
  console.log(`📊 RESUMEN ${airport.code}`);
  console.log('━'.repeat(50));
  console.log(`  ✅ Con vuelos: ${flightsCount}/${chinaAirports.length}`);
  console.log(`  ❌ Sin vuelos: ${noFlightsCount}/${chinaAirports.length}`);

  if (destinationsWithoutFlights.length > 0) {
    console.log(`  🚫 Destinos sin vuelos: ${destinationsWithoutFlights.join(', ')}`);
  }

  console.log(`  💾 ${flightsCount} registros guardados en DB`);
  console.log('━'.repeat(50));
  console.log('');
}

main().catch(err => {
  console.error('Error fatal:', err);
  process.exit(1);
});
