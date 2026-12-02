import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { IS_DEMO, getAuthInstance, clearLocalData } from '../data/firebase.js'
import { normalizePhone, phoneToEmail, emailToPhone, isPinFormat, isWeakPin } from './phone.js'
import { normalizeDigits } from '../engine/money.js'
import { remember } from './accounts.js'

const AuthContext = createContext(null)
const DEMO_USER = { uid: 'demo-owner', displayName: 'مربي تجريبي', email: 'demo@fallous.invalid', phone: null }

// Firebase error codes → our message keys (auth.err.*). Never show raw codes.
export function authErrorKey(code, { phone } = {}) {
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
    case 'auth/invalid-login-credentials':
      return phone ? 'auth.err.wrongPhoneOrPin' : 'auth.err.wrongEmailOrPassword'
    case 'auth/email-already-in-use': return phone ? 'auth.err.phoneTaken' : 'auth.err.emailTaken'
    case 'auth/invalid-email': return 'auth.err.badEmail'
    case 'auth/weak-password': return 'auth.err.weakPassword'
    case 'auth/too-many-requests': return 'auth.err.tooMany'
    case 'auth/network-request-failed': return 'auth.err.network'
    default: return 'auth.err.generic'
  }
}

class AuthInputError extends Error {
  constructor(key) { super(key); this.key = key }
}

function credentials({ method, phone, email, secret, secret2, creating }) {
  if (method === 'phone') {
    const digits = normalizePhone(phone)
    if (!digits) throw new AuthInputError('auth.err.badPhone')
    const pin = normalizeDigits(secret)
    if (!isPinFormat(pin)) throw new AuthInputError('auth.err.pinFormat')
    if (creating) {
      if (isWeakPin(pin)) throw new AuthInputError('auth.err.pinWeak')
      if (normalizeDigits(secret2) !== pin) throw new AuthInputError('auth.err.pinMismatch')
    }
    return { id: phoneToEmail(digits), password: pin, phone: digits }
  }
  const id = String(email || '').trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(id)) throw new AuthInputError('auth.err.badEmail')
  if (creating && String(secret || '').length < 6) throw new AuthInputError('auth.err.weakPassword')
  return { id, password: String(secret || ''), phone: null }
}

function shapeUser(fbUser) {
  if (!fbUser) return null
  const phone = emailToPhone(fbUser.email)
  return { uid: fbUser.uid, displayName: fbUser.displayName || '', email: phone ? null : fbUser.email, phone }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(IS_DEMO ? DEMO_USER : null)
  const [loading, setLoading] = useState(!IS_DEMO)

  useEffect(() => {
    if (IS_DEMO) return undefined
    let unsub = () => {}
    import('firebase/auth').then(({ onAuthStateChanged }) => {
      unsub = onAuthStateChanged(getAuthInstance(), (fb) => { setUser(shapeUser(fb)); setLoading(false) })
    })
    return () => unsub()
  }, [])

  const signUp = useCallback(async (form) => {
    const c = credentials({ ...form, creating: true })
    const { createUserWithEmailAndPassword, updateProfile } = await import('firebase/auth')
    const cred = await createUserWithEmailAndPassword(getAuthInstance(), c.id, c.password)
    const name = String(form.name || '').trim()
    if (name) await updateProfile(cred.user, { displayName: name })
    const u = { ...shapeUser(cred.user), displayName: name }
    setUser(u)
    remember({ uid: u.uid, label: name || u.email || u.phone, phone: u.phone, email: u.email })
    return u
  }, [])

  const signIn = useCallback(async (form) => {
    const c = credentials({ ...form, creating: false })
    const { signInWithEmailAndPassword } = await import('firebase/auth')
    const cred = await signInWithEmailAndPassword(getAuthInstance(), c.id, c.password)
    const u = shapeUser(cred.user)
    remember({ uid: u.uid, label: u.displayName || u.email || u.phone, phone: u.phone, email: u.email })
    return u
  }, [])

  const signOut = useCallback(async () => {
    if (IS_DEMO) return
    const { signOut: fbSignOut } = await import('firebase/auth')
    await fbSignOut(getAuthInstance())
    await clearLocalData()
    setUser(null)
  }, [])

  const resetEmailPassword = useCallback(async (email) => {
    const { sendPasswordResetEmail } = await import('firebase/auth')
    await sendPasswordResetEmail(getAuthInstance(), String(email).trim())
  }, [])

  const value = useMemo(() => ({ user, loading, signUp, signIn, signOut, resetEmailPassword, isDemo: IS_DEMO }),
    [user, loading, signUp, signIn, signOut, resetEmailPassword])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}

export { AuthInputError }
