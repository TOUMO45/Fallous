import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { IS_DEMO, getAuthInstance, clearLocalData } from '../data/firebase.js'
import { normalizePhone, phoneToEmail, emailToPhone, isPinFormat, isWeakPin } from './phone.js'
import { normalizeDigits } from '../engine/money.js'
import { remember } from './accounts.js'
import { signInByPhone, sealEmail, phoneKey } from './recovery.js'

// the language of the emails Firebase sends (reset link, confirmation)
const mailLang = () => { try { return localStorage.getItem('fallous.lang') || 'ar' } catch { return 'ar' } }
async function firestore() {
  const fs = await import('firebase/firestore')
  const { getDb } = await import('../data/firebase.js')
  return { fs, db: getDb() }
}
// After an email sign-in (for instance with a password chosen from a reset
// link), re-lock the phone note with it so the phone number keeps working.
async function refreshPhoneNote(fbUser, password) {
  try {
    if (!fbUser?.email || emailToPhone(fbUser.email)) return
    const { fs, db } = await firestore()
    const me = await fs.getDoc(fs.doc(db, 'users', fbUser.uid))
    const digits = me.exists() ? me.data().recoveryPhone : null
    if (!digits) return
    const sealed = await sealEmail(fbUser.email, digits, password)
    await fs.setDoc(fs.doc(db, 'phoneLogins', await phoneKey(digits)), { uid: fbUser.uid, ...sealed })
  } catch { /* the phone note stays as it was */ }
}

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
    const auth = getAuthInstance()
    const login = async (email, password) => (await signInWithEmailAndPassword(auth, email, password)).user
    let fbUser
    if (c.phone) {
      // the phone address, or the recovery email found with the locked note
      fbUser = await signInByPhone({ digits: c.phone, pin: c.password }, {
        signIn: login,
        getSealed: async (key) => {
          const { fs, db } = await firestore()
          const snap = await fs.getDoc(fs.doc(db, 'phoneLogins', key))
          return snap.exists() ? snap.data() : null
        },
      })
    } else {
      fbUser = await login(c.id, c.password)
      refreshPhoneNote(fbUser, c.password)
    }
    const u = shapeUser(fbUser)
    const phone = u.phone || c.phone || null
    remember({ uid: u.uid, label: u.displayName || u.email || phone, phone, email: phone ? null : u.email })
    return u
  }, [])

  // Phone account: add a recovery email. The PIN confirms it is the owner; the
  // email becomes the account's sign-in email once confirmed from the inbox,
  // and the locked note keeps the phone number + PIN working.
  const addRecoveryEmail = useCallback(async ({ email, pin }) => {
    const { EmailAuthProvider, reauthenticateWithCredential, verifyBeforeUpdateEmail } = await import('firebase/auth')
    const auth = getAuthInstance()
    const cu = auth.currentUser
    const digits = emailToPhone(cu?.email)
    if (!digits) throw Object.assign(new Error('recovery.err.notPhone'), { key: 'recovery.err.notPhone' })
    const clean = String(email || '').trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) throw Object.assign(new Error('recovery.err.email'), { key: 'recovery.err.email' })
    const pinDigits = normalizeDigits(pin)
    try { await reauthenticateWithCredential(cu, EmailAuthProvider.credential(cu.email, pinDigits)) } catch (err) {
      throw Object.assign(new Error('recovery.err.pin'), { key: err?.code === 'auth/too-many-requests' ? 'auth.err.tooMany' : 'recovery.err.pin' })
    }
    const { fs, db } = await firestore()
    const sealed = await sealEmail(clean, digits, pinDigits)
    await fs.setDoc(fs.doc(db, 'phoneLogins', await phoneKey(digits)), { uid: cu.uid, ...sealed })
    await fs.setDoc(fs.doc(db, 'users', cu.uid), { recoveryPhone: digits }, { merge: true })
    auth.languageCode = mailLang()
    try { await verifyBeforeUpdateEmail(cu, clean) } catch (err) {
      if (err?.code === 'auth/email-already-in-use') throw Object.assign(new Error('recovery.err.inUse'), { key: 'recovery.err.inUse' })
      throw err
    }
    return clean
  }, [])

  // Is a recovery email already active on this account? → the email, or null
  const recoveryEmailOf = useCallback(async () => {
    const cu = getAuthInstance().currentUser
    if (!cu?.email || emailToPhone(cu.email)) return null
    const { fs, db } = await firestore()
    const me = await fs.getDoc(fs.doc(db, 'users', cu.uid))
    return me.exists() && me.data().recoveryPhone ? cu.email : null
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
    const auth = getAuthInstance()
    auth.languageCode = mailLang()
    await sendPasswordResetEmail(auth, String(email).trim().toLowerCase())
  }, [])

  const value = useMemo(() => ({ user, loading, signUp, signIn, signOut, resetEmailPassword, addRecoveryEmail, recoveryEmailOf, isDemo: IS_DEMO }),
    [user, loading, signUp, signIn, signOut, resetEmailPassword, addRecoveryEmail, recoveryEmailOf])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}

export { AuthInputError }
