/* Cookinary – Offline-Speicher
   Die Seite selbst kommt immer frisch aus dem Netz (sonst aus dem Speicher),
   Skripte, Styles und Bilder aus dem Speicher (sie tragen eine Versionsnummer).
   Fremde Adressen (GitHub-Sync, Gemini) laufen nie über diesen Speicher.
   Die Vorlese-Stimme liegt in einem eigenen Speicher („cookinary-voice“) und bleibt bei Updates erhalten. */
const CACHE = 'cookinary-v1';
const DEV = /^(localhost|127\.0\.0\.1)$/.test(self.location.hostname);
const SCOPE = new URL(self.registration.scope);

// Alle Dateien, die eine Version der Seite braucht
async function precache(html) {
  const c = await caches.open(CACHE);
  const urls = new Set(['manifest.webmanifest', 'img/icon-192.png']);
  (html.match(/(?:src|href)="([^"#:]+)"/g) || []).forEach(m => urls.add(m.replace(/^(src|href)="/, '').replace(/"$/, '')));
  const keep = new Set([...urls].map(u => new URL(u, SCOPE).href));
  await Promise.all([...urls].map(u => c.match(new URL(u, SCOPE).href).then(hit => hit ? null : fetch(u, { cache: 'no-cache' }).then(r => r.ok ? c.put(new URL(u, SCOPE).href, r) : null)).catch(() => null)));
  // Alte Versionen von Skripten und Styles aufräumen
  for (const req of await c.keys()) if (/[?&]v=/.test(req.url) && !keep.has(req.url)) await c.delete(req);
}

self.addEventListener('install', e => {
  e.waitUntil(fetch('./', { cache: 'no-cache' }).then(r => caches.open(CACHE).then(c => c.put(SCOPE.href, r.clone())).then(() => r.text())).then(precache).catch(() => null).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && !k.startsWith('cookinary-voice')).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

const isPage = (req, url) => req.mode === 'navigate' || url.href === SCOPE.href || url.pathname === SCOPE.pathname + 'index.html';

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || !url.pathname.startsWith(SCOPE.pathname) || url.pathname.endsWith('/sw.js')) return;
  if (isPage(req, url)) {
    // Netz zuerst – bei Erfolg die neue Version samt Dateien merken
    e.respondWith(fetch(req).then(r => {
      if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(SCOPE.href, copy.clone())).then(() => copy.text()).then(precache).catch(() => null)); }
      return r;
    }).catch(() => caches.match(SCOPE.href).then(hit => hit || new Response('<h1>Offline</h1><p>Cookinary war auf diesem Gerät noch nie geöffnet.</p>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } }))));
    return;
  }
  if (DEV) { e.respondWith(fetch(req).catch(() => caches.match(req))); return; }
  // Speicher zuerst, sonst Netz (und merken)
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
    if (r.ok && r.type === 'basic') { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(req, copy))); }
    return r;
  })));
});

// Klick auf eine Erinnerung öffnet Cookinary beim Teig
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const target = new URL((e.notification.data && e.notification.data.url) || './', SCOPE).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
    const w = ws.find(x => x.url.startsWith(SCOPE.href));
    if (w) { w.navigate(target).catch(() => null); return w.focus(); }
    return self.clients.openWindow(target);
  }));
});
