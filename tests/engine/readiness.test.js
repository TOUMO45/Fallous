import { describe, it, expect } from 'vitest'
import { withdrawalEnd, readiness, saleWithdrawalWarning } from '../../src/engine/readiness.js'
import { buildTreatment } from '../../src/data/records.js'

const batch = { id: 'b1', hatchDate: '2026-12-01', receivedDate: '2026-12-01', received: 1000, targetDay: 40, targetWeightG: 2500 }
const tr = (extra) => ({ type: 'treatment', batchId: 'b1', product: 'X', startDate: '2026-12-06', lastUseDate: '2026-12-10', ...extra })
const settings = { readinessWindow: [35, 45] }

describe('withdrawalEnd (requirements §7, §21-ي)', () => {
  it('counts from the last actual use, in days', () => {
    expect(withdrawalEnd(tr({ withdrawal: { value: 5, unit: 'days' } }))).toEqual({ until: '2026-12-15T23:59', unknown: false })
  })
  it('in hours, from the time of last use', () => {
    expect(withdrawalEnd(tr({ lastUseTime: '14:00', withdrawal: { value: 72, unit: 'hours' } }))).toEqual({ until: '2026-12-13T14:00', unknown: false })
  })
  it('unknown withdrawal is said, never guessed', () => {
    expect(withdrawalEnd(tr({ withdrawal: null }))).toEqual({ until: null, unknown: true })
  })
})

describe('readiness (requirements §12)', () => {
  const r = (over = {}) => readiness({
    batch, result: { live: 950 }, weights: [], treatments: [], healthNotes: [], settings, asOf: '2026-12-20', ...over,
  })

  it('age compared with the target, never a «ready for slaughter» label', () => {
    expect(r().age).toMatchObject({ dayN: 20, targetDay: 40, state: 'before' })
    expect(r({ asOf: '2027-01-06' }).age.state).toBe('near') // day 37 ≥ 40 − 3
    expect(r({ asOf: '2027-01-09' }).age.state).toBe('reached')
    expect(JSON.stringify(r({ asOf: '2027-01-09' }).labels)).not.toMatch(/readyForSlaughter|slaughterReady|جاهز للذبح/i)
  })

  it('without a target day, the planning window (35–45) is used', () => {
    expect(readiness({ batch: { ...batch, targetDay: null }, result: { live: 950 }, weights: [], treatments: [], healthNotes: [], settings, asOf: '2027-01-04' }).age.state).toBe('near')
  })

  it('weight against the target, and not enough data', () => {
    expect(r().weight.state).toBe('insufficient')
    expect(r().labels).toContain('ready.weightUnknown')
    const weights = [{ type: 'weight', batchId: 'b1', date: '2026-12-19', sampleCount: 10, sampleTotalG: 26000 }]
    expect(r({ weights }).weight).toMatchObject({ state: 'reached', lastAvgG: 2600, lastDate: '2026-12-19' })
    expect(r({ weights }).labels).toContain('ready.weightReached')
  })

  it('the latest withdrawal end of several drugs; an unknown one asks to check', () => {
    const treatments = [tr({ withdrawal: { value: 5, unit: 'days' } }), tr({ lastUseDate: '2026-12-18', withdrawal: { value: 3, unit: 'days' } }), tr({ withdrawal: null })]
    const x = r({ treatments })
    expect(x.withdrawal.activeUntil).toBe('2026-12-21T23:59')
    expect(x.withdrawal.unknownCount).toBe(1)
    expect(x.labels).toContain('ready.withdrawalRunning')
    expect(x.labels).toContain('ready.checkWithdrawal')
  })

  it('a medicine bought but never recorded as given starts no withdrawal', () => {
    expect(r({ treatments: [] }).withdrawal.activeUntil).toBe(null)
  })

  it('an open health note needs review', () => {
    expect(r({ healthNotes: [{ type: 'healthNote', batchId: 'b1', needsReview: true, text: 'x' }] }).labels).toContain('ready.healthReview')
  })
})

describe('saleWithdrawalWarning', () => {
  const rd = { withdrawal: { activeUntil: '2026-12-21T23:59', items: [{ product: 'X', until: '2026-12-21T23:59' }], unknownCount: 0 } }
  it('warns when the sale date is before the end', () => {
    expect(saleWithdrawalWarning(rd, '2026-12-20')).toMatchObject({ until: '2026-12-21T23:59' })
    expect(saleWithdrawalWarning(rd, '2026-12-22')).toBe(null)
  })
  it('warns when a withdrawal period is unknown', () => {
    expect(saleWithdrawalWarning({ withdrawal: { activeUntil: null, items: [], unknownCount: 1 } }, '2026-12-22')).toMatchObject({ unknown: 1 })
  })
})

describe('buildTreatment', () => {
  it('keeps the withdrawal period and where it comes from; no drug or dose suggested', () => {
    const [w] = buildTreatment({ batchId: 'b1', product: 'Amoxi', startDate: '2026-12-06', lastUseDate: '2026-12-10', withdrawalValue: 5, withdrawalUnit: 'days', withdrawalSource: 'النشرة', date: '2026-12-06' })
    expect(w.data).toMatchObject({ type: 'treatment', withdrawal: { value: 5, unit: 'days' }, withdrawalSource: 'النشرة' })
  })
  it('an empty withdrawal stays unknown (null), not zero', () => {
    const [w] = buildTreatment({ batchId: 'b1', product: 'Vit', startDate: '2026-12-06', lastUseDate: '2026-12-06', date: '2026-12-06' })
    expect(w.data.withdrawal).toBe(null)
  })
  it('last use cannot be before the start', () => {
    expect(() => buildTreatment({ batchId: 'b1', product: 'X', startDate: '2026-12-06', lastUseDate: '2026-12-05', date: '2026-12-06' })).toThrow('treatment.err.dates')
  })
})
