// The whole cycle of requirements §21, through the same builders and store
// the app uses: create a batch → feed → expenses → deaths day/night → weight
// → vaccination reminder and record → partial sale → more costs → sell the
// rest → settle feed → close → report. Checks at every step.
import { describe, it, expect } from 'vitest'
import { createDemoStore } from '../src/data/demoStore.js'
import {
  buildBatch, buildFeedPurchase, buildFeedMove, buildExpense, buildWageAgreement, buildWageAccrual, buildMortality, buildWeight,
  buildVaccination, buildTreatment, buildSale, buildPayment, DEFAULT_SETTINGS,
} from '../src/data/records.js'
import { computeFarm } from '../src/engine/index.js'
import { vaccineAlerts } from '../src/engine/vaccines.js'
import { closingChecklist, canClose, closingWrites } from '../src/engine/closing.js'
import { buildBatchReport } from '../src/reports/reportData.js'
import { summarize } from '../src/engine/summary.js'
import { toC } from '../src/engine/money.js'
import { BUILTIN_BREEDS } from '../src/engine/breeds.js'
import { addDays } from '../src/engine/dates.js'

const D = '2026-11-01'
const day = (n) => addDays(D, n - 1) // day N of the birds (hatch = day 1)
const COLS = ['batches', 'ops', 'money', 'schedule', 'breeds', 'audit', 'members']

describe('full journey (requirements §21)', () => {
  localStorage.clear()
  const store = createDemoStore({ uid: 'owner', key: 'journey' })
  const settings = DEFAULT_SETTINGS
  const all = []
  const save = async (writes) => { all.push(writes); await store.commit(writes) }
  const data = () => Object.fromEntries(COLS.map((c) => [c, store.snapshot(c)]))
  const farm = (asOf) => computeFarm(data(), { asOf, settings, withMoney: true })
  const b = (asOf) => farm(asOf).batches.b1
  const balanced = (r) => expect(r.received).toBe(r.live + r.dead.total + r.sold + r.exited)

  it('creates the batch with its breed and chick cost: 1000 × 100 = 100 000 DA', async () => {
    await store.commit(BUILTIN_BREEDS.map((x) => ({ col: 'breeds', id: x.id, data: x })))
    await save(buildBatch({ id: 'b1', name: 'كوطة 01', number: 1, received: 1000, unitPrice: 100, breedId: 'cobb500', receivedDate: D, hatchDate: D, avgWeightAtReceptionG: 42 }, settings))
    const r = b(day(1))
    expect(r.productionCostC).toBe(toC(100000))
    balanced(r)
  })

  it('buys feed and issues it: 4 × 3 500 = 14 000 DA, charged once', async () => {
    await save(buildFeedPurchase({ id: 'f1', date: day(1), feedType: 'demarrage', bags: 4, bagKg: 50, bagPrice: 3500, paidNow: 14000 }))
    await save(buildFeedMove({ kind: 'feedIssue', id: 'i1', batchId: 'b1', feedType: 'demarrage', kg: 200, date: day(1) }))
    expect(b(day(1)).productionCostC).toBe(toC(114000))
    await save(buildFeedPurchase({ id: 'f2', date: day(10), feedType: 'croissance', bags: 60, bagKg: 50, bagPrice: 3600, issueTo: 'b1' }))
  })

  it('medicine, worker, litter and energy costs (shared electricity split exactly)', async () => {
    await save(buildExpense({ id: 'x1', category: 'medicine', label: 'Vitamine', total: 3000, date: day(5), allocations: [{ batchId: 'b1', pct: 100 }], paidNow: 3000 }))
    const [ag] = buildWageAgreement({ id: 'w1', workerName: 'سليم', kind: 'daily', rate: 1500, batchShares: [{ batchId: 'b1', pct: 100 }] })
    await save([ag])
    await save(buildWageAccrual({ id: 'w1a', agreement: { id: ag.id, ...ag.data }, days: 20, date: day(20) }))
    await save(buildExpense({ id: 'x2', category: 'litter', total: 15000, date: day(1), allocations: [{ batchId: 'b1', pct: 100 }] }))
    await save(buildExpense({ id: 'x3', category: 'heating', qty: 10, unitPrice: 450, date: day(3), allocations: [{ batchId: 'b1', pct: 100 }] }))
    await save(buildExpense({ id: 'x4', category: 'electricity', total: 9001, date: day(25), allocations: [{ batchId: 'b1', pct: 50 }, { batchId: null, pct: 50 }] }))
    const elec = store.snapshot('money').find((m) => m.id === 'x4')
    expect(elec.allocations.reduce((s, a) => s + a.amountC, 0)).toBe(toC(9001))
  })

  it('deaths by day and night lower the live count; their cost stays on the living', async () => {
    const before = b(day(6)).productionCostC
    await save(buildMortality({ id: 'm1', batchId: 'b1', count: 30, period: 'night', date: day(6), live: 1000 }))
    await save(buildMortality({ id: 'm2', batchId: 'b1', count: 20, period: 'day', date: day(6), live: 970 }))
    const r = b(day(6))
    expect(r.live).toBe(950)
    expect(r.dead).toMatchObject({ day: 20, night: 30 })
    expect(r.productionCostC).toBe(before)
    balanced(r)
  })

  it('weighs a sample', async () => {
    await save(buildWeight({ id: 'g1', batchId: 'b1', date: day(21), mode: 'total', sampleCount: 20, totalKg: 18 }))
    expect(b(day(21)).growth.at(-1).avgG).toBe(900)
  })

  it('reminds the vaccination of day 7 the day before and on the day, then records it', async () => {
    const results = farm(day(6)).batches
    const batches = data().batches
    expect(vaccineAlerts(batches, data().schedule, data().ops, results, day(6)).map((a) => a.kind)).toContain('dayBefore')
    expect(vaccineAlerts(batches, data().schedule, data().ops, results, day(7)).map((a) => a.kind)).toContain('dayOf')
    await save(buildVaccination({ id: 'v7', batchId: 'b1', scheduleId: 'b1-v0', count: 950, date: day(7), live: 950 }))
    expect(vaccineAlerts(batches, data().schedule, data().ops, farm(day(7)).batches, day(7)).find((a) => a.scheduleId === 'b1-v0')).toBeUndefined()
    await save(buildVaccination({ id: 'v14', batchId: 'b1', scheduleId: 'b1-v1', count: 950, date: day(14), live: 950 }))
    await save(buildVaccination({ id: 'v21', batchId: 'b1', scheduleId: 'b1-v2', count: 950, date: day(21), live: 950 }))
  })

  it('a treatment with a withdrawal ended before the sale', async () => {
    await save(buildTreatment({ id: 't1', batchId: 'b1', product: 'Amoxi', startDate: day(15), lastUseDate: day(18), withdrawalValue: 5, withdrawalUnit: 'days', withdrawalSource: 'النشرة' }))
    expect(b(day(20)).readiness.labels).toContain('ready.withdrawalRunning')
    expect(b(day(40)).readiness.labels).not.toContain('ready.withdrawalRunning')
  })

  it('partial sale: cost of sales at the average just before, the rest stays open', async () => {
    const before = b(day(40))
    await save(buildSale({ id: 's1', batchId: 'b1', kind: 'liveKg', count: 400, weightKg: 960, unitPrice: 300, paidNow: 200000, buyer: 'علي', dueDate: day(50), date: day(40), live: before.live }))
    const r = b(day(40))
    expect(Math.abs(r.sales[0].cogsC - (before.poolC * 400) / before.live)).toBeLessThan(1)
    expect(r.live).toBe(550)
    expect(r.status).toBe('partSold')
    balanced(r)
  })

  it('more costs after the partial sale go on the birds left', async () => {
    const before = b(day(41))
    await save(buildExpense({ id: 'x5', category: 'water', total: 2000, date: day(41), allocations: [{ batchId: 'b1', pct: 100 }] }))
    expect(b(day(41)).poolC - before.poolC).toBe(toC(2000))
  })

  it('sells the rest and collects part of the debt without adding revenue', async () => {
    await save(buildSale({ id: 's2', batchId: 'b1', kind: 'liveKg', count: 550, weightKg: 1430, unitPrice: 290, paidNow: 300000, date: day(45), live: 550 }))
    const net = b(day(45)).salesNetC
    await save(buildPayment({ id: 'c1', againstId: 's1', direction: 'in', amount: 50000, date: day(46), dueC: toC(88000) }))
    const r = b(day(46))
    expect(r.salesNetC).toBe(net)
    expect(r.live).toBe(0)
    balanced(r)
  })

  it('settles the feed left in the shed and pays the worker without a new expense', async () => {
    await save(buildFeedMove({ kind: 'feedReturn', id: 'r1', batchId: 'b1', feedType: 'croissance', kg: 100, date: day(46) }))
    await save(buildFeedMove({ kind: 'feedLeft', id: 'l1', batchId: 'b1', feedType: 'croissance', kg: 0, date: day(46) }))
    const expensesBefore = store.snapshot('money').filter((m) => m.type === 'expense').length
    await save(buildPayment({ id: 'pw', againstId: 'w1a', direction: 'out', amount: 30000, date: day(46), dueC: toC(30000) }))
    expect(store.snapshot('money').filter((m) => m.type === 'expense').length).toBe(expensesBefore)
  })

  it('closes the cycle: checklist ok, realised profit = net profit', async () => {
    const f = farm(day(47))
    const r = f.batches.b1
    const list = closingChecklist({ result: r, batchId: 'b1', batchFeed: r.feed, debts: f.debts, unallocatedCount: 1 })
    expect(canClose(list)).toBe(true)
    expect(Math.abs(r.realizedProfitC - (r.salesNetC + r.otherIncomeC - (r.productionCostC + r.sellingCostsC)))).toBeLessThanOrEqual(1)
    const w = closingWrites({ id: 'b1' }, r, day(47))
    await store.commit([w.money])
    await store.edit('batches', 'b1', w.batchPatch, 'إغلاق الدورة')
    expect(JSON.stringify(data().batches.find((x) => x.id === 'b1'))).not.toMatch(/netProfitC|snapshot/)
    expect(vaccineAlerts(data().batches, data().schedule, data().ops, farm(day(48)).batches, day(48))).toEqual([])
    expect(store.snapshot('audit').some((a) => a.action === 'edit' && a.col === 'batches')).toBe(true)
  })

  it('makes the report; every summary number is the engine’s', () => {
    const f = farm(day(48))
    const report = buildBatchReport({ data: data(), engine: f, farm: { name: 'Test' }, settings, batchId: 'b1', issuedAt: `${day(48)}T09:00` })
    expect(report.profit.realizedC).toBe(f.batches.b1.realizedProfitC)
    expect(report.profit.final).toBe(true)
    const deaths = summarize(report).find((l) => l.key === 'report.sum.deaths')
    expect(deaths.params).toEqual({ day: 20, night: 30, unknown: 0 })
  })

  it('sending every record again duplicates nothing', async () => {
    const counts = COLS.map((c) => store.snapshot(c).length)
    for (const writes of all) await store.commit(writes)
    expect(COLS.map((c) => store.snapshot(c).length)).toEqual(counts)
  })
})
