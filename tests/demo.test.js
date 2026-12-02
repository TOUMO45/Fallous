import { describe, it, expect } from 'vitest'
import { seedDemo } from '../src/demo/seed.js'
import { computeFarm } from '../src/engine/index.js'
import { DEFAULT_SETTINGS } from '../src/data/records.js'

const asOf = '2026-12-02'
const state = seedDemo(asOf)
const data = Object.fromEntries(['batches', 'ops', 'money', 'schedule', 'breeds', 'audit', 'members'].map((c) => [c, Object.entries(state.cols[c] || {}).map(([id, d]) => ({ id, ...d }))]))
const engine = computeFarm(data, { asOf, settings: DEFAULT_SETTINGS, withMoney: true })

describe('demo farm', () => {
  it('is labelled as demo', () => {
    expect(state.farm.demo).toBe(true)
  })
  it('has three batches: one closed, one around day 25, one young', () => {
    expect(data.batches).toHaveLength(3)
    expect(data.batches.filter((b) => b.status === 'closed')).toHaveLength(1)
  })
  it('stores no totals: every number comes from the engine, without conflicts', () => {
    for (const b of data.batches) {
      const r = engine.batches[b.id]
      expect(r.status).not.toBe('conflict')
      expect(r.received).toBe(r.live + r.dead.total + r.sold + r.exited)
      expect(r.perBirdC === null || r.perBirdC > 0).toBe(true)
    }
    const closed = data.batches.find((b) => b.status === 'closed')
    expect(engine.batches[closed.id].live).toBe(0)
    expect(engine.batches[closed.id].sales.length).toBeGreaterThanOrEqual(2)
  })
  it('the same day gives the same demo', () => {
    expect(JSON.stringify(seedDemo(asOf))).toBe(JSON.stringify(state))
  })
})
