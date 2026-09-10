import { initDb } from './db/database.js';
import { all, run } from './db/query.js';

async function main() {
  await initDb();

  const mockCount = (all('SELECT COUNT(*) as count FROM price_snapshots WHERE flights_json IS NULL')[0].count as number);
  const realCount = (all('SELECT COUNT(*) as count FROM price_snapshots WHERE flights_json IS NOT NULL')[0].count as number);

  console.log(`Estado actual: ${realCount} reales, ${mockCount} mock`);

  if (mockCount === 0) {
    console.log('No hay datos mock para eliminar');
    return;
  }

  run('DELETE FROM price_snapshots WHERE flights_json IS NULL');

  const remaining = (all('SELECT COUNT(*) as count FROM price_snapshots')[0].count as number);
  console.log(`Eliminados ${mockCount} registros mock. Quedan ${remaining} registros reales`);
}

main().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
