import { describe, it, expect } from 'vitest'
import { replayFeed } from '../../src/engine/feed.js'
import { toC } from '../../src/engine/money.js'

let seq = 0
const buy = (id, date, feedType, bags, bagPrice, bagKg = 50) => ({
  op: { id, type: 'feedIn', date, feedType, bags, bagKg, kg: bags * bagKg, seq: ++seq },
  money: { id, type: 'feedPurchase', date, feedType, bags, bagKg, bagPriceC: toC(bagPrice), totalC: toC(bagPrice) * bags, seq },
})
const op = (id, type, date, extra) => ({ id, type, date, seq: ++seq, ...extra })
const run = (items, ops = [], opts) => replayFeed({
  ops: [...items.map((x) => x.op), ...ops],
  money: items.map((x) => x.money),
}, opts)

describe('feed purchases', () => {
  it('4 bags × 3 500 DA = 14 000 DA and 200 kg (§21-ب)', () => {
    const r = run([buy('p1', '2026-12-01', 'demarrage', 4, 3500)])
    expect(r.byType.demarrage.purchasedC).toBe(toC(14000))
    expect(r.byType.demarrage.purchasedKg).toBe(200)
    expect(r.byType.demarrage.purchasedBags).toBe(4)
    expect(r.byType.demarrage.stockKg).toBe(200)
  })

  it('weighted average over purchases at different prices', () => {
    const r = run([buy('p1', '2026-12-01', 'demarrage', 10, 3000), buy('p2', '2026-12-02', 'demarrage', 10, 3600)])
    expect(r.byType.demarrage.avgCPerKg).toBeCloseTo(toC(66), 6)
  })
})

describe('issuing feed to a batch', () => {
  const two = [buy('p1', '2026-12-01', 'demarrage', 10, 3000), buy('p2', '2026-12-02', 'demarrage', 10, 3600)]

  it('charges kg × average at that moment, and stock goes down', () => {
    const r = run(two, [op('i1', 'feedIssue', '2026-12-03', { batchId: 'b1', feedType: 'demarrage', kg: 150 })])
    expect(r.opCost.get('i1')).toEqual({ costC: toC(9900), estimated: false })
    expect(r.byType.demarrage.stockKg).toBe(850)
    expect(r.perBatch.b1.demarrage.issuedKg).toBe(150)
    expect(r.perBatch.b1.demarrage.costC).toBe(toC(9900))
  })

  it('buying then issuing does not double the cost (§21-هـ)', () => {
    const r = run([buy('p1', '2026-12-01', 'demarrage', 4, 3500)], [op('i1', 'feedIssue', '2026-12-01', { batchId: 'b1', feedType: 'demarrage', kg: 200 })])
    expect(r.perBatch.b1.demarrage.costC).toBe(toC(14000))
    expect(r.byType.demarrage.stockValueC).toBe(0)
  })

  it('more than in stock: the extra is costed at the last average and marked estimated', () => {
    const r = run([buy('p1', '2026-12-01', 'croissance', 1, 3000)], [op('i1', 'feedIssue', '2026-12-02', { batchId: 'b1', feedType: 'croissance', kg: 80 })])
    expect(r.opCost.get('i1').estimated).toBe(true)
    expect(r.opCost.get('i1').costC).toBe(toC(80 * 60))
    expect(r.byType.croissance.stockKg).toBe(-30)
    expect(r.warnings.some((w) => w.key === 'feed.warn.negativeStock')).toBe(true)
  })

  it('feed handed out before its purchase was entered is priced by that purchase, not pushed onto later feed', () => {
    const other = buy('p0', '2026-11-20', 'demarrage', 1, 3000) // another feed type: the farm has money records
    const r = run([other, buy('p1', '2026-12-03', 'finition', 20, 3500)],
      [op('i1', 'feedIssue', '2026-12-01', { batchId: 'b1', feedType: 'finition', kg: 200 })])
    expect(r.opCost.get('i1').costC).toBe(toC(200 * 70))
    expect(r.perBatch.b1.finition.costUnknown).toBe(false)
    expect(r.byType.finition.stockKg).toBe(800)
    expect(r.byType.finition.stockValueC).toBe(toC(800 * 70))
    expect(r.byType.finition.avgCPerKg).toBe(toC(70))
  })

  it('more than in stock, the purchase entered later at a dearer price: the extra is re-priced by that purchase', () => {
    // 100 kg in store at 68 DA; 300 kg given → 200 kg short; then 1 000 kg bought at 76 DA
    const r = run([buy('p1', '2026-12-01', 'croissance', 2, 3400), buy('p2', '2026-12-05', 'croissance', 20, 3800)],
      [op('i1', 'feedIssue', '2026-12-02', { batchId: 'b1', feedType: 'croissance', kg: 300 })])
    expect(r.opCost.get('i1').costC).toBeCloseTo(toC(100 * 68 + 200 * 76), 6)
    expect(r.perBatch.b1.croissance.costC).toBeCloseTo(toC(22000), 6)
    expect(r.byType.croissance.stockKg).toBe(800)
    expect(r.byType.croissance.avgCPerKg).toBeCloseTo(toC(76), 6)
    expect(r.byType.croissance.stockValueC).toBeCloseTo(toC(800 * 76), 6)
  })

  it('feed given, part returned, and only then the purchase: the batch pays for what it kept', () => {
    const other = buy('p0', '2026-11-20', 'demarrage', 1, 3000)
    const r = run([other, buy('p1', '2026-12-04', 'finition', 20, 3500)], [
      op('i1', 'feedIssue', '2026-12-01', { batchId: 'b1', feedType: 'finition', kg: 200 }),
      op('r1', 'feedReturn', '2026-12-02', { batchId: 'b1', feedType: 'finition', kg: 50 }),
    ])
    expect(r.perBatch.b1.finition.costC).toBeCloseTo(toC(150 * 70), 6)
    expect(r.perBatch.b1.finition.costUnknown).toBe(false)
    expect(r.byType.finition.stockKg).toBe(850)
    expect(r.byType.finition.avgCPerKg).toBeCloseTo(toC(70), 6)
  })

  it('no purchase ever: the cost cannot be computed', () => {
    const r = run([], [op('i1', 'feedIssue', '2026-12-02', { batchId: 'b1', feedType: 'finition', kg: 50 })])
    expect(r.opCost.get('i1')).toEqual({ costC: null, estimated: true })
  })

  it('a purchase entered late with an earlier date changes the issue cost on replay (§21-ط)', () => {
    const late = buy('p0', '2026-11-30', 'demarrage', 10, 2000)
    const r = run([late, ...two], [op('i1', 'feedIssue', '2026-12-03', { batchId: 'b1', feedType: 'demarrage', kg: 150 })])
    // stock before issue: 500 kg @40 + 500 @60 + 500 @72 → 1500 kg, value 86 000 → 57.33/kg
    expect(r.opCost.get('i1').costC).toBeCloseTo((toC(86000) / 1500) * 150, 6)
  })
})

describe('returns, damage, what is left in the shed', () => {
  const base = [buy('p1', '2026-12-01', 'demarrage', 10, 3000), buy('p2', '2026-12-02', 'demarrage', 10, 3600)]
  const issue = op('i1', 'feedIssue', '2026-12-03', { batchId: 'b1', feedType: 'demarrage', kg: 150 })

  it('a return goes back to stock at the cost it was issued at', () => {
    const r = run(base, [issue, op('r1', 'feedReturn', '2026-12-05', { batchId: 'b1', feedType: 'demarrage', kg: 50 })])
    expect(r.opCost.get('r1').costC).toBe(-toC(3300))
    expect(r.byType.demarrage.stockKg).toBe(900)
    expect(r.perBatch.b1.demarrage.returnedKg).toBe(50)
    expect(r.perBatch.b1.demarrage.costC).toBe(toC(6600))
  })

  it('damage in the store is a farm loss, not a batch cost', () => {
    const r = run(base, [op('d1', 'feedDamage', '2026-12-03', { batchId: null, feedType: 'demarrage', kg: 100 })])
    expect(r.byType.demarrage.damagedStoreKg).toBe(100)
    expect(r.byType.demarrage.damagedStoreC).toBe(toC(6600))
    expect(r.byType.demarrage.stockKg).toBe(900)
    expect(r.perBatch.b1).toBeUndefined()
  })

  it('remembers the last count of feed left in the shed', () => {
    const r = run(base, [issue,
      op('l1', 'feedLeft', '2026-12-04', { batchId: 'b1', feedType: 'demarrage', kg: 60 }),
      op('l2', 'feedLeft', '2026-12-06', { batchId: 'b1', feedType: 'demarrage', kg: 20 })])
    expect(r.perBatch.b1.demarrage.leftKg).toBe(20)
  })

  it('voided records are ignored', () => {
    const r = run(base, [{ ...issue, voided: { reason: 'x' } }])
    expect(r.byType.demarrage.issuedKg).toBe(0)
  })
})

describe('worker view (no money)', () => {
  it('quantities are right and costs are null', () => {
    const r = replayFeed({ ops: [buy('p1', '2026-12-01', 'demarrage', 4, 3500).op, op('i1', 'feedIssue', '2026-12-02', { batchId: 'b1', feedType: 'demarrage', kg: 50 })], money: [] })
    expect(r.byType.demarrage.stockKg).toBe(150)
    expect(r.byType.demarrage.purchasedC).toBe(null)
    expect(r.opCost.get('i1').costC).toBe(null)
  })
})

describe('low stock alert', () => {
  it('is on when bags left are below the threshold', () => {
    const r = run([buy('p1', '2026-12-01', 'demarrage', 4, 3500)], [], { feedLowBags: { demarrage: 5 }, bagKg: 50 })
    expect(r.byType.demarrage.low).toBe(true)
    const r2 = run([buy('p1', '2026-12-01', 'demarrage', 4, 3500)], [], { feedLowBags: { demarrage: null } })
    expect(r2.byType.demarrage.low).toBe(false)
  })
})

describe('a return larger than the feed still waiting for a price', () => {
  it('nets what it can; the extra is an ordinary return (no crash, nothing charged)', () => {
    const other = buy('p0', '2026-11-20', 'demarrage', 1, 3000)
    const r = run([other, buy('p2', '2026-12-04', 'finition', 20, 3500)], [
      op('i1', 'feedIssue', '2026-11-26', { batchId: 'b1', feedType: 'finition', kg: 100 }),
      op('r1', 'feedReturn', '2026-12-02', { batchId: 'b1', feedType: 'finition', kg: 120 }),
    ])
    expect(r.perBatch.b1.finition.returnedKg).toBe(120)
    expect(r.perBatch.b1.finition.costC).toBe(0)
    expect(r.opCost.get('i1').costC).toBe(0) // all given back: a known zero, not «unknown»
    expect(r.byType.finition.stockKg).toBe(1020)
  })
})
