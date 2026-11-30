import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const destination = join(root, 'generated');
const items = [
  ['index', 'web/index.html', false],
  ['gsc-manifest', 'assets/manifest.webmanifest', false],
  ['gsc-icon-48', 'assets/icon-48.png', true],
  ['gsc-icon-180', 'assets/apple-touch-icon.png', true],
  ['gsc-icon-192', 'assets/icon-192.png', true],
  ['gsc-icon-512', 'assets/icon-512.png', true],
  ['brand-logo-light', 'assets/brand/logo-light.svg', false],
  ['brand-logo-dark', 'assets/brand/logo-dark.svg', false],
  ['brand-symbol', 'assets/brand/symbol-gold.svg', false],
  ['brand-favicon', 'assets/brand/favicon.svg', false],
  ['font-manrope', 'assets/fonts/manrope.woff2', true],
  ['font-cinzel', 'assets/fonts/cinzel.woff2', true],
];
const quoted = (value) => "'" + String(value).replaceAll("'", "''") + "'";
// D1 rejects single SQL statements over ~100 KB (SQLITE_TOOBIG), and the
// frontend alone is larger than that, so each asset is written in chunks.
const CHUNK = 30000;
const statements = [
  '-- Generated from public assets only. Contains no user or financial records.',
  '-- Load this after applying database/schema.sql to a NEW EMPTY D1 database.',
];
for (const [name, filename, isBinary] of items) {
  const bytes = readFileSync(join(root, filename));
  const data = isBinary ? bytes.toString('base64') : bytes.toString('utf8');
  statements.push('INSERT INTO app_assets(name,content) VALUES(' + quoted(name)
    + ",'') ON CONFLICT(name) DO UPDATE SET content='';");
  for (let i = 0; i < data.length; i += CHUNK) {
    statements.push('UPDATE app_assets SET content=content||' + quoted(data.slice(i, i + CHUNK))
      + ' WHERE name=' + quoted(name) + ';');
  }
}
mkdirSync(destination, { recursive: true });
writeFileSync(join(destination, 'seed-assets.sql'), statements.join('\n\n') + '\n', { mode: 0o600 });
console.log('Created generated/seed-assets.sql (public UI and icons only).');
