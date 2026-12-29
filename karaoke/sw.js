/* เปิดให้ใช้ CPU หลายคอร์บน GitHub Pages ใช้เฉพาะเครื่องที่ไม่มี WebGPU */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (!r.status || r.type === 'opaque' || r.type === 'opaqueredirect') return r;
    const h = new Headers(r.headers);
    h.set('Cross-Origin-Embedder-Policy', 'credentialless'); h.set('Cross-Origin-Opener-Policy', 'same-origin'); h.set('Cross-Origin-Resource-Policy', 'same-origin');
    return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h });
  }));
});
