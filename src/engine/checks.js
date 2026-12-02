// Checks on entries. Impossible → refused (checkCount). Unusual → the person
// is asked «هل أنت متأكد؟» and may still save (unusual*). Never a diagnosis.

export function checkCount({ count, live }) {
  const n = Number(count)
  if (!(n > 0)) return 'count.err.zero'
  if (!Number.isInteger(n)) return 'count.err.whole'
  if (live != null && n > live) return 'count.err.overLive'
  return null
}

const mean = (list) => list.reduce((s, x) => s + x, 0) / list.length

export function unusualMortality({ count, recentDaily = [], factor = 3 }) {
  const last = recentDaily.slice(-7)
  if (last.length < 3) return null
  const m = mean(last)
  return count > Math.max(1, m) * factor ? 'hint.mortalityHigh' : null
}

export function unusualWeight({ avgG, previousAvgG }) {
  if (previousAvgG == null || avgG == null) return null
  return avgG < previousAvgG ? 'hint.weightDrop' : null
}

export function unusualFeedIssue({ kg, dailyIssues = [], factor = 3 }) {
  const last = dailyIssues.slice(-7)
  if (last.length < 3) return null
  return kg > mean(last) * factor ? 'hint.feedHigh' : null
}

// Deaths of one batch up to asOf: today (by period), whole cycle by period,
// cumulative % of received, today's rate on the birds alive at the start of
// the day, a daily series, and whether the farm's alert threshold is passed.
export function mortalityStats(ops, batch, asOf, { mortalityAlertPct = 1 } = {}) {
  const mine = ops.filter((o) => o.batchId === batch.id && !o.voided && o.date <= asOf)
  const deaths = mine.filter((o) => o.type === 'mortality')
  const out = { today: 0, todayBy: { day: 0, night: 0, unknown: 0 }, day: 0, night: 0, unknown: 0, total: 0 }
  const byDate = new Map()
  for (const d of deaths) {
    const p = ['day', 'night'].includes(d.period) ? d.period : 'unknown'
    const n = Number(d.count) || 0
    out[p] += n
    out.total += n
    if (d.date === asOf) { out.today += n; out.todayBy[p] += n }
    const row = byDate.get(d.date) || { date: d.date, day: 0, night: 0, unknown: 0 }
    row[p] += n
    byDate.set(d.date, row)
  }
  const goneBefore = mine
    .filter((o) => o.date < asOf && ['mortality', 'sale', 'exit'].includes(o.type))
    .reduce((s, o) => s + (Number(o.count) || 0), 0)
  const liveAtStart = (Number(batch.received) || 0) - goneBefore
  out.cumulativePct = batch.received > 0 ? (out.total / batch.received) * 100 : null
  out.dailyRatePct = liveAtStart > 0 ? (out.today / liveAtStart) * 100 : null
  out.alert = out.dailyRatePct != null && out.dailyRatePct > Number(mortalityAlertPct)
  out.alertKey = out.alert ? 'alert.mortalityReview' : null
  out.series = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date))
  out.recentDaily = recentDailyTotals(deaths, batch, asOf)
  return out
}

// Deaths per day for the 7 days before asOf (days with none count as 0, from
// the reception on) — the history used by unusualMortality.
function recentDailyTotals(deaths, batch, asOf) {
  const totals = []
  for (let i = 7; i >= 1; i--) {
    const d = new Date(Date.parse(`${asOf}T00:00:00Z`) - i * 86400000).toISOString().slice(0, 10)
    if (batch.receivedDate && d < batch.receivedDate) continue
    totals.push(deaths.filter((x) => x.date === d).reduce((s, x) => s + (Number(x.count) || 0), 0))
  }
  return totals
}
