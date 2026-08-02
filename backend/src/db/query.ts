let db: any = null;
let saveFn: (() => void) | null = null;

export function setDb(database: any, save: () => void) {
  db = database;
  saveFn = save;
}

export function run(sql: string, params?: any[]): void {
  db.run(sql, params);
  saveFn?.();
}

export function exec(sql: string): void {
  db.exec(sql);
  saveFn?.();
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
