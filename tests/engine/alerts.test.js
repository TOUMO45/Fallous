import { describe, it, expect } from 'vitest'
import { collectAlerts, notificationPlan, dueNotifications } from '../../src/engine/alerts.js'

const batch = { id: 'b1', name: 'كوطة 01', hatchDate: '2026-12-01', receivedDate: '2026-12-01', received: 1000, status: 'open', feedPlan: { croissanceDay: 11 } }
const data = { batches: [batch], schedule: [{ id: 's7', batchId: 'b1', dayN: 7 }], ops: [], money: [] }
const engine = (over = {}) => ({
  batches: { b1: { live: 950, status: 'raising', readiness: { withdrawal: { activeUntil: null } }, ...over } },
  feed: { byType: { demarrage: { stockKg: 100, low: false }, croissance: { stockKg: 0, low: false }, finition: { stockKg: 0, low: false } } },
  debts: null,
})
const settings = { notifyHour: 8, mortalityAlertPct: 1 }
const can = { owner: true, seesMoney: true, dailyEntry: true }

describe('collectAlerts', () => {
  it('vaccination the day before and the day of, each with a route', () => {
    const a = collectAlerts({ data, engine: engine(), asOf: '2026-12-06', settings, can })
    const v = a.find((x) => x.key === 'vaccine.alert.dayBefore')
    expect(v).toMatchObject({ batchId: 'b1', params: { batch: 'كوطة 01', n: 7, live: 950 }, to: '/batches/b1?tab=health' })
    expect(collectAlerts({ data, engine: engine(), asOf: '2026-12-07', settings, can }).some((x) => x.key === 'vaccine.alert.dayOf')).toBe(true)
  })
  it('a closed batch gives no alert', () => {
    const closed = { ...data, batches: [{ ...batch, status: 'closed' }] }
    expect(collectAlerts({ data: closed, engine: engine(), asOf: '2026-12-07', settings, can })).toEqual([])
  })
  it('feed switch, low and negative stock, conflicts, withdrawal', () => {
    const e = engine({ status: 'conflict', readiness: { withdrawal: { activeUntil: '2026-12-12T23:59' } } })
    e.feed.byType.demarrage = { stockKg: -20, low: false }
    e.feed.byType.croissance = { stockKg: 50, low: true }
    const keys = collectAlerts({ data, engine: e, asOf: '2026-12-10', settings, can }).map((x) => x.key)
    expect(keys).toEqual(expect.arrayContaining(['alerts.feedSwitch', 'alerts.stockNegative', 'alerts.stockLow', 'status.conflict', 'ready.withdrawalRunning']))
  })
  it('a worker gets no money alerts', () => {
    const e = engine()
    e.debts = { receivables: [{ id: 'x', dueC: 100, dueDate: '2026-12-01', overdue: true, party: 'Ali' }], payables: [] }
    const keys = collectAlerts({ data, engine: e, asOf: '2026-12-10', settings, can: { owner: false, seesMoney: false, dailyEntry: true } }).map((x) => x.key)
    expect(keys).not.toContain('debts.overdueAlert')
    expect(collectAlerts({ data, engine: e, asOf: '2026-12-10', settings, can }).map((x) => x.key)).toContain('debts.overdueAlert')
  })
})

describe('phone notifications', () => {
  it('plans the vaccination reminders of the coming days at the farm hour', () => {
    const plan = notificationPlan({ data, engine: engine(), asOf: '2026-12-05', settings })
    expect(plan).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: 's7:dayBefore', date: '2026-12-06', hour: 8, to: '/batches/b1?tab=health' }),
      expect.objectContaining({ id: 's7:dayOf', date: '2026-12-07', hour: 8 }),
    ]))
  })
  it('only what is due now, once', () => {
    const plan = [{ id: 'a', date: '2026-12-07', hour: 8 }, { id: 'b', date: '2026-12-08', hour: 8 }]
    expect(dueNotifications(plan, '2026-12-07', '07:59', [])).toEqual([])
    expect(dueNotifications(plan, '2026-12-07', '08:00', []).map((x) => x.id)).toEqual(['a'])
    expect(dueNotifications(plan, '2026-12-07', '09:00', ['a'])).toEqual([])
    expect(dueNotifications(plan, '2026-12-09', '06:00', []).map((x) => x.id)).toEqual(['a', 'b'])
  })
})

describe('alert wording', () => {
  it('a partly done vaccination says what is left, not «not recorded»', () => {
    const ops = [{ type: 'vaccination', batchId: 'b1', scheduleId: 's7', count: 800, date: '2026-12-07' }]
    const a = collectAlerts({ data: { ...data, ops }, engine: engine(), asOf: '2026-12-09', settings, can })
    const v = a.find((x) => x.scheduleId === 's7')
    expect(v.key).toBe('vaccine.alert.partial')
    expect(v.params.remaining).toBe(150)
  })
  it('stock alerts name the feed', () => {
    const e = engine()
    e.feed.byType.croissance = { stockKg: 50, low: true }
    const a = collectAlerts({ data, engine: e, asOf: '2026-12-02', settings, can }).find((x) => x.id === 'stock:croissance:low')
    expect(a.key).toBe('alerts.stockLow')
    expect(a.params.type).toBe('croissance')
  })
})
