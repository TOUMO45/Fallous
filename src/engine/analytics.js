// Figures for the dashboards and the report summary. All from the engine's
// results; «لا توجد بيانات كافية» (null) rather than a made-up number.
// A biggest cost is reported as a fact, not as waste (no benchmark is assumed).
import { dayN } from './dates.js'

export function biggestCost(result) {
  const entries = Object.entries(result?.costByCategory || {}).filter(([, v]) => v > 0)
  if (!entries.length) return null
  const total = entries.reduce((s, [, v]) => s + v, 0)
  const [category, amountC] = entries.sort((a, b) => b[1] - a[1])[0]
  return { category, amountC, pct: (amountC / total) * 100 }
}

export function perBirdChange(result) {
  const points = (result?.timeline || []).filter((p) => p.perBirdC != null)
  if (points.length < 2) return null
  return { fromC: points[0].perBirdC, toC: points[points.length - 1].perBirdC }
}

// What a bird would cost if none had died: the engine replays the same costs
// and sales with no deaths (a sale then takes a smaller share of the cost).
export function mortalityImpact(result) {
  if (!result || result.poolC == null || !(result.live > 0) || !(result.dead?.total > 0)) return null
  const perBirdWithoutDeathsC = result.perBirdNoDeathsC ?? result.poolC / (result.live + result.dead.total)
  return { perBirdWithoutDeathsC, perBirdC: result.perBirdC, deltaC: result.perBirdC - perBirdWithoutDeathsC }
}

export function dailyCosts(result) {
  const byDate = result?.costByDate || {}
  let cumulativeC = 0
  return Object.keys(byDate).sort().map((date) => {
    cumulativeC += byDate[date]
    return { date, amountC: byDate[date], cumulativeC }
  })
}

export function compareClosed(batches, results) {
  return batches.filter((b) => b.status === 'closed' && !b.voided && results[b.id]).map((b) => {
    const r = results[b.id]
    const sales = r.sales || []
    const last = sales.map((s) => s.date).sort().at(-1)
    return {
      id: b.id, name: b.name, received: b.received, breedId: b.breedId,
      ageAtLastSale: last ? dayN(b, last) : null,
      saleKinds: [...new Set(sales.map((s) => s.saleKind))],
      mortalityPct: r.mortalityPct,
      netProfitC: r.realizedProfitC,
      marginPct: r.salesNetC > 0 && r.realizedProfitC != null ? (r.realizedProfitC / r.salesNetC) * 100 : null,
      perBirdReceivedC: r.productionCostC != null && b.received > 0 ? r.productionCostC / b.received : null,
      fcr: r.performance?.fcr ?? null,
    }
  })
}

export function farmKpis(data, engine) {
  const open = (data.batches || []).filter((b) => !b.voided && b.status !== 'closed' && !b.archived)
  const sum = (k) => open.reduce((s, b) => s + (k(engine.batches[b.id]) || 0), 0)
  return {
    activeBatches: open.length,
    received: sum((r) => r?.received),
    live: sum((r) => r?.live),
    dead: sum((r) => r?.dead?.total),
    sold: sum((r) => r?.sold),
  }
}

export function feedByType(engine) {
  return Object.entries(engine.feed?.byType || {}).map(([type, s]) => ({ type, purchasedKg: s.purchasedKg, issuedKg: s.issuedKg - s.returnedKg, purchasedC: s.purchasedC, stockKg: s.stockKg }))
}
