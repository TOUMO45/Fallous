// A store kept in the browser only (localStorage), with the same interface
// as the Firestore store. Used by the labelled demo build and by tests.
//
//   subscribe(col, cb) → unsubscribe        cb(listOfRecords)
//   subscribeFarm(cb)  → unsubscribe        cb(farmDoc|null)
//   commit(writes, meta) → Promise          all writes together
//   edit(col, id, patch, reason)            change + audit entry
//   voidRecord(col, id, reason, action)     mark voided + audit entry
//   setFarm(data), clearLocal(), snapshot(col)
import { newId, undoAuditId } from './records.js'

export const COLLECTIONS = ['batches', 'ops', 'money', 'schedule', 'breeds', 'audit', 'attachments', 'members']

export function createDemoStore({ uid, key = 'fallous.demo', initial } = {}) {
  const load = () => {
    try { return JSON.parse(localStorage.getItem(key)) || null } catch { return null }
  }
  let state = load() || initial || { farm: null, cols: {} }
  const listeners = new Map() // col → Set(cb);  '__farm' → Set(cb)
  let seqClock = 0

  const persist = () => { try { localStorage.setItem(key, JSON.stringify(state)) } catch { /* full */ } }
  const list = (col) => Object.entries(state.cols[col] || {}).map(([id, d]) => ({ id, ...d }))
  const emit = (col) => {
    for (const cb of listeners.get(col) || []) cb(col === '__farm' ? state.farm : list(col))
  }
  const on = (col, cb) => {
    if (!listeners.has(col)) listeners.set(col, new Set())
    listeners.get(col).add(cb)
    queueMicrotask(() => cb(col === '__farm' ? state.farm : list(col)))
    return () => listeners.get(col)?.delete(cb)
  }
  const now = () => Date.now()
  const nextSeq = () => { seqClock = Math.max(seqClock + 1, now()); return seqClock }

  function needReason(reason) {
    if (!String(reason || '').trim()) throw Object.assign(new Error('common.reasonNeeded'), { key: 'common.reasonNeeded' })
  }

  return {
    kind: 'demo',
    uid,
    subscribe: (col, cb) => on(col, cb),
    subscribeFarm: (cb) => on('__farm', cb),
    snapshot: (col) => list(col),

    async setFarm(data) {
      state.farm = { ...(state.farm || {}), ...data }
      persist(); emit('__farm')
    },

    async commit(writes) {
      const touched = new Set()
      for (const w of writes) {
        state.cols[w.col] = state.cols[w.col] || {}
        const old = state.cols[w.col][w.id]
        state.cols[w.col][w.id] = old
          ? { ...old, ...w.data } // same id sent again: same record
          : { ...w.data, createdBy: uid, createdAt: now(), seq: nextSeq() }
        touched.add(w.col)
      }
      persist()
      touched.forEach(emit)
      return { id: writes[0]?.id }
    },

    async edit(col, id, patch, reason /* , before: computed here */) {
      needReason(reason)
      const old = state.cols[col]?.[id]
      if (!old) throw new Error('record.notFound')
      const before = Object.fromEntries(Object.keys(patch).map((k) => [k, old[k] ?? null]))
      state.cols[col][id] = { ...old, ...patch, editedAt: now(), editedBy: uid }
      state.cols.audit = state.cols.audit || {}
      state.cols.audit[newId()] = { action: 'edit', col, recordId: id, before, after: patch, reason: reason.trim(), by: uid, at: now(), date: old.date, createdBy: uid, createdAt: now(), seq: nextSeq() }
      persist(); emit(col); emit('audit')
    },

    async voidRecord(col, id, reason, action = 'void') {
      needReason(reason)
      const old = state.cols[col]?.[id]
      if (!old) throw new Error('record.notFound')
      state.cols[col][id] = { ...old, voided: { by: uid, at: now(), reason: reason.trim() } }
      state.cols.audit = state.cols.audit || {}
      state.cols.audit[action === 'undo' ? undoAuditId(col, id) : newId()] = { action, col, recordId: id, reason: reason.trim(), by: uid, at: now(), date: old.date, createdBy: uid, createdAt: now(), seq: nextSeq() }
      persist(); emit(col); emit('audit')
    },

    async exists(col, id) { return Boolean(state.cols[col]?.[id]) },

    async clearLocal() {
      state = { farm: null, cols: {} }
      try { localStorage.removeItem(key) } catch { /* ignore */ }
      emit('__farm'); COLLECTIONS.forEach(emit)
    },

    // Replace everything (demo seed, backup restore).
    async load(next) {
      state = next
      persist(); emit('__farm'); COLLECTIONS.forEach(emit)
    },
  }
}
