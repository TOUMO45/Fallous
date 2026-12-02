// The report's plain-language summary (requirements §18). Each sentence is a
// translation key with numbers taken from the report model — nothing is
// computed here that the engine did not already compute, and a sentence is
// left out when its data is missing.
export function summarize(report) {
  const out = []
  const big = report.expenses?.byCategory?.[0]
  if (big) out.push({ key: 'report.sum.biggest', params: { category: big.category, amountC: big.amountC, pct: big.pct } })

  const points = (report.costPerBird?.timeline || []).filter((p) => p.perBirdC != null)
  if (points.length >= 2) out.push({ key: 'report.sum.perBird', params: { fromC: points[0].perBirdC, toC: points.at(-1).perBirdC } })

  const m = report.mortality
  if (m && m.total > 0) out.push({ key: 'report.sum.deaths', params: { day: m.day, night: m.night, unknown: m.unknown } })

  if (report.debts?.receivableC > 0) out.push({ key: 'report.sum.debt', params: { amountC: report.debts.receivableC } })

  const v = (report.vaccinations?.rows || []).filter((x) => x.status !== 'cancelled')
  if (v.length) out.push({ key: 'report.sum.vaccines', params: { done: v.filter((x) => x.status === 'done').length, planned: v.length } })

  if (report.profit?.realizedC != null && (report.sales?.rows || []).length) {
    out.push({ key: report.profit.final ? 'report.sum.netProfit' : 'report.sum.realized', params: { amountC: report.profit.realizedC } })
  }
  return out
}
