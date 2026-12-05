// «تقرير الخبير»: studies the farmer's batches against each other and says
// where profit was lost, with the money at stake, what went well, and what was
// not recorded. Rules over her own numbers — no AI, nothing leaves the phone.
// The advice texts (i18n adv.*) are what an experienced breeder would check;
// they are suggestions, to confirm with a vet or a poultry technician.
//
//   advisorReport({ data, engine, asOf, batchId }) → {
//     basis: 'own' | 'reference', facts, focus, findings, strengths, gaps, totalImpactC }
import { dayN, diffDays } from './dates.js'

// General references, used only when there is no other batch to compare with
// (approximate, shown as «مرجع عام تقريبي»).
export const REFERENCE = { mortalityPct: 5, fcr: 1.9, breakMinDays: 14, breakMaxDays: 30 }

const live = (list = []) => list.filter((x) => !x.voided)
const round1 = (x) => Math.round(x * 10) / 10
const sum = (list, f) => list.reduce((s, x) => s + (f(x) || 0), 0)

function endOf(batch, sales, asOf) {
  if (batch.closing?.date) return batch.closing.date
  const last = sales.map((s) => s.date).sort().at(-1)
  return batch.status === 'closed' && last ? last : asOf
}

export function batchFacts(batch, { data, engine, asOf }) {
  const r = engine.batches[batch.id]
  if (!r) return null
  const perf = r.performance || {}
  const received = Number(batch.received) || 0
  const money = live(data.money)
  const sales = money.filter((m) => m.type === 'sale' && m.batchId === batch.id)
  // a live kg and a carcass kg are different goods: the price is read for the
  // way most of the batch was sold, and compared only with batches sold the same way
  const kgOf = (kind) => sum(sales.filter((s) => s.kind === kind && s.weightKg > 0), (s) => Number(s.weightKg))
  const priceKind = kgOf('slaughterKg') > kgOf('liveKg') ? 'slaughterKg' : 'liveKg'
  const kgSales = sales.filter((s) => s.kind === priceKind && s.weightKg > 0)
  const kgSold = sum(kgSales, (s) => Number(s.weightKg))
  const soldCount = sum(sales, (s) => s.count)
  const salesNetC = sum(sales, (s) => s.netC)
  const deaths = live(data.ops).filter((o) => o.type === 'mortality' && o.batchId === batch.id)
  const byWeek = {}
  for (const d of deaths) {
    const n = dayN(batch, d.date)
    const w = n ? Math.max(1, Math.ceil(n / 7)) : null
    if (w) byWeek[w] = (byWeek[w] || 0) + (Number(d.count) || 0)
  }
  const feed = Object.values(r.feed || {})
  const feedCostC = sum(feed, (x) => x.costC)
  const feedKg = sum(feed, (x) => (x.issuedKg || 0) - (x.returnedKg || 0))
  const chicks = money.find((m) => m.type === 'chicks' && m.batchId === batch.id)
  const cats = r.costByCategory || {}
  const start = batch.receivedDate
  const end = endOf(batch, sales, asOf)
  const unpaidC = engine.debts ? sum(sales, (s) => Math.max(0, engine.debts.dueOf(s.id) ?? 0)) : 0
  const saleAge = soldCount > 0 ? sum(sales, (s) => (dayN(batch, s.date) || 0) * s.count) / soldCount : null
  return {
    id: batch.id,
    name: batch.name,
    closed: batch.status === 'closed',
    start,
    end,
    received,
    mortalityPct: r.mortalityPct ?? (received ? (r.dead.total / received) * 100 : null),
    dead: r.dead,
    deathsByWeek: byWeek,
    fcr: perf.fcr ?? null,
    producedKg: perf.producedKg ?? null,
    costPerKgC: perf.costPerKgC ?? null,
    kgSold,
    soldCount,
    salesNetC,
    priceKind,
    pricePerKgC: kgSold > 0 ? sum(kgSales, (s) => s.unitPriceC * s.weightKg) / kgSold : null,
    netPerBirdSoldC: soldCount > 0 ? salesNetC / soldCount : null,
    avgSaleAge: saleAge,
    feedCostC,
    feedKg,
    feedPricePerKgC: feedKg > 0 && feedCostC > 0 ? feedCostC / feedKg : null,
    feedSharePct: r.productionCostC > 0 ? (feedCostC / r.productionCostC) * 100 : null,
    chickPriceC: chicks?.unitPriceC ?? null,
    medicinePerBirdC: received > 0 ? ((cats.medicine || 0) + (cats.vet || 0) + (cats.vaccine || 0)) / received : null,
    // no sale yet → no profit to compare (not a zero)
    profitC: soldCount > 0 ? r.realizedProfitC ?? null : null,
    profitPerBirdC: soldCount > 0 && r.realizedProfitC != null && received > 0 ? r.realizedProfitC / received : null,
    unpaidC,
    unpaidPct: salesNetC > 0 ? (unpaidC / salesNetC) * 100 : 0,
    cycleDays: start && end ? diffDays(start, end) + 1 : null,
    hasWeights: live(data.ops).some((o) => o.type === 'weight' && o.batchId === batch.id),
    feedCostUnknown: (r.flags instanceof Set ? r.flags.has('feedCostUnknown') : (r.flags || []).includes?.('feedCostUnknown')) || false,
    allByHead: sales.length > 0 && kgSales.length === 0,
  }
}

// the best among the other batches for a measure (lower or higher is better)
function bestOf(others, key, lower) {
  const list = others.filter((f) => f[key] != null)
  if (!list.length) return null
  return list.reduce((b, f) => ((lower ? f[key] < b[key] : f[key] > b[key]) ? f : b))
}

export function advisorReport({ data, engine, asOf, batchId }) {
  const batches = live(data.batches).sort((a, b) => (a.receivedDate || '').localeCompare(b.receivedDate || ''))
  const facts = batches.map((b) => batchFacts(b, { data, engine, asOf })).filter(Boolean)
  const focus = facts.find((f) => f.id === batchId) || facts.at(-1) || null
  if (!focus) return { basis: 'reference', facts, focus: null, findings: [], strengths: [], gaps: [], totalImpactC: 0 }
  const others = facts.filter((f) => f.id !== focus.id && f.closed)
  const basis = others.length ? 'own' : 'reference'
  const findings = []
  const strengths = []
  const gaps = []
  const push = (key, impactC, params, extra = {}) => findings.push({ key, impactC: impactC != null && impactC > 0 ? Math.round(impactC) : null, params, ...extra })

  // ---- deaths ----
  const bm = bestOf(others, 'mortalityPct', true)
  const refMort = bm ? bm.mortalityPct : REFERENCE.mortalityPct
  if (focus.mortalityPct != null && focus.mortalityPct - refMort >= 1) {
    const extraDead = ((focus.mortalityPct - refMort) / 100) * focus.received
    push('adv.mortality', focus.netPerBirdSoldC != null ? extraDead * focus.netPerBirdSoldC : null,
      { pct: round1(focus.mortalityPct), best: round1(refMort), bestName: bm?.name || null, extra: Math.round(extraDead), reference: !bm })
  } else if (bm && focus.mortalityPct != null && focus.mortalityPct <= bm.mortalityPct) {
    strengths.push({ key: 'adv.good.mortality', params: { pct: round1(focus.mortalityPct) } })
  }
  const deadTotal = focus.dead?.total || 0
  if (deadTotal > 0) {
    const [week, n] = Object.entries(focus.deathsByWeek).map(([w, c]) => [Number(w), c]).sort((a, b) => b[1] - a[1])[0] || []
    if (week && n / deadTotal >= 0.4 && n >= focus.received * 0.01) {
      push('adv.mortWeek', null, { week, n, pct: Math.round((n / deadTotal) * 100), stage: week === 1 ? 'early' : week <= 4 ? 'mid' : 'late' })
    }
    const known = (focus.dead.day || 0) + (focus.dead.night || 0)
    if (known > 0 && focus.dead.night / known >= 0.6 && focus.dead.night >= focus.received * 0.01) {
      push('adv.night', null, { pct: Math.round((focus.dead.night / known) * 100), n: focus.dead.night })
    }
  }

  // ---- feed ----
  const bf = bestOf(others, 'fcr', true)
  const refFcr = bf ? bf.fcr : REFERENCE.fcr
  // feed per kg is judged only on a closed batch: before, the feed still in the shed counts as eaten
  // the extra kg are valued at the best feed price when the price gap is its own
  // finding, so the two findings add up without counting the gap twice
  const bfp = bestOf(others, 'feedPricePerKgC', true)
  const priceGap = bfp && focus.feedPricePerKgC != null && focus.feedPricePerKgC > bfp.feedPricePerKgC * 1.01
  const extraKgPriceC = priceGap ? bfp.feedPricePerKgC : focus.feedPricePerKgC
  if (focus.closed && focus.fcr != null && focus.fcr - refFcr > 0.05) {
    push('adv.fcr', focus.producedKg && extraKgPriceC ? (focus.fcr - refFcr) * focus.producedKg * extraKgPriceC : null,
      { fcr: Math.round(focus.fcr * 100) / 100, best: Math.round(refFcr * 100) / 100, bestName: bf?.name || null, reference: !bf }, { estimated: true })
  } else if (focus.closed && bf && focus.fcr != null && focus.fcr <= bf.fcr) strengths.push({ key: 'adv.good.fcr', params: { fcr: Math.round(focus.fcr * 100) / 100 } })
  if (priceGap) {
    push('adv.feedPrice', (focus.feedPricePerKgC - bfp.feedPricePerKgC) * focus.feedKg,
      { price: Math.round((focus.feedPricePerKgC * 50) / 100), best: Math.round((bfp.feedPricePerKgC * 50) / 100), bestName: bfp.name })
  }

  // ---- buying and selling ----
  const bc = bestOf(others, 'chickPriceC', true)
  if (bc && focus.chickPriceC != null && focus.chickPriceC > bc.chickPriceC * 1.03) {
    push('adv.chickPrice', (focus.chickPriceC - bc.chickPriceC) * focus.received, { price: focus.chickPriceC / 100, best: bc.chickPriceC / 100, bestName: bc.name })
  }
  const bp = bestOf(others.filter((f) => f.priceKind === focus.priceKind), 'pricePerKgC', false)
  if (bp && focus.pricePerKgC != null && focus.pricePerKgC < bp.pricePerKgC * 0.99) {
    push('adv.price', (bp.pricePerKgC - focus.pricePerKgC) * focus.kgSold, { price: round1(focus.pricePerKgC / 100), best: round1(bp.pricePerKgC / 100), bestName: bp.name })
  } else if (bp && focus.pricePerKgC != null && focus.pricePerKgC >= bp.pricePerKgC) strengths.push({ key: 'adv.good.price', params: { price: round1(focus.pricePerKgC / 100) } })
  const bmed = bestOf(others, 'medicinePerBirdC', true)
  if (bmed && focus.medicinePerBirdC != null && focus.medicinePerBirdC > bmed.medicinePerBirdC * 1.3 && (focus.medicinePerBirdC - bmed.medicinePerBirdC) * focus.received >= focus.salesNetC * 0.005) {
    push('adv.medicine', (focus.medicinePerBirdC - bmed.medicinePerBirdC) * focus.received,
      { amount: round1(focus.medicinePerBirdC / 100), best: round1(bmed.medicinePerBirdC / 100), bestName: bmed.name })
  }
  // sold later than a batch that did at least as well per bird
  const quicker = others.filter((f) => f.avgSaleAge != null && (focus.profitPerBirdC == null || f.profitPerBirdC == null || f.profitPerBirdC >= focus.profitPerBirdC))
  const bq = bestOf(quicker, 'avgSaleAge', true)
  if (bq && focus.avgSaleAge != null && focus.avgSaleAge - bq.avgSaleAge >= 3) {
    const perDayC = focus.feedCostC && focus.cycleDays ? focus.feedCostC / focus.cycleDays : null
    push('adv.late', perDayC ? (focus.avgSaleAge - bq.avgSaleAge) * perDayC : null,
      { days: Math.round(focus.avgSaleAge), best: Math.round(bq.avgSaleAge), bestName: bq.name }, { estimated: true })
  }
  if (focus.unpaidPct >= 20) push('adv.credit', null, { pct: Math.round(focus.unpaidPct), amountC: focus.unpaidC })
  const bpb = bestOf(others, 'profitPerBirdC', false)
  if (bpb && focus.profitPerBirdC != null && focus.profitPerBirdC >= bpb.profitPerBirdC) strengths.push({ key: 'adv.good.profit', params: { amount: round1(focus.profitPerBirdC / 100) } })

  // ---- the break between batches ----
  const idx = facts.indexOf(focus)
  const prev = facts.slice(0, idx).filter((f) => f.closed && f.end).at(-1)
  if (prev && focus.start) {
    const days = diffDays(prev.end, focus.start)
    if (days >= 0 && days < REFERENCE.breakMinDays) push('adv.breakShort', null, { days, prevName: prev.name })
    else if (days > REFERENCE.breakMaxDays) push('adv.breakLong', null, { days, prevName: prev.name })
  }

  // ---- what was not recorded ----
  if (!focus.hasWeights) gaps.push({ key: 'adv.gap.weights' })
  if (focus.feedCostUnknown) gaps.push({ key: 'adv.gap.feedCost' })
  if (focus.allByHead) gaps.push({ key: 'adv.gap.saleWeight' })
  if (!focus.closed) gaps.push({ key: 'adv.gap.open' })

  findings.sort((a, b) => (b.impactC || 0) - (a.impactC || 0))
  const totalImpactC = findings.reduce((s, f) => s + (f.impactC || 0), 0)
  return { basis, facts, focus, findings, strengths, gaps, totalImpactC }
}
