// Is a batch commercially ready to sell? Each point shown on its own
// (requirements §12): age against the target, weight against the target,
// medicine withdrawal, open health notes. Never «جاهز للذبح»: the app gives
// no fitness-for-slaughter certificate.
import { dayN, todayAlgiers } from './dates.js'
import { lastAvgBefore } from './performance.js'

const pad = (n) => String(n).padStart(2, '0')
function wallTime(date, time) {
  const [h, m] = (time || '23:59').split(':').map(Number)
  return Date.UTC(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10), h, m)
}
function fmt(ms) {
  const d = new Date(ms)
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`
}

// End of the withdrawal period, counted from the last ACTUAL use (date and,
// if known, time; otherwise the end of that day).
export function withdrawalEnd(t) {
  const w = t.withdrawal
  if (!w || w.value == null || w.value === '' || !t.lastUseDate) return { until: null, unknown: true }
  const hours = w.unit === 'hours' ? Number(w.value) : Number(w.value) * 24
  return { until: fmt(wallTime(t.lastUseDate, t.lastUseTime) + hours * 3600000), unknown: false }
}

export function readiness({ batch, result, weights = [], treatments = [], healthNotes = [], settings = {}, asOf = todayAlgiers() }) {
  const labels = []
  const n = dayN(batch, asOf)
  const [winStart] = settings.readinessWindow || [35, 45]
  let ageState = 'unknown'
  if (n != null) {
    if (batch.targetDay) ageState = n >= batch.targetDay ? 'reached' : n >= batch.targetDay - 3 ? 'near' : 'before'
    else ageState = n >= winStart ? 'near' : 'before'
  }
  if (ageState === 'near' || ageState === 'reached') labels.push('ready.nearTarget')

  const last = lastAvgBefore(weights.filter((w) => w.batchId === batch.id), asOf)
  let weightState = 'insufficient'
  if (last && batch.targetWeightG) weightState = last.avgG >= batch.targetWeightG ? 'reached' : 'below'
  if (weightState === 'reached') labels.push('ready.weightReached')
  if (weightState === 'insufficient') labels.push('ready.weightUnknown')

  const now = `${asOf}T00:00`
  const mine = treatments.filter((t) => t.batchId === batch.id && !t.voided)
  const ends = mine.map((t) => ({ id: t.id, product: t.product, ...withdrawalEnd(t) }))
  const running = ends.filter((e) => e.until && e.until >= now)
  const unknownCount = ends.filter((e) => e.unknown).length
  const activeUntil = running.length ? running.map((e) => e.until).sort().at(-1) : null
  if (activeUntil) labels.push('ready.withdrawalRunning')
  if (unknownCount) labels.push('ready.checkWithdrawal')

  const openNotes = healthNotes.filter((h) => h.batchId === batch.id && h.needsReview && !h.resolvedAt && !h.voided)
  if (openNotes.length) labels.push('ready.healthReview')

  return {
    age: { dayN: n, targetDay: batch.targetDay || null, window: settings.readinessWindow, state: ageState },
    weight: { lastAvgG: last?.avgG ?? null, lastDate: last?.date ?? null, targetG: batch.targetWeightG || null, state: weightState },
    withdrawal: { activeUntil, unknownCount, items: running.map((e) => ({ id: e.id, product: e.product, until: e.until })), unknownItems: ends.filter((e) => e.unknown).map((e) => ({ id: e.id, product: e.product })) },
    health: { openNotes },
    labels,
    live: result?.live ?? null,
  }
}

// Shown in the sale form: a withdrawal still running on the sale date, or one
// whose length is unknown.
export function saleWithdrawalWarning(r, saleDate) {
  const w = r?.withdrawal
  if (!w) return null
  const until = w.activeUntil && w.activeUntil >= `${saleDate}T00:00` ? w.activeUntil : null
  if (!until && !w.unknownCount) return null
  return { until, items: w.items.filter((i) => i.until >= `${saleDate}T00:00`), unknown: w.unknownCount, unknownItems: w.unknownItems || [] }
}
