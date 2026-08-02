import cron from 'node-cron';
import { all, run } from '../db/query.js';
import { config } from '../config.js';
import { getDataSource } from './data-source.js';
import { seedDatabase } from '../db/seed.js';

let isRunning = false;

async function scrapeAllRoutes(): Promise<void> {
  if (isRunning) return;
  isRunning = true;

  try {
    const routes = all('SELECT id, origin, destination FROM routes') as { id: number; origin: string; destination: string }[];
    const source = await getDataSource();
    const today = new Date().toISOString().split('T')[0];

    let scraped = 0;
    for (const route of routes) {
      try {
        const result = await source.searchFlights({
          origin: route.origin,
          destination: route.destination,
          date: today,
        });
        if (result.best_flights.length > 0) {
          const cheapest = result.best_flights.sort((a, b) => a.price - b.price)[0];
          run('INSERT INTO price_snapshots (route_id, price, currency, flights_json) VALUES (?, ?, ?, ?)',
            [route.id, cheapest.price, cheapest.currency, JSON.stringify(result)]);
          scraped++;
        }
        await new Promise(r => setTimeout(r, 500));
      } catch (err) {
        console.error(`Error scraping ${route.origin}→${route.destination}:`, err);
      }
    }

    console.log(`Scheduler: scraped ${scraped}/${routes.length} routes`);
  } finally {
    isRunning = false;
  }
}

export function startScheduler(): void {
  seedDatabase();

  if (config.rapidApiKey || config.serpApiKey) {
    cron.schedule(config.cronSchedule, () => {
      console.log('Scheduler: starting daily scrape');
      scrapeAllRoutes();
    });
    console.log(`Scheduler started: ${config.cronSchedule}`);
  } else {
    console.log('Scheduler: disabled (no API keys configured)');
  }
}
