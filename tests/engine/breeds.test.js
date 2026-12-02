import { describe, it, expect } from 'vitest'
import { BUILTIN_BREEDS, matchBreed, breedLabel } from '../../src/engine/breeds.js'

describe('built-in breeds', () => {
  it('lists the requested breeds plus «other» and «unknown», with no target weight or days', () => {
    expect(BUILTIN_BREEDS.map((b) => b.id)).toEqual(['cobb500', 'hubbardEffPlus', 'arborAcres', 'ross308', 'other', 'unknown'])
    for (const b of BUILTIN_BREEDS) {
      expect(b.targetWeightG ?? null).toBe(null)
      expect(b.targetDay ?? null).toBe(null)
      expect(b.curve ?? null).toBe(null)
    }
  })
  it('never sets the Arbor Acres «Plus» version by itself', () => {
    expect(BUILTIN_BREEDS.find((b) => b.id === 'arborAcres').version ?? null).toBe(null)
  })
})

describe('matchBreed (names heard or typed)', () => {
  it('recognises «كوب سانك سان» as Cobb 500', () => {
    expect(matchBreed('كوب سانك سان')).toEqual({ breedId: 'cobb500', confidence: 'exact' })
    expect(matchBreed('Cobb 500')).toEqual({ breedId: 'cobb500', confidence: 'exact' })
  })
  it('only suggests Arbor Acres for «أربوراج», for review', () => {
    expect(matchBreed('أربوراج')).toEqual({ breedId: 'arborAcres', confidence: 'suggest' })
  })
  it('suggests Hubbard for «إفيسيون» and never invents «Efficiency C»', () => {
    expect(matchBreed('إفيسيون')).toEqual({ breedId: 'hubbardEffPlus', confidence: 'suggest' })
    const r = matchBreed('efficiency c')
    expect(r === null || (r.breedId === 'hubbardEffPlus' && r.confidence === 'suggest')).toBe(true)
  })
  it('knows Ross 308 and spelling variants', () => {
    expect(matchBreed('روس 308')).toEqual({ breedId: 'ross308', confidence: 'exact' })
    expect(matchBreed('هوبارد إيفيشنسي بلس')).toEqual({ breedId: 'hubbardEffPlus', confidence: 'exact' })
  })
  it('returns null for unknown words', () => {
    expect(matchBreed('شيء آخر')).toBe(null)
  })
  it('uses the farm’s own breed list and aliases', () => {
    const farm = [...BUILTIN_BREEDS, { id: 'x1', officialName: 'Sasso', arName: 'ساسو', aliases: ['ساسو'] }]
    expect(matchBreed('ساسو', farm)).toEqual({ breedId: 'x1', confidence: 'exact' })
  })
})

describe('breedLabel', () => {
  it('shows the Arabic name and a known version', () => {
    const arbor = BUILTIN_BREEDS.find((b) => b.id === 'arborAcres')
    expect(breedLabel(arbor, 'ar')).toBe('أربور إيكرز')
    expect(breedLabel(arbor, 'fr', 'Plus')).toBe('Arbor Acres Plus')
  })
  it('shows the name written on the invoice for «other»', () => {
    const other = BUILTIN_BREEDS.find((b) => b.id === 'other')
    expect(breedLabel(other, 'ar', null, 'Hubbard Classic')).toBe('Hubbard Classic')
  })
})

describe('matchBreed with punctuation', () => {
  it('ignores commas and full stops around the name', () => {
    expect(matchBreed('فلوس كوب سانك سان، الواحد بمية')).toEqual({ breedId: 'cobb500', confidence: 'exact' })
  })
})
