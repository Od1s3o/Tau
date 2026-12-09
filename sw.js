/* Tau — service worker: la app funciona sin conexión. */
'use strict';

const VERSION = 'tau-1.0.0';
const FONT_CACHE = 'tau-fonts-1';
const SHELL = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
];
const FONTS_CSS = 'https://fonts.googleapis.com/css2?family=Barlow+Semi+Condensed:wght@400;500;600&family=IBM+Plex+Sans:wght@400;500;600&family=Source+Serif+4:opsz,wght@8..60,600&display=swap';

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    await cache.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })));
    // Las fuentes se intentan guardar ya, pero si falla no impide la instalación.
    try {
      const fonts = await caches.open(FONT_CACHE);
      let css = await fonts.match(FONTS_CSS);
      if (!css) {
        const res = await fetch(FONTS_CSS);
        if (res.ok) { await fonts.put(FONTS_CSS, res.clone()); css = res; }
      }
      if (css) {
        // Archivos de letra de los subconjuntos latinos (los que usa la app).
        const text = await css.text();
        const blocks = text.match(/\/\* latin(?:-ext)? \*\/\s*@font-face\s*\{[^}]*\}/g) || [];
        const urls = blocks.map((b) => (b.match(/url\(([^)]+)\)/) || [])[1]).filter(Boolean);
        await Promise.all(urls.map(async (u) => {
          if (await fonts.match(u)) return;
          const r = await fetch(u, { mode: 'cors' });
          if (r.ok) await fonts.put(u, r);
        }));
      }
    } catch (e) { /* sin conexión durante la instalación */ }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== VERSION && k !== FONT_CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Fuentes de Google: primero la caché.
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith((async () => {
      const cache = await caches.open(FONT_CACHE);
      const hit = await cache.match(req);
      if (hit) return hit;
      try {
        const res = await fetch(req);
        if (res.ok || res.type === 'opaque') cache.put(req, res.clone());
        return res;
      } catch (e) {
        return new Response('', { status: 504 });
      }
    })());
    return;
  }

  if (url.origin !== self.location.origin) return;

  // Archivos de la app: se sirve la copia guardada y se actualiza en segundo plano.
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
