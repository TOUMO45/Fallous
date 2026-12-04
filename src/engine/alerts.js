// Everything that needs the farmer's attention today, in one list, and the
// plan of phone notifications for the coming days. Alerts ask for a review or
// an action; they never name a disease or a treatment.
import { vaccineAlerts } from './vaccines.js'
import { feedSwitchReminders, missingDays } from './feedPlan.js'
import { mortalityStats } from './checks.js'
import { FEED_TYPES } from './feed.js'
import { addDays } from './dates.js'

const live = (list = []) => list.filter((r) => !r.voided)

export function collectAlerts({ data, engine, asOf, settings, can }) {
  const out = []
  const batches = live(data.batches).filter((b) => b.status !== 'closed' && !b.archived)
  const byId = Object.fromEntries(batches.map((b) => [b.id, b]))
  const results = engine.batches || {}

  for (const a of vaccineAlerts(batches, live(data.schedule), data.ops || [], results, asOf)) {
    const key = a.status === 'partial' ? 'vaccine.alert.partial' : `vaccine.alert.${a.kind}`
    out.push({ id: `${a.scheduleId}:${a.kind}`, key, params: a.params, severity: a.kind === 'dayBefore' ? 'info' : 'warn', batchId: a.batchId, to: `/batches/${a.batchId}?tab=health`, scheduleId: a.scheduleId })
  }
  for (const f of feedSwitchReminders(batches, asOf)) {
    const b = byId[f.batchId]
    if ((results[f.batchId]?.live ?? 0) <= 0) continue
    out.push({ id: `feed:${f.batchId}:${f.toStage}:${f.kind}`, key: 'alerts.feedSwitch', params: { batch: b.name, stage: f.toStage, n: f.dayN, when: f.kind }, severity: 'info', batchId: f.batchId, to: `/batches/${f.batchId}` })
  }
  for (const type of FEED_TYPES) {
    const s = engine.feed?.byType?.[type]
    if (!s) continue
    if (s.stockKg < 0) out.push({ id: `stock:${type}:neg`, key: 'alerts.stockNegative', params: { type }, severity: 'warn', to: '/feed' })
    else if (s.low) out.push({ id: `stock:${type}:low`, key: 'alerts.stockLow', params: { type }, severity: 'warn', to: '/feed' })
  }
  for (const b of batches) {
    const r = results[b.id]
    if (!r) continue
    if (r.status === 'conflict') out.push({ id: `conflict:${b.id}`, key: 'status.conflict', params: { batch: b.name }, severity: 'alert', batchId: b.id, to: can.owner ? '/conflicts' : `/batches/${b.id}` })
    if (r.readiness?.withdrawal?.activeUntil) out.push({ id: `wd:${b.id}`, key: 'ready.withdrawalRunning', params: { batch: b.name, until: r.readiness.withdrawal.activeUntil }, severity: 'info', batchId: b.id, to: `/batches/${b.id}?tab=health` })
    if (r.live > 0) {
      const m = mortalityStats(data.ops || [], b, asOf, settings)
      if (m.alert) out.push({ id: `mort:${b.id}`, key: 'alert.mortalityReview', params: { batch: b.name }, severity: 'alert', batchId: b.id, to: `/batches/${b.id}?tab=daily` })
      if (can.dailyEntry && missingDays(b, data.ops || [], asOf).includes(asOf)) out.push({ id: `round:${b.id}`, key: 'round.missingToday', params: { batch: b.name }, severity: 'info', batchId: b.id, to: '/round' })
    }
  }
  if (can.seesMoney && engine.debts) {
    const overdue = [...engine.debts.receivables, ...engine.debts.payables].filter((d) => d.overdue && d.dueC > 0)
    if (overdue.length) out.push({ id: 'debts', key: 'debts.overdueAlert', params: { n: overdue.length }, severity: 'warn', to: '/money' })
  }
  const rank = { alert: 0, warn: 1, info: 2 }
  return out.sort((a, b) => rank[a.severity] - rank[b.severity])
}

// Phone notifications for the next days: vaccination (day before, day of) and
// feed switches, each at the farm's hour (default 8:00 Algiers time).
export function notificationPlan({ data, engine, asOf, settings, days = 7 }) {
  const out = []
  const batches = live(data.batches).filter((b) => b.status !== 'closed' && !b.archived)
  const hour = Number(settings.notifyHour ?? 8)
  for (let i = 0; i <= days; i++) {
    const day = addDays(asOf, i)
    for (const a of vaccineAlerts(batches, live(data.schedule), data.ops || [], engine.batches || {}, day)) {
      if (a.kind === 'overdue') continue
      out.push({ id: `${a.scheduleId}:${a.kind}`, date: day, hour, key: `vaccine.alert.${a.kind}`, params: a.params, to: `/batches/${a.batchId}?tab=health` })
    }
    for (const f of feedSwitchReminders(batches, day)) {
      const b = batches.find((x) => x.id === f.batchId)
      out.push({ id: `feed:${f.batchId}:${f.toStage}:${f.kind}`, date: day, hour, key: 'alerts.feedSwitch', params: { batch: b?.name, stage: f.toStage, n: f.dayN, when: f.kind }, to: `/batches/${f.batchId}` })
    }
  }
  return out
}

export function dueNotifications(plan, today, time, shown = []) {
  const done = new Set(shown)
  const [hh] = time.split(':').map(Number)
  return plan.filter((p) => !done.has(p.id) && (p.date < today || (p.date === today && hh >= p.hour)))
}
