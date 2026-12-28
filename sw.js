/* Khói Bếp Nhà — chạy ngoại tuyến */
const CACHE = 'khoibep-nha-5.3.0';
const ASSETS = ['./', './index.html', './css/app.css', './js/data.js', './js/ui.js', './js/app.js', './js/app2.js', './js/sauce.js', './js/sauce-ui.js', './js/smoke.js', './js/smoke-ui.js', './js/config.js', './js/sync.js', './js/auth.js', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png', './icons/apple-touch-icon.png', './icons/favicon-32.png', './img/sm01.webp', './img/sm02.webp', './img/sm03.webp', './img/sm04.webp', './img/sm05.webp', './img/sm06.webp', './img/sm01-wide.webp', './img/logo-red.png', './img/logo-cream.png', './img/uop-ga.webp', './img/uop-be.webp', './img/uop-de.webp', './img/uop-nguyen-phan.webp'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => {
    const net = fetch(e.request).then(res => { if (res && res.ok && (new URL(e.request.url).origin === location.origin || /fonts\.(googleapis|gstatic)\.com/.test(e.request.url))) { const c = res.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); } return res; }).catch(() => hit || caches.match('./index.html'));
    return hit || net;
  }));
});
