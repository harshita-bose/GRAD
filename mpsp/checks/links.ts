// Checks every external link of the built site. Prints the dead ones. Run after `npm run build`.
import { readdirSync, readFileSync } from 'node:fs';
const urls = new Set<string>();
for (const f of readdirSync('dist', { recursive: true, encoding: 'utf8' })) if (f.endsWith('.html')) for (const m of readFileSync('dist/' + f, 'utf8').matchAll(/href="(https:[^"]+)"/g)) urls.add(m[1].replace(/&amp;/g, '&'));
let bad = 0;
await Promise.all([...urls].map(async (u) => {
  try { const r = await fetch(u, { headers: { 'user-agent': 'Mozilla/5.0 link-check' }, signal: AbortSignal.timeout(30_000) }); await r.body?.cancel(); if (!r.ok) { bad++; console.log(r.status, u); } } catch (e) { bad++; console.log('failed', u, (e as Error).message); }
}));
console.log(`links: ${urls.size} checked, ${bad} with a problem`);
