import { Scale, Info } from 'lucide-react'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { breakEven } from '../engine/breakEven.js'
import { formatDZD } from '../engine/money.js'
import { diffDays } from '../engine/dates.js'
import { useFarm } from '../data/useFarm.jsx'
import { days } from '../i18n/plural.js'

// «سعر البيع الأدنى»: what one live bird has cost so far. Selling below it
// loses money.
export default function BreakEvenCard({ batch, result }) {
  const { t, lang, num, date } = useI18n()
  const { asOf } = useFarm()
  const b = breakEven(result)
  if (!b) return null
  const oldWeight = b.weighedOn && diffDays(b.weighedOn, asOf) > 3
  const money = (c) => formatDZD(c, { lang, decimals: 2 })
  return (
    <section className="tile p-4 space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-extrabold text-leaf-700">{t('be.title')} · {batch.name}</h3>
        <span className="text-xs font-bold text-ink-faint">{t('be.alive', { n: num(b.live) })}</span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-xl bg-leaf-700 text-white p-3">
          <p className="text-xs font-bold opacity-90">{t('be.perBird')}</p>
          <p className="text-2xl font-extrabold tabular-nums">{money(b.perBirdC)}</p>
        </div>
        <div className={`rounded-xl p-3 ${b.perKgC != null ? 'bg-corn-100' : 'bg-cream-100'}`}>
          <p className="text-xs font-bold text-ink-soft flex items-center gap-1"><Scale className="w-3.5 h-3.5" />{t('be.perKg')}</p>
          {b.perKgC != null
            ? <><p className="text-2xl font-extrabold text-leaf-700 tabular-nums">{money(b.perKgC)}</p>
              <p className="text-[11px] text-ink-faint">{t('be.weighed', { kg: num(b.avgKg, 2), date: date(b.weighedOn) })}</p>
              {oldWeight && <p className="text-[11px] font-bold text-beak-700">{t('be.oldWeight', { n: days(diffDays(b.weighedOn, asOf), lang) })}</p>}</>
            : <p className="text-sm text-ink-soft mt-1">{t('be.noWeight')}</p>}
        </div>
      </div>
      <p className="text-sm text-ink-soft">{t('be.split', { chick: money(b.chickPartC), costs: money(b.costsPartC) })}</p>
      <p className="text-xs text-ink-faint flex gap-1"><Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />{t('be.note')}</p>
    </section>
  )
}
