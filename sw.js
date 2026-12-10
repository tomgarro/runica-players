// Růnica: con internet abre siempre la última versión (red primero, 3 s de margen); sin internet, la última guardada.
const C = 'runica-v1';
self.addEventListener('install', e => { self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.endsWith('/app.json')) return;   // la versión siempre se consulta a la red
  e.respondWith(caches.open(C).then(async c => {
    const nav = r.mode === 'navigate', key = nav ? './' : r;
    const hit = await c.match(key, { ignoreSearch: true });
    const red = fetch(nav ? new Request('./', { cache: 'no-cache' }) : r).then(x => { if (x.ok) c.put(key, x.clone()); return x; });
    if (nav) return Promise.race([red, new Promise((_, no) => setTimeout(no, 3000))]).catch(() => hit || red);
    return hit || red.catch(() => hit);
  }));
});

// Avisos push (los manda el Worker de Cloudflare; el contenido viaja cifrado: t=título, c=texto, u=link)
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch (_) { }
  e.waitUntil(self.registration.showNotification(d.t || 'Růnica', { body: d.c || '', icon: 'icon-192.png', badge: 'badge-96.png', tag: d.e || 'runica', data: { u: d.u || './' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const url = new URL((e.notification.data && e.notification.data.u) || './', self.registration.scope).href;
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => { for (const c of cs) if ('focus' in c) return c.focus(); return clients.openWindow(url); }));
});
