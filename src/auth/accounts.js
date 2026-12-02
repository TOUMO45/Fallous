// Accounts used on this phone, so the next sign-in is one tap.
// Only a label and the number (phone accounts) are kept — never a PIN or password.
const KEY = 'fallous.accounts'
const MAX = 5

export function rememberedAccounts() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || '[]')
    return Array.isArray(list) ? list : []
  } catch { return [] }
}

export function remember({ uid, label, phone, email }) {
  const rest = rememberedAccounts().filter((a) => a.uid !== uid)
  const next = [{ uid, label, phone: phone || null, email: phone ? null : email || null, at: Date.now() }, ...rest].slice(0, MAX)
  try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* ignore */ }
  return next
}

export function forget(uid) {
  const next = rememberedAccounts().filter((a) => a.uid !== uid)
  try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* ignore */ }
  return next
}
