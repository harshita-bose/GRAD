// Runs after the build: writes dist/sw.js with the list of all files that are saved for offline use.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, sep } from 'node:path';

const hash = (b: string | Buffer) => createHash('sha256').update(b).digest('hex').slice(0, 12);
const files: Record<string, string> = {};
for (const f of readdirSync('dist', { recursive: true, withFileTypes: true })) {
  if (!f.isFile()) continue;
  const full = join(f.parentPath, f.name), path = full.split(sep).slice(1).join('/');
  if (path === 'sw.js' || /\.(ttf|woff)$/.test(path)) continue; // every browser with offline support uses woff2
  files[path.replace(/(^|\/)index\.html$/, '$1') || './'] = hash(readFileSync(full));
}
const sorted = Object.fromEntries(Object.entries(files).sort(([a], [b]) => (a < b ? -1 : 1)));
const source = readFileSync('scripts/sw.js', 'utf8'), version = hash(source + JSON.stringify(sorted));
const out = source.replace('/*FILES*/{}', () => JSON.stringify(sorted)).replace("/*VERSION*/'dev'", `'${version}'`);
if (!out.includes(version) || out.includes('/*FILES*/')) throw new Error('offline: scripts/sw.js has changed, the list was not filled in');
writeFileSync('dist/sw.js', out);
console.log(`offline: ${Object.keys(sorted).length} files, version ${version}`);
