import { describe, it, expect } from 'vitest'
import { buildExpense, buildWageAgreement, buildWageAccrual, buildFeedPurchase, buildFeedMove, buildMortality, buildExit, buildHealthNote, buildWeight } from '../../src/data/records.js'
import { toC } from '../../src/engine/money.js'

const sum = (list) => list.reduce((s, a) => s + a.amountC, 0)

describe('buildExpense', () => {
  it('one shared electricity bill split 50/50 on two batches: one record, parts add up exactly (§21-ز)', () => {
    const w = buildExpense({ category: 'electricity', total: 9000, date: '2026-12-10', allocations: [{ batchId: 'b1', pct: 50 }, { batchId: 'b2', pct: 50 }] })
    const exp = w.filter((x) => x.col === 'money' && x.data.type === 'expense')
    expect(exp).toHaveLength(1)
    expect(exp[0].data.totalC).toBe(toC(9000))
    expect(sum(exp[0].data.allocations)).toBe(toC(9000))
  })

  it('amounts that do not add up to the bill are refused, with the difference', () => {
    expect(() => buildExpense({ category: 'rent', total: 9000, date: '2026-12-10', allocations: [{ batchId: 'b1', amount: 4000 }, { batchId: 'b2', amount: 4000 }] }))
      .toThrow('expense.err.allocationSum')
    try {
      buildExpense({ category: 'rent', total: 9000, date: '2026-12-10', allocations: [{ batchId: 'b1', amount: 4000 }, { batchId: 'b2', amount: 4000 }] })
    } catch (e) { expect(e.params.diff).toBe(toC(1000)) }
  })

  it('quantity × unit price, or a direct amount', () => {
    const a = buildExpense({ category: 'heating', qty: 6, unitPrice: 450, date: '2026-12-10', allocations: [{ batchId: 'b1', pct: 100 }] })
    expect(a[0].data.totalC).toBe(toC(2700))
    const b = buildExpense({ category: 'water', total: 1200, date: '2026-12-10', allocations: [{ batchId: 'b1', pct: 100 }] })
    expect(b[0].data.totalC).toBe(toC(1200))
  })

  it('«أخرى» needs its own name', () => {
    expect(() => buildExpense({ category: 'other', total: 500, date: '2026-12-10', allocations: [{ batchId: 'b1', pct: 100 }] })).toThrow('expense.err.otherLabel')
  })

  it('no batch chosen: a general farm cost (not charged to any batch)', () => {
    const w = buildExpense({ category: 'medicine', total: 3000, date: '2026-12-10', allocations: [] })
    expect(w[0].data.allocations).toEqual([{ batchId: null, amountC: toC(3000) }])
  })

  it('paid part now: one payment, the rest is owed', () => {
    const w = buildExpense({ category: 'litter', total: 14000, paidNow: 5000, date: '2026-12-10', allocations: [{ batchId: 'b1', pct: 100 }] })
    const pay = w.find((x) => x.data.type === 'payment')
    expect(pay.data).toMatchObject({ direction: 'out', amountC: toC(5000), againstId: w[0].id })
  })

  it('refuses a zero bill', () => {
    expect(() => buildExpense({ category: 'water', total: 0, date: '2026-12-10', allocations: [] })).toThrow('expense.err.amount')
  })
})

describe('wages', () => {
  it('a daily wage × days worked becomes one labour cost on the batches of the agreement', () => {
    const [agreement] = buildWageAgreement({ workerName: 'سليم', kind: 'daily', rate: 1500, batchShares: [{ batchId: 'b1', pct: 100 }] })
    const w = buildWageAccrual({ agreement: { id: agreement.id, ...agreement.data }, days: 12, date: '2026-12-15' })
    expect(w[0].data).toMatchObject({ type: 'expense', category: 'labor', totalC: toC(18000), payee: 'سليم', agreementId: agreement.id })
    expect(sum(w[0].data.allocations)).toBe(toC(18000))
  })

  it('a fixed amount for the cycle', () => {
    const [agreement] = buildWageAgreement({ workerName: 'سليم', kind: 'fixed', rate: 40000, batchShares: [{ batchId: 'b1', pct: 60 }, { batchId: 'b2', pct: 40 }] })
    const w = buildWageAccrual({ agreement: { id: agreement.id, ...agreement.data }, date: '2026-12-15' })
    expect(w[0].data.totalC).toBe(toC(40000))
    expect(w[0].data.allocations.map((a) => a.amountC)).toEqual([toC(24000), toC(16000)])
  })
})

describe('feed purchase', () => {
  it('writes the money (price) and the quantity separately, with the same id', () => {
    const w = buildFeedPurchase({ date: '2026-12-01', feedType: 'demarrage', bags: 4, bagKg: 50, bagPrice: 3500 })
    const money = w.find((x) => x.col === 'money')
    const op = w.find((x) => x.col === 'ops')
    expect(money.id).toBe(op.id)
    expect(money.data).toMatchObject({ type: 'feedPurchase', totalC: toC(14000), bagPriceC: toC(3500) })
    expect(op.data).toMatchObject({ type: 'feedIn', kg: 200, bags: 4, bagKg: 50 })
    expect(JSON.stringify(op.data)).not.toMatch(/C"/)
  })

  it('«شراء واستهلاك للكوطة» also issues it to the batch', () => {
    const w = buildFeedPurchase({ date: '2026-12-01', feedType: 'demarrage', bags: 4, bagKg: 50, bagPrice: 3500, issueTo: 'b1' })
    const issue = w.find((x) => x.data.type === 'feedIssue')
    expect(issue.data).toMatchObject({ batchId: 'b1', feedType: 'demarrage', kg: 200, date: '2026-12-01' })
  })

  it('refuses no bags or no price', () => {
    expect(() => buildFeedPurchase({ date: '2026-12-01', feedType: 'demarrage', bags: 0, bagKg: 50, bagPrice: 3500 })).toThrow('feed.err.bags')
    expect(() => buildFeedPurchase({ date: '2026-12-01', feedType: 'demarrage', bags: 4, bagKg: 50 })).toThrow('feed.err.price')
  })
})

describe('feed moves', () => {
  it('issue by bags or by kg, part of a bag allowed', () => {
    expect(buildFeedMove({ kind: 'feedIssue', batchId: 'b1', feedType: 'croissance', bags: 1.5, bagKg: 50, date: '2026-12-02' })[0].data.kg).toBe(75)
    expect(buildFeedMove({ kind: 'feedIssue', batchId: 'b1', feedType: 'croissance', kg: 30, date: '2026-12-02' })[0].data.kg).toBe(30)
  })
  it('needs a batch, except damage in the store', () => {
    expect(() => buildFeedMove({ kind: 'feedIssue', feedType: 'croissance', kg: 30, date: '2026-12-02' })).toThrow('feed.err.batch')
    expect(buildFeedMove({ kind: 'feedDamage', feedType: 'croissance', kg: 30, date: '2026-12-02' })[0].data.batchId).toBe(null)
  })
  it('refuses zero kg', () => {
    expect(() => buildFeedMove({ kind: 'feedIssue', batchId: 'b1', feedType: 'croissance', kg: 0, date: '2026-12-02' })).toThrow('feed.err.kg')
  })
})

describe('deaths, exits, health notes', () => {
  it('a death record keeps the period and the found time apart from a diagnosis', () => {
    const [w] = buildMortality({ batchId: 'b1', count: 5, period: 'night', date: '2026-12-05', foundTime: '07:30', suspectedCause: 'حرارة', vetDiagnosis: '', live: 950 })
    expect(w.data).toMatchObject({ type: 'mortality', batchId: 'b1', count: 5, period: 'night', foundTime: '07:30', suspectedCause: 'حرارة' })
    expect(w.data.vetDiagnosis).toBeUndefined()
  })
  it('refuses more deaths than birds alive', () => {
    expect(() => buildMortality({ batchId: 'b1', count: 951, period: 'day', date: '2026-12-05', live: 950 })).toThrow('count.err.overLive')
  })
  it('an exit needs a reason', () => {
    expect(() => buildExit({ batchId: 'b1', count: 3, date: '2026-12-05', live: 950 })).toThrow('exit.err.reason')
    expect(buildExit({ batchId: 'b1', count: 3, reason: 'استهلاك عائلي', date: '2026-12-05', live: 950 })[0].data.type).toBe('exit')
  })
  it('a health note may ask for a review', () => {
    expect(buildHealthNote({ batchId: 'b1', text: 'خمول وقلة أكل', needsReview: true, date: '2026-12-05' })[0].data).toMatchObject({ type: 'healthNote', needsReview: true })
  })
})

describe('buildWeight', () => {
  it('sample count and total weight in kg → grams stored', () => {
    const [w] = buildWeight({ batchId: 'b1', date: '2026-12-10', mode: 'total', sampleCount: 50, totalKg: 15 })
    expect(w.data).toMatchObject({ type: 'weight', batchId: 'b1', sampleCount: 50, sampleTotalG: 15000 })
  })
  it('individual weights typed in kg or g, one per line or separated by spaces', () => {
    const [w] = buildWeight({ batchId: 'b1', date: '2026-12-10', mode: 'individual', unit: 'kg', individualText: '1,9\n2.1 2' })
    expect(w.data.individualG).toEqual([1900, 2100, 2000])
    expect(w.data.sampleCount).toBe(3)
    const [g] = buildWeight({ batchId: 'b1', date: '2026-12-10', mode: 'individual', unit: 'g', individualText: '1900 2100' })
    expect(g.data.individualG).toEqual([1900, 2100])
  })
  it('refuses an empty sample', () => {
    expect(() => buildWeight({ batchId: 'b1', date: '2026-12-10', mode: 'total', sampleCount: 0, totalKg: 3 })).toThrow('weight.err.sample')
    expect(() => buildWeight({ batchId: 'b1', date: '2026-12-10', mode: 'individual', unit: 'g', individualText: '' })).toThrow('weight.err.sample')
  })
})

describe('payments made with a record', () => {
  it('get a fixed id, so a retry does not add a second payment', () => {
    const a = buildExpense({ id: 'e1', category: 'water', total: 1000, paidNow: 1000, date: '2026-12-10', allocations: [] })
    const b = buildExpense({ id: 'e1', category: 'water', total: 1000, paidNow: 1000, date: '2026-12-10', allocations: [] })
    expect(a.map((w) => w.id)).toEqual(b.map((w) => w.id))
  })
})
