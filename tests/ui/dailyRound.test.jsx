import { describe, it, expect } from 'vitest'
import { buildRound } from '../../src/data/records.js'

describe('buildRound (spec §17.2)', () => {
  const rows = [
    { batchId: 'b1', live: 950, day: 2, night: 1, unknown: null, feedType: 'croissance', feedKg: 50 },
    { batchId: 'b2', live: 400, day: null, night: null, unknown: null, feedType: 'demarrage', feedKg: null },
  ]

  it('makes separate records per batch and per period; an empty batch writes nothing', () => {
    const w = buildRound(rows, '2026-12-05')
    expect(w.filter((x) => x.data.batchId === 'b2')).toEqual([])
    const b1 = w.filter((x) => x.data.batchId === 'b1')
    expect(b1.map((x) => [x.data.type, x.data.period ?? x.data.feedType, x.data.count ?? x.data.kg])).toEqual([
      ['mortality', 'day', 2], ['mortality', 'night', 1], ['feedIssue', 'croissance', 50],
    ])
    expect(new Set(w.map((x) => x.id)).size).toBe(w.length)
    expect(w.every((x) => x.data.date === '2026-12-05')).toBe(true)
  })

  it('refuses deaths above the birds alive for a batch', () => {
    expect(() => buildRound([{ batchId: 'b1', live: 2, day: 2, night: 1 }], '2026-12-05')).toThrow('count.err.overLive')
  })

  it('«no deaths today» (a 0 typed) is a recorded day: one zero record, so the day is not «missing»', () => {
    const w = buildRound([{ batchId: 'b1', live: 950, day: 0, night: null, unknown: null, feedType: 'croissance', feedKg: null }], '2026-12-05')
    expect(w.map((x) => [x.data.type, x.data.count])).toEqual([['mortality', 0]])
  })
  it('zero deaths but feed given: the feed record is enough, no zero record', () => {
    const w = buildRound([{ batchId: 'b1', live: 950, day: 0, night: 0, unknown: null, feedType: 'croissance', feedKg: 50 }], '2026-12-05')
    expect(w.map((x) => x.data.type)).toEqual(['feedIssue'])
  })

  it('nothing typed → nothing to save', () => {
    expect(() => buildRound([{ batchId: 'b1', live: 10 }], '2026-12-05')).toThrow('round.nothing')
  })

  it('keeps the same ids for the same round (retry does not duplicate)', () => {
    const ids = { b1: 'r1' }
    const a = buildRound(rows, '2026-12-05', ids).map((x) => x.id)
    const b = buildRound(rows, '2026-12-05', ids).map((x) => x.id)
    expect(a).toEqual(b)
  })
})
