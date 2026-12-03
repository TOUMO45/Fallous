// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { vaccineLabel } from '../../src/lib/vaccineLabel.js'
import ar from '../../src/i18n/ar.js'
import fr from '../../src/i18n/fr.js'

const tOf = (dict) => (key, params = {}) => {
  const s = key.split('.').reduce((o, k) => o?.[k], dict)
  return typeof s === 'string' ? s.replace(/\{(\w+)\}/g, (_, k) => params[k] ?? '') : key
}

describe('vaccination names (days 7, 14 and 21 have their own name)', () => {
  it('Arabic', () => {
    const t = tOf(ar)
    expect(vaccineLabel(t, { dayN: 7 })).toBe('تلقيح 7 أيام (الأسبوع الأول)')
    expect(vaccineLabel(t, { dayN: 14 })).toBe('تلقيح 14 يومًا (الأسبوع الثاني)')
    expect(vaccineLabel(t, { dayN: 21 })).toBe('تلقيح 21 يومًا (الأسبوع الثالث)')
    expect(vaccineLabel(t, { dayN: 10 })).toBe('تلقيح اليوم 10')
  })
  it('French', () => {
    expect(vaccineLabel(tOf(fr), { dayN: 14 })).toBe('Vaccination J14 (2e semaine)')
  })
  it('the name the farmer typed wins', () => {
    expect(vaccineLabel(tOf(ar), { dayN: 14, title: 'غمبورو' })).toBe('غمبورو')
  })
})
