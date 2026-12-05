import { useMemo } from 'react'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { useFarm, live as notVoided } from '../data/useFarm.jsx'
import KpiStrip from './KpiStrip.jsx'
import { CostByCategory, FeedByType, MortalityChart, SalesOverTime } from './charts/index.jsx'
import { compareClosed, feedByType } from '../engine/analytics.js'
import { mortalityStats } from '../engine/checks.js'
import { breedLabel } from '../engine/breeds.js'
import { formatDZD } from '../engine/money.js'

// The whole farm: key figures, charts across batches, and closed cycles side
// by side — with their size, breed, age and how they were sold, so they are
// compared fairly (requirements §16).
export default function FarmDashboard() {
  const { t, lang, num } = useI18n()
  const { data, engine, can, asOf, settings } = useFarm()
  const batches = notVoided(data.batches)

  const all = useMemo(() => {
    const cost = {}
    const series = {}
    const sales = []
    for (const b of batches) {
      const r = engine.batches[b.id]
      if (!r) continue
      for (const [k, v] of Object.entries(r.costByCategory || {})) cost[k] = (cost[k] || 0) + v
      for (const row of mortalityStats(data.ops, b, asOf, settings).series) {
        const s = series[row.date] || { date: row.date, day: 0, night: 0, unknown: 0 }
        s.day += row.day; s.night += row.night; s.unknown += row.unknown
        series[row.date] = s
      }
      sales.push(...(r.sales || []))
    }
    return { cost, series: Object.values(series).sort((a, b) => a.date.localeCompare(b.date)), sales }
  }, [batches, engine, data.ops, asOf, settings])
  const closed = compareClosed(batches, engine.batches)
  const money = (c) => (c == null ? t('common.notComputable') : formatDZD(c, { lang }))

  return (
    <div className="space-y-3">
      <KpiStrip />
      {can.seesMoney && (
        <section className="card space-y-2"><h3 className="font-bold">{t('money.byCategory')}</h3><CostByCategory costByCategory={all.cost} /></section>
      )}
      <section className="card space-y-2"><h3 className="font-bold">{t('charts.feedTypes')}</h3><FeedByType rows={feedByType(engine)} /></section>
      <section className="card space-y-2"><h3 className="font-bold">{t('mortality.chart')}</h3><MortalityChart series={all.series} /></section>
      {can.seesMoney && <section className="card space-y-2"><h3 className="font-bold">{t('charts.sales')}</h3><SalesOverTime sales={all.sales} /></section>}

      <section className="card space-y-2">
        <h3 className="font-bold">{t('charts.closed')}</h3>
        {closed.length === 0 ? <p className="text-sm text-ink-faint">{t('common.notEnoughData')}</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-ink-faint text-start">
                {['batch.title', 'batch.received_short', 'batch.breed', 'charts.age', 'sale.kind', 'mortality.cumulative', 'FCR', ...(can.seesMoney ? ['money.netProfit', 'money.margin'] : [])].map((k) => (
                  <th key={k} className="p-1 text-start font-semibold">{k === 'FCR' ? 'FCR' : t(k)}</th>
                ))}
              </tr></thead>
              <tbody>
                {closed.map((r) => (
                  <tr key={r.id} className="border-t border-ink/10">
                    <td className="p-1 font-semibold">{r.name}</td>
                    <td className="p-1">{num(r.received)}</td>
                    <td className="p-1">{breedLabel(data.breeds.find((b) => b.id === r.breedId), lang)}</td>
                    <td className="p-1">{r.ageAtLastSale ?? '—'}</td>
                    <td className="p-1">{r.saleKinds.map((k) => t(`sale.${k}`)).join('، ')}</td>
                    <td className="p-1">{r.mortalityPct == null ? '—' : `${num(r.mortalityPct, 1)} %`}</td>
                    <td className="p-1">{r.fcr == null ? '—' : num(r.fcr, 2)}</td>
                    {can.seesMoney && <td className="p-1">{money(r.netProfitC)}</td>}
                    {can.seesMoney && <td className="p-1">{r.marginPct == null ? '—' : `${num(r.marginPct, 1)} %`}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="text-xs text-ink-faint mt-1">{t('charts.compareNote')}</p>
          </div>
        )}
      </section>
    </div>
  )
}
