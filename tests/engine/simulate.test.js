import { describe, it, expect } from 'vitest'
import { simulate } from '../../src/engine/simulate.js'
import { toC } from '../../src/engine/money.js'

const result = { live: 950, poolC: toC(300000), realizedProfitC: 0 }

describe('simulate (requirements §15)', () => {
  it('break-even per head = cost carried by the birds ÷ birds', () => {
    const s = simulate({ result, basis: 'head', expectedPriceC: toC(400) })
    expect(Math.abs(s.breakEvenHeadC - toC(315.79))).toBeLessThanOrEqual(1)
    expect(s.projectedBirds).toBe(950)
    expect(s.revenueC).toBe(toC(380000))
    expect(s.profitC).toBe(toC(80000))
  })

  it('break-even per kg live with the expected average weight', () => {
    const s = simulate({ result, basis: 'liveKg', expectedAvgKg: 2.5, expectedPriceC: toC(150) })
    expect(Math.abs(s.breakEvenKgC - toC(126.32))).toBeLessThanOrEqual(1)
    expect(s.revenueC).toBe(toC(150 * 950 * 2.5))
  })

  it('future mortality and extra costs are assumptions the user typed', () => {
    const s = simulate({ result, basis: 'head', expectedPriceC: toC(400), futureMortalityPct: 2, extraCostsC: toC(20000) })
    expect(s.projectedBirds).toBe(931)
    expect(s.costC).toBe(toC(320000))
    expect(s.assumptions).toEqual(expect.arrayContaining(['sim.futureMortality', 'sim.extraCosts']))
  })

  it('per kg without a weight cannot be computed, and says so', () => {
    const s = simulate({ result, basis: 'liveKg', expectedPriceC: toC(150) })
    expect(s.breakEvenKgC).toBe(null)
    expect(s.revenueC).toBe(null)
    expect(s.assumptions).toContain('sim.weightMissing')
  })

  it('no birds or unknown cost → nothing invented', () => {
    expect(simulate({ result: { live: 0, poolC: 0 }, basis: 'head', expectedPriceC: toC(400) }).breakEvenHeadC).toBe(null)
    expect(simulate({ result: { live: 10, poolC: null }, basis: 'head', expectedPriceC: toC(400) }).profitC).toBe(null)
  })
})
