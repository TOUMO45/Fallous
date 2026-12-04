// @vitest-environment node
// What the voice reader decides: save by itself (sure) or show the card, and why.
import { describe, it, expect } from 'vitest'
import { parseUtterance, splitClauses } from '../../src/voice/parse.js'

const two = [{ id: 'b1', number: 1, name: 'كوطة 01', status: 'open' }, { id: 'b2', number: 2, name: 'كوطة 02', status: 'open' }]
const ctx = {
  batches: two, currentBatchId: 'b1', asOf: '2026-12-10',
  liveOf: () => 950, stageOf: () => 'croissance', scheduleOf: () => 's7',
  openWageDebts: [], openReceivables: [{ id: 'r1', party: 'علي' }],
}
const p = (text, extra = {}) => parseUtterance(text, { ...ctx, ...extra })

describe('sure → saved by itself', () => {
  it('a new batch said in one sentence: count, breed, price per chick', () => {
    const r = p('دخلت اليوم ألف فلوس كوب 500 الواحد بمية دينار')
    expect(r.sure).toBe(true)
    expect(r.drafts[0]).toMatchObject({ kind: 'batch', batchId: null, fields: { received: 1000, breedId: 'cobb500', unitPrice: 100, ageDayAtReception: 1 } })
  })
  it('«بـ 12 مليون» for 1000 chicks is the total: 120 DA a chick, said so on the card', () => {
    const r = p('جبت ألف فلوس كوب بـ 12 مليون')
    expect(r.drafts[0].fields.unitPrice).toBe(120)
    expect(r.notes).toContain('voice.note.totalDivided')
  })
  it('deaths day and night in one sentence', () => {
    const r = p('ماتولي خمسة فالليل وثلاثة فالنهار')
    expect(r.sure).toBe(true)
    expect(r.drafts[0].parts).toEqual([{ count: 5, period: 'night' }, { count: 3, period: 'day' }])
  })
  it('market amounts read without asking: «خلصت الضو بمليون ونص» = 15 000 DA', () => {
    const r = p('خلصت الضو بمليون ونص')
    expect(r.sure).toBe(true)
    expect(r.drafts[0]).toMatchObject({ kind: 'expense', fields: { category: 'electricity', total: 15000 }, money: { how: 'million' } })
  })
})

describe('not sure → the card, with only the doubt to settle', () => {
  it('a written «30000» for medicine: 300 or 30 000 DA? the other reading is offered', () => {
    const r = p('شريت دوا 30000')
    expect(r.sure).toBe(false)
    expect(r.drafts[0].money).toMatchObject({ field: 'total', sure: false })
    expect([r.drafts[0].fields.total, r.drafts[0].money.alt].sort((a, b) => a - b)).toEqual([300, 30000])
  })
  it('no price for a new batch: asks the price only', () => {
    const r = p('دخلت 2000 فلوس روس')
    expect(r.sure).toBe(false)
    expect(r.missing).toEqual(['unitPrice'])
  })
  it('two open batches and none on screen: asks which batch', () => {
    const r = p('ماتو 4 فلوس', { currentBatchId: null })
    expect(r.missing).toEqual(['batchId'])
  })
  it('with one open batch, it is used', () => {
    expect(p('ماتو 4 فلوس', { currentBatchId: null, batches: [two[0]] }).drafts[0].batchId).toBe('b1')
  })
  it('a breed only suggested is still asked on the card', () => {
    expect(p('دخلت 1000 فلوس أربوراج بمية دينار').drafts[0].fields.breedId).toBeTruthy()
  })
})

describe('several records in one sentence', () => {
  it('«ماتو 5 وعطيتهم 3 شكاير علف» → a death and feed given', () => {
    expect(splitClauses('ماتو 5 وعطيتهم 3 شكاير علف')).toHaveLength(2)
    const r = p('ماتو 5 وعطيتهم 3 شكاير علف')
    expect(r.drafts.map((d) => d.kind)).toEqual(['mortality', 'feedIssue'])
  })
  it('«خلصني» inside a sale is that sale’s payment, not a second record', () => {
    const r = p('بعت 300 حبة بـ 750 للحبة لعلي خلصني 10 ملاين')
    expect(r.drafts).toHaveLength(1)
    expect(r.drafts[0].fields).toMatchObject({ count: 300, unitPrice: 750, paidNow: 100000, buyer: 'علي' })
  })
  it('«البارح» said once dates every record', () => {
    const r = p('البارح ماتو 3 وعطيتهم 2 شكاير')
    expect(r.drafts.every((d) => d.date === '2026-12-09')).toBe(true)
  })
})

describe('what the owner said on her phone (3 Dec 2026)', () => {
  it('«خلصت 500,000 للطبيب» = 5 000 DA for the vet', () => {
    const r = p('مات لي 15 فلوس وخلصت 500,000 للطبيب.')
    expect(r.drafts.map((d) => d.kind)).toEqual(['mortality', 'expense'])
    expect(r.drafts[1].fields).toMatchObject({ category: 'vet', total: 5000 })
  })
  it('two feeds in one sentence are two purchases; «شريط» is «شريت»; «شكارة» alone is one bag', () => {
    const r = p('شريط ديماراج ب500,000 دينار جزائري و شكارة كرواسون، ب700,000 دينار جزائري.')
    expect(r.drafts.map((d) => [d.kind, d.fields.feedType, d.fields.bagPrice])).toEqual([
      ['feedPurchase', 'demarrage', 5000], ['feedPurchase', 'croissance', 7000],
    ])
    expect(r.drafts[1].fields.bags).toBe(1)
  })
  it('her exact sentence, where the phone wrote «ذو sky» for the first feed: two purchases, the first asks its feed', () => {
    const r = p('شريط ذو sky. ب500,000 دينار جزائري و شكارة كرواسون، ب700,000 دينار جزائري.', { stageOf: () => null })
    expect(r.drafts.map((d) => [d.kind, d.fields.feedType ?? null, d.fields.bagPrice])).toEqual([
      ['feedPurchase', null, 5000], ['feedPurchase', 'croissance', 7000],
    ])
    expect(r.drafts[0].missing).toContain('feedType')
  })
  it('«3 شكاير ديماراج و2 كرواسانس الشكارة ب 4200» splits by feed', () => {
    const r = p('شريت 3 شكاير ديماراج و 2 شكاير كرواسانس الشكارة ب 4200')
    expect(r.drafts.map((d) => [d.fields.feedType, d.fields.bags])).toEqual([['demarrage', 3], ['croissance', 2]])
  })
})

describe('the worker and the customer', () => {
  it('«خلصت الخدام 2 ملاين» pays a wage already owed to him', () => {
    const r = p('خلصت سليم الخدام 2 ملاين', { openWageDebts: [{ id: 'w1', party: 'سليم' }] })
    expect(r.drafts[0]).toMatchObject({ kind: 'payment', fields: { direction: 'out', againstId: 'w1', amount: 20000 } })
  })
  it('…with no wage owed, it is a worker expense paid now', () => {
    const r = p('خلصت الخدام 30000')
    expect(r.drafts[0]).toMatchObject({ kind: 'expense', fields: { category: 'labor', total: 30000, paidNow: 30000 } })
  })
  it('money received from a customer is set against what he owes', () => {
    expect(p('خلصني علي 5 ملاين').drafts[0].fields).toMatchObject({ direction: 'in', againstId: 'r1', amount: 50000 })
  })
})

describe('nothing understood', () => {
  it('no record, ask what it is', () => {
    const r = p('واش راك')
    expect(r.drafts).toEqual([])
    expect(r.missing).toEqual(['kind'])
    expect(r.sure).toBe(false)
  })
})
