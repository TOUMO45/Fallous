// Growth and feed efficiency, with the formula shown to the farmer (spec §17.1).
//
//   feed eaten (kg)        = issued − returned − left in the shed (if counted)
//   live weight produced   = weighed kg sold alive
//                          + estimated kg of birds sold by the head or after
//                            slaughter (count × last average before the sale)
//                          + estimated kg of the birds alive (count × last average)
//                          − weight at reception (received × average, if known)
//   FCR = feed eaten ÷ live weight produced (dead birds' weight not counted)
//   cost per kg live = production cost ÷ live weight produced
// Any estimate is flagged; nothing is invented when data is missing.
import { dayN } from './dates.js'

export function weightStats(op) {
  const list = (op.individualG || []).map(Number).filter((x) => x > 0)
  if (list.length) {
    const avgG = list.reduce((s, x) => s + x, 0) / list.length
    const sdG = Math.sqrt(list.reduce((s, x) => s + (x - avgG) ** 2, 0) / list.length)
    const within = list.filter((x) => Math.abs(x - avgG) <= avgG * 0.1).length
    return { avgG, n: list.length, sdG, cvPct: (sdG / avgG) * 100, uniformityPct: (within / list.length) * 100 }
  }
  const n = Number(op.sampleCount) || 0
  const total = Number(op.sampleTotalG) || 0
  return { avgG: n > 0 ? total / n : null, n, sdG: null, cvPct: null, uniformityPct: null }
}

const valid = (weights) => weights.filter((o) => o.type === 'weight' && !o.voided)

export function growth(weights, batch) {
  let prev = null
  return valid(weights)
    .sort((a, b) => a.date.localeCompare(b.date) || (a.seq || 0) - (b.seq || 0))
    .map((o) => {
      const s = weightStats(o)
      const row = { date: o.date, dayN: dayN(batch, o.date), avgG: s.avgG, deltaG: prev == null || s.avgG == null ? null : s.avgG - prev, n: s.n, uniformityPct: s.uniformityPct }
      if (s.avgG != null) prev = s.avgG
      return row
    })
}

export function lastAvgBefore(weights, date) {
  const before = valid(weights).filter((o) => o.date <= date).sort((a, b) => b.date.localeCompare(a.date) || (b.seq || 0) - (a.seq || 0))
  for (const o of before) {
    const s = weightStats(o)
    if (s.avgG != null) return { avgG: s.avgG, date: o.date }
  }
  return null
}

export function performance({ batch, result, feedBatch = {}, weights = [], sales = [] }) {
  const assumptions = []
  let feedConsumedKg = 0
  let feedCostC = 0
  let feedIncludesShedStock = false
  for (const x of Object.values(feedBatch)) {
    const left = x.leftKg
    if (left == null && (x.issuedKg - x.returnedKg) > 0) feedIncludesShedStock = true
    feedConsumedKg += (x.issuedKg || 0) - (x.returnedKg || 0) - (left || 0)
    feedCostC += x.costC || 0
  }
  if (feedIncludesShedStock) assumptions.push('perf.shedStockIncluded')

  let producedKg = 0
  let estimated = false
  let missing = false
  for (const s of sales.filter((x) => !x.voided)) {
    if (s.kind === 'liveKg' && s.weightKg > 0) { producedKg += Number(s.weightKg); continue }
    const last = lastAvgBefore(weights, s.date)
    if (!last) { missing = true; continue }
    producedKg += (s.count * last.avgG) / 1000
    estimated = true
    if (!assumptions.includes('perf.saleWeightEstimated')) assumptions.push('perf.saleWeightEstimated')
  }
  if (result.live > 0) {
    const last = lastAvgBefore(weights, '9999-12-31')
    if (!last) missing = true
    else {
      producedKg += (result.live * last.avgG) / 1000
      estimated = true
      assumptions.push('perf.liveWeightEstimated')
    }
  }
  if (batch.avgWeightAtReceptionG > 0) producedKg -= (batch.received * batch.avgWeightAtReceptionG) / 1000
  else assumptions.push('perf.receptionWeightUnknown')
  assumptions.push('perf.deadExcluded')

  const ok = !missing && producedKg > 0
  return {
    feedConsumedKg,
    feedIncludesShedStock,
    producedKg: ok ? producedKg : null,
    producedEstimated: estimated,
    fcr: ok && feedConsumedKg > 0 ? feedConsumedKg / producedKg : null,
    costPerKgC: ok && result.productionCostC != null ? result.productionCostC / producedKg : null,
    feedCostPerKgC: ok && feedCostC > 0 ? feedCostC / producedKg : null,
    assumptions,
  }
}
