import { describe, it, expect } from 'vitest'
import { computeFarm } from '../../src/engine/index.js'
import { buildBatch, buildFeedPurchase, buildExpense, DEFAULT_SETTINGS } from '../../src/data/records.js'
import { toC } from '../../src/engine/money.js'

// Turn builder writes into stored records (what a store would hand back).
let seq = 0
function store(...groups) {
  const data = { batches: [], ops: [], money: [], schedule: [], breeds: [], audit: [], members: [] }
  for (const writes of groups) for (const w of writes) data[w.col].push({ id: w.id, ...w.data, seq: ++seq, createdBy: 'u1' })
  return data
}

describe('computeFarm', () => {
  const b1 = buildBatch({ id: 'b1', name: 'B1', received: 1000, unitPrice: 100, breedId: 'cobb500', receivedDate: '2026-12-01', ageDayAtReception: 1 }, DEFAULT_SETTINGS)
  const feed = buildFeedPurchase({ id: 'f1', date: '2026-12-02', feedType: 'demarrage', bags: 40, bagKg: 50, bagPrice: 3500, issueTo: 'b1' })
  const elec = buildExpense({ id: 'e1', category: 'electricity', total: 9000, date: '2026-12-05', allocations: [{ batchId: 'b1', pct: 100 }] })
  const data = store(b1, feed, elec)

  it('gives each batch its numbers from all the records', () => {
    const r = computeFarm(data, { asOf: '2026-12-06', settings: DEFAULT_SETTINGS, withMoney: true })
    const b = r.batches.b1
    expect(b.live).toBe(1000)
    expect(b.productionCostC).toBe(toC(100000 + 140000 + 9000))
    expect(b.perBirdC).toBe(toC(249))
    expect(b.status).toBe('raising')
    expect(r.feed.byType.demarrage.stockKg).toBe(0)
  })

  it('a worker (no money) still gets counts', () => {
    const r = computeFarm({ ...data, money: [] }, { asOf: '2026-12-06', settings: DEFAULT_SETTINGS, withMoney: false })
    expect(r.batches.b1.live).toBe(1000)
    expect(r.batches.b1.perBirdC).toBe(null)
  })

  it('ignores a voided batch', () => {
    const d = { ...data, batches: data.batches.map((b) => ({ ...b, voided: { reason: 'x' } })) }
    expect(computeFarm(d, { asOf: '2026-12-06', settings: DEFAULT_SETTINGS, withMoney: true }).batches.b1).toBeUndefined()
  })
})
