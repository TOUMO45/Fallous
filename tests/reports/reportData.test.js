// @vitest-environment node
import { describe, it, expect } from 'vitest'
import * as XLSX from 'xlsx'
import { fixture } from './fixture.js'
import { buildBatchReport, buildPeriodReport, REPORT_SECTIONS } from '../../src/reports/reportData.js'
import { summarize } from '../../src/engine/summary.js'
import { excelWorkbook } from '../../src/reports/excel.js'
import { toC } from '../../src/engine/money.js'

const f = fixture()
const report = buildBatchReport({ ...f, batchId: 'b1', issuedAt: '2026-12-12T10:00' })

describe('batch report (requirements §18)', () => {
  it('has every section of the requirements', () => {
    expect(REPORT_SECTIONS).toEqual(['farm', 'batch', 'dates', 'counts', 'expenses', 'feed', 'health', 'vaccinations', 'labor', 'mortality', 'weights', 'sales', 'debts', 'costPerBird', 'profit', 'charts', 'missing', 'assumptions', 'issuedAt'])
    for (const s of REPORT_SECTIONS) expect(report).toHaveProperty(s)
  })

  it('numbers come from the engine', () => {
    const r = f.engine.batches.b1
    expect(report.counts).toMatchObject({ received: 1000, live: r.live, dead: 20, sold: 400, deadDay: 8, deadNight: 12 })
    expect(report.profit.realizedC).toBe(r.realizedProfitC)
    expect(report.costPerBird.currentC).toBe(r.perBirdC)
    expect(report.sales.rows[0]).toMatchObject({ kind: 'liveKg', count: 400, weightKg: 960, netC: toC(288000) })
    expect(report.debts.receivableC).toBe(toC(38000))
  })

  it('feed by type with bags, kg, price, issued and charged', () => {
    const d = report.feed.rows.find((x) => x.type === 'demarrage')
    expect(d).toMatchObject({ bags: 20, kg: 1000, purchasedC: toC(70000), issuedKg: 1000, chargedC: toC(70000) })
  })

  it('labour: owed, paid, remaining', () => {
    expect(report.labor.rows[0]).toMatchObject({ worker: 'سليم', dueC: toC(45000), paidC: toC(20000), remainingC: toC(25000) })
  })

  it('health: treatments with their withdrawal; unknown withdrawal is listed as missing data', () => {
    expect(report.health.rows[0]).toMatchObject({ product: 'Vitamine AD3E', withdrawalUnknown: true })
    expect(report.missing).toContain('report.missing.withdrawal')
  })

  it('vaccinations planned, done and late', () => {
    expect(report.vaccinations.rows.map((v) => v.status)).toEqual(['done', 'overdue', 'overdue'])
  })
})

describe('summarize (no free numbers)', () => {
  const lines = summarize(report)
  const find = (k) => lines.find((l) => l.key === k)
  it('biggest cost, deaths by day/night, customer debt, vaccinations', () => {
    const big = find('report.sum.biggest')
    const cats = report.expenses.byCategory
    expect(big.params.amountC).toBe(Math.max(...cats.map((c) => c.amountC)))
    expect(find('report.sum.deaths').params).toEqual({ day: 8, night: 12, unknown: 0 })
    expect(find('report.sum.debt').params.amountC).toBe(report.debts.receivableC)
    expect(find('report.sum.vaccines').params).toEqual({ done: 1, planned: 3 })
  })
  it('a sentence without data is left out', () => {
    const empty = summarize({ ...report, sales: { rows: [] }, debts: { receivableC: 0 } })
    expect(empty.find((l) => l.key === 'report.sum.debt')).toBeUndefined()
  })
})

describe('period report', () => {
  it('collects the farm’s records between two dates', () => {
    const p = buildPeriodReport({ ...f, from: '2026-11-01', to: '2026-11-30', issuedAt: '2026-12-12T10:00' })
    expect(p.batches.map((b) => b.id)).toEqual(['b1'])
    expect(p.expenses.rows.every((e) => e.date >= '2026-11-01' && e.date <= '2026-11-30')).toBe(true)
    expect(p.sales.rows).toEqual([])
  })
})

describe('Excel', () => {
  it('has the sheets, named in the report language', () => {
    const wb = XLSX.read(excelWorkbook(report, (k) => k, 'ar'), { type: 'array' })
    expect(wb.SheetNames).toEqual(['report.sheet.summary', 'report.sheet.expenses', 'report.sheet.feed', 'report.sheet.mortality', 'report.sheet.weights', 'report.sheet.vaccinations', 'report.sheet.treatments', 'report.sheet.sales', 'report.sheet.debts', 'report.sheet.audit'])
  })
})

describe('bills shared between batches, in one batch’s report', () => {
  const g = fixture({ shared: true })
  const rep = buildBatchReport({ ...g, batchId: 'b1', issuedAt: '2026-12-12T10:00' })
  it('a worker shared 60/40: only this batch’s 60 % of what is owed and paid', () => {
    expect(rep.labor.rows.find((x) => x.worker === 'كريم')).toMatchObject({ dueC: toC(12000), paidC: toC(4800), remainingC: toC(7200) })
  })
  it('the electricity debt counts only this batch’s 60 %', () => {
    expect(rep.debts.payables.find((x) => x.id === 'el')).toMatchObject({ totalC: toC(18000), dueC: toC(12000) })
  })
})

describe('the expense lines of a batch report add up to its total', () => {
  it('the feed given (by type, at average cost) is listed, so the lines match the production cost', () => {
    const lines = report.expenses.rows
    expect(lines.filter((x) => x.category === 'feed').map((x) => x.feedType)).toEqual(['demarrage', 'croissance'])
    expect(lines.reduce((s, x) => s + x.amountC, 0)).toBe(report.expenses.totalC)
  })
})
