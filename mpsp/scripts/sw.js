// Saves the whole site in the browser, so that it works without internet.
// FILES (path -> hash of its content) is filled in by scripts/offline.ts after each build.
const FILES = /*FILES*/{};
const VERSION = /*VERSION*/'dev';
const PREFIX = 'photonics-prep-', CACHE = PREFIX + VERSION, LIST = '__files';
const scope = self.registration.scope, at = (p) => new URL(p, scope).href;

async function tell(message) {
  for (const c of await self.clients.matchAll({ includeUncontrolled: true, type: 'window' })) c.postMessage(message);
}
async function get(path) {
  for (let n = 0; ; n++) {
    try {
      const r = await fetch(at(path), { cache: 'reload' });
      if (r.ok && !r.redirected) return r;
      throw new Error(`${path}: ${r.status}`);
    } catch (e) {
      if (n === 2) throw e;
      await new Promise((ok) => setTimeout(ok, 800 * (n + 1)));
    }
  }
}
async function save() {
  const cache = await caches.open(CACHE);
  // Files that did not change since the saved version are copied, not downloaded again.
  const olds = [];
  for (const name of await caches.keys()) {
    if (!name.startsWith(PREFIX) || name === CACHE) continue;
    const c = await caches.open(name), l = await c.match(at(LIST));
    if (l) olds.push([c, await l.json()]);
  }
  const todo = Object.entries(FILES), total = todo.length;
  let done = 0, shown = -1;
  const work = async () => {
    for (let f; (f = todo.shift()); ) {
      const [path, hash] = f, url = at(path);
      if (!(await cache.match(url))) {
        const old = olds.find(([, l]) => l[path] === hash);
        await cache.put(url, (old && (await old[0].match(url))) || (await get(path)));
      }
      const p = Math.floor((100 * ++done) / total);
      if (p !== shown) { shown = p; tell({ offline: 'saving', percent: p }); }
    }
  };
  try {
    await Promise.all(Array.from({ length: 6 }, work));
    await cache.put(at(LIST), new Response(JSON.stringify(FILES), { headers: { 'Content-Type': 'application/json' } }));
  } catch (e) {
    todo.length = 0;
    tell({ offline: 'failed' });
    throw e; // the browser tries again on the next visit, and files that are already saved are kept
  }
}
self.addEventListener('install', (e) => e.waitUntil(save()));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const n of await caches.keys()) if (n.startsWith(PREFIX) && n !== CACHE) await caches.delete(n);
  await self.clients.claim();
  await tell({ offline: 'ready' });
})()));
self.addEventListener('fetch', (e) => {
  const { request } = e, url = new URL(request.url);
  if (request.method !== 'GET' || !url.href.startsWith(scope)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE), page = url.origin + url.pathname.replace(/index\.html$/, '');
    const hit = (await cache.match(page)) || (request.mode === 'navigate' && !page.endsWith('/') && (await cache.match(page + '/')));
    if (hit) return hit;
    try { return await fetch(request); } catch (err) {
      if (request.mode !== 'navigate') throw err;
      return new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Offline</title><p style="font:18px sans-serif;padding:24px">You are offline and this page is not saved. <a href="${scope}">Go to the chapters</a></p>`, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    }
  })());
});
