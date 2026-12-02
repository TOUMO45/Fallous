import { useState } from 'react'
import { Calculator } from 'lucide-react'
import { useI18n } from '../../i18n/I18nProvider.jsx'
import { AmountInput, Choice, DateInput, Stat } from '../ui/index.jsx'
import { simulate } from '../../engine/simulate.js'
import { formatDZD, toC } from '../../engine/money.js'

// «توقّع»: what selling the birds left would give, with the farmer's own
// numbers. Every result is labelled a projection and lists its assumptions.
export default function SimulationCard({ result, lastAvgG }) {
  const { t, lang, num } = useI18n()
  const [f, setF] = useState({ basis: 'liveKg', avgKg: lastAvgG ? Math.round(lastAvgG) / 1000 : null })
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }))
  if (!(result.live > 0) || result.poolC == null) return null
  const s = simulate({
    result, basis: f.basis, expectedPriceC: f.price != null ? toC(f.price) : null, expectedAvgKg: f.avgKg,
    expectedDate: f.date, extraCostsC: toC(f.extra || 0), futureMortalityPct: f.mortality || 0,
  })
  const money = (c, d = 0) => (c == null ? t('common.notComputable') : formatDZD(c, { lang, decimals: d }))

  return (
    <section className="card space-y-3">
      <h3 className="font-bold flex items-center gap-2"><Calculator className="w-5 h-5" />{t('sim.title')}</h3>
      <Choice value={f.basis} onChange={set('basis')} options={[{ value: 'head', label: t('sale.head') }, { value: 'liveKg', label: t('sale.liveKg') }]} />
      <div className="grid grid-cols-2 gap-2">
        <AmountInput label={f.basis === 'head' ? t('sale.pricePerHead') : t('sale.pricePerKg')} value={f.price} onChange={set('price')} unit={t('common.dzd')} />
        {f.basis !== 'head' && <AmountInput label={t('sim.avgKg')} value={f.avgKg} onChange={set('avgKg')} unit={t('common.kg')} />}
        <AmountInput label={t('sim.extra')} value={f.extra} onChange={set('extra')} unit={t('common.dzd')} />
        <AmountInput label={t('sim.mortality')} value={f.mortality} onChange={set('mortality')} unit="%" />
      </div>
      <DateInput label={t('sim.date')} value={f.date} onChange={set('date')} />
      <div className="grid grid-cols-2 gap-2">
        <Stat label={t('sim.breakEvenHead')} value={money(s.breakEvenHeadC, 2)} />
        {f.basis !== 'head' && <Stat label={t('sim.breakEvenKg')} value={money(s.breakEvenKgC, 2)} sub={t('sim.liveWeight')} />}
        <Stat label={t('sim.revenue')} value={money(s.revenueC)} sub={`${num(s.projectedBirds)} ${t('common.birds')}`} />
        <Stat label={t('sim.profit')} value={money(s.profitC)} tone={s.profitC != null && s.profitC < 0 ? 'alert' : 'ok'} />
      </div>
      <ul className="text-xs text-ink-faint list-disc ps-5">{s.assumptions.map((a) => <li key={a}>{t(a)}</li>)}</ul>
    </section>
  )
}
