import { describe, it, expect } from 'vitest'
import { debts, saleTotals, debtsOfBatch } from '../../src/engine/debts.js'
import { buildSale, buildPayment, buildOtherIncome, buildExpense, buildBatch, DEFAULT_SETTINGS } from '../../src/data/records.js'
import { replayBatch } from '../../src/engine/batch.js'
import { batchEvents } from '../../src/engine/events.js'
import { toC } from '../../src/engine/money.js'

let seq = 0
const rec = (writes) => writes.map((w) => ({ id: w.id, col: w.col, ...w.data, seq: ++seq }))
const pick = (records, col) => records.filter((r) => r.col === col)

describe('saleTotals (requirements §14)', () => {
  it('per head: count × price per head', () => {
    expect(saleTotals({ kind: 'head', count: 500, unitPriceC: toC(650), discountC: 0 })).toEqual({ grossC: toC(325000), netC: toC(325000) })
  })
  it('per kg: actual weight × price per kg, minus discount', () => {
    expect(saleTotals({ kind: 'liveKg', count: 500, weightKg: 1250.5, unitPriceC: toC(260), discountC: toC(5000) }))
      .toEqual({ grossC: toC(325130), netC: toC(320130) })
  })
})

describe('buildSale', () => {
  it('the count is required in every kind', () => {
    expect(() => buildSale({ batchId: 'b1', kind: 'head', unitPrice: 650, date: '2026-12-30', live: 900 })).toThrow('count.err.zero')
  })
  it('the weight is required when selling by kg, and never replaced by an estimate', () => {
    expect(() => buildSale({ batchId: 'b1', kind: 'liveKg', count: 100, unitPrice: 260, date: '2026-12-30', live: 900 })).toThrow('sale.err.weight')
  })
  it('refuses selling more than the birds alive', () => {
    expect(() => buildSale({ batchId: 'b1', kind: 'head', count: 901, unitPrice: 650, date: '2026-12-30', live: 900 })).toThrow('count.err.overLive')
  })
  it('writes the count and the money with the same id, and the part paid now', () => {
    const w = buildSale({ batchId: 'b1', kind: 'head', count: 500, unitPrice: 650, paidNow: 100000, buyer: 'Ali', dueDate: '2027-01-15', date: '2026-12-30', live: 900 })
    const op = w.find((x) => x.col === 'ops')
    const m = w.find((x) => x.col === 'money' && x.data.type === 'sale')
    expect(op.id).toBe(m.id)
    expect(op.data).toEqual({ type: 'sale', batchId: 'b1', count: 500, kind: 'head', date: '2026-12-30' })
    expect(m.data).toMatchObject({ netC: toC(325000), buyer: 'Ali', dueDate: '2027-01-15' })
    expect(w.find((x) => x.data.type === 'payment').data).toMatchObject({ direction: 'in', amountC: toC(100000), againstId: m.id })
  })
})

describe('debts (requirements §14, §15)', () => {
  const sale = rec(buildSale({ id: 's1', batchId: 'b1', kind: 'head', count: 500, unitPrice: 650, buyer: 'Ali', dueDate: '2027-01-10', date: '2026-12-30', live: 900 }))
  const wage = rec(buildExpense({ id: 'w1', category: 'labor', total: 18000, payee: 'سليم', date: '2026-12-20', allocations: [{ batchId: 'b1', pct: 100 }] }))

  it('collecting 100 000 on a 325 000 sale leaves 225 000 owed, and does not add revenue (§21-و)', () => {
    const pay = rec(buildPayment({ againstId: 's1', direction: 'in', amount: 100000, date: '2027-01-02', dueC: toC(325000) }))
    const chicks = { id: 'b1', type: 'chicks', batchId: 'b1', totalC: toC(100000), date: '2026-12-01' }
    const money = [chicks, ...pick(sale, 'money'), ...pay]
    const d = debts({ money }, '2027-01-05')
    expect(d.receivables[0]).toMatchObject({ id: 's1', party: 'Ali', totalC: toC(325000), paidC: toC(100000), dueC: toC(225000), overdue: false })
    expect(d.collectionsC).toBe(toC(100000))
    const r = replayBatch(batchEvents('b1', { batch: { received: 1000, receivedDate: '2026-12-01' }, ops: pick(sale, 'ops'), money }))
    expect(r.salesNetC).toBe(toC(325000))
  })

  it('a debt past its due date is overdue', () => {
    const d = debts({ money: pick(sale, 'money') }, '2027-01-11')
    expect(d.receivables[0].overdue).toBe(true)
  })

  it('paying a wage already owed lowers what is owed and adds no expense (§21-و)', () => {
    const pay = rec(buildPayment({ againstId: 'w1', direction: 'out', amount: 2000, date: '2026-12-25', dueC: toC(18000) }))
    const money = [...wage, ...pay]
    const d = debts({ money }, '2026-12-26')
    expect(d.payables[0]).toMatchObject({ id: 'w1', party: 'سليم', dueC: toC(16000) })
    const expenses = money.filter((m) => m.type === 'expense')
    expect(expenses).toHaveLength(1)
  })

  it('a payment above what is owed is refused', () => {
    expect(() => buildPayment({ againstId: 'w1', direction: 'out', amount: 20000, date: '2026-12-25', dueC: toC(18000) })).toThrow('payment.err.overDue')
  })

  it('cash balance = collections − payments (− selling costs paid at the sale), labelled apart from profit', () => {
    const b = rec(buildBatch({ id: 'b1', received: 1000, unitPrice: 100, breedId: 'cobb500', receivedDate: '2026-12-01', ageDayAtReception: 1, paidNow: 100000 }, DEFAULT_SETTINGS))
    const pay = rec(buildPayment({ againstId: 's1', direction: 'in', amount: 325000, date: '2027-01-02', dueC: toC(325000) }))
    const d = debts({ money: [...pick(b, 'money'), ...pick(sale, 'money'), ...pay] }, '2027-01-05')
    expect(d.cashC).toBe(toC(325000 - 100000))
    expect(d.payableC).toBe(0)
  })

  it('other income (manure) is owed like a sale and adds no birds', () => {
    const oi = rec(buildOtherIncome({ id: 'o1', batchId: 'b1', label: 'fumier', total: 8000, date: '2027-01-08' }))
    const d = debts({ money: oi }, '2027-01-09')
    expect(d.receivables[0]).toMatchObject({ id: 'o1', dueC: toC(8000) })
  })

  it('voided records and voided payments do not count', () => {
    const pay = rec(buildPayment({ againstId: 's1', direction: 'in', amount: 1000, date: '2027-01-02', dueC: toC(325000) })).map((p) => ({ ...p, voided: { reason: 'x' } }))
    const d = debts({ money: [...pick(sale, 'money'), ...pay] }, '2027-01-05')
    expect(d.receivables[0].paidC).toBe(0)
  })
})

describe('one batch’s part of the debts (a shared bill counts only its share)', () => {
  const records = rec([
    ...buildExpense({ id: 'el', category: 'electricity', total: 30000, date: '2026-12-01', allocations: [{ batchId: 'A', pct: 60 }, { batchId: 'B', pct: 40 }], paidNow: 10000 }),
    ...buildSale({ id: 's1', batchId: 'A', kind: 'head', count: 10, unitPrice: 700, date: '2026-12-02', live: 100 }),
  ])
  const d = debts({ money: pick(records, 'money') }, '2026-12-05')
  it('60/40 electricity of 30 000 with 10 000 paid: A owes 12 000, B owes 8 000', () => {
    expect(debtsOfBatch(d.payables, 'A').map((r) => [r.totalC, r.paidC, r.dueC])).toEqual([[toC(18000), toC(6000), toC(12000)]])
    expect(debtsOfBatch(d.payables, 'B').map((r) => [r.totalC, r.paidC, r.dueC])).toEqual([[toC(12000), toC(4000), toC(8000)]])
  })
  it('a sale of one batch stays whole on that batch only', () => {
    expect(debtsOfBatch(d.receivables, 'A').map((r) => r.dueC)).toEqual([toC(7000)])
    expect(debtsOfBatch(d.receivables, 'B')).toEqual([])
  })
})
