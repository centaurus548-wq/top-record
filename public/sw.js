/* Top-Record service worker (Revisi 9) — membuat aplikasi bisa di-install
 * ke home screen HP dan tetap terbuka (shell) walau koneksi lambat.
 * API selalu network-first agar data kasir selalu segar; aset statis cache-first. */
const CACHE = 'top-record-v1'

self.addEventListener('install', () => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
      await self.clients.claim()
    })()
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return

  // API: jangan pernah di-cache — data kasir harus segar
  if (url.pathname.startsWith('/api/')) return

  // Aset statis: cache-first
  if (
    url.pathname.startsWith('/_next/static/') ||
    url.pathname === '/manifest.webmanifest' ||
    url.pathname.startsWith('/icons/')
  ) {
    event.respondWith(
      caches.open(CACHE).then(async (cache) => {
        const hit = await cache.match(req)
        if (hit) return hit
        const res = await fetch(req)
        if (res && res.ok) cache.put(req, res.clone())
        return res
      })
    )
    return
  }

  // Halaman: network-first, fallback ke cache saat offline
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          caches.open(CACHE).then((c) => c.put(req, res.clone()))
        }
        return res
      })
      .catch(() => caches.match(req).then((hit) => hit || Response.error()))
  )
})
