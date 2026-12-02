import { useEffect, useState } from 'react'
import { CloudOff, X } from 'lucide-react'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { useFarm } from '../data/useFarm.jsx'
import { Button, Empty, Notice } from '../components/ui/index.jsx'

// Changes typed on this phone that the server refused or that never arrived
// (requirements §19: «وضّح ما تم حفظه وما ينتظر المزامنة»). Nothing is lost
// silently: the farmer sees them and types them again.
export default function NotSaved() {
  const { t, dateTime } = useI18n()
  const { outbox } = useFarm()
  const [entries, setEntries] = useState([])
  useEffect(() => (outbox ? outbox.subscribe(setEntries) : undefined), [outbox])
  const failed = entries.filter((e) => e.status === 'notSaved')
  const waiting = entries.filter((e) => e.status === 'pending')
  const when = (ms) => dateTime(new Date(ms + 3600000).toISOString().slice(0, 16))

  return (
    <div className="space-y-3">
      <h1 className="text-xl font-bold">{t('notSaved.title')}</h1>
      {waiting.length > 0 && <Notice tone="info">{t('sync.waiting', { n: waiting.length })}</Notice>}
      {failed.length === 0 ? <Empty icon={CloudOff}>{t('notSaved.none')}</Empty> : (
        <>
          <Notice tone="alert">{t('notSaved.explain')}</Notice>
          <ul className="card divide-y divide-ink/10">
            {failed.map((e) => (
              <li key={e.id} className="py-2 flex items-center gap-2">
                <div className="grow">
                  <p className="font-semibold">{e.summaryKey ? t(e.summaryKey) : t(`audit.col.${e.col}`)}</p>
                  <p className="text-xs text-ink-faint">{when(e.at)} · {t(`notSaved.reason.${e.reason === 'permission-denied' ? 'denied' : 'other'}`)}</p>
                </div>
                <Button variant="ghost" icon={X} onClick={() => outbox.dismiss(e.id)}>{t('notSaved.dismiss')}</Button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
