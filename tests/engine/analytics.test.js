import { describe, it, expect } from 'vitest'
import { biggestCost, perBirdChange, mortalityImpact, dailyCosts, compareClosed, farmKpis } from '../../src/engine/analytics.js'
import { replayBatch } from '../../src/engine/batch.js'
import { toC } from '../../src/engine/money.js'

let seq = 0
const ev = (kind, date, extra) => ({ kind, date, seq: ++seq, id: `e${seq}`, ...extra })

describe('biggestCost', () => {
  it('finds the real largest category, not assuming feed', () => {
    const r = { costByCategory: { chicks: toC(100000), feed: toC(80000), labor: toC(120000) } }
    expect(biggestCost(r)).toEqual({ category: 'labor', amountC: toC(120000), pct: 40 })
  })
  it('null without costs', () => {
    expect(biggestCost({ costByCategory: {} })).toBe(null)
  })
})

describe('per-bird cost over time and the effect of deaths (§21-ج)', () => {
  const r = replayBatch([
    ev('receive', '2026-12-01', { count: 1000, amountC: toC(100000), category: 'chicks' }),
    ev('cost', '2026-12-10', { amountC: toC(200000), category: 'feed' }),
    ev('mortality', '2026-12-12', { count: 50, period: 'night' }),
  ])
  it('from the first to the latest cost per bird', () => {
    expect(perBirdChange(r)).toEqual({ fromC: toC(100), toC: r.perBirdC })
  })
  it('without the 50 deaths the cost would be 300 DA instead of 315,79', () => {
    const m = mortalityImpact(r)
    expect(m.perBirdWithoutDeathsC).toBe(toC(300))
    expect(Math.abs(m.perBirdC - toC(315.79))).toBeLessThanOrEqual(1)
    expect(Math.abs(m.deltaC - toC(15.79))).toBeLessThanOrEqual(1)
  })
  it('daily and cumulative costs', () => {
    expect(dailyCosts(r)).toEqual([
      { date: '2026-12-01', amountC: toC(100000), cumulativeC: toC(100000) },
      { date: '2026-12-10', amountC: toC(200000), cumulativeC: toC(300000) },
    ])
  })
})

describe('compareClosed', () => {
  it('rows show size, breed, age at sale and how they were sold, so batches are compared fairly', () => {
    const batches = [{ id: 'b1', name: 'B1', received: 1000, breedId: 'cobb500', hatchDate: '2026-10-01', status: 'closed' }]
    const results = { b1: { sales: [{ date: '2026-11-10', saleKind: 'liveKg' }, { date: '2026-11-14', saleKind: 'head' }], mortalityPct: 4, realizedProfitC: toC(90000), salesNetC: toC(600000), productionCostC: toC(510000), performance: { fcr: 1.7 } } }
    const [row] = compareClosed(batches, results)
    expect(row).toMatchObject({ id: 'b1', received: 1000, breedId: 'cobb500', ageAtLastSale: 45, saleKinds: ['liveKg', 'head'], mortalityPct: 4, netProfitC: toC(90000), fcr: 1.7 })
    expect(row.marginPct).toBeCloseTo(15, 6)
  })
})

describe('farmKpis', () => {
  it('counts across open batches', () => {
    const data = { batches: [{ id: 'b1', status: 'open' }, { id: 'b2', status: 'closed' }, { id: 'b3', status: 'open', voided: { reason: 'x' } }] }
    const engine = { batches: { b1: { received: 1000, live: 900, dead: { total: 50 }, sold: 50 }, b2: { received: 500, live: 0, dead: { total: 10 }, sold: 490 } } }
    expect(farmKpis(data, engine)).toMatchObject({ activeBatches: 1, received: 1000, live: 900, dead: 50, sold: 50 })
  })
})
