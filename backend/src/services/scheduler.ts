import cron from 'node-cron';
import { all, run } from '../db/query.js';
import { seedScrapeConfigFromRoutes } from '../db/seed.js';
import { config } from '../config.js';
import { getDataSource } from './data-source.js';
import { discoverRoutes } from '../discover-routes.js';
import { backupNow } from './backup.js';

const DATES_AHEAD = [7, 14, 21, 28];
// Pausa anti-bloqueo contra Google Flights. En modo mock no hay red: dormir 5s
// por ruta × 4 fechas haria el arranque inutilizable.
const DELAY_MS = config.dataSource === 'mock' ? 0 : 5000;

let isRunning = false;

function getFutureDates(): string[] {
  const now = new Date();
  return DATES_AHEAD.map(days => {
    const d = new Date(now);
    d.setDate(d.getDate() + days);
    return d.toISOString().split('T')[0];
  });
}

async function scrapeConfiguredRoutes(): Promise<void> {
  if (isRunning) return;
  isRunning = true;

  try {
    const routes = all(
      `SELECT r.id, r.origin, r.destination
       FROM routes r
       JOIN scrape_config sc ON r.id = sc.route_id
       WHERE sc.enabled = 1`
    ) as { id: number; origin: string; destination: string }[];

    if (routes.length === 0) {
      console.log('Scheduler: no hay rutas configuradas en scrape_config');
      return;
    }

    const source = await getDataSource();
    const dates = getFutureDates();
    let scraped = 0;
    let failed = 0;

    console.log(`Scheduler: scrapeando ${routes.length} rutas × ${dates.length} fechas`);

    for (const route of routes) {
      for (const date of dates) {
        try {
          const result = await source.searchFlights({
            origin: route.origin,
            destination: route.destination,
            date,
          });

          if (result.best_flights.length > 0) {
            const cheapest = result.best_flights.sort((a, b) => a.price - b.price)[0];
            if (cheapest && cheapest.price > 0) {
              run(
                'INSERT INTO price_snapshots (route_id, price, currency, flights_json, flight_date) VALUES (?, ?, ?, ?, ?)',
                [route.id, cheapest.price, cheapest.currency || 'MXN', JSON.stringify(result), date]
              );
              scraped++;
            }
          }

          await new Promise(r => setTimeout(r, DELAY_MS));
        } catch (err: any) {
          console.error(`Error ${route.origin}→${route.destination} (${date}): ${err.message}`);
          failed++;
        }
      }

      run('UPDATE scrape_config SET last_scraped = datetime(?) WHERE route_id = ?', [
        new Date().toISOString(),
        route.id,
      ]);
    }

    console.log(`Scheduler: ${scraped} snapshots insertados, ${failed} fallos`);
  } finally {
    isRunning = false;
  }
}

export async function startScheduler(): Promise<void> {
  if (config.dataSource === 'mock') {
    console.warn(
      '[AVISO] DATA_SOURCE=mock: los precios y predicciones son ficticios y NO sirven ' +
        'para decidir compras. Configura DATA_SOURCE=google_flights en produccion.'
    );
  }
  console.log(`Scheduler: data source = ${config.dataSource}`);

  if (config.dataSource === 'mock') {
    // discovery golpea google-flights-ts directamente, asi que saltarselo:
    // en mock se scrapean las rutas sembradas con precios ficticios.
    seedScrapeConfigFromRoutes();
    await scrapeConfiguredRoutes();
    await backupNow();
    cron.schedule(config.cronSchedule, async () => {
      console.log('Scheduler: cron disparado, iniciando scraping');
      await scrapeConfiguredRoutes();
      await backupNow();
    });
    console.log(`Scheduler: cron activo - ${config.cronSchedule}`);
    return;
  }

  const discoveryDone = await discoverRoutes();

  if (discoveryDone) {
    console.log('Scheduler: discovery completado, esperando próximo cron para scraping');
    await backupNow();
  } else {
    console.log('Scheduler: scrape_config ya configurado, ejecutando scraping inicial');
    await scrapeConfiguredRoutes();
    await backupNow();
  }

  cron.schedule(config.cronSchedule, async () => {
    console.log('Scheduler: cron disparado, iniciando scraping');
    await scrapeConfiguredRoutes();
    await backupNow();
  });

  console.log(`Scheduler: cron activo - ${config.cronSchedule}`);
}
