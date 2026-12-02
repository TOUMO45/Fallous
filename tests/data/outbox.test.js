import { describe, it, expect, beforeEach } from 'vitest'
import { createOutbox } from '../../src/data/outbox.js'

describe('outbox (what was typed but not yet confirmed by the server)', () => {
  let box
  beforeEach(() => {
    localStorage.clear()
    box = createOutbox('u1', { session: 's2' })
  })

  it('keeps an entry until the server confirms it', () => {
    box.enqueue({ id: 'o1', col: 'ops', summaryKey: 'kind.mortality' })
    expect(box.pending().map((e) => e.id)).toEqual(['o1'])
    box.markSent('o1')
    expect(box.pending()).toEqual([])
  })

  it('an entry from an earlier visit that never reached the server becomes «not saved» (Review Focus 5)', async () => {
    const earlier = createOutbox('u1', { session: 's1' })
    earlier.enqueue({ id: 'o1', col: 'ops', summaryKey: 'kind.mortality' })
    earlier.enqueue({ id: 'o2', col: 'ops', summaryKey: 'kind.weight' })
    const server = { exists: async (col, id) => id === 'o2' }
    await box.verify(server)
    expect(box.notSaved().map((e) => e.id)).toEqual(['o1'])
    expect(box.pending()).toEqual([])
  })

  it('does not decide while the server cannot be asked (offline)', async () => {
    const earlier = createOutbox('u1', { session: 's1' })
    earlier.enqueue({ id: 'o1', col: 'ops' })
    await box.verify({ exists: async () => null })
    expect(box.pending().map((e) => e.id)).toEqual(['o1'])
    expect(box.notSaved()).toEqual([])
  })

  it('entries of the current visit are left to their own save', async () => {
    box.enqueue({ id: 'o3', col: 'ops' })
    await box.verify({ exists: async () => false })
    expect(box.notSaved()).toEqual([])
  })

  it('a refused save is shown as not saved with its reason', () => {
    box.enqueue({ id: 'o4', col: 'ops' })
    box.markRefused('o4', 'permission-denied')
    expect(box.notSaved()[0]).toMatchObject({ id: 'o4', reason: 'permission-denied' })
  })

  it('dismissing a not-saved entry removes it', () => {
    box.enqueue({ id: 'o4', col: 'ops' })
    box.markRefused('o4', 'x')
    box.dismiss('o4')
    expect(box.notSaved()).toEqual([])
  })
})
