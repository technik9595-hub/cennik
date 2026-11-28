/* Cennik WZ 2 – praca offline. Zmień VERSION przy każdej aktualizacji plików – aplikacja zapyta: Zaktualizuj / Anuluj. */
const VERSION = 'cwz2-v11';
const LEGACY = ['cwz2-v1', 'cwz2-v2', 'cwz2-v3', 'cwz2-v4', 'cwz2-v5', 'cwz2-v6', 'cwz2-v7', 'cwz2-v8', 'cwz2-v9'];
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];
const LIBS = [
  'https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'
];
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    await c.addAll(CORE.map((u) => new Request(u, {cache: 'reload'})));
    await Promise.all(LIBS.map(async (u) => { try { const r = await fetch(u, {mode: 'cors'}); if (r.ok) await c.put(u, r); } catch (err) {} }));
    /* starsze wersje strony nie mają okienka „Zaktualizuj” – wtedy aktualizuj od razu */
    const keys = await caches.keys();
    if (keys.some((k) => LEGACY.includes(k))) self.skipWaiting();
  })());
});
self.addEventListener('message', (e) => { if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSION) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  e.respondWith((async () => {
    const c = await caches.open(VERSION);
    const hit = await c.match(req, {ignoreSearch: true});
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res.ok && (new URL(req.url).origin === location.origin || LIBS.includes(req.url))) c.put(req, res.clone());
      return res;
    } catch (err) {
      if (req.mode === 'navigate') return (await c.match('./index.html')) || Response.error();
      return Response.error();
    }
  })());
});
