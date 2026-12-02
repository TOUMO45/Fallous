import { CheckCircle2, CircleDashed } from 'lucide-react'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { addDays, diffDays } from '../engine/dates.js'
import { missingDays } from '../engine/feedPlan.js'

// The last days of a batch, each marked «سُجّل» or «لم يُسجَّل» (icon + word, not colour only).
export default function DayCalendar({ batch, ops, asOf, days = 14 }) {
  const { t, date } = useI18n()
  const missing = new Set(missingDays(batch, ops, asOf))
  const start = batch.receivedDate > addDays(asOf, -(days - 1)) ? batch.receivedDate : addDays(asOf, -(days - 1))
  const count = Math.max(0, diffDays(start, asOf) + 1)
  const list = Array.from({ length: count }, (_, i) => addDays(start, i)).reverse()
  return (
    <div className="card space-y-2">
      <p className="font-bold">{t('calendar.title')}</p>
      <ul className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        {list.map((d) => {
          const miss = missing.has(d)
          return (
            <li key={d} className={`flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs ${miss ? 'bg-warn-50 text-warn-700' : 'bg-leaf-50 text-leaf-700'}`}>
              {miss ? <CircleDashed className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
              <span className="num">{date(d).slice(0, 5)}</span>
              <span>{miss ? t('calendar.missing') : t('calendar.recorded')}</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
