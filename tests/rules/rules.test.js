// @vitest-environment node
// Firestore security rules, on the local emulator: `npm run test:rules`.
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest'
import { readFileSync } from 'node:fs'
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing'
import { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs, writeBatch, serverTimestamp, Timestamp } from 'firebase/firestore'

let env
const F = 'farm1'
const path = (...p) => ['farms', F, ...p].join('/')

const op = (extra = {}) => ({ type: 'mortality', batchId: 'b1', count: 2, period: 'night', date: '2026-12-02', seq: 1, ...extra })

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-fallous',
    firestore: { rules: readFileSync(process.env.RULES_FILE || 'firestore.rules', 'utf8') },
  })
})
afterAll(async () => { await env?.cleanup() })

beforeEach(async () => {
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore()
    await setDoc(doc(db, 'farms', F), { name: 'Farm', ownerUid: 'owner', settings: { viewerSeesMoney: false } })
    await setDoc(doc(db, path('members', 'owner')), { role: 'owner', name: 'O' })
    await setDoc(doc(db, path('members', 'worker')), { role: 'worker', name: 'W' })
    await setDoc(doc(db, path('members', 'viewer')), { role: 'viewer', name: 'V' })
    await setDoc(doc(db, path('money', 'm1')), { type: 'expense', totalC: 1000, date: '2026-12-02' })
    await setDoc(doc(db, path('batches', 'b1')), { name: 'B1', received: 100, status: 'open' })
    await setDoc(doc(db, path('audit', 'a1')), { action: 'void', recordId: 'x' })
    await setDoc(doc(db, path('ops', 'fresh')), { ...op(), createdBy: 'worker', createdAt: Timestamp.now() })
    await setDoc(doc(db, path('ops', 'old')), { ...op(), createdBy: 'worker', createdAt: Timestamp.fromMillis(Date.now() - 10 * 60000) })
    await setDoc(doc(db, path('ops', 'ownerOp')), { ...op(), createdBy: 'owner', createdAt: Timestamp.now() })
    await setDoc(doc(db, 'invites', 'JOIN1234'), { farmId: F, role: 'worker', createdBy: 'owner', expiresAt: Timestamp.fromMillis(Date.now() + 86400000) })
    await setDoc(doc(db, 'invites', 'OLD12345'), { farmId: F, role: 'worker', createdBy: 'owner', expiresAt: Timestamp.fromMillis(Date.now() - 1000) })
  })
})

const as = (uid) => env.authenticatedContext(uid).firestore()

describe('farm isolation', () => {
  it('a stranger reads nothing of the farm', async () => {
    const db = as('stranger')
    await assertFails(getDoc(doc(db, 'farms', F)))
    await assertFails(getDoc(doc(db, path('batches', 'b1'))))
    await assertFails(getDocs(collection(db, 'farms', F, 'ops')))
  })
  it('signed-out people read nothing', async () => {
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), path('batches', 'b1'))))
  })
})

describe('money is hidden from workers', () => {
  it('worker cannot read money or audit', async () => {
    await assertFails(getDoc(doc(as('worker'), path('money', 'm1'))))
    await assertFails(getDocs(collection(as('worker'), 'farms', F, 'money')))
    await assertFails(getDoc(doc(as('worker'), path('audit', 'a1'))))
  })
  it('owner reads money', async () => {
    await assertSucceeds(getDoc(doc(as('owner'), path('money', 'm1'))))
  })
  it('viewer reads money only when the owner allows it', async () => {
    await assertFails(getDoc(doc(as('viewer'), path('money', 'm1'))))
    await env.withSecurityRulesDisabled((ctx) => updateDoc(doc(ctx.firestore(), 'farms', F), { 'settings.viewerSeesMoney': true }))
    await assertSucceeds(getDoc(doc(as('viewer'), path('money', 'm1'))))
  })
})

describe('what a worker may write', () => {
  const create = (uid, id, data) => {
    const db = as(uid)
    return setDoc(doc(db, path('ops', id)), { ...data, createdBy: uid, createdAt: serverTimestamp() })
  }
  it('records deaths, weights, feed and vaccinations', async () => {
    for (const type of ['mortality', 'weight', 'feedIssue', 'feedReturn', 'feedLeft', 'vaccination', 'treatment', 'healthNote']) {
      await assertSucceeds(create('worker', `w-${type}`, op({ type })))
    }
  })
  it('cannot record a sale or an exit, nor touch batches, money, schedule or breeds', async () => {
    await assertFails(create('worker', 'w-sale', op({ type: 'sale' })))
    await assertFails(create('worker', 'w-exit', op({ type: 'exit' })))
    const db = as('worker')
    await assertFails(setDoc(doc(db, path('batches', 'b2')), { name: 'x' }))
    await assertFails(setDoc(doc(db, path('money', 'm2')), { type: 'expense', totalC: 1 }))
    await assertFails(setDoc(doc(db, path('schedule', 's1')), { dayN: 7 }))
    await assertFails(setDoc(doc(db, path('breeds', 'x')), { officialName: 'x' }))
  })
  it('cannot sign a record in someone else’s name', async () => {
    const db = as('worker')
    await assertFails(setDoc(doc(db, path('ops', 'fake')), { ...op(), createdBy: 'owner', createdAt: serverTimestamp() }))
  })
  it('a viewer writes nothing', async () => {
    await assertFails(create('viewer', 'v1', op()))
  })
})

describe('undo within 5 minutes', () => {
  const undo = (uid, id, col = 'ops') => {
    const db = as(uid)
    const b = writeBatch(db)
    b.update(doc(db, path(col, id)), { voided: { by: uid, at: serverTimestamp(), reason: 'undo' } })
    b.set(doc(db, path('audit', `undo_${col}_${id}`)), { action: 'undo', col, recordId: id, reason: 'undo', by: uid, at: serverTimestamp(), createdBy: uid, createdAt: serverTimestamp() })
    return b.commit()
  }
  it('a worker undoes their own fresh record', async () => { await assertSucceeds(undo('worker', 'fresh')) })
  it('the owner undoes both halves of a sale (same id in ops and money)', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore()
      await setDoc(doc(db, path('ops', 's1')), { ...op({ type: 'sale' }), createdBy: 'owner', createdAt: Timestamp.now() })
      await setDoc(doc(db, path('money', 's1')), { type: 'sale', totalC: 100000, date: '2026-12-02', createdBy: 'owner', createdAt: Timestamp.now() })
    })
    await assertSucceeds(undo('owner', 's1', 'ops'))
    await assertSucceeds(undo('owner', 's1', 'money'))
  })
  it('not after 5 minutes', async () => { await assertFails(undo('worker', 'old')) })
  it('not someone else’s record', async () => { await assertFails(undo('worker', 'ownerOp')) })
  it('not without the audit entry', async () => {
    await assertFails(updateDoc(doc(as('worker'), path('ops', 'fresh')), { voided: { by: 'worker', at: serverTimestamp(), reason: 'x' } }))
  })
  it('a worker cannot change the count of a record', async () => {
    await assertFails(updateDoc(doc(as('worker'), path('ops', 'fresh')), { count: 99 }))
  })
})

describe('nothing is deleted, audit is never rewritten', () => {
  it('no deletes of ops, money or audit, even by the owner', async () => {
    const db = as('owner')
    await assertFails(deleteDoc(doc(db, path('ops', 'fresh'))))
    await assertFails(deleteDoc(doc(db, path('money', 'm1'))))
    await assertFails(deleteDoc(doc(db, path('audit', 'a1'))))
  })
  it('audit cannot be updated', async () => {
    await assertFails(updateDoc(doc(as('owner'), path('audit', 'a1')), { reason: 'changed' }))
  })
  it('owner can void a record with an audit entry', async () => {
    const db = as('owner')
    const b = writeBatch(db)
    b.update(doc(db, path('money', 'm1')), { voided: { by: 'owner', at: serverTimestamp(), reason: 'x' } })
    b.set(doc(db, path('audit', 'a2')), { action: 'void', col: 'money', recordId: 'm1', reason: 'x', by: 'owner', at: serverTimestamp(), createdBy: 'owner', createdAt: serverTimestamp() })
    await assertSucceeds(b.commit())
  })
})

describe('the locked phone → email note (recovery email)', () => {
  const note = (uid) => ({ uid, v: 1, salt: 's', iv: 'i', ct: 'c' })
  it('read by its exact key even before sign-in (it is locked), never listed', async () => {
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), 'phoneLogins', 'k1'), note('owner')))
    await assertSucceeds(getDoc(doc(env.unauthenticatedContext().firestore(), 'phoneLogins', 'k1')))
    await assertFails(getDocs(collection(env.unauthenticatedContext().firestore(), 'phoneLogins')))
    await assertFails(getDocs(collection(as('worker'), 'phoneLogins')))
  })
  it('each person writes only their own note; nobody takes over someone else’s', async () => {
    await assertSucceeds(setDoc(doc(as('owner'), 'phoneLogins', 'k2'), note('owner')))
    await assertFails(setDoc(doc(as('worker'), 'phoneLogins', 'k2'), note('worker')))
    await assertFails(setDoc(doc(as('worker'), 'phoneLogins', 'k3'), note('owner')))
    await assertFails(setDoc(doc(env.unauthenticatedContext().firestore(), 'phoneLogins', 'k4'), note('x')))
    await assertFails(setDoc(doc(as('owner'), 'phoneLogins', 'k5'), { ...note('owner'), extra: 'x' }))
    await assertSucceeds(deleteDoc(doc(as('owner'), 'phoneLogins', 'k2')))
  })
})

describe('creating a farm and joining one', () => {
  const join = (uid, code, role = 'worker') => {
    const db = as(uid)
    const b = writeBatch(db)
    b.set(doc(db, path('members', uid)), { role, name: uid, inviteCode: code })
    b.update(doc(db, 'invites', code), { usedBy: uid })
    b.set(doc(db, 'users', uid), { farmId: F })
    return b.commit()
  }
  it('anyone signed in creates their own farm with themselves as owner', async () => {
    const db = as('newbie')
    const b = writeBatch(db)
    b.set(doc(db, 'farms', 'f2'), { name: 'New', ownerUid: 'newbie', settings: {} })
    b.set(doc(db, 'farms', 'f2', 'members', 'newbie'), { role: 'owner', name: 'N' })
    b.set(doc(db, 'users', 'newbie'), { farmId: 'f2' })
    await assertSucceeds(b.commit())
  })
  it('nobody makes themselves owner of someone else’s farm', async () => {
    await assertFails(setDoc(doc(as('stranger'), path('members', 'stranger')), { role: 'owner', name: 'S' }))
  })
  it('joins with a valid invite, with the invite’s role only', async () => {
    await assertFails(join('w3', 'JOIN1234', 'viewer'))
    await assertSucceeds(join('w2', 'JOIN1234'))
  })
  it('a membership without marking the code used is refused', async () => {
    await assertFails(setDoc(doc(as('w6'), path('members', 'w6')), { role: 'worker', name: 'W6', inviteCode: 'JOIN1234' }))
  })
  it('an invite works once: a removed worker cannot come back with the same code', async () => {
    await assertSucceeds(join('w2', 'JOIN1234'))
    await assertFails(join('w5', 'JOIN1234'))
    await env.withSecurityRulesDisabled((ctx) => deleteDoc(doc(ctx.firestore(), path('members', 'w2'))))
    await assertFails(join('w2', 'JOIN1234'))
  })
  it('nobody marks an invite used without joining with it', async () => {
    await assertFails(updateDoc(doc(as('stranger'), 'invites', 'JOIN1234'), { usedBy: 'stranger' }))
  })
  it('an expired invite does not work', async () => {
    await assertFails(setDoc(doc(as('w4'), path('members', 'w4')), { role: 'worker', name: 'W4', inviteCode: 'OLD12345' }))
  })
  it('only the owner manages members, invites and the farm', async () => {
    await assertFails(updateDoc(doc(as('worker'), path('members', 'worker')), { role: 'owner' }))
    await assertFails(setDoc(doc(as('worker'), 'invites', 'HACK0000'), { farmId: F, role: 'owner', createdBy: 'worker', expiresAt: Timestamp.now() }))
    await assertFails(updateDoc(doc(as('worker'), 'farms', F), { name: 'x' }))
    await assertSucceeds(updateDoc(doc(as('owner'), path('members', 'worker')), { role: 'viewer' }))
  })
  it('each person reads and writes only their own user pointer', async () => {
    await assertSucceeds(setDoc(doc(as('worker'), 'users', 'worker'), { farmId: F }))
    await assertFails(getDoc(doc(as('worker'), 'users', 'owner')))
  })
})
