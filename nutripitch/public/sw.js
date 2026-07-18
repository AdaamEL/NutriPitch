// NutriPitch — Service Worker minimal (coquille offline).
// Stratégie : network-first pour la navigation (données fraîches), avec repli
// sur le cache si hors-ligne. On ne met surtout PAS en cache les appels API/Supabase.

const CACHE = 'nutripitch-v1'
const APP_SHELL = ['/dashboard', '/weekly', '/favorites', '/chat', '/science']

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(APP_SHELL)).catch(() => {}))
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    )
  )
  self.clients.claim()
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  // Uniquement les navigations GET même origine ; jamais les API.
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  if (url.pathname.startsWith('/api')) return

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone()
          caches.open(CACHE).then((c) => c.put(request, copy)).catch(() => {})
          return res
        })
        .catch(() => caches.match(request).then((r) => r || caches.match('/dashboard')))
    )
  }
})
