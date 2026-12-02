import { describe, it, expect } from 'vitest'
import { feedStageOn, feedSwitchReminders, missingDays } from '../../src/engine/feedPlan.js'

const batch = { id: 'b1', name: 'كوطة 01', hatchDate: '2026-12-01', receivedDate: '2026-12-01', status: 'open', feedPlan: { croissanceDay: 11, finitionDay: 25 } }

describe('feed plan of a batch (spec §17.4)', () => {
  it('gives the stage for a date from the switch days', () => {
    expect(feedStageOn(batch, '2026-12-10')).toBe('demarrage')
    expect(feedStageOn(batch, '2026-12-11')).toBe('croissance')
    expect(feedStageOn(batch, '2026-12-25')).toBe('finition')
  })
  it('an empty plan gives no stage (nothing is imposed)', () => {
    expect(feedStageOn({ ...batch, feedPlan: {} }, '2026-12-20')).toBe(null)
    expect(feedStageOn({ ...batch, feedPlan: { croissanceDay: null, finitionDay: null } }, '2026-12-20')).toBe(null)
  })
  it('reminds the day before and on the day of a switch', () => {
    expect(feedSwitchReminders([batch], '2026-12-10')).toEqual([{ batchId: 'b1', toStage: 'croissance', dayN: 11, date: '2026-12-11', kind: 'dayBefore' }])
    expect(feedSwitchReminders([batch], '2026-12-11')[0].kind).toBe('dayOf')
    expect(feedSwitchReminders([batch], '2026-12-15')).toEqual([])
  })
  it('no reminders for an empty plan or a closed batch', () => {
    expect(feedSwitchReminders([{ ...batch, feedPlan: {} }], '2026-12-10')).toEqual([])
    expect(feedSwitchReminders([{ ...batch, status: 'closed' }], '2026-12-10')).toEqual([])
  })
})

describe('missingDays (spec §17.2)', () => {
  it('lists days since reception with no deaths, feed or weight entry', () => {
    const ops = [
      { type: 'mortality', batchId: 'b1', date: '2026-12-01' },
      { type: 'feedIssue', batchId: 'b1', date: '2026-12-03' },
      { type: 'mortality', batchId: 'b2', date: '2026-12-02' },
      { type: 'weight', batchId: 'b1', date: '2026-12-02', voided: { reason: 'x' } },
    ]
    expect(missingDays(batch, ops, '2026-12-04')).toEqual(['2026-12-02', '2026-12-04'])
  })
})
