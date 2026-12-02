import { describe, it, expect, beforeEach } from 'vitest'
import { createDemoStore } from '../../src/data/demoStore.js'

describe('demo store (same interface as the Firestore store)', () => {
  let store
  beforeEach(() => {
    localStorage.clear()
    store = createDemoStore({ uid: 'u1', key: 'test.demo' })
  })

  it('commits several writes together and tells subscribers', async () => {
    const seen = []
    store.subscribe('ops', (list) => seen.push(list.length))
    await store.commit([
      { col: 'ops', id: 'o1', data: { type: 'mortality', count: 2, date: '2026-12-02' } },
      { col: 'ops', id: 'o2', data: { type: 'mortality', count: 1, date: '2026-12-02' } },
    ], { kind: 'mortality' })
    expect(seen.at(-1)).toBe(2)
  })

  it('stamps who and when', async () => {
    await store.commit([{ col: 'ops', id: 'o1', data: { type: 'weight', date: '2026-12-02' } }], {})
    const [rec] = store.snapshot('ops')
    expect(rec.createdBy).toBe('u1')
    expect(typeof rec.createdAt).toBe('number')
    expect(typeof rec.seq).toBe('number')
  })

  it('does not duplicate a record sent twice with the same id', async () => {
    const w = [{ col: 'ops', id: 'same', data: { type: 'mortality', count: 3, date: '2026-12-02' } }]
    await store.commit(w, {})
    await store.commit(w, {})
    expect(store.snapshot('ops')).toHaveLength(1)
  })

  it('voids a record with a reason and writes one audit entry', async () => {
    await store.commit([{ col: 'ops', id: 'o1', data: { type: 'mortality', count: 3, date: '2026-12-02' } }], {})
    await store.voidRecord('ops', 'o1', 'خطأ في العدد')
    const [rec] = store.snapshot('ops')
    expect(rec.voided).toMatchObject({ by: 'u1', reason: 'خطأ في العدد' })
    const audit = store.snapshot('audit')
    expect(audit).toHaveLength(1)
    expect(audit[0]).toMatchObject({ action: 'void', col: 'ops', recordId: 'o1', reason: 'خطأ في العدد' })
  })

  it('edits with a reason and keeps before/after', async () => {
    await store.commit([{ col: 'money', id: 'm1', data: { type: 'expense', totalC: 500, date: '2026-12-02' } }], {})
    await store.edit('money', 'm1', { totalC: 700 }, 'فاتورة صحيحة')
    expect(store.snapshot('money')[0].totalC).toBe(700)
    expect(store.snapshot('audit')[0]).toMatchObject({ action: 'edit', before: { totalC: 500 }, after: { totalC: 700 } })
  })

  it('refuses edit or void without a reason', async () => {
    await store.commit([{ col: 'ops', id: 'o1', data: { type: 'weight', date: '2026-12-02' } }], {})
    await expect(store.voidRecord('ops', 'o1', ' ')).rejects.toThrow('common.reasonNeeded')
  })

  it('forgets everything on clearLocal', async () => {
    await store.commit([{ col: 'ops', id: 'o1', data: { type: 'weight', date: '2026-12-02' } }], {})
    await store.clearLocal()
    expect(store.snapshot('ops')).toHaveLength(0)
  })
})
