import { describe, it, expect } from 'vitest'
import { undoable } from '../../src/engine/undo.js'

const rec = (createdBy, createdAt) => ({ id: 'o1', createdBy, createdAt })
const NOW = 1_800_000_000_000

describe('undoable (spec §17.8)', () => {
  it('own record within the time limit', () => {
    expect(undoable(rec('u1', NOW - 4 * 60000), 'u1', NOW, 5)).toBe(true)
  })
  it('not after the limit', () => {
    expect(undoable(rec('u1', NOW - 6 * 60000), 'u1', NOW, 5)).toBe(false)
  })
  it('not someone else’s record', () => {
    expect(undoable(rec('u2', NOW - 60000), 'u1', NOW, 5)).toBe(false)
  })
  it('not a record already voided', () => {
    expect(undoable({ ...rec('u1', NOW - 60000), voided: { reason: 'x' } }, 'u1', NOW, 5)).toBe(false)
  })
  it('a record not yet stamped by the server counts as just made', () => {
    expect(undoable(rec('u1', null), 'u1', NOW, 5)).toBe(true)
  })
})
