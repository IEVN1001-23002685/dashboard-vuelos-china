CREATE TABLE IF NOT EXISTS airports (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  city TEXT NOT NULL,
  country TEXT NOT NULL,
  region TEXT
);

CREATE TABLE IF NOT EXISTS routes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  origin TEXT NOT NULL REFERENCES airports(code),
  destination TEXT NOT NULL REFERENCES airports(code),
  UNIQUE(origin, destination)
);

CREATE TABLE IF NOT EXISTS price_snapshots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  route_id INTEGER NOT NULL REFERENCES routes(id),
  price INTEGER NOT NULL,
  currency TEXT DEFAULT 'MXN',
  flights_json TEXT,
  -- Fecha de vuelo (YYYY-MM-DD). Antes no se guardaba y el scheduler la perdia:
  -- sin ella no se puede filtrar por mes de salida.
  flight_date TEXT,
  scraped_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS scrape_config (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  route_id INTEGER NOT NULL REFERENCES routes(id),
  priority INTEGER DEFAULT 0,
  enabled INTEGER DEFAULT 1,
  last_scraped TEXT,
  UNIQUE(route_id)
);

CREATE INDEX IF NOT EXISTS idx_snapshots_route ON price_snapshots(route_id);
CREATE INDEX IF NOT EXISTS idx_snapshots_date ON price_snapshots(scraped_at);
-- El indice de flight_date lo crea database.ts DESPUES de la migracion: en una
-- base vieja la columna aun no existe y este CREATE INDEX fallaria.
