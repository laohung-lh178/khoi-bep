/* Khói Bếp Nhà — chạy ngoại tuyến */
const CACHE = 'khoibep-nha-5.6.0';
const ASSETS = ['./', './index.html', './css/app.css', './js/data.js', './js/ui.js', './js/app.js', './js/app2.js', './js/sauce.js', './js/sauce-ui.js', './js/fee-ui.js', './js/smoke.js', './js/smoke-ui.js', './js/alarm.js', './js/config.js', './js/sync.js', './js/auth.js', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png', './icons/apple-touch-icon.png', './icons/favicon-32.png', './img/sm01.webp', './img/sm02.webp', './img/sm03.webp', './img/sm04.webp', './img/sm05.webp', './img/sm06.webp', './img/sm01-wide.webp', './img/logo-red.png', './img/logo-cream.png', './img/uop-ga.webp', './img/uop-be.webp', './img/uop-de.webp', './img/uop-nguyen-phan.webp'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => {
    const net = fetch(e.request).then(res => { if (res && res.ok && (new URL(e.request.url).origin === location.origin || /fonts\.(googleapis|gstatic)\.com/.test(e.request.url))) { const c = res.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); } return res; }).catch(() => hit || caches.match('./index.html'));
    return hit || net;
  }));
});

/* Chuông báo phiếu Xông thử: thông báo đẩy từ máy chủ (kể cả khi app đã tắt) */
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { title: 'Bếp Khói Nhà', body: e.data ? e.data.text() : '' }; }
  const title = d.title || 'Bếp Khói Nhà · tới giờ';
  e.waitUntil(self.registration.showNotification(title, { body: d.body || '', tag: d.tag || d.id || 'kb-alarm', renotify: true, requireInteraction: !d.pre, vibrate: [500, 250, 500, 250, 900], icon: 'icons/icon-192.png', badge: 'icons/favicon-32.png', data: { url: d.url || '#/trial', id: d.id } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const url = (e.notification.data && e.notification.data.url) || '#/trial';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    const c = cs.find(x => x.url.startsWith(self.registration.scope));
    if (c) { c.postMessage({ type: 'alarm-open', url }); return c.focus(); }
    return self.clients.openWindow(self.registration.scope + 'index.html' + url);
  }));
});
