import { gzip, gunzip } from 'node:zlib';
import { promisify } from 'node:util';
import fs from 'node:fs';
import path from 'node:path';
import { config } from '../config.js';

const gzipAsync = promisify(gzip);
const gunzipAsync = promisify(gunzip);

const API = 'https://api.github.com';
let backingUp = false;

function enabled(): boolean {
  return Boolean(config.backup.repo && config.backup.token);
}

function headers(raw = false): Record<string, string> {
  return {
    Authorization: `Bearer ${config.backup.token}`,
    Accept: raw ? 'application/vnd.github.v3.raw' : 'application/vnd.github+json',
    'User-Agent': 'dashboard-vuelos-backup',
    'X-GitHub-Api-Version': '2022-11-28',
  };
}

export async function restoreIfMissing(): Promise<boolean> {
  if (!enabled() || fs.existsSync(config.dbPath)) return false;
  try {
    const url = `${API}/repos/${config.backup.repo}/contents/${config.backup.path}?ref=${config.backup.branch}`;
    const res = await fetch(url, { headers: headers(true) });
    if (!res.ok) return false;
    const gz = Buffer.from(await res.arrayBuffer());
    const buf = await gunzipAsync(gz);
    fs.mkdirSync(path.dirname(config.dbPath), { recursive: true });
    fs.writeFileSync(config.dbPath, buf);
    console.log(`Backup: DB restaurada desde ${config.backup.repo}/${config.backup.path}`);
    return true;
  } catch (err) {
    console.error('Backup: fallo al restaurar:', err);
    return false;
  }
}

export async function backupNow(): Promise<void> {
  if (!enabled() || backingUp || !fs.existsSync(config.dbPath)) return;
  backingUp = true;
  try {
    const raw = fs.readFileSync(config.dbPath);
    const gz = await gzipAsync(raw);
    const url = `${API}/repos/${config.backup.repo}/contents/${config.backup.path}`;
    let sha: string | undefined;
    const getRes = await fetch(`${url}?ref=${config.backup.branch}`, { headers: headers() });
    if (getRes.ok) sha = (await getRes.json()).sha;
    const putRes = await fetch(url, {
      method: 'PUT',
      headers: { ...headers(), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: `backup: ${new Date().toISOString()}`,
        content: gz.toString('base64'),
        branch: config.backup.branch,
        ...(sha ? { sha } : {}),
      }),
    });
    if (!putRes.ok) console.error(`Backup: PUT fallo ${putRes.status} ${await putRes.text()}`);
    else console.log('Backup: DB subida a GitHub');
  } catch (err) {
    console.error('Backup: fallo al subir:', err);
  } finally {
    backingUp = false;
  }
}

export function startBackupSchedule(): void {
  if (!enabled()) {
    console.log('Backup: deshabilitado (faltan BACKUP_REPO/BACKUP_TOKEN)');
    return;
  }
  const ms = config.backup.intervalHours * 3600_000;
  setInterval(() => { void backupNow(); }, ms);
  console.log(`Backup: cada ${config.backup.intervalHours}h`);
}