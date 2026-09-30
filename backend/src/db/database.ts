import initSqlJs from 'sql.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { config } from '../config.js';
import { setDb } from './query.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbDir = path.dirname(config.dbPath);

function ensureDir() {
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }
}

export async function initDb() {
  ensureDir();
  const SQL = await initSqlJs();

  let db: any;

  if (fs.existsSync(config.dbPath)) {
    try {
      const buffer = fs.readFileSync(config.dbPath);
      db = new SQL.Database(buffer);
      // new Database() no valida las paginas: el fallo aparece despues, en el
      // primer statement que toca los datos ("database disk image is malformed").
      // integrity_check recorre el archivo entero y devuelve 'ok' si es sano.
      const chequeo = db.exec('PRAGMA integrity_check');
      const resultado = chequeo[0]?.values?.[0]?.[0];
      if (resultado && resultado !== 'ok') {
        throw new Error(String(resultado).split('\n')[0]);
      }
    } catch (err: any) {
      console.error(
        `Base de datos corrupta (${config.dbPath}: ${err.message}). Se regenera desde cero; ` +
          'los precios historicos se perderan.'
      );
      try {
        fs.unlinkSync(config.dbPath);
      } catch {
        /* si no se puede borrar, se intentara sobreescribir con un archivo nuevo */
      }
      db = new SQL.Database();
    }
  } else {
    db = new SQL.Database();
  }

  db.run('PRAGMA foreign_keys = ON');

  const schemaPath = path.join(__dirname, 'schema.sql');
  const schema = fs.readFileSync(schemaPath, 'utf-8');
  db.run(schema);

  // Migraciones ligeras, despues de aplicar el esquema: CREATE TABLE IF NOT
  // EXISTS no altera tablas ya existentes, asi que las columnas nuevas se
  // anaden aqui. Solo se pide table_info de tablas que el schema ya creo.
  const columnas = db.exec('PRAGMA table_info(price_snapshots)')[0]?.values?.map((v: any) => v[1]) ?? [];
  if (columnas.length > 0 && !columnas.includes('flight_date')) {
    db.run('ALTER TABLE price_snapshots ADD COLUMN flight_date TEXT');
    console.log('Migracion: price_snapshots.flight_date anadida');
  }
  db.run('CREATE INDEX IF NOT EXISTS idx_snapshots_flight_date ON price_snapshots(flight_date)');

  setDb(db, () => {
    ensureDir();
    const data = db.export();
    // Escritura atomica: antes se escribia el archivo final en el sitio. Si el
    // proceso moria a mitad (SIGTERM durante un scrape) el .db quedaba truncado
    // y el siguiente arranque fallaba con "database disk image is malformed".
    const tmp = `${config.dbPath}.tmp`;
    fs.writeFileSync(tmp, Buffer.from(data));
    fs.renameSync(tmp, config.dbPath);
  });
}
