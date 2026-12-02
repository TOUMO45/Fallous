import { Clock, Scale, Pill, Stethoscope } from 'lucide-react'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { Badge } from './ui/index.jsx'

// The points of sale readiness, each on its own line (requirements §12).
// Commercial readiness only — never a fitness-for-slaughter verdict.
export default function ReadinessCard({ readiness: r }) {
  const { t, num, date, dateTime } = useI18n()
  if (!r) return null
  const ageTone = { reached: 'ok', near: 'info', before: 'neutral', unknown: 'neutral' }[r.age.state]
  const weightTone = { reached: 'ok', below: 'neutral', insufficient: 'warn' }[r.weight.state]
  return (
    <section className="card space-y-2">
      <h3 className="font-bold">{t('ready.title')}</h3>
      <Row icon={Clock} label={t('ready.age')}>
        <Badge tone={ageTone}>{t(`ready.ageState.${r.age.state}`)}</Badge>
        <span className="text-sm">{r.age.dayN != null && t('batch.dayN', { n: r.age.dayN })}{r.age.targetDay ? ` / ${r.age.targetDay}` : ` · ${t('ready.window', { a: r.age.window?.[0], b: r.age.window?.[1] })}`}</span>
      </Row>
      <Row icon={Scale} label={t('ready.weight')}>
        <Badge tone={weightTone}>{t(`ready.weightState.${r.weight.state}`)}</Badge>
        {r.weight.lastAvgG != null && <span className="text-sm">{num(r.weight.lastAvgG)} {t('common.g')}{r.weight.targetG ? ` / ${num(r.weight.targetG)}` : ''} · {date(r.weight.lastDate)}</span>}
      </Row>
      <Row icon={Pill} label={t('ready.withdrawal')}>
        {r.withdrawal.activeUntil
          ? <Badge tone="alert">{t('ready.withdrawalRunning')} · {dateTime(r.withdrawal.activeUntil)}</Badge>
          : <Badge tone="ok">{t('ready.noWithdrawal')}</Badge>}
        {r.withdrawal.unknownCount > 0 && <Badge tone="warn">{t('ready.checkWithdrawal')}</Badge>}
      </Row>
      {r.withdrawal.items.map((i) => <p key={i.id} className="text-xs text-ink-soft ps-7">{i.product}: {dateTime(i.until)}</p>)}
      <Row icon={Stethoscope} label={t('ready.health')}>
        {r.health.openNotes.length ? <Badge tone="warn">{t('ready.healthReview')}</Badge> : <Badge tone="ok">{t('ready.noHealthNote')}</Badge>}
      </Row>
      <p className="text-xs text-ink-faint">{t('ready.disclaimer')}</p>
    </section>
  )
}

function Row({ icon: Icon, label, children }) {
  return (
    <div className="flex items-center gap-2 flex-wrap">
      <Icon className="w-5 h-5 text-ink-faint" aria-hidden="true" />
      <span className="text-sm font-semibold min-w-[6rem]">{label}</span>
      {children}
    </div>
  )
}
