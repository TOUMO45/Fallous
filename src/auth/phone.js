// Sign-in with a phone number and a 6-digit PIN, without SMS (SMS sign-in is
// limited on the free Firebase plan). Underneath, a phone account is an
// ordinary email + password account: the number becomes an address on a
// `.invalid` domain (reserved, can never receive mail) and the PIN is the
// password.   0550 12 34 56 → 213550123456 → 213550123456@phone.fallous.invalid
import { normalizeDigits } from '../engine/money.js'

export const PHONE_DOMAIN = 'phone.fallous.invalid'
export const PIN_LENGTH = 6
const DZ = '213'

export function normalizePhone(input) {
  const raw = normalizeDigits(input).trim()
  if (!raw || !/^\+?[\d\s().-]+$/.test(raw)) return null
  let digits = raw.replace(/\D/g, '')
  let international = raw.startsWith('+')
  if (!international && digits.startsWith('00')) { digits = digits.slice(2); international = true }

  if (!international) {
    if (/^0[5-7]\d{8}$/.test(digits)) return DZ + digits.slice(1)
    if (/^213[5-7]\d{8}$/.test(digits)) return digits
    return null
  }
  if (/^2130[5-7]\d{8}$/.test(digits)) digits = DZ + digits.slice(4) // «+213 (0)550…»
  if (digits.startsWith(DZ)) return /^213[5-7]\d{8}$/.test(digits) ? digits : null
  return /^[1-9]\d{7,14}$/.test(digits) ? digits : null
}

export const phoneToEmail = (digits) => `${digits}@${PHONE_DOMAIN}`
export const isPhoneEmail = (email) => typeof email === 'string' && email.toLowerCase().endsWith(`@${PHONE_DOMAIN}`)
export const emailToPhone = (email) => (isPhoneEmail(email) ? email.split('@')[0] : null)

export function formatPhone(digits) {
  if (!digits) return ''
  if (/^213\d{9}$/.test(digits)) {
    const local = '0' + digits.slice(3)
    return `${local.slice(0, 4)} ${local.slice(4, 6)} ${local.slice(6, 8)} ${local.slice(8, 10)}`
  }
  return `+${digits}`
}

export const isPinFormat = (pin) => /^\d{6}$/.test(normalizeDigits(pin))

export function isWeakPin(pinInput) {
  const pin = normalizeDigits(pinInput)
  if (/^(\d)\1{5}$/.test(pin)) return true // 000000
  const d = pin.split('').map(Number)
  const steps = d.slice(1).map((x, i) => x - d[i])
  if (steps.every((s) => s === 1) || steps.every((s) => s === -1)) return true // 123456, 654321
  if (/^(\d\d)\1\1$/.test(pin) || /^(\d{3})\1$/.test(pin)) return true // 121212, 123123
  if (/^(\d)\1(\d)\2(\d)\3$/.test(pin)) return true // 112233
  return false
}
