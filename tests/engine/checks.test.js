import { describe, it, expect } from 'vitest'
import { checkCount, unusualMortality, unusualWeight, unusualFeedIssue, mortalityStats } from '../../src/engine/checks.js'

describe('checkCount (impossible → refused)', () => {
  it('refuses more than the birds alive', () => {
    expect(checkCount({ kind: 'mortality', count: 951, live: 950 })).toBe('count.err.overLive')
    expect(checkCount({ kind: 'sale', count: 950, live: 950 })).toBe(null)
  })
  it('refuses zero, negative and fractions', () => {
    expect(checkCount({ kind: 'mortality', count: 0, live: 10 })).toBe('count.err.zero')
    expect(checkCount({ kind: 'mortality', count: -2, live: 10 })).toBe('count.err.zero')
    expect(checkCount({ kind: 'exit', count: 2.5, live: 10 })).toBe('count.err.whole')
  })
})

describe('unusual entries (asked, not refused) — spec §17.7', () => {
  it('deaths far above the recent days', () => {
    expect(unusualMortality({ count: 30, recentDaily: [3, 4, 2, 5, 3], factor: 3 })).toBe('hint.mortalityHigh')
    expect(unusualMortality({ count: 8, recentDaily: [3, 4, 2, 5, 3], factor: 3 })).toBe(null)
  })
  it('needs at least 3 days of history', () => {
    expect(unusualMortality({ count: 30, recentDaily: [3, 4], factor: 3 })).toBe(null)
  })
  it('a weight lower than the previous one', () => {
    expect(unusualWeight({ avgG: 1800, previousAvgG: 2000 })).toBe('hint.weightDrop')
    expect(unusualWeight({ avgG: 2100, previousAvgG: 2000 })).toBe(null)
    expect(unusualWeight({ avgG: 2100, previousAvgG: null })).toBe(null)
  })
  it('feed issued far above the usual daily amount', () => {
    expect(unusualFeedIssue({ kg: 500, dailyIssues: [100, 120, 110], factor: 3 })).toBe('hint.feedHigh')
    expect(unusualFeedIssue({ kg: 200, dailyIssues: [100, 120, 110], factor: 3 })).toBe(null)
  })
})

describe('mortalityStats (requirements §9)', () => {
  const batch = { id: 'b1', received: 1000, receivedDate: '2026-12-01' }
  const ops = [
    { type: 'mortality', batchId: 'b1', date: '2026-12-02', count: 2, period: 'day' },
    { type: 'mortality', batchId: 'b1', date: '2026-12-05', count: 5, period: 'night' },
    { type: 'mortality', batchId: 'b1', date: '2026-12-05', count: 3, period: 'day' },
    { type: 'mortality', batchId: 'b1', date: '2026-12-05', count: 1, period: 'unknown', voided: { reason: 'x' } },
    { type: 'sale', batchId: 'b1', date: '2026-12-03', count: 98 },
  ]

  it('counts today by period and the whole cycle', () => {
    const s = mortalityStats(ops, batch, '2026-12-05', { mortalityAlertPct: 1 })
    expect(s.today).toBe(8)
    expect(s.day).toBe(5)
    expect(s.night).toBe(5)
    expect(s.unknown).toBe(0)
    expect(s.total).toBe(10)
    expect(s.cumulativePct).toBeCloseTo(1, 10)
  })

  it('daily rate = today ÷ birds alive at the start of the day × 100', () => {
    const s = mortalityStats(ops, batch, '2026-12-05', { mortalityAlertPct: 1 })
    expect(s.dailyRatePct).toBeCloseTo((8 / 900) * 100, 10)
    expect(s.alert).toBe(false)
  })

  it('raises a review alert over the farm’s threshold, naming no disease', () => {
    const s = mortalityStats(ops, batch, '2026-12-05', { mortalityAlertPct: 0.5 })
    expect(s.alert).toBe(true)
    expect(s.alertKey).toBe('alert.mortalityReview')
  })

  it('gives a series per day for the chart', () => {
    const s = mortalityStats(ops, batch, '2026-12-05', { mortalityAlertPct: 1 })
    expect(s.series).toEqual([
      { date: '2026-12-02', day: 2, night: 0, unknown: 0 },
      { date: '2026-12-05', day: 3, night: 5, unknown: 0 },
    ])
  })
})
