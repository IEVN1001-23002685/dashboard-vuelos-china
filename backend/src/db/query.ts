let db: any = null;
let saveFn: (() => void) | null = null;
let enCurso = false;

export function setDb(database: any, save: () => void) {
  db = database;
  saveFn = save;
}

export function run(sql: string, params?: any[]): void {
  db.run(sql, params);
  saveFn?.();
}

// sql.js vive en memoria: saveFn() exporta y reescribe el archivo entero.
// Sin agrupar, un seed de miles de INSERTs escribe el archivo miles de veces.
export function transaction<T>(fn: () => T): T {
  const enTransaccion = enCurso;
  if (!enTransaccion) {
    db.run('BEGIN');
    enCurso = true;
  }
  try {
    const resultado = fn();
    if (!enTransaccion) {
      db.run('COMMIT');
      enCurso = false;
      saveFn?.();
    }
    return resultado;
  } catch (err) {
    if (!enTransaccion) {
      db.run('ROLLBACK');
      enCurso = false;
    }
    throw err;
  }
}

// INSERT multi-fila en un solo statement, para no disparar un statement por fila.
export function runMany(sqlPrefix: string, rows: unknown[][], chunkSize = 200): void {
  transaction(() => {
    for (let i = 0; i < rows.length; i += chunkSize) {
      const lote = rows.slice(i, i + chunkSize);
      if (lote.length === 0) continue;
      const placeholders = lote.map(() => `(${lote[0].map(() => '?').join(',')})`).join(',');
      db.run(`${sqlPrefix} ${placeholders}`, lote.flat());
    }
  });
}

export function get(sql: string, params?: any[]): any {
  const stmt = db.prepare(sql);
  if (params) stmt.bind(params);
  if (stmt.step()) {
    const row = stmt.getAsObject();
    stmt.free();
    return row;
  }
  stmt.free();
  return null;
}

export function all(sql: string, params?: any[]): any[] {
  const stmt = db.prepare(sql);
  if (params) stmt.bind(params);
  const rows: any[] = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}
