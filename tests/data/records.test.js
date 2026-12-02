import { describe, it, expect } from 'vitest'
import { buildBatch, DEFAULT_SETTINGS } from '../../src/data/records.js'
import { toC } from '../../src/engine/money.js'

const form = {
  name: 'كوطة 01', number: 1, breedId: 'cobb500', received: 1000, unitPrice: 100,
  receivedDate: '2026-12-01', hatchDate: '2026-12-01', supplier: 'مفقسة الواحة',
}

describe('buildBatch', () => {
  it('writes the batch without any price', () => {
    const writes = buildBatch(form, DEFAULT_SETTINGS)
    const batch = writes.find((w) => w.col === 'batches')
    expect(batch.data.received).toBe(1000)
    expect(JSON.stringify(batch.data)).not.toMatch(/price|totalC/i)
    expect(batch.data.status).toBe('open')
  })

  it('writes the chick purchase as money with the same id: 1000 × 100 = 100 000 DA (§21-أ)', () => {
    const writes = buildBatch(form, DEFAULT_SETTINGS)
    const batch = writes.find((w) => w.col === 'batches')
    const chicks = writes.find((w) => w.col === 'money')
    expect(chicks.id).toBe(batch.id)
    expect(chicks.data.type).toBe('chicks')
    expect(chicks.data.totalC).toBe(toC(100000))
    expect(chicks.data.unitPriceC).toBe(toC(100))
    expect(chicks.data.date).toBe('2026-12-01')
  })

  it('creates the vaccination reminders of the template on days 7, 14 and 21 of the birds’ age', () => {
    const writes = buildBatch(form, DEFAULT_SETTINGS)
    const sched = writes.filter((w) => w.col === 'schedule')
    expect(sched.map((w) => w.data.dayN)).toEqual([7, 14, 21])
    expect(sched.map((w) => w.data.date)).toEqual(['2026-12-07', '2026-12-14', '2026-12-21'])
    expect(sched.every((w) => w.data.vaccineName == null)).toBe(true)
  })

  it('records a payment when part was paid at reception', () => {
    const writes = buildBatch({ ...form, paidNow: 60000 }, DEFAULT_SETTINGS)
    const pay = writes.find((w) => w.col === 'money' && w.data.type === 'payment')
    expect(pay.data).toMatchObject({ direction: 'out', amountC: toC(60000) })
    expect(pay.data.againstId).toBe(writes[0].id)
  })

  it('refuses bad dates and counts', () => {
    expect(() => buildBatch({ ...form, hatchDate: '2026-12-05', receivedDate: '2026-12-01' }, DEFAULT_SETTINGS)).toThrow('batch.err.hatchAfterReception')
    expect(() => buildBatch({ ...form, received: 0 }, DEFAULT_SETTINGS)).toThrow('batch.err.received')
  })

  it('keeps the same ids when the form id is given (retry does not duplicate)', () => {
    const a = buildBatch({ ...form, id: 'b1' }, DEFAULT_SETTINGS)
    const b = buildBatch({ ...form, id: 'b1' }, DEFAULT_SETTINGS)
    expect(a.map((w) => w.id)).toEqual(b.map((w) => w.id))
  })
})
