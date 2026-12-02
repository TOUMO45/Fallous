// Fallous service worker: the app opens without internet.
// - index.html: network first (so a new version arrives), cache as fallback.
// - built assets (hashed names), fonts, icons: cache first.
// Firestore keeps its own data on the phone; this file only caches the app.
const VERSION = 'fallous-v1'
const SHELL = ['/', '/index.html', '/manifest.webmanifest', '/icons/icon.svg', '/icons/icon-192.png', '/icons/icon-512.png']

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return // Firebase and other servers: not cached here

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => { caches.open(VERSION).then((c) => c.put('/index.html', res.clone())); return res })
        .catch(() => caches.match('/index.html')),
    )
    return
  }

  event.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok && (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/icons/'))) {
        const copy = res.clone()
        caches.open(VERSION).then((c) => c.put(req, copy))
      }
      return res
    })),
  )
})

// Notifications. The open app saves the plan of reminders in this cache;
// in the background (periodic sync, Android Chrome with the app installed)
// the worker shows those that are due. Opening one never marks it done.
const NOTIFY_CACHE = 'fallous-notify'
const NOTIFY_KEY = '/__fallous/notify.json'
const algiers = (d = new Date()) => ({
  date: new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Algiers', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d),
  hour: Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Algiers', hour: '2-digit', hour12: false }).format(d)) % 24,
})
async function readPlan() {
  const res = await (await caches.open(NOTIFY_CACHE)).match(NOTIFY_KEY)
  return res ? res.json() : { plan: [], shown: [] }
}
async function writePlan(state) {
  await (await caches.open(NOTIFY_CACHE)).put(NOTIFY_KEY, new Response(JSON.stringify(state), { headers: { 'Content-Type': 'application/json' } }))
}
async function showDueInBackground() {
  const state = await readPlan()
  const now = algiers()
  const shown = new Set(state.shown || [])
  const due = (state.plan || []).filter((p) => !shown.has(p.id) && (p.date < now.date || (p.date === now.date && now.hour >= p.hour)))
  for (const n of due) {
    await self.registration.showNotification(n.title, { body: n.body, tag: n.id, lang: n.lang, dir: n.dir, icon: '/icons/icon-192.png', data: { to: n.to, id: n.id, actions: { record: n.to, show: n.to } }, actions: n.actions || [] })
    shown.add(n.id)
  }
  if (due.length) await writePlan({ ...state, shown: [...shown] })
}
self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'fallous-check') event.waitUntil(showDueInBackground())
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  if (event.action === 'later') {
    // «تذكيري لاحقًا»: show it again in two hours (not done, not cancelled).
    event.waitUntil(readPlan().then((state) => {
      const id = event.notification.data?.id
      const now = algiers()
      const snooze = { date: now.date, hour: Math.min(23, now.hour + 2) }
      return writePlan({
        plan: (state.plan || []).map((p) => (p.id === id ? { ...p, ...snooze } : p)),
        shown: (state.shown || []).filter((x) => x !== id),
        snoozed: { ...(state.snoozed || {}), [id]: snooze },
      })
    }))
    return
  }
  const to = (event.action && event.notification.data?.actions?.[event.action]) || event.notification.data?.to || '/'
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      const open = list.find((c) => 'focus' in c)
      if (open) { open.navigate(to); return open.focus() }
      return self.clients.openWindow(to)
    }),
  )
})
