import { Scale } from 'lucide-react'
import { useI18n } from '../../i18n/I18nProvider.jsx'
import { useFarm } from '../../data/useFarm.jsx'
import { useActions } from '../ActionHost.jsx'
import { Button, Stat } from '../ui/index.jsx'
import WeightCurve from '../charts/WeightCurve.jsx'
import RecordList from '../RecordList.jsx'
import { formatDZD } from '../../engine/money.js'

// Growth: last weight, change, curve; FCR and cost per kg with how they are
// worked out and what they assume (spec §17.1). Weights estimated from a
// sample are always called «تقديري».
export default function GrowthTab({ batch, result: r }) {
  const { t, lang, num, date } = useI18n()
  const { data, can } = useFarm()
  const { open, available } = useActions()
  const g = r.growth || []
  const last = [...g].reverse().find((x) => x.avgG != null)
  const p = r.performance
  const breed = data.breeds.find((b) => b.id === batch.breedId)
  const estLiveKg = last && r.live > 0 ? (last.avgG * r.live) / 1000 : null

  return (
    <div className="space-y-3">
      {available('weight') && batch.status !== 'closed' && <Button icon={Scale} onClick={() => open('weight', { batchId: batch.id })}>{t('actions.weight')}</Button>}
      <div className="grid grid-cols-2 gap-2">
        <Stat label={t('weight.last')} value={last ? `${num(last.avgG)} ${t('common.g')}` : t('common.notEnoughData')}
          sub={last ? `${date(last.date)} · ${t('weight.sample', { n: num(last.n) })}` : undefined} />
        <Stat label={t('weight.change')} value={last?.deltaG != null ? `${last.deltaG > 0 ? '+' : ''}${num(last.deltaG)} ${t('common.g')}` : '—'} />
        {estLiveKg != null && <Stat label={`${t('weight.totalLive')} (${t('common.estimated')})`} value={`${num(estLiveKg)} ${t('common.kg')}`} />}
        {last?.uniformityPct != null && <Stat label={t('weight.uniformity')} value={`${num(last.uniformityPct, 1)} %`} />}
      </div>

      <section className="card space-y-2">
        <h3 className="font-bold">{t('weight.curve')}</h3>
        <WeightCurve growth={g} breed={breed} />
      </section>

      {p && (
        <section className="card space-y-2">
          <h3 className="font-bold">{t('perf.title')}</h3>
          <div className="grid grid-cols-2 gap-2">
            <Stat label="FCR" value={p.fcr == null ? t('common.notComputable') : num(p.fcr, 2)} sub={p.producedEstimated ? t('common.estimated') : undefined} />
            <Stat label={t('perf.feedEaten')} value={`${num(p.feedConsumedKg)} ${t('common.kg')}`} />
            <Stat label={t('perf.produced')} value={p.producedKg == null ? t('common.notComputable') : `${num(p.producedKg)} ${t('common.kg')}`}
              sub={p.producedEstimated ? t('common.estimated') : undefined} />
            {can.seesMoney && <Stat label={t('perf.costPerKg')} value={p.costPerKgC == null ? t('common.notComputable') : formatDZD(p.costPerKgC, { lang, decimals: 2 })} />}
            {can.seesMoney && <Stat label={t('perf.feedCostPerKg')} value={p.feedCostPerKgC == null ? t('common.notComputable') : formatDZD(p.feedCostPerKgC, { lang, decimals: 2 })} />}
          </div>
          <p className="text-xs text-ink-soft">{t('perf.formula')}</p>
          <ul className="text-xs text-ink-faint list-disc ps-5">{p.assumptions.map((a) => <li key={a}>{t(a)}</li>)}</ul>
        </section>
      )}

      <section className="card">
        <p className="font-bold mb-1">{t('records.latest')}</p>
        <RecordList records={data.ops.filter((o) => o.batchId === batch.id && o.type === 'weight')} />
      </section>
    </div>
  )
}
