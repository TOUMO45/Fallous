import { Link } from 'react-router-dom'
import { Bell, CircleAlert, AlertTriangle, Info, ChevronLeft, ChevronRight } from 'lucide-react'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { useFarm } from '../data/useFarm.jsx'
import { collectAlerts } from '../engine/alerts.js'
import { vaccineLabel } from '../lib/vaccineLabel.js'

const ICON = { alert: CircleAlert, warn: AlertTriangle, info: Info }
const TONE = { alert: 'bg-alert-50 text-alert-700', warn: 'bg-warn-50 text-warn-700', info: 'bg-info-50 text-info-700' }

// Home: what needs attention today. Each line says what and opens where to act.
export default function AlertsPanel() {
  const { t, lang, dateTime } = useI18n()
  const { data, engine, asOf, settings, can } = useFarm()
  const alerts = collectAlerts({ data, engine, asOf, settings, can })
  if (!alerts.length) return null
  const Chevron = lang === 'ar' ? ChevronLeft : ChevronRight
  const text = (a) => {
    const p = { ...a.params }
    if (p.stage) p.stage = t(`feed.${p.stage}`)
    if (p.when) p.when = t(`alerts.when.${p.when}`)
    if (p.type) p.type = t(`feed.${p.type}`)
    if (p.until) p.until = dateTime(p.until)
    if (a.scheduleId) p.name = vaccineLabel(t, (data.schedule || []).find((x) => x.id === a.scheduleId) || { dayN: p.n })
    const base = t(a.key, p)
    return p.batch && !base.includes(p.batch) ? `${p.batch} — ${base}` : base
  }
  return (
    <section className="space-y-2" aria-label={t('alerts.title')}>
      <h2 className="text-lg font-bold flex items-center gap-2"><Bell className="w-5 h-5 text-corn-600" />{t('alerts.title')}</h2>
      <ul className="space-y-1.5">
        {alerts.slice(0, 8).map((a) => {
          const Icon = ICON[a.severity]
          return (
            <li key={a.id}>
              <Link to={a.to} className={`flex items-center gap-2 rounded-xl px-3 py-2 ${TONE[a.severity]}`}>
                <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span className="grow text-sm font-semibold">{text(a)}</span>
                <Chevron className="w-4 h-4 shrink-0" />
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
