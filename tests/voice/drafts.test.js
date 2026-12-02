import { describe, it, expect } from 'vitest'
import { draftToWrites, draftSummary, applyChoice } from '../../src/voice/drafts.js'
import { DEFAULT_SETTINGS } from '../../src/data/records.js'
import { toC } from '../../src/engine/money.js'

const env = {
  settings: DEFAULT_SETTINGS,
  liveOf: (id) => ({ b1: 950 }[id] ?? 0),
  dueOf: (id) => ({ w1: toC(5000) }[id] ?? null),
}

describe('draftToWrites (same builders as the forms)', () => {
  it('feed purchase: 4 × 3 500 = 14 000 DA, 200 kg', () => {
    const w = draftToWrites({ id: 'd1', kind: 'feedPurchase', date: '2026-12-10', fields: { bags: 4, feedType: 'demarrage', bagPrice: 3500 } }, env)
    expect(w.find((x) => x.col === 'money').data.totalC).toBe(toC(14000))
    expect(w.find((x) => x.col === 'ops').data.kg).toBe(200)
    expect(w[0].id).toBe('d1')
  })
  it('deaths use the live count check', () => {
    expect(() => draftToWrites({ id: 'd2', kind: 'mortality', batchId: 'b1', date: '2026-12-10', fields: { count: 951, period: 'night' } }, env)).toThrow('count.err.overLive')
  })
  it('a wage payment on a debt', () => {
    const w = draftToWrites({ id: 'd3', kind: 'payment', date: '2026-12-10', fields: { direction: 'out', againstId: 'w1', amount: 2000 } }, env)
    expect(w[0].data).toMatchObject({ type: 'payment', amountC: toC(2000), againstId: 'w1' })
  })
  it('a weight given as an average becomes a one-bird sample', () => {
    const w = draftToWrites({ id: 'd4', kind: 'weight', batchId: 'b1', date: '2026-12-10', fields: { avgG: 2300 } }, env)
    expect(w[0].data).toMatchObject({ sampleCount: 1, sampleTotalG: 2300 })
  })
  it('the same draft gives the same ids (no duplicate on retry)', () => {
    const d = { id: 'd5', kind: 'expense', batchId: 'b1', date: '2026-12-10', fields: { category: 'water', total: 1200, paidNow: 1200 } }
    expect(draftToWrites(d, env).map((x) => x.id)).toEqual(draftToWrites(d, env).map((x) => x.id))
  })
})

describe('draftSummary', () => {
  it('gives the total computed by the builder, for the review card', () => {
    const s = draftSummary({ id: 'd1', kind: 'feedPurchase', date: '2026-12-10', fields: { bags: 4, feedType: 'demarrage', bagPrice: 3500 } }, env)
    expect(s.totalC).toBe(toC(14000))
    expect(s.error).toBe(null)
  })
  it('reports a missing field as an error key instead of a total', () => {
    const s = draftSummary({ id: 'd1', kind: 'feedPurchase', date: '2026-12-10', fields: { bags: 4, feedType: 'demarrage' } }, env)
    expect(s.totalC).toBe(null)
    expect(s.error).toBe('feed.err.price')
  })
})

describe('applyChoice', () => {
  it('the amount chosen for «مليون» replaces the amount field of the draft', () => {
    const d = { kind: 'expense', fields: { category: 'electricity', total: 20000, paidNow: 20000 } }
    expect(applyChoice(d, 'amount', 2000000).fields).toMatchObject({ total: 2000000, paidNow: 2000000 })
  })
  it('choosing centimes divides the price', () => {
    const d = { kind: 'feedPurchase', fields: { bags: 4, bagPrice: 3500 } }
    expect(applyChoice(d, 'currency', 35).fields.bagPrice).toBe(35)
  })
})

describe('a batch made by voice', () => {
  it('gets the next number and the default name, like the form', () => {
    const w = draftToWrites({ id: 'd9', kind: 'batch', date: '2026-12-10', fields: { received: 1000, unitPrice: 100, breedId: 'cobb500', ageDayAtReception: 1 } },
      { ...env, nextNumber: 3, defaultName: (n) => `كوطة ${String(n).padStart(2, '0')}` })
    expect(w[0].data).toMatchObject({ number: 3, name: 'كوطة 03' })
  })
})
