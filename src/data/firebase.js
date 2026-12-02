// Firebase set-up. Only Auth and Firestore (free Spark plan, no bank card).
// Config comes from .env (VITE_FIREBASE_*); see .env.example.
// Modes: normal → the Fallous project; `emulator` → local emulators;
// `demo` → Firebase is never loaded (see demoStore.js).
import { initializeApp } from 'firebase/app'
import { getAuth, connectAuthEmulator } from 'firebase/auth'
import {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager, connectFirestoreEmulator,
  terminate, clearIndexedDbPersistence,
} from 'firebase/firestore'

export const MODE = import.meta.env.MODE
export const IS_DEMO = MODE === 'demo'
export const IS_EMULATOR = MODE === 'emulator'

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: IS_EMULATOR ? 'demo-fallous' : import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

let app = null
let auth = null
let db = null

export function firebaseReady() {
  if (IS_DEMO) return false
  if (!app) {
    if (!IS_EMULATOR && (!config.apiKey || !config.projectId)) {
      throw new Error('Firebase settings are missing. Copy .env.example to .env and fill in the Fallous project values.')
    }
    app = initializeApp(IS_EMULATOR ? { ...config, apiKey: config.apiKey || 'demo-key' } : config)
    auth = getAuth(app)
    if (IS_EMULATOR) connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  }
  if (!db) {
    // created again after a sign-out wiped the cache (terminate frees the slot)
    db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) })
    if (IS_EMULATOR) connectFirestoreEmulator(db, '127.0.0.1', 8080)
  }
  return true
}

export function getAuthInstance() { firebaseReady(); return auth }
export function getDb() { firebaseReady(); return db }

// Sign-out on a shared phone: forget the data kept on this phone, so the next
// person (a worker) cannot read the owner's money from the cache.
export async function clearLocalData() {
  if (!db) return
  const old = db
  db = null // the app and the sign-in stay: the next person signs in on them
  try { await terminate(old) } catch { /* already closed */ }
  try { await clearIndexedDbPersistence(old) } catch { /* nothing kept */ }
}
