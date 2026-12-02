// The app's own list of changes typed on this phone and not yet confirmed by
// the server. Firestore keeps unsent writes too, but if the app is closed
// before they are sent and the server later refuses one, Firestore drops it
// silently. This list makes that visible: «لم تُحفظ هذه العمليات».
//
// Entry: {id, col, summaryKey, params, session, at, status:'pending'|'sent'|'notSaved', reason?}
const KEY = (uid) => `fallous.outbox.${uid}`
const SESSION = Math.random().toString(36).slice(2)

export function createOutbox(uid, { session = SESSION } = {}) {
  const read = () => {
    try { return JSON.parse(localStorage.getItem(KEY(uid))) || [] } catch { return [] }
  }
  const write = (list) => { try { localStorage.setItem(KEY(uid), JSON.stringify(list)) } catch { /* full */ } }
  const listeners = new Set()
  const change = (fn) => { const next = fn(read()); write(next); listeners.forEach((cb) => cb(next)) }

  return {
    enqueue(entry) {
      change((list) => [...list.filter((e) => e.id !== entry.id), { ...entry, session, at: Date.now(), status: 'pending' }])
    },
    markSent(id) { change((list) => list.filter((e) => e.id !== id)) },
    markRefused(id, reason) {
      change((list) => list.map((e) => (e.id === id ? { ...e, status: 'notSaved', reason: String(reason || '') } : e)))
    },
    dismiss(id) { change((list) => list.filter((e) => e.id !== id)) },
    pending: () => read().filter((e) => e.status === 'pending'),
    notSaved: () => read().filter((e) => e.status === 'notSaved'),
    subscribe(cb) { listeners.add(cb); cb(read()); return () => listeners.delete(cb) },

    // Entries left from an earlier visit: ask the server whether each one
    // arrived. `server.exists(col, id)` → true | false | null (cannot tell).
    async verify(server) {
      for (const e of read().filter((x) => x.status === 'pending' && x.session !== session)) {
        let found = null
        try { found = await server.exists(e.col, e.id) } catch { found = null }
        if (found === true) this.markSent(e.id)
        else if (found === false) this.markRefused(e.id, 'notOnServer')
      }
    },
  }
}
