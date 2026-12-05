// The content of a report, from the engine's results — no new arithmetic
// beyond grouping and filtering. One report per batch («تقرير دورة التربية»)
// and one for a period of the whole farm. Every number can be traced to the
// records; what is missing and what is assumed is listed.
import { dayN, hatchDateOf } from '../engine/dates.js'
import { scheduleView } from '../engine/vaccines.js'
import { withdrawalEnd } from '../engine/readiness.js'
import { mortalityStats } from '../engine/checks.js'
import { dailyCosts } from '../engine/analytics.js'
import { debtsOfBatch } from '../engine/debts.js'

export const REPORT_SECTIONS = ['farm', 'batch', 'dates', 'counts', 'expenses', 'feed', 'health', 'vaccinations', 'labor', 'mortality', 'weights', 'sales', 'debts', 'costPerBird', 'profit', 'charts', 'missing', 'assumptions', 'issuedAt']

const live = (list = []) => list.filter((r) => !r.voided)
const sum = (list, pick) => list.reduce((s, x) => s + (pick(x) || 0), 0)

export function buildBatchReport({ data, engine, farm, settings, batchId, issuedAt }) {
  const b = data.batches.find((x) => x.id === batchId)
  const r = engine.batches[batchId]
  const money = live(data.money)
  const ops = live(data.ops).filter((o) => o.batchId === batchId)
  const asOf = engine.asOf
  const missing = []
  const assumptions = ['report.assume.feedOnIssue', 'report.assume.estimate']

  // expenses: chick purchase + this batch's share of each bill
  const rows = []
  const chicks = money.find((m) => m.type === 'chicks' && m.batchId === batchId)
  if (chicks) rows.push({ date: chicks.date, category: 'chicks', label: '', amountC: chicks.totalC, payee: chicks.payee || b.supplier || '' })
  for (const m of money.filter((x) => x.type === 'expense')) {
    const a = (m.allocations || []).find((x) => x.batchId === batchId)
    if (a) rows.push({ date: m.date, category: m.category, label: m.label || '', amountC: a.amountC, totalC: m.totalC, shared: (m.allocations || []).length > 1, payee: m.payee || '' })
  }
  // the feed given from the store, by type, at its average cost (last issue date)
  for (const type of ['demarrage', 'croissance', 'finition']) {
    const costC = r.feed?.[type]?.costC || 0
    if (!costC) continue
    const issues = ops.filter((o) => o.type === 'feedIssue' && o.feedType === type).map((o) => o.date).sort()
    rows.push({ date: issues.at(-1) || b.receivedDate, category: 'feed', feedType: type, label: '', amountC: costC, payee: '' })
  }
  rows.sort((x, y) => (x.date || '').localeCompare(y.date || ''))
  const costTotal = sum(Object.values(r.costByCategory || {}), (v) => Math.max(0, v))
  const byCategory = Object.entries(r.costByCategory || {}).filter(([, v]) => v > 0).sort((x, y) => y[1] - x[1])
    .map(([category, amountC]) => ({ category, amountC, pct: costTotal > 0 ? (amountC / costTotal) * 100 : 0 }))

  // feed: purchases of the farm during the cycle, what this batch received
  const end = b.closing?.date || asOf
  const feedRows = ['demarrage', 'croissance', 'finition'].map((type) => {
    const buys = money.filter((m) => m.type === 'feedPurchase' && m.feedType === type && m.date >= b.receivedDate && m.date <= end)
    const x = r.feed?.[type] || {}
    return {
      type,
      bags: sum(buys, (m) => m.bags), kg: sum(buys, (m) => m.bags * m.bagKg), purchasedC: sum(buys, (m) => m.totalC),
      prices: [...new Set(buys.map((m) => m.bagPriceC))],
      issuedKg: x.issuedKg || 0, returnedKg: x.returnedKg || 0, leftKg: x.leftKg ?? null,
      consumedKg: (x.issuedKg || 0) - (x.returnedKg || 0) - (x.leftKg || 0),
      chargedC: x.costUnknown ? null : x.costC ?? 0, estimated: Boolean(x.costEstimated),
    }
  }).filter((x) => x.bags || x.issuedKg)

  // health
  const treatments = ops.filter((o) => o.type === 'treatment').map((tr) => {
    const w = withdrawalEnd(tr)
    return { product: tr.product, startDate: tr.startDate, lastUseDate: tr.lastUseDate, withdrawal: tr.withdrawal, source: tr.withdrawalSource || '', until: w.until, withdrawalUnknown: w.unknown, reason: tr.reason || '', vet: tr.vet || '' }
  })
  if (treatments.some((x) => x.withdrawalUnknown)) missing.push('report.missing.withdrawal')
  const notes = ops.filter((o) => o.type === 'healthNote').map((n) => ({ date: n.date, text: n.text, open: n.needsReview && !n.resolvedAt }))

  const vaccinations = live(data.schedule).filter((s) => s.batchId === batchId)
    .map((s) => scheduleView(s, b, live(data.ops), r.live, asOf)).sort((x, y) => x.dayN - y.dayN)
    .map((v) => ({ dayN: v.dayN, date: v.date, title: v.title, vaccineName: v.vaccineName, status: v.status, vaccinated: v.vaccinated }))

  // labour: what was owed to each worker on this batch, paid and remaining
  const paidOn = (id) => sum(money.filter((m) => m.type === 'payment' && m.againstId === id), (m) => m.amountC)
  const labor = money.filter((m) => m.type === 'wageAgreement').map((ag) => {
    // a worker shared between batches: only this batch's part of each accrual
    const accruals = money.filter((m) => m.type === 'expense' && m.agreementId === ag.id && (m.allocations || []).some((a) => a.batchId === batchId))
    const partOf = (m) => (m.totalC ? sum((m.allocations || []).filter((a) => a.batchId === batchId), (a) => a.amountC) / m.totalC : 0)
    const dueC = sum(accruals, (m) => Math.round(m.totalC * partOf(m)))
    const paidC = sum(accruals, (m) => Math.round(paidOn(m.id) * partOf(m)))
    return { worker: ag.workerName, kind: ag.kind, rateC: ag.rateC, dueC, paidC, remainingC: dueC - paidC }
  }).filter((x) => x.dueC > 0)

  const mort = mortalityStats(live(data.ops), b, asOf, settings)
  const sales = money.filter((m) => m.type === 'sale' && m.batchId === batchId).sort((x, y) => x.date.localeCompare(y.date)).map((s) => {
    const d = engine.debts?.receivables.find((x) => x.id === s.id)
    return { date: s.date, kind: s.kind, count: s.count, weightKg: s.weightKg ?? null, unitPriceC: s.unitPriceC, discountC: s.discountC, netC: s.netC, sellingCostsC: s.sellingCostsC, buyer: s.buyer || '', paidC: d?.paidC ?? null, dueC: d?.dueC ?? null, cogsC: r.sales.find((x) => x.id === s.id)?.cogsC ?? null }
  })
  if (!r.growth?.length) missing.push('report.missing.weights')
  if (!b.avgWeightAtReceptionG) missing.push('report.missing.receptionWeight')
  if (r.flags?.includes('feedCostUnknown')) missing.push('report.missing.feedCost')
  if (r.flags?.includes('feedCostEstimated')) assumptions.push('report.assume.feedEstimated')
  for (const a of r.performance?.assumptions || []) assumptions.push(a)

  const recv = debtsOfBatch(engine.debts?.receivables, batchId)
  const pay = debtsOfBatch(engine.debts?.payables, batchId)
  const closed = b.status === 'closed'
  const lastSale = sales.at(-1)?.date

  return {
    farm: { name: farm?.name || '', ownerName: farm?.ownerName || '', phone: farm?.phone || '' },
    batch: { id: b.id, name: b.name, number: b.number, breedId: b.breedId, breedVersion: b.breedVersion, breedOtherName: b.breedOtherName, supplier: b.supplier || '', house: b.house || '', workerName: b.workerName || '' },
    dates: { receivedDate: b.receivedDate, hatchDate: hatchDateOf(b), firstSale: sales[0]?.date || null, lastSale: lastSale || null, closedDate: b.closing?.date || null },
    counts: {
      received: r.received, live: r.live, dead: r.dead.total, deadDay: r.dead.day, deadNight: r.dead.night, deadUnknown: r.dead.unknown,
      sold: r.sold, exited: r.exited, mortalityPct: r.mortalityPct,
      ageAtReception: dayN(b, b.receivedDate), ageAtLastSale: lastSale ? dayN(b, lastSale) : null,
    },
    expenses: { rows, byCategory, totalC: r.productionCostC },
    feed: { rows: feedRows },
    health: { rows: treatments, notes },
    vaccinations: { rows: vaccinations },
    labor: { rows: labor },
    mortality: { day: r.dead.day, night: r.dead.night, unknown: r.dead.unknown, total: r.dead.total, cumulativePct: r.mortalityPct, series: mort.series },
    weights: { rows: r.growth || [], performance: r.performance },
    sales: { rows: sales },
    debts: { receivableC: sum(recv, (x) => Math.max(0, x.dueC)), payableC: sum(pay, (x) => Math.max(0, x.dueC)), receivables: recv, payables: pay },
    costPerBird: { currentC: r.perBirdC, timeline: r.timeline, method: 'report.method.perBird' },
    profit: {
      closed, final: closed && r.live === 0,
      salesNetC: r.salesNetC, otherIncomeC: r.otherIncomeC, cogsC: r.cogsC, productionCostC: r.productionCostC, sellingCostsC: r.sellingCostsC,
      recognizedLossC: r.recognizedLossC, lateCostsC: r.lateCostsC, realizedC: r.realizedProfitC,
      marginPct: r.salesNetC > 0 && r.realizedProfitC != null ? (r.realizedProfitC / r.salesNetC) * 100 : null,
    },
    charts: { costByCategory: r.costByCategory, mortalitySeries: mort.series, timeline: r.timeline, dailyCosts: dailyCosts(r), growth: r.growth || [] },
    missing,
    assumptions: [...new Set(assumptions)],
    issuedAt,
  }
}

export function buildPeriodReport({ data, engine, farm, from, to, issuedAt }) {
  const inRange = (d) => d >= from && d <= to
  const money = live(data.money)
  const ops = live(data.ops)
  const batches = live(data.batches).filter((b) => b.receivedDate <= to && (!b.closing?.date || b.closing.date >= from))
  const name = (id) => batches.find((b) => b.id === id)?.name || ''
  return {
    farm: { name: farm?.name || '', ownerName: farm?.ownerName || '' },
    period: { from, to },
    batches: batches.map((b) => {
      const r = engine.batches[b.id]
      return { id: b.id, name: b.name, status: b.status, received: r.received, live: r.live, dead: r.dead.total, sold: r.sold, realizedC: r.realizedProfitC, productionCostC: r.productionCostC }
    }),
    expenses: { rows: money.filter((m) => ['expense', 'chicks', 'feedPurchase'].includes(m.type) && inRange(m.date)).map((m) => ({ date: m.date, type: m.type, category: m.category || (m.type === 'chicks' ? 'chicks' : 'feed'), label: m.label || '', totalC: m.totalC, batches: (m.allocations || [{ batchId: m.batchId }]).map((a) => name(a.batchId)).filter(Boolean).join('، ') })) },
    sales: { rows: money.filter((m) => m.type === 'sale' && inRange(m.date)).map((m) => ({ date: m.date, batch: name(m.batchId), kind: m.kind, count: m.count, weightKg: m.weightKg ?? null, netC: m.netC, buyer: m.buyer || '' })) },
    payments: { rows: money.filter((m) => m.type === 'payment' && inRange(m.date)).map((m) => ({ date: m.date, direction: m.direction, amountC: m.amountC })) },
    mortality: {
      day: sum(ops.filter((o) => o.type === 'mortality' && inRange(o.date) && o.period === 'day'), (o) => o.count),
      night: sum(ops.filter((o) => o.type === 'mortality' && inRange(o.date) && o.period === 'night'), (o) => o.count),
      unknown: sum(ops.filter((o) => o.type === 'mortality' && inRange(o.date) && !['day', 'night'].includes(o.period)), (o) => o.count),
    },
    missing: [],
    assumptions: ['report.assume.estimate'],
    issuedAt,
  }
}
