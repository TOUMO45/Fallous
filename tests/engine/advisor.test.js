// «تقرير الخبير»: findings from the farmer's own batches, each with its money.
import { describe, it, expect } from 'vitest'
import {
  buildBatch, buildFeedPurchase, buildExpense, buildMortality, buildWeight, buildSale, DEFAULT_SETTINGS,
} from '../../src/data/records.js'
import { computeFarm } from '../../src/engine/index.js'
import { addDays } from '../../src/engine/dates.js'
import { advisorReport } from '../../src/engine/advisor.js'
import { toC, fromC } from '../../src/engine/money.js'

function farm({ bKind = 'liveKg' } = {}) {
  let seq = 0
  const data = { batches: [], ops: [], money: [], schedule: [], breeds: [], audit: [], members: [] }
  const add = (writes) => { for (const w of writes) data[w.col].push({ id: w.id, ...w.data, seq: ++seq, createdBy: 'u' }); return writes }
  const s = DEFAULT_SETTINGS
  // A: a good batch
  const A = '2026-06-01'
  const a = (n) => addDays(A, n - 1)
  add(buildBatch({ id: 'A', name: 'كوطة 01', number: 1, received: 1000, unitPrice: 100, breedId: 'cobb500', receivedDate: A, hatchDate: A, avgWeightAtReceptionG: 42 }, s))
  add(buildFeedPurchase({ id: 'fa', date: A, feedType: 'demarrage', bags: 80, bagKg: 50, bagPrice: 4000, issueTo: 'A', paidNow: 320000 }))
  add(buildExpense({ id: 'xa', category: 'medicine', total: 10000, date: a(10), allocations: [{ batchId: 'A', pct: 100 }], paidNow: 10000 }))
  add(buildMortality({ id: 'ma1', batchId: 'A', count: 20, period: 'day', date: a(3), live: 1000 }))
  add(buildMortality({ id: 'ma2', batchId: 'A', count: 10, period: 'night', date: a(5), live: 980 }))
  add(buildWeight({ id: 'wa', batchId: 'A', date: a(42), mode: 'total', sampleCount: 10, totalKg: 25 }))
  add(buildSale({ id: 'sa', batchId: 'A', kind: 'liveKg', count: 970, weightKg: 2425, unitPrice: 320, paidNow: 776000, date: a(43), live: 970 }))
  data.batches.find((b) => b.id === 'A').status = 'closed'
  data.batches.find((b) => b.id === 'A').closing = { date: a(44) }
  // B: the batch to study — started 6 days after A ended
  const B = addDays(a(44), 6)
  const b = (n) => addDays(B, n - 1)
  add(buildBatch({ id: 'B', name: 'كوطة 02', number: 2, received: 1000, unitPrice: 120, breedId: 'cobb500', receivedDate: B, hatchDate: B, avgWeightAtReceptionG: 42 }, s))
  add(buildFeedPurchase({ id: 'fb', date: B, feedType: 'demarrage', bags: 100, bagKg: 50, bagPrice: 4600, issueTo: 'B', paidNow: 460000 }))
  add(buildExpense({ id: 'xb', category: 'medicine', total: 30000, date: b(18), allocations: [{ batchId: 'B', pct: 100 }], paidNow: 30000 }))
  add(buildMortality({ id: 'mb1', batchId: 'B', count: 10, period: 'day', date: b(4), live: 1000 }))
  add(buildMortality({ id: 'mb2', batchId: 'B', count: 70, period: 'night', date: b(18), live: 990 }))
  add(buildMortality({ id: 'mb3', batchId: 'B', count: 10, period: 'day', date: b(30), live: 920 }))
  add(buildWeight({ id: 'wb', batchId: 'B', date: b(49), mode: 'total', sampleCount: 10, totalKg: 26 }))
  add(buildSale({ id: 'sb', batchId: 'B', kind: bKind, count: 910, weightKg: bKind === 'liveKg' ? 2366 : 1950, unitPrice: bKind === 'liveKg' ? 280 : 380, paidNow: 300000, date: b(50), live: 910 }))
  data.batches.find((x) => x.id === 'B').status = 'closed'
  data.batches.find((x) => x.id === 'B').closing = { date: b(51) }
  const asOf = b(60)
  return { data, engine: computeFarm(data, { asOf, settings: s, withMoney: true }), asOf }
}

describe('expert report: where batch 02 lost money, compared with batch 01', () => {
  const { data, engine, asOf } = farm()
  const r = advisorReport({ data, engine, asOf, batchId: 'B' })
  const find = (key) => r.findings.find((f) => f.key === key)

  it('compares with the farmer’s own batches', () => {
    expect(r.basis).toBe('own')
    expect(r.facts.map((f) => f.id)).toEqual(['A', 'B'])
  })

  it('mortality: 6 points more than batch 01 → 60 more dead × what a bird sold for', () => {
    const f = find('adv.mortality')
    expect(f.params).toMatchObject({ pct: 9, best: 3, bestName: 'كوطة 01' })
    expect(fromC(f.impactC)).toBeCloseTo(60 * (2366 * 280) / 910, 0)
  })

  it('deaths bunched in week 3 and mostly at night', () => {
    expect(find('adv.mortWeek')).toMatchObject({ params: { week: 3 } })
    expect(find('adv.night')).toBeTruthy()
  })

  it('price per kg 40 DA below batch 01 on 2 366 kg = 94 640 DA', () => {
    expect(fromC(find('adv.price').impactC)).toBeCloseTo(94640, 0)
  })

  it('feed bought dearer, chicks dearer, more medicine per bird', () => {
    expect(fromC(find('adv.feedPrice').impactC)).toBeCloseTo((4600 - 4000) / 50 * 5000, 0)
    expect(fromC(find('adv.chickPrice').impactC)).toBeCloseTo(20 * 1000, 0)
    expect(find('adv.medicine')).toBeTruthy()
  })

  it('feed per kg (FCR) worse than batch 01', () => {
    const f = find('adv.fcr')
    expect(f.params.fcr).toBeGreaterThan(f.params.best)
    expect(f.impactC).toBeGreaterThan(0)
  })

  it('the extra feed is valued at batch 01’s feed price, so the dearer price is not counted twice', () => {
    const [A, B] = r.facts
    const extraKg = (B.fcr - A.fcr) * B.producedKg
    expect(find('adv.fcr').impactC).toBeCloseTo(extraKg * A.feedPricePerKgC, 0)
    // together: exactly what B's feed cost above «B's meat at A's feed per kg and A's price»
    const together = find('adv.fcr').impactC + find('adv.feedPrice').impactC
    expect(together).toBeCloseTo(B.feedKg * B.feedPricePerKgC - (B.feedKg - extraKg) * A.feedPricePerKgC, 0)
  })

  it('sold 7 days later, half the sale still owed, cleaning break of only 6 days', () => {
    expect(find('adv.late')).toMatchObject({ params: { days: 50, best: 43 } })
    expect(find('adv.credit').params.pct).toBeGreaterThan(50)
    expect(find('adv.breakShort')).toMatchObject({ params: { days: 6 } })
  })

  it('findings come from the biggest money first', () => {
    const withMoney = r.findings.filter((f) => f.impactC > 0).map((f) => f.impactC)
    expect(withMoney).toEqual([...withMoney].sort((x, y) => y - x))
    expect(r.totalImpactC).toBe(withMoney.reduce((s, x) => s + x, 0))
  })

  it('batch 01 is the best: its strengths, no losses against itself', () => {
    const ra = advisorReport({ data, engine, asOf, batchId: 'A' })
    expect(ra.strengths.map((s) => s.key)).toEqual(expect.arrayContaining(['adv.good.mortality', 'adv.good.price']))
    expect(ra.findings.find((f) => f.key === 'adv.mortality')).toBeUndefined()
  })
})

describe('sale prices are compared like with like', () => {
  it('a slaughtered kg (carcass) is never compared with a live kg', () => {
    const { data, engine, asOf } = farm({ bKind: 'slaughterKg' })
    const r = advisorReport({ data, engine, asOf, batchId: 'B' })
    expect(r.findings.find((f) => f.key === 'adv.price')).toBeUndefined()
    expect(r.strengths.find((s) => s.key === 'adv.good.price')).toBeUndefined()
  })
})

describe('a batch still in progress', () => {
  it('no feed-per-kg verdict before closing (feed in the shed counts as eaten until then)', () => {
    const { data, engine, asOf } = farm()
    const open = { ...data, batches: data.batches.map((b) => (b.id === 'B' ? { ...b, status: 'open', closing: undefined } : b)) }
    const r = advisorReport({ data: open, engine, asOf, batchId: 'B' })
    expect(r.findings.find((f) => f.key === 'adv.fcr')).toBeUndefined()
    expect(r.gaps.map((g) => g.key)).toContain('adv.gap.open')
    expect(r.findings.find((f) => f.key === 'adv.chickPrice')).toBeTruthy()
  })
})

describe('with a single batch', () => {
  it('uses the general references and says so', () => {
    const { data, engine, asOf } = farm()
    const one = { ...data, batches: data.batches.filter((b) => b.id === 'B') }
    const r = advisorReport({ data: one, engine, asOf, batchId: 'B' })
    expect(r.basis).toBe('reference')
    expect(r.findings.find((f) => f.key === 'adv.mortality')).toMatchObject({ params: { pct: 9, best: 5, reference: true } })
  })
  it('names what was not recorded', () => {
    const { data, engine, asOf } = farm()
    const noWeights = { ...data, ops: data.ops.filter((o) => o.type !== 'weight') }
    const e = computeFarm(noWeights, { asOf, settings: DEFAULT_SETTINGS, withMoney: true })
    const r = advisorReport({ data: noWeights, engine: e, asOf, batchId: 'B' })
    expect(r.gaps.map((g) => g.key)).toContain('adv.gap.weights')
  })
})
