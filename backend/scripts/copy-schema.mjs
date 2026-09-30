// Copia schema.sql a dist/db/. Antes el build hacia esto con `cp -r`, que solo
// funciona en Linux: en Windows (y en el `npm run build` de un dev) fallaba.
import { cpSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = dirname(dirname(fileURLToPath(import.meta.url)));
const destino = join(raiz, 'dist', 'db');

mkdirSync(destino, { recursive: true });
cpSync(join(raiz, 'src', 'db', 'schema.sql'), join(destino, 'schema.sql'));

console.log('schema.sql copiado a dist/db/');
