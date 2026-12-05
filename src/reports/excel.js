// The batch report as an Excel workbook (SheetJS), one sheet per part.
// Amounts in dinars (2 decimals), dates as dd/mm/yyyy, sheets right-to-left in Arabic.
import * as XLSX from 'xlsx'
import { summarize } from '../engine/summary.js'

const da = (c) => (c == null ? '' : Math.round(c) / 100)
const d = (iso) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '')

export function excelWorkbook(report, t, lang = 'ar') {
  const wb = XLSX.utils.book_new()
  const add = (key, rows) => {
    const ws = XLSX.utils.aoa_to_sheet(rows)
    ws['!cols'] = (rows[0] || []).map(() => ({ wch: 18 }))
    XLSX.utils.book_append_sheet(wb, ws, t(key).slice(0, 31))
  }
  const sumLines = summarize(report).map((l) => [t(l.key, { ...l.params, amount: da(l.params.amountC), from: da(l.params.fromC), to: da(l.params.toC), category: l.params.category ? t(l.params.category === 'chicks' ? 'kind.chicks' : `cat.${l.params.category}`) : undefined, pct: l.params.pct?.toFixed?.(1) })])
  add('report.sheet.summary', [
    [t('report.title'), report.batch.name],
    [t('report.farm'), report.farm.name], [t('report.owner'), report.farm.ownerName],
    [t('batch.receivedDate'), d(report.dates.receivedDate)], [t('batch.hatchDate'), d(report.dates.hatchDate)],
    [t('batch.received_short'), report.counts.received], [t('batch.live'), report.counts.live], [t('batch.dead'), report.counts.dead], [t('batch.sold'), report.counts.sold],
    [t('money.productionCost'), da(report.profit.productionCostC)], [t('money.salesNet'), da(report.profit.salesNetC)],
    [t('money.cogs'), da(report.profit.cogsC)], [t('money.realizedProfit'), da(report.profit.realizedC)],
    [t('money.margin'), report.profit.marginPct == null ? '' : `${report.profit.marginPct.toFixed(2)} %`],
    [t('money.perBird'), da(report.costPerBird.currentC)],
    [], ...sumLines,
    [], [t('report.issuedAt'), report.issuedAt?.replace('T', ' ')],
  ])
  add('report.sheet.expenses', [[t('common.date'), t('expense.category'), t('expense.label'), t('expense.amount'), t('expense.payee')],
    ...report.expenses.rows.map((r) => [d(r.date), r.category === 'chicks' ? t('kind.chicks') : t(`cat.${r.category}`), r.feedType ? t(`feed.${r.feedType}`) : r.label, da(r.amountC), r.payee])])
  add('report.sheet.feed', [[t('feed.type'), t('feed.bags'), t('common.kg'), t('feed.purchaseValue'), t('feed.issued'), t('feed.returned'), t('feed.left'), t('perf.feedEaten'), t('feed.charged')],
    ...report.feed.rows.map((r) => [t(`feed.${r.type}`), r.bags, r.kg, da(r.purchasedC), r.issuedKg, r.returnedKg, r.leftKg ?? '', r.consumedKg, da(r.chargedC)])])
  add('report.sheet.mortality', [[t('common.date'), t('mortality.day'), t('mortality.night'), t('mortality.unknown')],
    ...report.mortality.series.map((r) => [d(r.date), r.day, r.night, r.unknown]), [t('common.total'), report.mortality.day, report.mortality.night, report.mortality.unknown]])
  add('report.sheet.weights', [[t('common.date'), t('common.day'), t('weight.avg'), t('weight.change')],
    ...report.weights.rows.map((r) => [d(r.date), r.dayN, Math.round(r.avgG ?? 0), r.deltaG == null ? '' : Math.round(r.deltaG)])])
  add('report.sheet.vaccinations', [[t('common.day'), t('common.date'), t('vaccine.name'), t('vaccine.vaccinated', { n: '' }), t('report.status')],
    ...report.vaccinations.rows.map((r) => [r.dayN, d(r.date), r.vaccineName || '', r.vaccinated, t(`vaccine.status.${r.status}`)])])
  add('report.sheet.treatments', [[t('treatment.product'), t('treatment.start'), t('treatment.lastUse'), t('treatment.withdrawal'), t('treatment.source')],
    ...report.health.rows.map((r) => [r.product, d(r.startDate), d(r.lastUseDate), r.withdrawalUnknown ? t('ready.checkWithdrawal') : `${r.withdrawal.value} ${t(`treatment.${r.withdrawal.unit}`)}`, r.source])])
  add('report.sheet.sales', [[t('common.date'), t('sale.kind'), t('sale.count'), t('common.kg'), t('sale.pricePerKg'), t('money.salesNet'), t('common.paid'), t('common.remaining'), t('sale.buyer')],
    ...report.sales.rows.map((r) => [d(r.date), t(`sale.${r.kind}`), r.count, r.weightKg ?? '', da(r.unitPriceC), da(r.netC), da(r.paidC), da(r.dueC), r.buyer])])
  add('report.sheet.debts', [[t('money.receivable'), da(report.debts.receivableC)], [t('money.payable'), da(report.debts.payableC)],
    [], ...report.labor.rows.map((r) => [r.worker, t(`wage.${r.kind}`), da(r.dueC), da(r.paidC), da(r.remainingC)])])
  add('report.sheet.audit', [[t('report.missingTitle')], ...report.missing.map((k) => [t(k)]), [], [t('report.assumptionsTitle')], ...report.assumptions.map((k) => [t(k)])])

  if (lang === 'ar') wb.Workbook = { Views: [{ RTL: true }] }
  return XLSX.write(wb, { type: 'array', bookType: 'xlsx' })
}

export function excelBlob(report, t, lang) {
  return new Blob([excelWorkbook(report, t, lang)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
}
