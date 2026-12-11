// Service worker: lưu trình biên dịch (khoảng 25 MB) vào bộ nhớ đệm để mỗi người chỉ tải một lần,
// và giữ bản sao trang để mở được khi mạng chập chờn.
/* global __PHIEN_BAN__, __CLANG_PHIEN_BAN__ */
const CACHE_CLANG = 'nmlt-clang-' + __CLANG_PHIEN_BAN__;
const CACHE_TRANG = 'nmlt-trang-' + __PHIEN_BAN__;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys()) if (k !== CACHE_CLANG && k !== CACHE_TRANG) await caches.delete(k);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.includes('/vendor/clang/')) {
    // Trình biên dịch: lấy từ bộ nhớ đệm trước (đổi phiên bản thì tên cache đổi).
    e.respondWith(
      (async () => {
        const c = await caches.open(CACHE_CLANG);
        const co = await c.match(e.request);
        if (co) return co;
        const r = await fetch(e.request);
        if (r.ok) c.put(e.request, r.clone());
        return r;
      })(),
    );
    return;
  }
  // Trang và dữ liệu: lấy mạng trước để luôn thấy bản mới, mất mạng thì dùng bản đã lưu.
  e.respondWith(
    (async () => {
      const c = await caches.open(CACHE_TRANG);
      try {
        const r = await fetch(e.request);
        if (r.ok) c.put(e.request, r.clone());
        return r;
      } catch (err) {
        const co = await c.match(e.request, { ignoreSearch: true });
        if (co) return co;
        throw err;
      }
    })(),
  );
});
