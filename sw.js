const CACHE_NAME = 'lagerbestand-v20261222-158';

const APP_FILES = [
  './manifest.json',
  './icon-192.png',
  './',
  './index.html',
  './wochenplan.css?v=2026-11-20-tage2',
  './wochenplan.js?v=2026-11-20-tage',
  './v50.js?v=2026-11-22-seite',
  './v52.js?v=56',
  './saison.js?v=5',
  './azubi.js?v=8',
  './azubi_ot.js?v=1',
  './menu.js?v=2',
  './pixel.js?v=2',
  './erfolge.js?v=5',
  './spielwiese.js?v=2',
  './montagebericht.html?v=2026-11-29-v53c'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => Promise.all(APP_FILES.map(f => cache.add(f).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys =>
        Promise.all(
          keys
            .filter(key => key !== CACHE_NAME)
            .map(key => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

function cacheFirst(request) {
  return caches.match(request).then(cached => {
    if (cached) return cached;
    return fetch(request).then(response => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
      }
      return response;
    });
  });
}

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== 'GET' || url.origin !== self.location.origin) {
    return;
  }

  // Versionsprüfung immer direkt online abrufen.
  if (url.searchParams.has('version-check')) {
    event.respondWith(fetch(request, { cache: 'no-store' }));
    return;
  }

  // HTML direkt online abrufen, damit veröffentlichte Änderungen
  // möglichst schnell sichtbar werden. Offline: letzte Kopie.
  if (request.mode === 'navigate' || url.pathname.endsWith('/index.html')) {
    event.respondWith(
      fetch(request, { cache: 'no-store' })
        .then(response => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
          }
          return response;
        })
        .catch(() =>
          caches.match(request).then(cached =>
            cached || caches.match('./index.html')
          )
        )
    );
    return;
  }

  // V36: Vorlagen und Monteurbericht tragen eine Version in der Adresse (?v=…).
  // Eine neue Version hat eine neue Adresse, deshalb einmal laden und dann aus dem Cache.
  event.respondWith(cacheFirst(request));
});

// V53: Push-Benachrichtigungen
self.addEventListener('push', event => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch (_) { d = { title: 'Materialverwaltung', body: event.data ? event.data.text() : '' }; }
  event.waitUntil(self.registration.showNotification(d.title || 'Materialverwaltung', {
    body: d.body || '', icon: './icon-192.png', badge: './icon-192.png', data: { page: d.page || 'startseite' }, tag: d.page || 'mv'
  }));
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const page = event.notification.data?.page || 'startseite';
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) { if ('focus' in c) { c.postMessage({ v53page: page }); return c.focus(); } }
    return self.clients.openWindow('./?page=' + encodeURIComponent(page));
  }));
});
