import { describe, it, expect, beforeEach } from 'vitest'
import { createDemoStore } from '../../src/data/demoStore.js'
import { undoAuditId } from '../../src/data/records.js'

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

  it('undoing a sale undoes both halves, each with its own audit entry (same record id in ops and money)', async () => {
    await store.commit([
      { col: 'ops', id: 's1', data: { type: 'sale', count: 10, date: '2026-12-02' } },
      { col: 'money', id: 's1', data: { type: 'sale', totalC: 100000, date: '2026-12-02' } },
    ])
    await store.voidRecord('ops', 's1', 'تراجع', 'undo')
    await store.voidRecord('money', 's1', 'تراجع', 'undo')
    const audit = store.snapshot('audit').filter((a) => a.action === 'undo')
    expect(audit.map((a) => a.col).sort()).toEqual(['money', 'ops'])
    expect(undoAuditId('ops', 's1')).not.toBe(undoAuditId('money', 's1'))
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

describe('linkedRecords', async () => {
  const { linkedRecords } = await import('../../src/components/RecordList.jsx')
  const data = {
    ops: [{ id: 's1', type: 'sale' }],
    money: [{ id: 's1', type: 'sale' }, { id: 'p1', type: 'payment', againstId: 's1' }, { id: 'p2', type: 'payment', againstId: 's1', voided: { reason: 'x' } }],
  }
  it('voiding a sale also voids its money half and its payments', () => {
    expect(linkedRecords({ id: 's1', type: 'sale' }, 'ops', data, true)).toEqual([['ops', 's1'], ['money', 's1'], ['money', 'p1']])
  })
  it('a worker (no money) only voids the record itself', () => {
    expect(linkedRecords({ id: 's1', type: 'sale' }, 'ops', data, false)).toEqual([['ops', 's1']])
  })
})
