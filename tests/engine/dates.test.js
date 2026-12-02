import { describe, it, expect } from 'vitest'
import {
  todayAlgiers, nowTimeAlgiers, addDays, diffDays, hatchDateOf, dayN, dateForDay, validateBatchDates,
} from '../../src/engine/dates.js'

describe('Algiers clock', () => {
  it('late evening UTC is already the next day in Algiers (UTC+1)', () => {
    expect(todayAlgiers(new Date('2026-12-01T23:30:00Z'))).toBe('2026-12-02')
    expect(nowTimeAlgiers(new Date('2026-12-01T23:30:00Z'))).toBe('00:30')
  })
})

describe('calendar arithmetic', () => {
  it('adds and subtracts days across months', () => {
    expect(addDays('2026-11-28', 5)).toBe('2026-12-03')
    expect(addDays('2026-12-03', -5)).toBe('2026-11-28')
    expect(diffDays('2026-11-28', '2026-12-03')).toBe(5)
  })
})

describe('bird age (hatch day = day 1)', () => {
  it('derives the hatch date from the age at reception', () => {
    expect(hatchDateOf({ receivedDate: '2026-12-10', ageDayAtReception: 3 })).toBe('2026-12-08')
    expect(hatchDateOf({ receivedDate: '2026-12-10', ageDayAtReception: 1 })).toBe('2026-12-10')
  })

  it('prefers a given hatch date', () => {
    expect(hatchDateOf({ hatchDate: '2026-12-01', receivedDate: '2026-12-03', ageDayAtReception: 9 })).toBe('2026-12-01')
  })

  it('does not assume the record date is the hatch date', () => {
    expect(hatchDateOf({ receivedDate: '2026-12-10' })).toBe(null)
    expect(dayN({ receivedDate: '2026-12-10' }, '2026-12-11')).toBe(null)
  })

  it('numbers days from 1 on the hatch day', () => {
    expect(dayN({ hatchDate: '2026-12-01' }, '2026-12-01')).toBe(1)
    expect(dayN({ hatchDate: '2026-12-01' }, '2026-12-07')).toBe(7)
    expect(dateForDay({ hatchDate: '2026-12-01' }, 7)).toBe('2026-12-07')
    expect(dateForDay({ hatchDate: '2026-12-01' }, 21)).toBe('2026-12-21')
  })
})

describe('validateBatchDates', () => {
  it('refuses a hatch date after the reception (Review Focus 3)', () => {
    expect(validateBatchDates({ hatchDate: '2026-12-05', receivedDate: '2026-12-03' })).toBe('batch.err.hatchAfterReception')
  })
  it('asks for an age when there is no hatch date', () => {
    expect(validateBatchDates({ receivedDate: '2026-12-03' })).toBe('batch.err.ageNeeded')
  })
  it('refuses an age below 1', () => {
    expect(validateBatchDates({ receivedDate: '2026-12-03', ageDayAtReception: 0 })).toBe('batch.err.ageNeeded')
  })
  it('accepts good dates', () => {
    expect(validateBatchDates({ receivedDate: '2026-12-03', ageDayAtReception: 1 })).toBe(null)
    // a year typo (2027) would give «day −360»: refused when today is known
    expect(validateBatchDates({ receivedDate: '2027-12-03', ageDayAtReception: 1 }, '2026-12-03')).toBe('batch.err.receivedFuture')
    expect(validateBatchDates({ receivedDate: '2026-12-03', ageDayAtReception: 1 }, '2026-12-03')).toBe(null)
    expect(validateBatchDates({ receivedDate: '2026-12-03', hatchDate: '2026-12-02' })).toBe(null)
  })
})
