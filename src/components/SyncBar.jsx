import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CloudUpload, CloudOff, CircleAlert } from 'lucide-react'
import { useI18n } from '../i18n/I18nProvider.jsx'

// One line under the top bar, only when there is something to say:
// waiting to send / offline / some changes were not saved. Nothing when all is sent.
export default function SyncBar({ outbox }) {
  const { t } = useI18n()
  const [entries, setEntries] = useState([])
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine)

  useEffect(() => (outbox ? outbox.subscribe(setEntries) : undefined), [outbox])
  useEffect(() => {
    const up = () => setOnline(true)
    const down = () => setOnline(false)
    window.addEventListener('online', up)
    window.addEventListener('offline', down)
    return () => { window.removeEventListener('online', up); window.removeEventListener('offline', down) }
  }, [])

  const pending = entries.filter((e) => e.status === 'pending').length
  const notSaved = entries.filter((e) => e.status === 'notSaved').length

  if (notSaved) {
    return (
      <Link to="/not-saved" className="flex items-center justify-center gap-2 bg-alert-500 text-white text-sm font-semibold py-1.5">
        <CircleAlert className="w-4 h-4" />{t('sync.notSaved', { n: notSaved })}
      </Link>
    )
  }
  if (!online || pending) {
    return (
      <div className="flex items-center justify-center gap-2 bg-corn-200 text-ink text-sm font-semibold py-1.5" role="status">
        {online ? <CloudUpload className="w-4 h-4" /> : <CloudOff className="w-4 h-4" />}
        {pending ? t('sync.waiting', { n: pending }) : t('sync.offline')}
      </div>
    )
  }
  return null
}
