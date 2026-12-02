// Phone notifications without a server (free plan): the app keeps the plan of
// the coming reminders in the browser cache; the open app shows those that are
// due, and on Android Chrome (installed app) the service worker also checks in
// the background (periodic sync) — the browser decides how often, so a
// notification can be late while the app is closed. The app says so plainly.
import { dueNotifications } from '../engine/alerts.js'
import { todayAlgiers, nowTimeAlgiers } from '../engine/dates.js'

const CACHE = 'fallous-notify'
const KEY = '/__fallous/notify.json'
const SYNC_TAG = 'fallous-check'

export function permissionState() {
  if (typeof window === 'undefined' || !('Notification' in window) || !('serviceWorker' in navigator)) return 'unsupported'
  return Notification.permission // 'granted' | 'denied' | 'default'
}

export async function askPermission() {
  if (permissionState() === 'unsupported') return 'unsupported'
  const r = await Notification.requestPermission()
  if (r === 'granted') await registerPeriodic()
  return r
}

async function readStore() {
  if (!('caches' in window)) return { plan: [], shown: [] }
  const res = await (await caches.open(CACHE)).match(KEY)
  return res ? res.json() : { plan: [], shown: [] }
}
async function writeStore(state) {
  if (!('caches' in window)) return
  await (await caches.open(CACHE)).put(KEY, new Response(JSON.stringify(state), { headers: { 'Content-Type': 'application/json' } }))
}

// plan entries already carry their text: { id, date, hour, title, body, to, actions }
// A reminder snoozed from the notification («تذكيري لاحقًا») keeps its new time.
export async function savePlan(plan) {
  const old = await readStore()
  const ids = new Set(plan.map((p) => p.id))
  const snoozed = Object.fromEntries(Object.entries(old.snoozed || {}).filter(([id]) => ids.has(id)))
  await writeStore({
    plan: plan.map((p) => (snoozed[p.id] ? { ...p, ...snoozed[p.id] } : p)),
    shown: (old.shown || []).filter((id) => ids.has(id)),
    snoozed,
  })
}

export async function showDue() {
  if (permissionState() !== 'granted') return 0
  const reg = await navigator.serviceWorker.getRegistration()
  if (!reg) return 0
  const state = await readStore()
  const due = dueNotifications(state.plan || [], todayAlgiers(), nowTimeAlgiers(), state.shown || [])
  for (const n of due) {
    await reg.showNotification(n.title, {
      body: n.body, tag: n.id, lang: n.lang, dir: n.dir, icon: '/icons/icon-192.png', badge: '/icons/icon-192.png',
      data: { to: n.to, id: n.id, actions: { record: n.to, show: n.to } },
      actions: n.actions || [],
    })
  }
  if (due.length) await writeStore({ ...state, shown: [...(state.shown || []), ...due.map((n) => n.id)] })
  return due.length
}

export async function registerPeriodic() {
  try {
    const reg = await navigator.serviceWorker.ready
    if (!('periodicSync' in reg)) return false
    const status = await navigator.permissions.query({ name: 'periodic-background-sync' })
    if (status.state !== 'granted') return false
    await reg.periodicSync.register(SYNC_TAG, { minInterval: 4 * 60 * 60 * 1000 })
    return true
  } catch { return false }
}

export async function backgroundSupported() {
  try {
    const reg = await navigator.serviceWorker.getRegistration()
    return Boolean(reg && 'periodicSync' in reg)
  } catch { return false }
}
