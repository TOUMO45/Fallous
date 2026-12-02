import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Bird } from 'lucide-react'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { Badge } from './ui/index.jsx'
import { breedLabel } from '../engine/breeds.js'
import { dayN, todayAlgiers } from '../engine/dates.js'
import { formatDZD } from '../engine/money.js'

const STATUS_TONE = { raising: 'ok', nearTarget: 'info', partSold: 'warn', soldOut: 'neutral', closed: 'neutral', conflict: 'alert' }

// One batch on the home page / list. `result` (from the engine) adds live
// count, cost per bird and status when available.
export default function BatchCard({ batch, breeds, result, showMoney, extra }) {
  const { t, lang, num } = useI18n()
  const breed = breeds.find((b) => b.id === batch.breedId)
  const n = dayN(batch, todayAlgiers())
  const status = result?.status || (batch.status === 'closed' ? 'closed' : 'raising')
  const Chevron = lang === 'ar' ? ChevronLeft : ChevronRight

  return (
    <Link to={`/batches/${batch.id}`} className="card flex gap-3 items-center active:scale-[.99] transition">
      <div className="w-12 h-12 rounded-xl bg-corn-100 flex items-center justify-center shrink-0"><Bird className="w-7 h-7 text-corn-700" /></div>
      <div className="grow min-w-0 space-y-1">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="font-bold truncate">{batch.name}</p>
          <Badge tone={STATUS_TONE[status]}>{t(`status.${status}`)}</Badge>
        </div>
        <p className="text-sm text-ink-soft">
          {breedLabel(breed, lang, batch.breedVersion, batch.breedOtherName)}
          {n != null && <> · <span className="num">{t('batch.dayN', { n })}</span></>}
        </p>
        <p className="text-sm">
          <span className="text-ink-faint">{result ? t('batch.live') : t('batch.received_short')}: </span>
          <span className="font-bold num">{num(result ? result.live : batch.received)}</span>
          {showMoney && result?.perBirdC != null && <span className="text-ink-faint"> · {t('money.perBird')}: <b className="text-ink">{formatDZD(result.perBirdC, { lang, decimals: 2 })}</b></span>}
        </p>
        {extra}
      </div>
      <Chevron className="w-5 h-5 text-ink-faint shrink-0" />
    </Link>
  )
}
