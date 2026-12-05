// Recovery email for phone accounts (free: Firebase sends the reset link).
//
// A phone account signs in as <digits>@phone.fallous.invalid + PIN. When the
// person adds a recovery email, the account's sign-in email becomes that real
// email (confirmed from the inbox), so «نسيت الرمز السري» can mail a reset link.
// To keep signing in with the phone number, a note `phoneLogins/{key}` holds
// the email LOCKED with the number and the PIN (PBKDF2 + AES-GCM): the key
// does not show the number, and without the PIN nobody can read the email.
import { phoneToEmail } from './phone.js'

const enc = new TextEncoder()
const dec = new TextDecoder()
const subtle = () => globalThis.crypto.subtle
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)))
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
const ITERATIONS = 150000

export async function phoneKey(digits) {
  const hash = await subtle().digest('SHA-256', enc.encode(`fallous-phone:${digits}`))
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

async function lockKey(digits, pin, salt) {
  const base = await subtle().importKey('raw', enc.encode(`${digits}:${pin}`), 'PBKDF2', false, ['deriveKey'])
  return subtle().deriveKey({ name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
}

export async function sealEmail(email, digits, pin) {
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16))
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12))
  const key = await lockKey(digits, pin, salt)
  const ct = await subtle().encrypt({ name: 'AES-GCM', iv }, key, enc.encode(email))
  return { v: 1, salt: b64(salt), iv: b64(iv), ct: b64(ct) }
}

export async function openEmail(sealed, digits, pin) {
  if (!sealed?.ct) return null
  try {
    const key = await lockKey(digits, pin, unb64(sealed.salt))
    const plain = await subtle().decrypt({ name: 'AES-GCM', iv: unb64(sealed.iv) }, key, unb64(sealed.ct))
    return dec.decode(plain)
  } catch { return null } // wrong number or PIN
}

// signIn(email, password) → user; getSealed(key) → note or null.
// The phone address first; if refused, the locked note. Any failure gives the
// same «wrong phone or PIN» error, so nothing tells whether the number exists.
export async function signInByPhone({ digits, pin }, { signIn, getSealed }) {
  try {
    return await signIn(phoneToEmail(digits), pin)
  } catch (err) {
    if (!['auth/invalid-credential', 'auth/wrong-password', 'auth/user-not-found', 'auth/invalid-login-credentials'].includes(err?.code)) throw err
    let sealed = null
    try { sealed = await getSealed(await phoneKey(digits)) } catch { sealed = null }
    const email = await openEmail(sealed, digits, pin)
    // a recovery email exists but this PIN does not open it: wrong PIN, or a PIN
    // changed from the email link (then one sign-in by email re-locks the note)
    if (!email) throw sealed ? Object.assign(err, { recovery: true }) : err
    return signIn(email, pin)
  }
}
