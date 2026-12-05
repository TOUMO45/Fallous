// The heart of Fallous: replay one batch's events in date order and work out
// birds and money (spec §8, requirements §13 and §15).
//
//   pool = cost carried by the birds alive now
//   receive      live += n, pool += chick price
//   cost         pool += amount while birds are alive; once none are left it is
//                a late cost (a recognised loss). A feed return (negative) never
//                takes the pool below zero; the excess is a gain.
//   mortality    live −= n, pool unchanged (the dead birds' cost stays on the
//                living). Last bird dead with pool left → recognised loss.
//   exit         like a sale with no money: takes pool × n / live.
//   sale         cost of sales = pool × n / live (average just before the sale).
//   A count larger than the birds alive is a conflict: it is not applied, the
//   batch is flagged and money results are withheld (null) until fixed.
// Amounts are centimes with full precision; round only when showing.

import { sortEvents } from './events.js'

const per = (num, den) => (den > 0 ? num / den : null)

export function replayBatch(events, { withMoney = true } = {}) {
  let live = 0
  let pool = 0
  let chickPool = 0 // the part of the pool that is the chicks' price
  // the same batch as if no bird had died (same costs): for «what deaths cost»
  let liveND = 0
  let poolND = 0
  let moneyKnown = withMoney
  const r = {
    received: 0, dead: { day: 0, night: 0, unknown: 0, total: 0 }, sold: 0, exited: 0,
    productionCostC: 0, cogsC: 0, exitCostC: 0, recognizedLossC: 0, lateCostsC: 0, feedReturnGainC: 0,
    salesNetC: 0, otherIncomeC: 0, sellingCostsC: 0, saleWeightKg: 0,
    costByCategory: {}, costByDate: {}, sales: [], timeline: [], conflicts: [], flags: new Set(),
  }
  const add = (cat, v, date) => {
    r.costByCategory[cat] = (r.costByCategory[cat] || 0) + v
    if (date) r.costByDate[date] = (r.costByDate[date] || 0) + v
  }
  const point = (date) => {
    const last = r.timeline[r.timeline.length - 1]
    const p = { date, live, poolC: pool, perBirdC: per(pool, live) }
    if (last && last.date === date) r.timeline[r.timeline.length - 1] = p
    else r.timeline.push(p)
  }

  for (const e of sortEvents([...events])) {
    switch (e.kind) {
      case 'receive':
        live += e.count
        liveND += e.count
        r.received += e.count
        if (e.amountC == null) moneyKnown = false
        else { pool += e.amountC; poolND += e.amountC; chickPool += e.amountC; r.productionCostC += e.amountC; add('chicks', e.amountC, e.date) }
        break

      case 'cost': {
        if (e.amountC == null) { r.flags.add('feedCostUnknown'); break }
        if (e.estimated) r.flags.add('feedCostEstimated')
        add(e.category || 'other', e.amountC, e.date)
        r.productionCostC += e.amountC
        if (e.amountC < 0) {
          const back = Math.min(pool, -e.amountC)
          pool -= back
          r.feedReturnGainC += -e.amountC - back
          poolND -= Math.min(poolND, -e.amountC)
        } else if (live > 0) { pool += e.amountC; poolND += e.amountC }
        else r.lateCostsC += e.amountC
        break
      }

      case 'mortality':
      case 'exit':
      case 'sale': {
        if (e.count > live) {
          r.conflicts.push({ date: e.date, recordId: e.id, kind: e.kind, count: e.count, live })
          break
        }
        const share = live > 0 ? (pool * e.count) / live : 0
        const chickShare = live > 0 ? (chickPool * e.count) / live : 0
        if (e.kind !== 'mortality' && liveND > 0) { poolND -= (poolND * Math.min(e.count, liveND)) / liveND; liveND -= Math.min(e.count, liveND) }
        if (e.kind === 'mortality') {
          r.dead[e.period in r.dead ? e.period : 'unknown'] += e.count
          r.dead.total += e.count
          live -= e.count
          if (live === 0) { chickPool = 0; if (pool > 0) { r.recognizedLossC += pool; pool = 0 } }
        } else if (e.kind === 'exit') {
          r.exited += e.count
          r.exitCostC += share
          pool -= share
          chickPool -= chickShare
          live -= e.count
        } else {
          r.sold += e.count
          r.cogsC += share
          pool -= share
          chickPool -= chickShare
          live -= e.count
          if (e.netC == null) moneyKnown = false
          else { r.salesNetC += e.netC; r.sellingCostsC += e.sellingCostsC || 0 }
          if (e.weightKg) r.saleWeightKg += e.weightKg
          r.sales.push({ id: e.id, date: e.date, count: e.count, cogsC: share, netC: e.netC, sellingCostsC: e.sellingCostsC, saleKind: e.saleKind })
        }
        if (Math.abs(pool) < 1e-6) pool = 0
        break
      }

      case 'otherIncome':
        r.otherIncomeC += e.amountC || 0
        break
      default:
    }
    point(e.date)
  }

  const conflict = r.conflicts.length > 0
  r.live = live
  r.poolC = pool
  r.perBirdNoDeathsC = per(poolND, liveND)
  r.chickPoolC = Math.min(Math.max(0, chickPool), Math.max(0, pool))
  r.status = conflict ? 'conflict' : 'ok'
  r.mortalityPct = per(r.dead.total * 100, r.received)
  // At close the pool is 0: cost of sales + exits + losses + late costs − feed
  // return gain = every cost of the cycle, so realised profit = net profit.
  r.realizedProfitC = r.salesNetC + r.otherIncomeC + r.feedReturnGainC
    - r.cogsC - r.exitCostC - r.sellingCostsC - r.recognizedLossC - r.lateCostsC
  r.perBirdC = per(pool, live)
  r.flags = [...r.flags]

  if (!moneyKnown || conflict) {
    for (const k of ['poolC', 'chickPoolC', 'perBirdNoDeathsC', 'productionCostC', 'cogsC', 'exitCostC', 'recognizedLossC', 'lateCostsC', 'feedReturnGainC',
      'realizedProfitC', 'perBirdC', 'salesNetC', 'sellingCostsC', 'otherIncomeC']) r[k] = null
    if (!moneyKnown) { r.costByCategory = {}; r.costByDate = {} }
    r.sales = r.sales.map((s) => ({ ...s, cogsC: null }))
    r.timeline = r.timeline.map((p) => ({ ...p, poolC: null, perBirdC: null }))
  }
  return r
}

// readiness (optional) comes from readiness.js: { age: { state } }
export function batchStatus(result, batch, readiness) {
  if (result?.status === 'conflict') return 'conflict'
  if (batch?.status === 'closed') return 'closed'
  if (result && result.live === 0 && result.sold > 0) return 'soldOut'
  if (result && result.sold > 0) return 'partSold'
  if (readiness?.age?.state === 'near' || readiness?.age?.state === 'reached') return 'nearTarget'
  return 'raising'
}
