import { useEffect, useMemo } from 'react'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { useFarm } from '../data/useFarm.jsx'
import { notificationPlan } from '../engine/alerts.js'
import { savePlan, showDue, permissionState } from '../lib/notify.js'
import { vaccineLabel } from '../lib/vaccineLabel.js'

// Keeps the phone-notification plan up to date (texts in the person's
// language) and shows what is due while the app is open (every 15 minutes).
export default function NotifyBridge() {
  const { t, lang, dir } = useI18n()
  const { data, engine, asOf, settings, can } = useFarm()
  const plan = useMemo(() => notificationPlan({ data, engine, asOf, settings }).map((p) => ({
    id: p.id, date: p.date, hour: p.hour, to: p.to, lang, dir,
    title: t('app.name'),
    body: t(p.key, { ...p.params, name: p.key.startsWith('vaccine') ? vaccineLabel(t, (data.schedule || []).find((x) => x.id === p.id.split(':')[0]) || { dayN: p.params.n }) : undefined, stage: p.params.stage ? t(`feed.${p.params.stage}`) : undefined, when: p.params.when ? t(`alerts.when.${p.params.when}`) : undefined }),
    actions: p.key.startsWith('vaccine') && can.dailyEntry
      ? [{ action: 'record', title: t('vaccine.record') }, { action: 'later', title: t('vaccine.later') }, { action: 'show', title: t('vaccine.show') }]
      : [],
  })), [data, engine, asOf, settings, t, lang, dir, can.dailyEntry])

  useEffect(() => {
    if (permissionState() === 'unsupported') return undefined
    savePlan(plan).then(showDue).catch(() => {})
    const timer = setInterval(() => { showDue().catch(() => {}) }, 15 * 60 * 1000)
    return () => clearInterval(timer)
  }, [plan])
  return null
}
