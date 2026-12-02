import { describe, it, expect } from 'vitest'
import { closingChecklist, closingSnapshot, closedDrift } from '../../src/engine/closing.js'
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
    const debts = { receivables: [{ batchId: 'b1', dueC: toC(1000) }], payables: [] }
    const c = closingChecklist({ result: result(), batchId: 'b1', debts })
    expect(item(c, 'customerDebts')).toMatchObject({ ok: false, blocking: false })
    expect(c.some((i) => i.blocking && !i.ok)).toBe(false)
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

describe('closedDrift', () => {
  it('a late invoice after closing shows how much the cost moved', () => {
    const batch = { status: 'closed', closing: { snapshot: closingSnapshot(result(), '2027-01-10') } }
    const later = result({ productionCostC: toC(21200), realizedProfitC: toC(8300) })
    expect(closedDrift(batch, later)).toEqual({ costDeltaC: toC(1200), profitDeltaC: -toC(1200) })
  })
  it('nothing for an open batch or no change', () => {
    expect(closedDrift({ status: 'open' }, result())).toBe(null)
    const batch = { status: 'closed', closing: { snapshot: closingSnapshot(result(), '2027-01-10') } }
    expect(closedDrift(batch, result())).toBe(null)
  })
})
