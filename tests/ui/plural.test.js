// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { days } from '../../src/i18n/plural.js'

describe('days, said the Arabic way', () => {
  it('1 يوم، 2 يومين، 3 إلى 10 أيام، 11 وأكثر يومًا', () => {
    expect(days(1, 'ar')).toBe('يوم واحد')
    expect(days(2, 'ar')).toBe('يومين')
    expect(days(5, 'ar')).toBe('5 أيام')
    expect(days(10, 'ar')).toBe('10 أيام')
    expect(days(21, 'ar')).toBe('21 يومًا')
    expect(days(100, 'ar')).toBe('100 يوم')
  })
  it('French', () => {
    expect(days(1, 'fr')).toBe('1 jour')
    expect(days(21, 'fr')).toBe('21 jours')
  })
})
