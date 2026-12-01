/* Hoa Tiêu – chạy offline. Đổi số phiên bản khi cập nhật index.html để máy tải bản mới */
const V = 'qt-shell-v46';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];
const LIBS = /^https:\/\/(cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net|unpkg\.com)\//;
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('qt-shell-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    // trang chính: lấy bản mới khi có mạng, mất mạng thì dùng bản đã lưu
    if (req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('index.html')) {
      e.respondWith(fetch(req.url, { cache: 'no-cache' }).then(r => { if (!r.ok) throw 0; const cp = r.clone(); caches.open(V).then(c => c.put('./index.html', cp)); return r; })
        .catch(() => caches.match('./index.html')));
      return;
    }
    e.respondWith(caches.match(req, { ignoreSearch: true }).then(h => h || fetch(req).then(r => { const cp = r.clone(); caches.open(V).then(c => c.put(req, cp)); return r; })));
    return;
  }
  // thư viện đọc PDF / Word / Excel và font: lưu lại sau lần đầu
  if (LIBS.test(req.url)) {
    e.respondWith(caches.open('qt-libs').then(c => c.match(req).then(h => h || fetch(req).then(r => { c.put(req, r.clone()); return r; }))));
  }
  // còn lại (Apps Script, thời tiết): app tự xử lý bộ đệm
});
