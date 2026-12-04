import { useI18n } from '../i18n/I18nProvider.jsx'
import { useFarm, live as notVoided } from '../data/useFarm.jsx'
import { farmKpis } from '../engine/analytics.js'
import { vaccineAlerts } from '../engine/vaccines.js'
import { formatDZD } from '../engine/money.js'

// The farm at a glance (requirements §16). Workers see counts, never money.
export default function KpiStrip() {
  const { t, lang, num } = useI18n()
  const { data, engine, can, asOf } = useFarm()
  const k = farmKpis(data, engine)
  const open = notVoided(data.batches).filter((b) => b.status !== 'closed' && !b.archived)
  const vac = vaccineAlerts(open, notVoided(data.schedule), data.ops, engine.batches, asOf)
  const withdrawal = open.filter((b) => engine.batches[b.id]?.readiness?.withdrawal?.activeUntil).length
  const items = [
    [t('kpi.active'), num(k.activeBatches)],
    [t('batch.live'), num(k.live)],
    [t('batch.dead'), num(k.dead)],
    [t('batch.sold'), num(k.sold)],
    [t('kpi.vaccines'), `${num(vac.filter((a) => a.kind !== 'overdue').length)} / ${num(vac.filter((a) => a.kind === 'overdue').length)}`],
    [t('kpi.withdrawal'), num(withdrawal)],
    ...(can.seesMoney && engine.debts ? [
      [t('money.receivable'), formatDZD(engine.debts.receivableC, { lang })],
      [t('money.payable'), formatDZD(engine.debts.payableC, { lang })],
    ] : []),
  ]
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
      {items.map(([label, value]) => (
        <div key={label} className="bg-white rounded-xl px-3 py-2 shadow-card">
          <p className="text-[11px] text-ink-faint font-semibold">{label}</p>
          <p className="font-bold">{value}</p>
        </div>
      ))}
    </div>
  )
}
