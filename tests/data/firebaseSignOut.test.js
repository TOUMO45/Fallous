// A shared phone: the owner signs out (the cached farm data is wiped), then a
// worker signs up on the same phone. Firebase must still work after the wipe.
import { describe, it, expect, vi } from 'vitest'

const calls = vi.hoisted(() => ({ apps: 0, dbs: 0, terminated: [] }))

vi.mock('firebase/app', () => ({
  initializeApp: () => {
    calls.apps += 1
    if (calls.apps > 1) throw new Error("Firebase: Firebase App named '[DEFAULT]' already exists (app/duplicate-app).")
    return { name: '[DEFAULT]' }
  },
}))
vi.mock('firebase/auth', () => ({ getAuth: (app) => ({ app, kind: 'auth' }), connectAuthEmulator: () => {} }))
vi.mock('firebase/firestore', () => ({
  initializeFirestore: () => { calls.dbs += 1; return { n: calls.dbs } },
  persistentLocalCache: () => ({}),
  persistentMultipleTabManager: () => ({}),
  connectFirestoreEmulator: () => {},
  terminate: async (db) => { calls.terminated.push(db.n) },
  clearIndexedDbPersistence: async () => {},
}))

describe('sign-out on a shared phone', () => {
  it('wipes the data cache but keeps Firebase usable for the next person', async () => {
    vi.stubEnv('VITE_FIREBASE_API_KEY', 'k')
    vi.stubEnv('VITE_FIREBASE_PROJECT_ID', 'p')
    const fb = await import('../../src/data/firebase.js')
    const auth = fb.getAuthInstance()
    const db1 = fb.getDb()
    await fb.clearLocalData()
    expect(calls.terminated).toEqual([db1.n])
    expect(() => fb.getAuthInstance()).not.toThrow()
    expect(fb.getAuthInstance()).toBe(auth) // same sign-in system: its listeners keep working
    const db2 = fb.getDb()
    expect(db2).not.toBe(db1) // a fresh, empty cache
    vi.unstubAllEnvs()
  })
})
