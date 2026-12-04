import { describe, it, expect } from 'vitest'
import { batchRemovalPlan, batchEditPlan } from '../../src/engine/batchRemoval.js'
import { toC } from '../../src/engine/money.js'

const data = {
  batches: [{ id: 'b1', received: 1000 }, { id: 'b2', received: 500 }],
  ops: [
    { id: 'm1', type: 'mortality', batchId: 'b1' },
    { id: 's1', type: 'sale', batchId: 'b1' },
    { id: 'm2', type: 'mortality', batchId: 'b2' },
    { id: 'f1', type: 'feedIn', batchId: null },
    { id: 'old', type: 'mortality', batchId: 'b1', voided: { reason: 'x' } },
  ],
  money: [
    { id: 'b1', type: 'chicks', batchId: 'b1', totalC: toC(100000) },
    { id: 'b1-pay', type: 'payment', againstId: 'b1' },
    { id: 's1', type: 'sale', batchId: 'b1' },
    { id: 's1-pay', type: 'payment', againstId: 's1' },
    { id: 'x1', type: 'expense', allocations: [{ batchId: 'b1', amountC: 100 }] },
    { id: 'x2', type: 'expense', allocations: [{ batchId: 'b1', amountC: 50 }, { batchId: 'b2', amountC: 50 }] },
    { id: 'closing_b1', type: 'closing', batchId: 'b1' },
  ],
  schedule: [{ id: 'b1-v0', batchId: 'b1' }, { id: 'b2-v0', batchId: 'b2' }],
}

describe('deleting a batch cancels what belongs only to it', () => {
  it('the batch, its records, payments, its own expenses and programme — not other batches, not shared bills', () => {
    const plan = batchRemovalPlan('b1', data)
    expect(plan).toEqual(expect.arrayContaining([
      ['batches', 'b1'], ['ops', 'm1'], ['ops', 's1'], ['money', 'b1'], ['money', 'b1-pay'], ['money', 's1'], ['money', 's1-pay'],
      ['money', 'x1'], ['money', 'closing_b1'], ['schedule', 'b1-v0'],
    ]))
    const ids = plan.map(([c, id]) => `${c}/${id}`)
    expect(ids).not.toContain('ops/m2')
    expect(ids).not.toContain('money/x2') // shared with b2: kept, its b1 share no longer counts anywhere
    expect(ids).not.toContain('ops/old') // already cancelled
    expect(ids).not.toContain('ops/f1')
  })
  it('the batch itself is cancelled last (if anything fails, it is still there to retry)', () => {
    expect(batchRemovalPlan('b1', data).at(-1)).toEqual(['batches', 'b1'])
  })
})

describe('editing a batch', () => {
  const result = { dead: { total: 30 }, sold: 400, exited: 0 }
  it('a new count or price also corrects the chick purchase', () => {
    const plan = batchEditPlan({ id: 'b1', received: 1000 }, { received: 1100, unitPrice: 110 }, { chicks: data.money[0], result })
    expect(plan.batch).toEqual({ received: 1100 })
    expect(plan.chicks).toEqual({ count: 1100, unitPriceC: toC(110), totalC: toC(110) * 1100 })
  })
  it('refuses fewer chicks than already dead, sold or gone', () => {
    expect(() => batchEditPlan({ id: 'b1', received: 1000 }, { received: 420 }, { chicks: data.money[0], result })).toThrow('batch.err.receivedBelowUsed')
  })
  it('a name or a house only touches the batch', () => {
    expect(batchEditPlan({ id: 'b1', received: 1000, name: 'a' }, { name: 'كوطة الشتاء' }, { chicks: data.money[0], result })).toEqual({ batch: { name: 'كوطة الشتاء' }, chicks: null })
  })
})
