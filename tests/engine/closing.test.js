import { describe, it, expect } from 'vitest'
import { closingChecklist, closingSnapshot, closedDrift, closingWrites, closingRecord } from '../../src/engine/closing.js'
import { toC } from '../../src/engine/money.js'

const result = (over = {}) => ({
  live: 0, status: 'soldOut', conflicts: [], flags: [], received: 100, sold: 100, dead: { total: 0 }, exited: 0,
  salesNetC: toC(30000), otherIncomeC: 0, productionCostC: toC(20000), sellingCostsC: toC(500), realizedProfitC: toC(9500),
  ...over,
})
const item = (list, key) => list.find((i) => i.key === key)

describe('closingChecklist (requirements §20)', () => {
  it('birds still alive block the closing', () => {
    const c = closingChecklist({ result: result({ live: 3 }), batchId: 'b1' })
    expect(item(c, 'liveZero')).toMatchObject({ ok: false, blocking: true })
  })
  it('feed left in the shed must be settled (warning)', () => {
    const c = closingChecklist({ result: result(), batchId: 'b1', batchFeed: { finition: { leftKg: 20 } } })
    expect(item(c, 'feedLeftSettled')).toMatchObject({ ok: false, blocking: false })
  })
  it('debts stay open after closing: shown, not blocking', () => {
    const debts = { receivables: [{ batchId: 'b1', dueC: toC(1000), shares: [{ batchId: 'b1', frac: 1 }] }], payables: [] }
    const c = closingChecklist({ result: result(), batchId: 'b1', debts })
    expect(item(c, 'customerDebts')).toMatchObject({ ok: false, blocking: false })
    expect(c.some((i) => i.blocking && !i.ok)).toBe(false)
  })
  it('a supplier bill shared 60/40: the checklist shows only this batch’s 40 %', () => {
    const debts = { receivables: [], payables: [{ batchId: 'b0', totalC: toC(10000), paidC: 0, dueC: toC(10000), shares: [{ batchId: 'b0', frac: 0.6 }, { batchId: 'b1', frac: 0.4 }] }] }
    expect(item(closingChecklist({ result: result(), batchId: 'b1', debts }), 'supplierDebts').params.amountC).toBe(toC(4000))
  })
  it('a count conflict blocks the closing', () => {
    const c = closingChecklist({ result: result({ status: 'conflict', conflicts: [{}] }), batchId: 'b1' })
    expect(item(c, 'exitsDocumented')).toMatchObject({ ok: false, blocking: true })
  })
  it('unknown feed cost and bills not given to any batch are asked about', () => {
    const c = closingChecklist({ result: result({ flags: ['feedCostUnknown'] }), batchId: 'b1', unallocatedCount: 2 })
    expect(item(c, 'estimates').ok).toBe(false)
    expect(item(c, 'unallocatedBills')).toMatchObject({ ok: false, params: { n: 2 } })
  })
  it('leftover medicines is a question for the farmer', () => {
    expect(item(closingChecklist({ result: result(), batchId: 'b1' }), 'medicinesNoted').ok).toBe(null)
  })
})

describe('closingSnapshot', () => {
  it('net profit = net sales − cycle costs; margin only when there are sales', () => {
    const s = closingSnapshot(result(), '2027-01-10')
    expect(s.netProfitC).toBe(toC(9500))
    expect(s.marginPct).toBeCloseTo((9500 / 30000) * 100, 10)
    expect(closingSnapshot(result({ salesNetC: 0, realizedProfitC: -toC(20500) }), '2027-01-10').marginPct).toBe(null)
  })
})

describe('closing writes: the profit stays with the money records (workers cannot read them)', () => {
  it('the batch only gets «closed» and the date; the figures go to money/closing_<batch>', () => {
    const w = closingWrites({ id: 'b1', status: 'soldOut' }, result(), '2027-01-10')
    expect(w.batchPatch).toEqual({ status: 'closed', closing: { date: '2027-01-10' } })
    expect(w.money).toMatchObject({ col: 'money', id: 'closing_b1', data: { type: 'closing', batchId: 'b1', date: '2027-01-10', acceptedAdjustments: [] } })
    expect(w.money.data.snapshot.netProfitC).toBe(toC(9500))
    expect(JSON.stringify(w.batchPatch)).not.toMatch(/C"|Pct/)
  })
  it('finds the closing record of a batch, not a voided one', () => {
    const rec = { id: 'closing_b1', type: 'closing', batchId: 'b1', snapshot: {} }
    expect(closingRecord([rec], 'b1')).toBe(rec)
    expect(closingRecord([{ ...rec, voided: { reason: 'x' } }], 'b1')).toBe(null)
  })
})

describe('closedDrift', () => {
  const closed = { status: 'closed', closing: { date: '2027-01-10' } }
  const rec = { snapshot: closingSnapshot(result(), '2027-01-10') }
  it('a late invoice after closing shows how much the cost moved', () => {
    const later = result({ productionCostC: toC(21200), realizedProfitC: toC(8300) })
    expect(closedDrift(closed, later, rec)).toEqual({ costDeltaC: toC(1200), profitDeltaC: -toC(1200) })
  })
  it('nothing for an open batch, no change, or no closing record (a worker)', () => {
    expect(closedDrift({ status: 'open' }, result(), rec)).toBe(null)
    expect(closedDrift(closed, result(), rec)).toBe(null)
    expect(closedDrift(closed, result({ productionCostC: toC(1) }), null)).toBe(null)
  })
})
