import { describe, it, expect } from 'vitest'
import { breakEven } from '../../src/engine/breakEven.js'
import { toC, fromC } from '../../src/engine/money.js'

// 1000 chicks × 100 DA, 200 000 DA of costs given to the batch, 50 dead → 950 alive
const result = {
  live: 950,
  perBirdC: toC(300000) / 950,
  productionCostC: toC(300000),
  costByCategory: { chicks: toC(100000), feed: toC(180000), medicine: toC(20000) },
  growth: [{ date: '2026-12-20', avgG: 1500 }, { date: '2026-12-27', avgG: 2100 }],
}

describe('the lowest price to sell without loss (cost of one live bird so far)', () => {
  it('per bird: 300 000 ÷ 950 = 315,79 DA — chick 105,26 + expenses 210,53', () => {
    const b = breakEven(result)
    expect(fromC(b.perBirdC)).toBeCloseTo(315.79, 2)
    expect(fromC(b.chickPartC)).toBeCloseTo(105.26, 2)
    expect(fromC(b.costsPartC)).toBeCloseTo(210.53, 2)
    expect(b.live).toBe(950)
  })
  it('per kg with the last weighing (2,1 kg): 150,38 DA', () => {
    const b = breakEven(result)
    expect(b.avgKg).toBe(2.1)
    expect(fromC(b.perKgC)).toBeCloseTo(150.38, 2)
  })
  it('no weighing → no price per kg', () => {
    expect(breakEven({ ...result, growth: [] }).perKgC).toBe(null)
  })
  it('no bird alive → nothing to price', () => {
    expect(breakEven({ ...result, live: 0, perBirdC: null })).toBe(null)
  })
})
