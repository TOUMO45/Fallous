import { describe, it, expect } from 'vitest'
import { scheduleView, vaccineAlerts } from '../../src/engine/vaccines.js'
import { buildVaccination, buildScheduleItem } from '../../src/data/records.js'
import { toC } from '../../src/engine/money.js'

const batch = { id: 'b1', name: 'كوطة 01', hatchDate: '2026-12-01', receivedDate: '2026-12-01', status: 'open' }
const item = (dayN, extra = {}) => ({ id: `s${dayN}`, batchId: 'b1', dayN, ...extra })
const vac = (scheduleId, count, extra = {}) => ({ type: 'vaccination', batchId: 'b1', scheduleId, count, date: '2026-12-07', ...extra })

describe('schedule dates from the birds’ age (§21-ك)', () => {
  it('day 7, 14, 21 counted from the hatch day as day 1', () => {
    expect(scheduleView(item(7), batch, [], 1000, '2026-12-01').date).toBe('2026-12-07')
    expect(scheduleView(item(14), batch, [], 1000, '2026-12-01').date).toBe('2026-12-14')
    expect(scheduleView(item(21), batch, [], 1000, '2026-12-01').date).toBe('2026-12-21')
  })

  it('a batch received late at age 10: day 7 was before reception → «check earlier», not overdue', () => {
    const late = { ...batch, hatchDate: null, receivedDate: '2026-12-01', ageDayAtReception: 10 }
    const v7 = scheduleView(item(7), late, [], 1000, '2026-12-02')
    expect(v7.status).toBe('checkPrior')
    expect(scheduleView(item(14), late, [], 1000, '2026-12-02').date).toBe('2026-12-05')
  })
})

describe('statuses', () => {
  it('upcoming, today, overdue', () => {
    expect(scheduleView(item(7), batch, [], 1000, '2026-12-05').status).toBe('upcoming')
    expect(scheduleView(item(7), batch, [], 1000, '2026-12-07').status).toBe('today')
    expect(scheduleView(item(7), batch, [], 1000, '2026-12-09').status).toBe('overdue')
  })

  it('partial shows what is left; a second record completes it without counting twice', () => {
    const p = scheduleView(item(7), batch, [vac('s7', 600)], 950, '2026-12-07')
    expect(p).toMatchObject({ status: 'partial', vaccinated: 600, remaining: 350 })
    const d = scheduleView(item(7), batch, [vac('s7', 600), vac('s7', 350)], 950, '2026-12-07')
    expect(d).toMatchObject({ status: 'done', vaccinated: 950, remaining: 0 })
  })

  it('postponing is not doing it, and the other dates do not move', () => {
    const p = scheduleView(item(7, { state: 'postponed', postponedTo: '2026-12-09' }), batch, [], 1000, '2026-12-08')
    expect(p).toMatchObject({ status: 'postponed', date: '2026-12-09' })
    expect(scheduleView(item(14), batch, [], 1000, '2026-12-08').date).toBe('2026-12-14')
  })

  it('cancelled keeps its reason; voided records are not counted', () => {
    expect(scheduleView(item(7, { state: 'cancelled', cancelReason: 'طلب البيطري' }), batch, [], 1000, '2026-12-08').status).toBe('cancelled')
    expect(scheduleView(item(7), batch, [vac('s7', 1000, { voided: { reason: 'x' } })], 1000, '2026-12-08').status).toBe('overdue')
  })
})

describe('vaccineAlerts', () => {
  const results = { b1: { live: 950 } }
  it('the day before and the day of, with batch name, day and live count', () => {
    const before = vaccineAlerts([batch], [item(7)], [], results, '2026-12-06')
    expect(before).toEqual([expect.objectContaining({ batchId: 'b1', scheduleId: 's7', kind: 'dayBefore', params: { batch: 'كوطة 01', n: 7, live: 950, remaining: 950 } })])
    expect(vaccineAlerts([batch], [item(7)], [], results, '2026-12-07')[0].kind).toBe('dayOf')
    expect(vaccineAlerts([batch], [item(7)], [], results, '2026-12-08')[0].kind).toBe('overdue')
  })
  it('nothing once all birds are gone or the batch is closed (§21-ل)', () => {
    expect(vaccineAlerts([batch], [item(7)], [], { b1: { live: 0 } }, '2026-12-07')).toEqual([])
    expect(vaccineAlerts([{ ...batch, status: 'closed' }], [item(7)], [], results, '2026-12-07')).toEqual([])
  })
  it('nothing for a done or cancelled item', () => {
    expect(vaccineAlerts([batch], [item(7)], [vac('s7', 950)], results, '2026-12-07')).toEqual([])
    expect(vaccineAlerts([batch], [item(7, { state: 'cancelled' })], [], results, '2026-12-07')).toEqual([])
  })
})

describe('builders', () => {
  it('a vaccination record, with no vaccine name invented', () => {
    const [w] = buildVaccination({ batchId: 'b1', scheduleId: 's7', count: 950, date: '2026-12-07', time: '08:30', live: 950 })
    expect(w.data).toMatchObject({ type: 'vaccination', scheduleId: 's7', count: 950, time: '08:30' })
    expect(w.data.vaccineName).toBeUndefined()
  })
  it('its cost: link an existing expense, or create exactly one', () => {
    const linked = buildVaccination({ batchId: 'b1', count: 950, date: '2026-12-07', live: 950, cost: { mode: 'link', expenseId: 'x9' } })
    expect(linked).toHaveLength(1)
    expect(linked[0].data.expenseId).toBe('x9')
    const fresh = buildVaccination({ batchId: 'b1', count: 950, date: '2026-12-07', live: 950, cost: { mode: 'new', amount: 4500 } })
    expect(fresh).toHaveLength(2)
    expect(fresh[1].data).toMatchObject({ type: 'expense', category: 'vaccine', totalC: toC(4500), allocations: [{ batchId: 'b1', amountC: toC(4500) }] })
    expect(fresh[0].data.expenseId).toBe(fresh[1].id)
  })
  it('refuses more birds than alive', () => {
    expect(() => buildVaccination({ batchId: 'b1', count: 951, date: '2026-12-07', live: 950 })).toThrow('count.err.overLive')
  })
  it('a schedule item needs a day number', () => {
    expect(buildScheduleItem({ batchId: 'b1', dayN: 10, title: 'تلقيح اليوم العاشر' }, batch)[0].data).toMatchObject({ dayN: 10, date: '2026-12-10' })
    expect(() => buildScheduleItem({ batchId: 'b1', dayN: 0 }, batch)).toThrow('vaccine.err.day')
  })
})
