import { describe, it, expect } from 'vitest'
import ar from '../src/i18n/ar.js'
import fr from '../src/i18n/fr.js'
import { translate } from '../src/i18n/translate.js'
import { formatNumber, formatDate } from '../src/i18n/format.js'

function keys(obj, prefix = '') {
  return Object.entries(obj).flatMap(([k, v]) =>
    v && typeof v === 'object' ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`])
}

describe('translations', () => {
  it('Arabic and French have exactly the same keys', () => {
    const a = keys(ar).sort()
    const f = keys(fr).sort()
    expect(a.filter((k) => !f.includes(k))).toEqual([])
    expect(f.filter((k) => !a.includes(k))).toEqual([])
  })

  it('looks up nested keys and fills parameters', () => {
    expect(translate(ar, 'home.title')).toBe('الرئيسية')
    expect(translate(fr, 'home.title')).toBe('Accueil')
    expect(translate(ar, 'common.liveCount', { n: '950' })).toContain('950')
  })

  it('shows the key itself when a translation is missing', () => {
    expect(translate(ar, 'nope.missing')).toBe('nope.missing')
  })
})

describe('formatting', () => {
  it('uses Latin digits and space grouping in both languages', () => {
    // a no-break space (U+00A0): in Arabic text it keeps 1 485 000 in one piece
    // (a plain space lets the screen reorder the groups: «000 485 1»)
    expect(formatNumber(14000, 'ar')).toBe('14 000')
    expect(formatNumber(1485000, 'ar')).toBe('1 485 000')
    expect(formatNumber(14000, 'fr')).toBe('14 000')
    expect(formatNumber(315.789, 'fr', 2)).toBe('315,79')
  })

  it('formats dates as day/month/year', () => {
    expect(formatDate('2026-12-02', 'fr')).toBe('02/12/2026')
    expect(formatDate('2026-12-02', 'ar')).toBe('02/12/2026')
  })
})

describe('feature files', () => {
  it('two files adding to the same section both keep their keys', () => {
    expect(translate(ar, 'debts.later')).toBe('ذكّرني لاحقًا')
    expect(translate(ar, 'debts.overdueAlert', { n: 2 })).toContain('2')
  })
})
