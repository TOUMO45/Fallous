// The real store: farms/{farmId}/{collection}/{id} in Firestore, kept on the
// phone (offline cache) and sent when there is a connection. Same interface as
// demoStore.js. Every commit is one atomic writeBatch: a sale and its money
// record are saved together or not at all.
import {
  collection, doc, onSnapshot, writeBatch, serverTimestamp, getDocFromServer, setDoc,
} from 'firebase/firestore'
import { getDb, clearLocalData } from './firebase.js'
import { newId, undoAuditId } from './records.js'
import { retryListen } from './retryListen.js'

// After this long a save counts as "kept on the phone" even if the server has
// not answered (no signal). The outbox keeps the real state.
const SAVE_WAIT_MS = 2500

const millis = (v) => (v && typeof v.toMillis === 'function' ? v.toMillis() : v ?? null)

function toRecord(snap) {
  const d = snap.data({ serverTimestamps: 'estimate' })
  const out = { id: snap.id, ...d, createdAt: millis(d.createdAt) }
  if (d.voided) out.voided = { ...d.voided, at: millis(d.voided.at) }
  if (d.at) out.at = millis(d.at)
  out.pending = snap.metadata.hasPendingWrites
  return out
}

export function createFirestoreStore({ farmId, uid, outbox }) {
  const db = getDb()
  const colRef = (col) => collection(db, 'farms', farmId, col)
  const docRef = (col, id) => doc(db, 'farms', farmId, col, id)

  function track(promise, entry) {
    outbox?.enqueue(entry)
    promise
      .then(() => outbox?.markSent(entry.id))
      .catch(async (err) => {
        // A retry of something that already arrived can be refused; check first.
        const there = await exists(entry.col, entry.id)
        if (there) outbox?.markSent(entry.id)
        else outbox?.markRefused(entry.id, err?.code || 'refused')
      })
    const offline = typeof navigator !== 'undefined' && navigator.onLine === false
    if (offline) return Promise.resolve()
    return Promise.race([promise.catch((err) => { throw err }), new Promise((r) => setTimeout(r, SAVE_WAIT_MS))])
  }

  async function exists(col, id) {
    try {
      const snap = await getDocFromServer(docRef(col, id))
      return snap.exists()
    } catch { return null }
  }

  function needReason(reason) {
    if (!String(reason || '').trim()) throw Object.assign(new Error('common.reasonNeeded'), { key: 'common.reasonNeeded' })
  }

  return {
    kind: 'firestore',
    uid,
    farmId,

    subscribe(col, cb, onError) {
      return retryListen((fail) => onSnapshot(colRef(col), { includeMetadataChanges: false },
        (qs) => cb(qs.docs.map(toRecord)), fail),
      { onGiveUp: (err) => { console.warn(`[fallous] cannot read ${col}:`, err?.code); onError?.(err); cb([]) } })
    },

    subscribeFarm(cb) {
      return retryListen((fail) => onSnapshot(doc(db, 'farms', farmId), (s) => cb(s.exists() ? { id: s.id, ...s.data() } : null), fail),
        { onGiveUp: () => cb(null) })
    },

    async setFarm(data) {
      return setDoc(doc(db, 'farms', farmId), data, { merge: true })
    },

    commit(writes, meta = {}) {
      const batch = writeBatch(db)
      const seq = Date.now()
      writes.forEach((w, i) => batch.set(docRef(w.col, w.id), { ...w.data, createdBy: uid, createdAt: serverTimestamp(), seq: seq + i }))
      const first = writes[0]
      return track(batch.commit(), { id: first.id, col: first.col, summaryKey: meta.summaryKey, params: meta.params })
        .then(() => ({ id: first.id }))
    },

    // `before`: the old values of the changed fields (the caller has the record).
    edit(col, id, patch, reason, before = null) {
      needReason(reason)
      const batch = writeBatch(db)
      batch.update(docRef(col, id), { ...patch, editedBy: uid, editedAt: serverTimestamp() })
      const auditId = newId()
      batch.set(docRef('audit', auditId), {
        action: 'edit', col, recordId: id, after: patch, before, reason: reason.trim(),
        by: uid, at: serverTimestamp(), createdBy: uid, createdAt: serverTimestamp(), seq: Date.now(),
      })
      return track(batch.commit(), { id: auditId, col: 'audit', summaryKey: 'audit.edit' })
    },

    voidRecord(col, id, reason, action = 'void') {
      needReason(reason)
      const batch = writeBatch(db)
      batch.update(docRef(col, id), { voided: { by: uid, at: serverTimestamp(), reason: reason.trim() } })
      // An undo has a fixed audit id so the rules can require it (firestore.rules)
      const auditId = action === 'undo' ? undoAuditId(col, id) : newId()
      batch.set(docRef('audit', auditId), {
        action, col, recordId: id, reason: reason.trim(), by: uid, at: serverTimestamp(),
        createdBy: uid, createdAt: serverTimestamp(), seq: Date.now(),
      })
      return track(batch.commit(), { id: auditId, col: 'audit', summaryKey: 'audit.void' })
    },

    exists,

    clearLocal: () => clearLocalData(),
  }
}
