/* Tau — service worker: la app funciona sin conexión y avisa cuando hay una versión nueva.
   Todo está en la misma carpeta; la app no se conecta a ningún servidor externo.
   IMPORTANTE: en cada versión nueva hay que cambiar VERSION; así el móvil detecta la actualización. */
'use strict';

const VERSION = 'tau-2.2.1';
// Imprescindibles: si falta alguno, la instalación del modo sin conexión falla y se reintenta.
const CORE = ['./', './index.html', './styles.css', './app.js', './theme.js', './manifest.webmanifest'];
// Opcionales: si alguno falta en el servidor, la app sigue funcionando.
const EXTRA = ['./jakarta-latin.woff2', './jakarta-latin-ext.woff2', './icon.svg', './grano.svg', './tau-favicon-48.png',
               './tau-icon-192.png', './tau-icon-512.png', './tau-maskable-512.png', './tau-apple-180.png'];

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
    // La versión nueva espera a que el usuario pulse «Actualizar».
    // Excepciones: primera instalación, o si viene de una versión anterior a la 1.4 (que no sabía avisar).
    const keys = await caches.keys();
    const legacy = keys.some((k) => /^tau-1\.[0-3]\./.test(k));
    if (!self.registration.active || legacy) await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  const msg = event.data || {};
  if (msg.type === 'SKIP_WAITING') self.skipWaiting();
  else if (msg.type === 'GET_VERSION' && event.ports[0]) event.ports[0].postMessage({ version: VERSION });
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/sw.js')) return;

  // Se sirve siempre la copia de esta versión: así la app no mezcla archivos de versiones distintas.
  // Los archivos nuevos llegan con la siguiente versión, cuando el usuario pulsa «Actualizar».
  event.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const isNav = req.mode === 'navigate';
    const cached = await cache.match(req, { ignoreSearch: true }) ||
      (isNav ? await cache.match('./index.html') : undefined);
    if (cached) return cached;
    try {
      const res = await fetch(req);
      if (res.ok && res.type === 'basic') cache.put(req, res.clone());
      return res;
    } catch (e) {
      return new Response('Sin conexión', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    }
  })());
});
