import { Link } from 'react-router-dom'
import { CheckCircle2 } from 'lucide-react'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { useFarm, live } from '../data/useFarm.jsx'
import { Empty, Notice } from '../components/ui/index.jsx'
import RecordList from '../components/RecordList.jsx'

// Count conflicts (spec §7): two phones offline sold or recorded deaths beyond
// the birds alive, or an old record made the past impossible. Both records are
// kept; the owner sees them side by side and voids the wrong one, with a reason.
export default function Conflicts() {
  const { t, date, num } = useI18n()
  const { data, engine } = useFarm()
  const batches = live(data.batches).filter((b) => engine.batches[b.id]?.status === 'conflict')
  if (!batches.length) return <Empty icon={CheckCircle2}>{t('conflicts.none')}</Empty>
  return (
    <div className="space-y-3">
      <h1 className="text-xl font-bold">{t('conflicts.title')}</h1>
      <Notice tone="info">{t('conflicts.explain')}</Notice>
      {batches.map((b) => {
        const r = engine.batches[b.id]
        const dates = new Set(r.conflicts.map((c) => c.date))
        const around = data.ops.filter((o) => o.batchId === b.id && ['sale', 'mortality', 'exit'].includes(o.type) && [...dates].some((d) => o.date >= d))
        return (
          <section key={b.id} className="card space-y-2">
            <Link to={`/batches/${b.id}`} className="font-bold">{b.name}</Link>
            {r.conflicts.map((c) => (
              <p key={c.recordId} className="text-sm text-alert-700">{t('conflicts.line', { date: date(c.date), count: num(c.count), live: num(c.live), kind: t(`kind.${c.kind}`) })}</p>
            ))}
            <RecordList records={around} />
          </section>
        )
      })}
    </div>
  )
}
