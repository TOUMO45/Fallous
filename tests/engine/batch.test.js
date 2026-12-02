import { describe, it, expect } from 'vitest'
import { replayBatch, batchStatus } from '../../src/engine/batch.js'
import { batchEvents } from '../../src/engine/events.js'
import { toC } from '../../src/engine/money.js'

// Small event builders (already in replay order unless a test mixes them).
let seq = 0
const receive = (count, totalDA, date = '2026-12-01') => ({ kind: 'receive', id: 'b', date, seq: ++seq, count, amountC: toC(totalDA) })
const cost = (DA, date, category = 'other') => ({ kind: 'cost', id: `c${++seq}`, date, seq, amountC: toC(DA), category })
const dead = (count, date, period = 'day') => ({ kind: 'mortality', id: `m${++seq}`, date, seq, count, period })
const sale = (count, netDA, date, sellingDA = 0) => ({ kind: 'sale', id: `s${++seq}`, date, seq, count, netC: toC(netDA), sellingCostsC: toC(sellingDA) })
const exit = (count, date) => ({ kind: 'exit', id: `e${++seq}`, date, seq, count })
const close = (a, b) => expect(Math.abs(a - b)).toBeLessThanOrEqual(1)

describe('cost per bird before any sale (§13, §21-ج)', () => {
  it('1000 chicks × 100 DA + 200 000 DA costs, 50 dead → 950 live, ≈ 315,79 DA per bird', () => {
    const r = replayBatch([receive(1000, 100000), cost(200000, '2026-12-10'), dead(50, '2026-12-12')])
    expect(r.live).toBe(950)
    expect(r.dead.total).toBe(50)
    close(r.perBirdC, toC(315.79))
    expect(r.mortalityPct).toBe(5)
    expect(r.productionCostC).toBe(toC(300000))
  })

  it('litter or heating paid the day before the chicks arrive is part of the birds’ cost, not a late cost', () => {
    const r = replayBatch([cost(15000, '2026-11-30', 'litter'), receive(1000, 100000, '2026-12-01')])
    expect(r.poolC).toBe(toC(115000))
    expect(r.lateCostsC).toBe(0)
    close(r.perBirdC, toC(115))
  })

  it('deaths keep their cost on the living birds', () => {
    const r = replayBatch([receive(1000, 100000), dead(50, '2026-12-02')])
    expect(r.poolC).toBe(toC(100000))
  })

  it('no birds left → cost per bird cannot be computed', () => {
    const r = replayBatch([receive(10, 1000), sale(10, 5000, '2026-12-20')])
    expect(r.perBirdC).toBe(null)
  })
})

describe('partial sale (§13, §21-د)', () => {
  const base = () => [receive(100, 20000), sale(40, 12000, '2026-12-20'), cost(3000, '2026-12-22')]

  it('40 of 100 sold: cost of sales 8 000, 60 left carry 12 000; +3 000 → 15 000 → 250 per bird', () => {
    const [rcv, s] = base()
    const afterSale = replayBatch([rcv, s])
    expect(afterSale.sales[0].cogsC).toBe(toC(8000))
    expect(afterSale.poolC).toBe(toC(12000))
    expect(afterSale.live).toBe(60)
    const r = replayBatch(base())
    expect(r.poolC).toBe(toC(15000))
    expect(r.perBirdC).toBe(toC(250))
    expect(r.sales[0].cogsC).toBe(toC(8000))
  })

  it('later deaths lower the count, the cost stays on the living', () => {
    const r = replayBatch([...base(), dead(10, '2026-12-23')])
    expect(r.live).toBe(50)
    expect(r.perBirdC).toBe(toC(300))
  })

  it('if all the remaining birds die, what is left becomes a recognised loss', () => {
    const r = replayBatch([...base(), dead(60, '2026-12-23')])
    expect(r.poolC).toBe(0)
    expect(r.recognizedLossC).toBe(toC(15000))
  })

  it('selling costs are charged to the sale, not to the birds left', () => {
    const r = replayBatch([receive(100, 20000), sale(40, 12000, '2026-12-20', 500)])
    expect(r.sellingCostsC).toBe(toC(500))
    expect(r.poolC).toBe(toC(12000))
    expect(r.realizedProfitC).toBe(toC(12000 - 8000 - 500))
  })
})

describe('order of events', () => {
  it('a cost and a sale on the same day: the cost comes first, even if typed after (Review Focus 1)', () => {
    const rcv = receive(100, 20000)
    const s = sale(40, 12000, '2026-12-20')
    const c = cost(3000, '2026-12-20')
    expect(c.seq).toBeGreaterThan(s.seq)
    const r = replayBatch([rcv, s, c])
    expect(r.sales[0].cogsC).toBe(toC(9200))
  })

  it('correcting an old cost changes later results on replay (§21-ط)', () => {
    const a = replayBatch([receive(100, 20000), cost(1000, '2026-12-10'), sale(50, 15000, '2026-12-20')])
    const b = replayBatch([receive(100, 20000), cost(3000, '2026-12-10'), sale(50, 15000, '2026-12-20')])
    expect(a.sales[0].cogsC).toBe(toC(10500))
    expect(b.sales[0].cogsC).toBe(toC(11500))
  })
})

describe('impossible counts (Review Focus 5)', () => {
  it('two sales on the same day beyond the birds alive: flagged, never negative, money withheld', () => {
    const r = replayBatch([receive(100, 20000), sale(70, 1, '2026-12-20'), sale(50, 1, '2026-12-20')])
    expect(r.status).toBe('conflict')
    expect(r.conflicts).toHaveLength(1)
    expect(r.live).toBeGreaterThanOrEqual(0)
    expect(r.realizedProfitC).toBe(null)
    expect(r.perBirdC).toBe(null)
  })

  it('a death entered later with an old date that makes a past sale impossible', () => {
    const r = replayBatch([receive(100, 20000), sale(100, 30000, '2026-12-20'), dead(5, '2026-12-10')])
    expect(r.status).toBe('conflict')
  })
})

describe('other exits and late costs', () => {
  it('an exit without sale takes its share of the cost; the rest keep the same cost per bird', () => {
    const r = replayBatch([receive(100, 10000), exit(10, '2026-12-10')])
    expect(r.exitCostC).toBe(toC(1000))
    expect(r.perBirdC).toBe(toC(100))
    expect(r.exited).toBe(10)
  })

  it('a cost after the last bird left is a loss of the cycle, not on any bird', () => {
    const r = replayBatch([receive(10, 1000), sale(10, 3000, '2026-12-20'), cost(500, '2026-12-22', 'cleaning')])
    expect(r.poolC).toBe(0)
    expect(r.lateCostsC).toBe(toC(500))
    expect(r.realizedProfitC).toBe(toC(3000 - 1000 - 500))
  })

  it('feed returned after most birds were sold: the pool never goes below zero, the rest is a gain', () => {
    const r = replayBatch([receive(10, 1000), cost(500, '2026-12-05', 'feed'), sale(9, 2000, '2026-12-20'),
      { kind: 'cost', id: 'ret', date: '2026-12-21', seq: ++seq, amountC: -toC(400), category: 'feed' }])
    expect(r.poolC).toBe(0)
    expect(r.feedReturnGainC).toBe(toC(400 - 150))
  })
})

describe('closing invariant (spec §8)', () => {
  it('when every bird is out, realised profit = net sales + other income − (cycle costs + selling costs)', () => {
    const events = [receive(1000, 100000), cost(150000, '2026-12-10', 'feed'), dead(30, '2026-12-12', 'night'),
      sale(400, 220000, '2026-12-30', 2000), cost(20000, '2026-12-31', 'labor'), exit(5, '2027-01-02'),
      sale(565, 300000, '2027-01-05', 3000), cost(4000, '2027-01-08', 'cleaning'),
      { kind: 'otherIncome', id: 'oi', date: '2027-01-09', seq: ++seq, amountC: toC(8000) }]
    const r = replayBatch(events)
    expect(r.live).toBe(0)
    expect(r.received).toBe(r.live + r.dead.total + r.sold + r.exited)
    close(r.realizedProfitC, r.salesNetC + r.otherIncomeC - (r.productionCostC + r.sellingCostsC))
  })
})

describe('closing invariant with returned feed', () => {
  it('still holds when a feed return is bigger than what the last birds carry', () => {
    const r = replayBatch([receive(10, 1000), cost(500, '2026-12-05', 'feed'), sale(9, 2000, '2026-12-20'),
      { kind: 'cost', id: 'ret2', date: '2026-12-21', seq: ++seq, amountC: -toC(400), category: 'feed' }, sale(1, 300, '2026-12-22')])
    expect(r.live).toBe(0)
    close(r.realizedProfitC, r.salesNetC + r.otherIncomeC - (r.productionCostC + r.sellingCostsC))
  })
})

describe('mortality by period', () => {
  it('counts day, night and unknown separately', () => {
    const r = replayBatch([receive(100, 1000), dead(5, '2026-12-02', 'night'), dead(3, '2026-12-02', 'day'), dead(1, '2026-12-03', 'unknown')])
    expect(r.dead).toEqual({ day: 3, night: 5, unknown: 1, total: 9 })
  })
})

describe('worker view (no money)', () => {
  it('counts are right, money is null', () => {
    const r = replayBatch([{ ...receive(100, 0), amountC: null }, dead(5, '2026-12-02')], { withMoney: false })
    expect(r.live).toBe(95)
    expect(r.perBirdC).toBe(null)
    expect(r.realizedProfitC).toBe(null)
  })
})

describe('batchEvents (records → events)', () => {
  const batch = { id: 'b1', received: 100, receivedDate: '2026-12-01' }
  const money = [
    { id: 'b1', type: 'chicks', batchId: 'b1', totalC: toC(20000), date: '2026-12-01' },
    { id: 'x1', type: 'expense', category: 'electricity', totalC: toC(9000), allocations: [{ batchId: 'b1', amountC: toC(4500) }, { batchId: 'b2', amountC: toC(4500) }], date: '2026-12-10' },
    { id: 'x2', type: 'expense', category: 'water', totalC: toC(1000), allocations: [{ batchId: 'b1', amountC: toC(1000) }], date: '2026-12-11', voided: { reason: 'x' } },
    { id: 's1', type: 'sale', batchId: 'b1', netC: toC(12000), sellingCostsC: 0, count: 40, date: '2026-12-20' },
    { id: 'p1', type: 'payment', direction: 'in', againstId: 's1', amountC: toC(5000), date: '2026-12-21' },
  ]
  const ops = [
    { id: 's1', type: 'sale', batchId: 'b1', count: 40, date: '2026-12-20', seq: 5 },
    { id: 'i1', type: 'feedIssue', batchId: 'b1', feedType: 'demarrage', kg: 100, date: '2026-12-05', seq: 2 },
  ]
  const feedOpCost = new Map([['i1', { costC: toC(6000), estimated: false }]])

  it('takes only this batch’s share of a shared bill, skips voided records and payments', () => {
    const ev = batchEvents('b1', { batch, ops, money, feedOpCost })
    expect(ev.map((e) => e.kind)).toEqual(['receive', 'cost', 'cost', 'sale'])
    expect(ev[2].amountC).toBe(toC(4500))
    const r = replayBatch(ev)
    expect(r.sales[0].cogsC).toBe(toC((20000 + 6000 + 4500) * 0.4))
    expect(r.costByCategory).toEqual({ chicks: toC(20000), feed: toC(6000), electricity: toC(4500) })
  })
})

describe('batchStatus', () => {
  it('uses words for every state', () => {
    expect(batchStatus({ status: 'ok', live: 100, sold: 0 }, { status: 'open' })).toBe('raising')
    expect(batchStatus({ status: 'ok', live: 60, sold: 40 }, { status: 'open' })).toBe('partSold')
    expect(batchStatus({ status: 'ok', live: 0, sold: 100 }, { status: 'open' })).toBe('soldOut')
    expect(batchStatus({ status: 'ok', live: 0, sold: 100 }, { status: 'closed' })).toBe('closed')
    expect(batchStatus({ status: 'conflict', live: 10, sold: 0 }, { status: 'open' })).toBe('conflict')
    expect(batchStatus({ status: 'ok', live: 100, sold: 0 }, { status: 'open' }, { age: { state: 'near' } })).toBe('nearTarget')
  })
})
