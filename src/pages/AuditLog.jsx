import { useI18n } from '../i18n/I18nProvider.jsx'
import { useFarm } from '../data/useFarm.jsx'
import { Badge, Empty } from '../components/ui/index.jsx'

// Every edit, void, undo and adjustment, newest first, with its reason
// (requirements §19). The log cannot be changed (firestore.rules).
export default function AuditLog() {
  const { t, dateTime } = useI18n()
  const { data } = useFarm()
  const names = Object.fromEntries(data.members.map((m) => [m.id, m.name]))
  const rows = [...data.audit].sort((a, b) => (b.at || b.createdAt || 0) - (a.at || a.createdAt || 0))
  const when = (ms) => (ms ? dateTime(new Date(ms + 3600000).toISOString().slice(0, 16)) : '')
  if (!rows.length) return <Empty>{t('audit.empty')}</Empty>
  return (
    <div className="space-y-3">
      <h1 className="text-xl font-bold">{t('audit.title')}</h1>
      <ul className="card divide-y divide-ink/10">
        {rows.map((a) => (
          <li key={a.id} className="py-2 space-y-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge tone={a.action === 'void' ? 'alert' : a.action === 'edit' || a.action === 'adjust' ? 'warn' : 'neutral'}>{t(`audit.action.${a.action}`)}</Badge>
              <span className="text-sm text-ink-soft">{t(`audit.col.${a.col}`)}</span>
              <span className="text-xs text-ink-faint ms-auto">{when(a.at || a.createdAt)}</span>
            </div>
            <p className="text-sm">{a.reason === 'withdrawalAcknowledged' ? t('audit.withdrawalAck') : a.reason}</p>
            <p className="text-xs text-ink-faint">{names[a.by || a.createdBy] || ''}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}
