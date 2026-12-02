// Which farm the signed-in person uses, their role, the live data of that
// farm and the store to write to. Pages read everything through useFarm().
//
//   const { farm, role, can, settings, data, store, outbox, createFarm, joinFarm } = useFarm()
//   data = { batches, ops, money, schedule, breeds, audit, members }   (records incl. voided)
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useAuth } from '../auth/AuthContext.jsx'
import { IS_DEMO } from './firebase.js'
import { createDemoStore } from './demoStore.js'
import { createOutbox } from './outbox.js'
import { retryListen } from './retryListen.js'
import { farmGate } from './farmGate.js'
import { DEFAULT_SETTINGS, newId } from './records.js'
import { BUILTIN_BREEDS } from '../engine/breeds.js'
import { computeFarm } from '../engine/index.js'
import { seedDemo } from '../demo/seed.js'
import { todayAlgiers } from '../engine/dates.js'

const FarmContext = createContext(null)
const EMPTY = { batches: [], ops: [], money: [], schedule: [], breeds: [], audit: [], members: [] }

function permissions(role, settings) {
  const owner = role === 'owner'
  const seesMoney = owner || (role === 'viewer' && settings.viewerSeesMoney === true)
  return {
    owner,
    seesMoney,
    write: owner || role === 'worker',
    dailyEntry: owner || role === 'worker', // deaths, weights, feed, vaccinations
    manage: owner, // batches, sales, money, settings
  }
}

const breedWrites = () => BUILTIN_BREEDS.map((b) => ({ col: 'breeds', id: b.id, data: { ...b, date: null } }))

export function FarmProvider({ children }) {
  const { user } = useAuth()
  const uid = user?.uid
  const [farmId, setFarmId] = useState(undefined) // undefined = loading, null = none yet
  const [role, setRole] = useState(undefined) // undefined = not known yet, null = not a member
  const [farm, setFarm] = useState(null)
  const [data, setData] = useState(EMPTY)
  const [store, setStore] = useState(null)
  const outbox = useMemo(() => (uid && !IS_DEMO ? createOutbox(uid) : null), [uid])

  // 1. Find the farm of this person.
  useEffect(() => {
    if (!uid) return undefined
    if (IS_DEMO) {
      const s = createDemoStore({ uid, key: 'fallous.demo' })
      // first visit of the demo: fill it with the labelled demo farm
      if (!s.snapshot('batches').length) s.load(seedDemo(todayAlgiers()))
      setStore(s)
      return s.subscribeFarm((f) => { setFarm(f); setFarmId(f ? 'demo' : null); setRole(f ? 'owner' : null) })
    }
    let unsub = () => {}
    Promise.all([import('firebase/firestore'), import('./firebase.js')]).then(([fs, fb]) => {
      unsub = fs.onSnapshot(fs.doc(fb.getDb(), 'users', uid),
        (s) => setFarmId(s.exists() ? s.data().farmId || null : null),
        () => setFarmId(null))
    })
    return () => unsub()
  }, [uid])

  // 2. Role, farm doc and the store for that farm.
  useEffect(() => {
    if (IS_DEMO || !uid || !farmId) return undefined
    setRole(undefined)
    let unsubs = []
    let alive = true
    Promise.all([import('firebase/firestore'), import('./firebase.js'), import('./firestoreStore.js')]).then(([fs, fb, fst]) => {
      if (!alive) return
      const db = fb.getDb()
      const s = fst.createFirestoreStore({ farmId, uid, outbox })
      setStore(s)
      unsubs.push(retryListen((fail) => fs.onSnapshot(fs.doc(db, 'farms', farmId, 'members', uid), (m) => setRole(m.exists() ? m.data().role : null), fail),
        { onGiveUp: () => setRole(null) }))
      unsubs.push(s.subscribeFarm(setFarm))
      outbox?.verify(s)
    })
    return () => { alive = false; unsubs.forEach((u) => u()) }
  }, [uid, farmId, outbox])

  const settings = useMemo(() => ({ ...DEFAULT_SETTINGS, ...(farm?.settings || {}) }), [farm])
  const can = useMemo(() => permissions(role, settings), [role, settings])

  // 3. Live collections. Money and audit only for those allowed to read them.
  useEffect(() => {
    if (!store || !role) return undefined
    const cols = ['batches', 'ops', 'schedule', 'breeds', 'members', ...(can.seesMoney ? ['money', 'audit'] : [])]
    setData(EMPTY)
    const unsubs = cols.map((col) => store.subscribe(col, (list) => setData((d) => ({ ...d, [col]: list }))))
    return () => unsubs.forEach((u) => u())
  }, [store, role, can.seesMoney])

  const createFarm = useCallback(async ({ name, ownerName }) => {
    const farmDoc = { name: name.trim(), ownerUid: uid, ownerName: ownerName?.trim() || user?.displayName || '', settings: DEFAULT_SETTINGS }
    if (IS_DEMO) {
      await store.setFarm(farmDoc)
      await store.commit([{ col: 'members', id: uid, data: { role: 'owner', name: farmDoc.ownerName } }, ...breedWrites()])
      return
    }
    const fs = await import('firebase/firestore')
    const { getDb } = await import('./firebase.js')
    const db = getDb()
    const id = newId()
    const b = fs.writeBatch(db)
    b.set(fs.doc(db, 'farms', id), { ...farmDoc, createdAt: fs.serverTimestamp() })
    b.set(fs.doc(db, 'farms', id, 'members', uid), { role: 'owner', name: farmDoc.ownerName })
    b.set(fs.doc(db, 'users', uid), { farmId: id })
    await b.commit()
    const ts = fs.serverTimestamp()
    const b2 = fs.writeBatch(db)
    breedWrites().forEach((w) => b2.set(fs.doc(db, 'farms', id, w.col, w.id), { ...w.data, createdBy: uid, createdAt: ts, seq: Date.now() }))
    await b2.commit()
  }, [uid, user, store])

  const joinFarm = useCallback(async ({ code, name }) => {
    const fs = await import('firebase/firestore')
    const { getDb } = await import('./firebase.js')
    const db = getDb()
    const clean = String(code || '').trim().toUpperCase()
    const inv = await fs.getDoc(fs.doc(db, 'invites', clean))
    if (!inv.exists()) throw Object.assign(new Error('onboarding.err.badCode'), { key: 'onboarding.err.badCode' })
    const { farmId: target, role: r, expiresAt, usedBy } = inv.data()
    if (expiresAt?.toMillis && expiresAt.toMillis() < Date.now()) throw Object.assign(new Error('x'), { key: 'onboarding.err.expired' })
    if (usedBy) throw Object.assign(new Error('x'), { key: 'onboarding.err.used' })
    const b = fs.writeBatch(db)
    b.set(fs.doc(db, 'farms', target, 'members', uid), { role: r, name: name?.trim() || user?.displayName || '', inviteCode: clean })
    b.update(fs.doc(db, 'invites', clean), { usedBy: uid }) // a code works once (firestore.rules)
    b.set(fs.doc(db, 'users', uid), { farmId: target })
    await b.commit()
  }, [uid, user])

  // Every number shown comes from here (recomputed when records change).
  const asOf = todayAlgiers()
  const engine = useMemo(() => computeFarm(data, { asOf, settings, withMoney: can.seesMoney }), [data, asOf, settings, can.seesMoney])

  const value = useMemo(() => ({
    loading: farmGate({ farmId, role, farm }) === 'loading',
    removed: farmGate({ farmId, role, farm }) === 'removed',
    hasFarm: Boolean(farmId),
    farmId, farm, role, can, settings, data, engine, asOf, store, outbox, user, createFarm, joinFarm,
  }), [farmId, farm, role, can, settings, data, engine, asOf, store, outbox, user, createFarm, joinFarm])

  return <FarmContext.Provider value={value}>{children}</FarmContext.Provider>
}

export function useFarm() {
  const ctx = useContext(FarmContext)
  if (!ctx) throw new Error('useFarm must be used inside FarmProvider')
  return ctx
}

// Records that count (not voided).
export const live = (list) => list.filter((r) => !r.voided)
