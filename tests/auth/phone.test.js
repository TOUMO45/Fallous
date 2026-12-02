import { describe, it, expect } from 'vitest'
import { normalizePhone, phoneToEmail, isPhoneEmail, emailToPhone, formatPhone, isPinFormat, isWeakPin } from '../../src/auth/phone.js'

describe('normalizePhone', () => {
  it('accepts the usual ways of writing an Algerian mobile', () => {
    expect(normalizePhone('0550 12 34 56')).toBe('213550123456')
    expect(normalizePhone('+213 550123456')).toBe('213550123456')
    expect(normalizePhone('00213550123456')).toBe('213550123456')
    expect(normalizePhone('+213 (0)550 12 34 56')).toBe('213550123456')
    expect(normalizePhone('0661-12-34-56')).toBe('213661123456')
    expect(normalizePhone('0770123456')).toBe('213770123456')
  })

  it('accepts Arabic-Indic digits', () => {
    expect(normalizePhone('٠٥٥٠١٢٣٤٥٦')).toBe('213550123456')
  })

  it('refuses numbers that are not Algerian mobiles unless written internationally', () => {
    expect(normalizePhone('0450123456')).toBe(null)
    expect(normalizePhone('05501234')).toBe(null)
    expect(normalizePhone('abc')).toBe(null)
    expect(normalizePhone('+33 6 00 00 00 01')).toBe('33600000001')
  })
})

describe('phone sign-in address', () => {
  it('maps a number to an address that can never receive mail, and back', () => {
    expect(phoneToEmail('213550123456')).toBe('213550123456@phone.fallous.invalid')
    expect(isPhoneEmail('213550123456@phone.fallous.invalid')).toBe(true)
    expect(isPhoneEmail('someone@gmail.com')).toBe(false)
    expect(emailToPhone('213550123456@phone.fallous.invalid')).toBe('213550123456')
  })

  it('shows Algerian numbers the local way', () => {
    expect(formatPhone('213550123456')).toBe('0550 12 34 56')
    expect(formatPhone('33600000001')).toBe('+33600000001')
  })
})

describe('PIN', () => {
  it('is exactly 6 digits', () => {
    expect(isPinFormat('482915')).toBe(true)
    expect(isPinFormat('12345')).toBe(false)
    expect(isPinFormat('1234567')).toBe(false)
    expect(isPinFormat('12a456')).toBe(false)
    expect(isPinFormat('٤٨٢٩١٥')).toBe(true)
  })

  it('refuses easy-to-guess PINs', () => {
    for (const pin of ['123456', '654321', '000000', '111111', '112233', '121212', '123123']) expect(isWeakPin(pin)).toBe(true)
    expect(isWeakPin('482915')).toBe(false)
  })
})
