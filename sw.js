/* Tau — service worker: la app funciona sin conexión.
   Todo está en la misma carpeta; la app no se conecta a ningún servidor externo. */
'use strict';

const VERSION = 'tau-1.2.0';
// Imprescindibles: si falta alguno, la instalación del modo sin conexión falla y se reintenta.
const CORE = ['./', './index.html', './styles.css', './app.js', './theme.js', './manifest.webmanifest'];
// Opcionales: si alguno falta en el servidor, la app sigue funcionando.
const EXTRA = ['./jakarta-latin.woff2', './jakarta-latin-ext.woff2', './icon.svg', './icon-192.png',
               './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    await cache.addAll(CORE.map((u) => new Request(u, { cache: 'reload' })));
    await Promise.all(EXTRA.map(async (u) => {
      try {
        const res = await fetch(new Request(u, { cache: 'reload' }));
        if (res.ok) await cache.put(u, res);
      } catch (e) { /* archivo opcional no disponible */ }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Se sirve la copia guardada y se actualiza en segundo plano.
  event.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const isNav = req.mode === 'navigate';
    const cached = await cache.match(req, { ignoreSearch: true }) ||
      (isNav ? await cache.match('./index.html') : undefined);
    const network = fetch(req).then((res) => {
      if (res.ok && res.type === 'basic') cache.put(req, res.clone());
      return res;
    }).catch(() => undefined);
    if (cached) {
      event.waitUntil(network);
      return cached;
    }
    const res = await network;
    return res || new Response('Sin conexión', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  })());
});
