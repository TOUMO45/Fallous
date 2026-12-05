import { describe, it, expect } from 'vitest'
import { parseNumberWords } from '../../src/voice/numbers.js'

const values = (text) => parseNumberWords(text).map((n) => n.value)

describe('Darija and Arabic numbers', () => {
  it('units, teens and tens', () => {
    expect(values('ربعة')).toEqual([4])
    expect(values('زوج')).toEqual([2])
    expect(values('جوج')).toEqual([2])
    expect(values('تلاتة')).toEqual([3])
    expect(values('حداش')).toEqual([11])
    expect(values('خمسطاش')).toEqual([15])
    expect(values('عشرين')).toEqual([20])
    expect(values('خمسة وعشرين')).toEqual([25])
  })
  it('hundreds and thousands', () => {
    expect(values('مية')).toEqual([100])
    expect(values('بمية')).toEqual([100])
    expect(values('ميتين وخمسين')).toEqual([250])
    expect(values('خمسمية')).toEqual([500])
    expect(values('تلت مية')).toEqual([300])
    expect(values('ألف')).toEqual([1000])
    expect(values('الفين')).toEqual([2000])
    expect(values('ثلاثة آلاف وخمسمية')).toEqual([3500])
    expect(values('بثلاثة آلاف وخمسمية')).toEqual([3500])
    // «تلاثة» (t + th, as the recognizer often writes it) is still three
    expect(values('تلاثة آلاف وخمسمية')).toEqual([3500])
    expect(values('تلاثين')).toEqual([30])
    expect(values('تلاثمية')).toEqual([300])
    expect(values('ألف وخمسمية')).toEqual([1500])
    expect(values('عشرين ألف')).toEqual([20000])
    expect(values('ميتين وخمسين ألف')).toEqual([250000])
  })
  it('digits, Arabic-Indic digits and decimals', () => {
    expect(values('1000')).toEqual([1000])
    expect(values('٣٥٠٠')).toEqual([3500])
    expect(values('2,5 كيلو')).toEqual([2.5])
    expect(values('3 500')).toEqual([3500])
  })

  it('«250.000» written by the recognizer is 250 000; a comma stays a decimal', () => {
    expect(values('250.000')).toEqual([250000])
    expect(values('3.500 دج')).toEqual([3500])
    expect(values('2.5 كيلو')).toEqual([2.5])
  })
  it('French numbers mixed in', () => {
    expect(values('cinq mille')).toEqual([5000])
    expect(values('deux cents')).toEqual([200])
    expect(values('vingt-cinq')).toEqual([25])
  })
  it('several numbers in one sentence, in order', () => {
    expect(values('ماتولي خمسة فالليل وثلاثة فالنهار')).toEqual([5, 3])
    expect(values('شريت ربعة شكاير الشكارة بثلاثة آلاف وخمسمية')).toEqual([4, 3500])
  })
  it('notes the million / old franc / centime units for checking', () => {
    expect(parseNumberWords('زوج مليون')[0]).toMatchObject({ value: 2, unitHint: 'million' })
    expect(parseNumberWords('ألف فرنك')[0]).toMatchObject({ value: 1000, unitHint: 'franc' })
    expect(parseNumberWords('خمسين ألف سنتيم')[0]).toMatchObject({ value: 50000, unitHint: 'centime' })
  })
  it('words that only look like numbers are not numbers', () => {
    expect(values('الواحد بمية دينار')).toEqual([100])
    expect(values('كوطة')).toEqual([])
  })
})

describe('market millions (the number is kept in millions; the amount reader turns it into dinars)', () => {
  const first = (s) => parseNumberWords(s)[0]
  it('«مليون» alone, «مليونين», «مليون ونص», «زوج ملاين وربع»', () => {
    expect(first('مليون')).toMatchObject({ value: 1, unitHint: 'million' })
    expect(first('مليونين')).toMatchObject({ value: 2, unitHint: 'million' })
    expect(first('مليون ونص')).toMatchObject({ value: 1.5, unitHint: 'million' })
    expect(first('زوج ملاين وربع')).toMatchObject({ value: 2.25, unitHint: 'million' })
  })
  it('millions and thousands together: «زوج ملاين وخمسمية ألف» = 2,5 millions', () => {
    expect(first('زوج ملاين وخمسمية ألف')).toMatchObject({ value: 2.5, unitHint: 'million' })
    expect(first('12 مليون')).toMatchObject({ value: 12, unitHint: 'million' })
  })
  it('«بريكة» is one market million; «مليار» is noted', () => {
    expect(first('بريكة')).toMatchObject({ value: 1, unitHint: 'million' })
    expect(first('زوج بريكات')).toMatchObject({ value: 2, unitHint: 'million' })
    expect(first('مليار')).toMatchObject({ value: 1, unitHint: 'milliard' })
  })
  it('a thousand word is noted (Algerians count thousands in centimes)', () => {
    expect(first('عشرين ألف')).toMatchObject({ value: 20000, thousandWord: true })
    expect(first('20000')).toMatchObject({ value: 20000, thousandWord: false })
  })
  it('«دورو» is 5 centimes, not a franc', () => {
    expect(first('عشرين دورو')).toMatchObject({ value: 20, unitHint: 'douro' })
  })
})

describe('what the phone writes', () => {
  it('«500,000» and «1,500,000» with commas are thousands; «2,5» stays a decimal', () => {
    expect(values('500,000')).toEqual([500000])
    expect(values('ب700,000')).toEqual([700000])
    expect(values('1,500,000')).toEqual([1500000])
    expect(values('2,5 كيلو')).toEqual([2.5])
  })
})

describe('digits next to words', () => {
  it('a digit then a number word are two numbers', () => {
    expect(values('الكوطة 1 تسعمية وخمسين')).toEqual([1, 950])
    expect(values('20 ألف')).toEqual([20000])
  })
})
