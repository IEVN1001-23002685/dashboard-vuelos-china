import cron from 'node-cron';
import { all, run } from '../db/query.js';
import { config } from '../config.js';
import { getDataSource } from './data-source.js';
import { seedDatabase } from '../db/seed.js';
import { discoverRoutes } from '../discover-routes.js';

const DATES_AHEAD = [7, 14, 21, 28];
const DELAY_MS = 5000;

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
                'INSERT INTO price_snapshots (route_id, price, currency, flights_json) VALUES (?, ?, ?, ?)',
                [route.id, cheapest.price, cheapest.currency || 'MXN', JSON.stringify(result)]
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
  seedDatabase();

  const isGoogleFlights = config.dataSource === 'google_flights';
  const hasApiKeys = !!(config.rapidApiKey || config.serpApiKey);

  if (!isGoogleFlights && !hasApiKeys) {
    console.log('Scheduler: deshabilitado (sin API keys y data source no es google_flights)');
    return;
  }

  console.log(`Scheduler: data source = ${config.dataSource}`);

  const discoveryDone = await discoverRoutes();

  if (discoveryDone) {
    console.log('Scheduler: discovery completado, esperando próximo cron para scraping');
  } else {
    console.log('Scheduler: scrape_config ya configurado, ejecutando scraping inicial');
    await scrapeConfiguredRoutes();
  }

  cron.schedule(config.cronSchedule, () => {
    console.log('Scheduler: cron disparado, iniciando scraping');
    scrapeConfiguredRoutes();
  });

  console.log(`Scheduler: cron activo - ${config.cronSchedule}`);
}
