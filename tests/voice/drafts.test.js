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
  it('switching to the other reading of the amount keeps the first one to switch back', () => {
    const d = { kind: 'expense', fields: { category: 'medicine', total: 300 }, money: { field: 'total', how: 'centimes', alt: 30000, sure: false } }
    const c = applyChoice(d, 'total', 30000)
    expect(c.fields.total).toBe(30000)
    expect(c.money).toMatchObject({ alt: 300, sure: true })
  })
  it('a field typed on the card', () => {
    expect(applyChoice({ kind: 'batch', fields: { received: 1000 } }, 'unitPrice', 110).fields.unitPrice).toBe(110)
  })
})

describe('what is saved from a voice record', () => {
  it('«5 فالليل و3 فالنهار»: two linked death records, checked one after the other', () => {
    const w = draftToWrites({ id: 'm1', kind: 'mortality', batchId: 'b1', date: '2026-12-10', fields: { count: 8 }, parts: [{ count: 5, period: 'night' }, { count: 3, period: 'day' }] }, env)
    expect(w.map((x) => [x.id, x.data.count, x.data.period])).toEqual([['m1-0', 5, 'night'], ['m1-1', 3, 'day']])
  })
  it('a sale with nothing said about payment is paid in full; «كريدي» leaves it owed', () => {
    const paid = draftToWrites({ id: 's1', kind: 'sale', batchId: 'b1', date: '2026-12-10', fields: { count: 10, kind: 'head', unitPrice: 800, paidAll: true } }, env)
    expect(paid.find((x) => x.data.type === 'payment').data.amountC).toBe(toC(8000))
    const credit = draftToWrites({ id: 's2', kind: 'sale', batchId: 'b1', date: '2026-12-10', fields: { count: 10, kind: 'head', unitPrice: 800, paidNow: 0 } }, env)
    expect(credit.some((x) => x.data.type === 'payment')).toBe(false)
  })
  it('feed bought by voice is paid on the spot unless «كريدي»', () => {
    const w = draftToWrites({ id: 'f1', kind: 'feedPurchase', date: '2026-12-10', fields: { bags: 4, feedType: 'demarrage', bagPrice: 3500 } }, env)
    expect(w.find((x) => x.data.type === 'payment').data.amountC).toBe(toC(14000))
  })
  it('«زوج قارورات بـ 400 للوحدة»: 2 × 400 paid', () => {
    const w = draftToWrites({ id: 'e1', kind: 'expense', batchId: 'b1', date: '2026-12-10', fields: { category: 'heating', qty: 2, unitPrice: 400, paid: true } }, env)
    expect(w.find((x) => x.data.type === 'expense').data.totalC).toBe(toC(800))
    expect(w.find((x) => x.data.type === 'payment').data.amountC).toBe(toC(800))
  })
})

describe('a batch made by voice', () => {
  it('gets the next number and the default name, like the form', () => {
    const w = draftToWrites({ id: 'd9', kind: 'batch', date: '2026-12-10', fields: { received: 1000, unitPrice: 100, breedId: 'cobb500', ageDayAtReception: 1 } },
      { ...env, nextNumber: 3, defaultName: (n) => `كوطة ${String(n).padStart(2, '0')}` })
    expect(w[0].data).toMatchObject({ number: 3, name: 'كوطة 03' })
  })
})
