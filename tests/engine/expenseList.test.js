import { describe, it, expect } from 'vitest'
import { expenseRows, expenseSummary } from '../../src/engine/expenseList.js'
import { toC } from '../../src/engine/money.js'

const money = [
  { id: 'c1', type: 'chicks', batchId: 'b1', totalC: toC(100000), date: '2026-12-01', supplier: 'مفقسة' },
  { id: 'f1', type: 'feedPurchase', feedType: 'demarrage', bags: 4, totalC: toC(14000), date: '2026-12-02' },
  { id: 'x1', type: 'expense', category: 'medicine', label: 'Vitamine', totalC: toC(3000), date: '2026-12-05', allocations: [{ batchId: 'b1', amountC: toC(3000) }] },
  { id: 'x2', type: 'expense', category: 'electricity', totalC: toC(9000), date: '2026-12-04', allocations: [{ batchId: 'b1', amountC: toC(4500) }, { batchId: 'b2', amountC: toC(4500) }] },
  { id: 'x3', type: 'expense', category: 'medicine', totalC: toC(500), date: '2026-12-06', voided: { reason: 'x' }, allocations: [] },
  { id: 's1', type: 'sale', totalC: toC(50000), date: '2026-12-07' },
  { id: 'p1', type: 'payment', amountC: toC(1000), date: '2026-12-07' },
]

describe('expenseRows: every spending, newest first, each with its category', () => {
  it('chicks, feed purchases and expenses; not sales, payments or voided ones', () => {
    const rows = expenseRows(money)
    expect(rows.map((r) => r.id)).toEqual(['x1', 'x2', 'f1', 'c1'])
    expect(rows.find((r) => r.id === 'c1')).toMatchObject({ category: 'chicks', batchIds: ['b1'] })
    expect(rows.find((r) => r.id === 'f1')).toMatchObject({ category: 'feed', batchIds: [] })
    expect(rows.find((r) => r.id === 'x2').batchIds).toEqual(['b1', 'b2'])
  })
  it('filtered by batch: shows that batch’s share as the amount', () => {
    const rows = expenseRows(money, { batchId: 'b1' })
    expect(rows.map((r) => r.id)).toEqual(['x1', 'x2', 'c1'])
    expect(rows.find((r) => r.id === 'x2').amountC).toBe(toC(4500))
  })
  it('filtered by category', () => {
    expect(expenseRows(money, { category: 'medicine' }).map((r) => r.id)).toEqual(['x1'])
  })
})

describe('expenseSummary', () => {
  it('total, count and categories from the biggest', () => {
    const s = expenseSummary(expenseRows(money))
    expect(s.totalC).toBe(toC(100000 + 14000 + 3000 + 9000))
    expect(s.count).toBe(4)
    expect(s.byCategory.map((c) => c.category)).toEqual(['chicks', 'feed', 'electricity', 'medicine'])
    expect(s.byCategory[0].pct).toBeCloseTo((100000 / 126000) * 100, 5)
  })
})
