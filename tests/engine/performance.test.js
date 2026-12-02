import { describe, it, expect } from 'vitest'
import { weightStats, growth, lastAvgBefore, performance } from '../../src/engine/performance.js'
import { toC } from '../../src/engine/money.js'

const batch = { id: 'b1', received: 1000, receivedDate: '2026-12-01', hatchDate: '2026-12-01', avgWeightAtReceptionG: 42 }
const w = (date, avgG, extra = {}) => ({ type: 'weight', batchId: 'b1', date, sampleCount: 50, sampleTotalG: avgG * 50, ...extra })

describe('weightStats', () => {
  it('average from the sample total', () => {
    expect(weightStats(w('2026-12-10', 300))).toMatchObject({ avgG: 300, n: 50, cvPct: null, uniformityPct: null })
  })
  it('individual weights give spread, CV% and uniformity (±10 %)', () => {
    const s = weightStats({ type: 'weight', individualG: [2000, 2100, 1900, 2500, 1500] })
    expect(s.avgG).toBe(2000)
    expect(s.n).toBe(5)
    expect(s.uniformityPct).toBe(60)
    expect(s.sdG).toBeCloseTo(Math.sqrt((0 + 10000 + 10000 + 250000 + 250000) / 5), 6)
    expect(s.cvPct).toBeCloseTo((s.sdG / 2000) * 100, 6)
  })
})

describe('growth', () => {
  it('lists weighings by date with the day number and the change', () => {
    const g = growth([w('2026-12-15', 450), w('2026-12-08', 180), { ...w('2026-12-10', 999), voided: { reason: 'x' } }], batch)
    expect(g).toEqual([
      { date: '2026-12-08', dayN: 8, avgG: 180, deltaG: null, n: 50, uniformityPct: null },
      { date: '2026-12-15', dayN: 15, avgG: 450, deltaG: 270, n: 50, uniformityPct: null },
    ])
  })
  it('lastAvgBefore gives the last average on or before a date', () => {
    const list = [w('2026-12-08', 180), w('2026-12-15', 450)]
    expect(lastAvgBefore(list, '2026-12-14')).toEqual({ avgG: 180, date: '2026-12-08' })
    expect(lastAvgBefore(list, '2026-12-01')).toBe(null)
  })
})

describe('performance (spec §17.1)', () => {
  const weights = [w('2026-12-20', 1500), w('2026-12-28', 2300)]
  const sales = [{ id: 's1', type: 'sale', batchId: 'b1', kind: 'liveKg', count: 400, weightKg: 960, date: '2026-12-25' }]
  const base = {
    batch, weights, sales,
    result: { live: 580, productionCostC: toC(500000) },
    feedBatch: { demarrage: { issuedKg: 1000, returnedKg: 100, leftKg: 0, costC: toC(60000) }, croissance: { issuedKg: 2000, returnedKg: 0, leftKg: 0, costC: toC(130000) } },
  }

  it('FCR = feed eaten ÷ live weight produced, with the formula’s parts', () => {
    const p = performance(base)
    expect(p.feedConsumedKg).toBe(2900)
    expect(p.producedKg).toBeCloseTo(960 + 580 * 2.3 - 42, 6)
    expect(p.fcr).toBeCloseTo(2900 / 2252, 6)
    expect(p.producedEstimated).toBe(true)
    expect(p.feedIncludesShedStock).toBe(false)
  })

  it('cost per kg live and feed cost per kg', () => {
    const p = performance(base)
    expect(p.costPerKgC).toBeCloseTo(toC(500000) / 2252, 6)
    expect(p.feedCostPerKgC).toBeCloseTo(toC(190000) / 2252, 6)
  })

  it('unknown reception weight: left out and said', () => {
    const p = performance({ ...base, batch: { ...batch, avgWeightAtReceptionG: null } })
    expect(p.producedKg).toBeCloseTo(960 + 1334, 6)
    expect(p.assumptions).toContain('perf.receptionWeightUnknown')
  })

  it('no count of feed left in the shed: the figure may include it', () => {
    const p = performance({ ...base, feedBatch: { demarrage: { issuedKg: 3000, returnedKg: 100, leftKg: null, costC: 0 } } })
    expect(p.feedIncludesShedStock).toBe(true)
    expect(p.assumptions).toContain('perf.shedStockIncluded')
  })

  it('a sale by the head is estimated from the last weighing before it', () => {
    const p = performance({ ...base, sales: [{ ...sales[0], kind: 'head', weightKg: undefined }] })
    expect(p.producedKg).toBeCloseTo(400 * 1.5 + 1334 - 42, 6)
    expect(p.assumptions).toContain('perf.saleWeightEstimated')
  })

  it('all weights measured (sold by kg, none left) → not estimated', () => {
    const p = performance({ ...base, result: { live: 0, productionCostC: toC(500000) } })
    expect(p.producedEstimated).toBe(false)
  })

  it('no weighing and no sale by weight → cannot be computed', () => {
    const p = performance({ ...base, weights: [], sales: [] })
    expect(p.fcr).toBe(null)
    expect(p.costPerKgC).toBe(null)
  })
})
