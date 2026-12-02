import { describe, it, expect } from 'vitest'
import { parseUtterance } from '../../src/voice/parse.js'
import { toC } from '../../src/engine/money.js'

const batches = [
  { id: 'b1', number: 1, name: 'كوطة 01', status: 'open' },
  { id: 'b2', number: 2, name: 'كوطة 02', status: 'open' },
]
const ctx = (over = {}) => ({ batches, currentBatchId: 'b1', asOf: '2026-12-10', openWageDebts: [], ...over })

describe('requirements §17 examples', () => {
  it('«دخلت اليوم ألف فلوس كوب سانك سان، الواحد بمية دينار»', () => {
    const r = parseUtterance('دخلت اليوم ألف فلوس كوب سانك سان، الواحد بمية دينار', ctx())
    expect(r.drafts).toHaveLength(1)
    expect(r.drafts[0]).toMatchObject({ kind: 'batch', date: '2026-12-10', fields: { received: 1000, breedId: 'cobb500', unitPrice: 100 } })
    expect(r.ambiguities).toEqual([])
  })

  it('«شريت ربعة شكاير ديماراج، الشكارة بثلاثة آلاف وخمسمية» asks to confirm the currency', () => {
    const r = parseUtterance('شريت ربعة شكاير ديماراج، الشكارة بثلاثة آلاف وخمسمية', ctx())
    expect(r.drafts[0]).toMatchObject({ kind: 'feedPurchase', fields: { bags: 4, feedType: 'demarrage', bagPrice: 3500 } })
    expect(r.ambiguities.map((a) => a.field)).toContain('currency')
    const sure = parseUtterance('شريت ربعة شكاير ديماراج، الشكارة بثلاثة آلاف وخمسمية دينار', ctx())
    expect(sure.ambiguities.map((a) => a.field)).not.toContain('currency')
  })

  it('«ماتولي خمسة فالليل وثلاثة فالنهار» → two linked drafts', () => {
    const r = parseUtterance('ماتولي خمسة فالليل وثلاثة فالنهار', ctx())
    expect(r.drafts.map((d) => [d.kind, d.fields.count, d.fields.period])).toEqual([['mortality', 5, 'night'], ['mortality', 3, 'day']])
    expect(r.drafts[0].linkId).toBeTruthy()
    expect(r.drafts[0].linkId).toBe(r.drafts[1].linkId)
    expect(r.drafts.every((d) => d.batchId === 'b1')).toBe(true)
  })

  it('«خلصت للخدام ألفين دينار» pays a wage already owed', () => {
    const r = parseUtterance('خلصت للخدام ألفين دينار', ctx({ openWageDebts: [{ id: 'w1', party: 'سليم', dueC: toC(5000) }] }))
    expect(r.drafts[0]).toMatchObject({ kind: 'payment', fields: { direction: 'out', againstId: 'w1', amount: 2000 } })
  })

  it('…and with no wage owed it proposes the wage and its payment together, saying so', () => {
    const r = parseUtterance('خلصت للخدام ألفين دينار', ctx())
    expect(r.drafts[0]).toMatchObject({ kind: 'expense', fields: { category: 'labor', total: 2000, paidNow: 2000 } })
    expect(r.notes).toContain('voice.wageNoAccrual')
    expect(r.missing).toEqual([])
  })

  it('«لقحت اليوم كوطة رقم زوج» opens a vaccination for batch 2 and asks the count', () => {
    const r = parseUtterance('لقحت اليوم كوطة رقم زوج', ctx())
    expect(r.drafts[0]).toMatchObject({ kind: 'vaccination', batchId: 'b2' })
    expect(r.drafts[0].fields.count).toBeUndefined()
    expect(r.missing).toContain('count')
  })
})

describe('money units are checked, never converted silently', () => {
  it('«مليون» offers million centimes (10 000 DA) or a million dinars', () => {
    const r = parseUtterance('خلصت الضو زوج مليون', ctx())
    const a = r.ambiguities.find((x) => x.field === 'amount')
    expect(a.options).toEqual([20000, 2000000])
  })
  it('«ألف فرنك» offers 10 DA or 1000 DA', () => {
    const r = parseUtterance('شريت الما بألف فرنك', ctx())
    expect(r.ambiguities.find((x) => x.field === 'amount').options).toEqual([10, 1000])
  })
})

describe('dates, languages, digits', () => {
  it('«البارح» is yesterday in Algiers', () => {
    expect(parseUtterance('البارح ماتو ربعة', ctx()).drafts[0].date).toBe('2026-12-09')
    expect(parseUtterance('قبل البارح ماتو ربعة', ctx()).drafts[0].date).toBe('2026-12-08')
  })
  it('French mixed in: «j’ai vendu 200 poulets à 650»', () => {
    const r = parseUtterance("j'ai vendu 200 poulets à 650", ctx())
    expect(r.drafts[0]).toMatchObject({ kind: 'sale', fields: { count: 200, unitPrice: 650, kind: 'head' } })
  })
  it('a sale by weight', () => {
    const r = parseUtterance('بعت 500 دجاجة 1250 كيلو بـ 260 الكيلو', ctx())
    expect(r.drafts[0]).toMatchObject({ kind: 'sale', fields: { count: 500, weightKg: 1250, unitPrice: 260, kind: 'liveKg' } })
  })
  it('Arabic-Indic digits', () => {
    expect(parseUtterance('ماتو ٥ فالنهار', ctx()).drafts[0].fields).toMatchObject({ count: 5, period: 'day' })
  })
})

describe('breed, batch and unknown', () => {
  it('«أربوراج» is only suggested', () => {
    const r = parseUtterance('دخلت ألف فلوس أربوراج بمية دينار', ctx())
    expect(r.drafts[0].fields.breedId).toBe('arborAcres')
    expect(r.ambiguities.map((a) => a.field)).toContain('breedId')
  })
  it('without the current batch and with several open, the batch is asked', () => {
    const r = parseUtterance('ماتو ربعة', ctx({ currentBatchId: null }))
    expect(r.missing).toContain('batchId')
  })
  it('with one open batch, it is used', () => {
    const r = parseUtterance('ماتو ربعة', ctx({ currentBatchId: null, batches: [batches[0]] }))
    expect(r.drafts[0].batchId).toBe('b1')
  })
  it('nothing understood → no draft, ask what it is', () => {
    const r = parseUtterance('السلام عليكم كيراك', ctx())
    expect(r.drafts).toEqual([])
    expect(r.missing).toEqual(['kind'])
  })
})
