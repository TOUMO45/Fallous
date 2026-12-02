import { useEffect, useState } from 'react'
import { CheckCircle2, Undo2 } from 'lucide-react'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { useFarm } from '../data/useFarm.jsx'

const UNDOABLE_COLS = new Set(['ops', 'money', 'batches', 'schedule'])

// After every save: «تم الحفظ» with «تراجع». Undo voids exactly the records of
// that save (reason «تراجع فوري»). The toast hides after a few seconds; the
// same undo stays possible from the record itself for settings.undoMinutes.
export default function UndoToast({ saved, onDone }) {
  const { t } = useI18n()
  const { store, settings, role } = useFarm()
  const [busy, setBusy] = useState(false)
  const [undone, setUndone] = useState(false)

  useEffect(() => {
    if (!saved) return undefined
    setUndone(false)
    const timer = setTimeout(onDone, 8000)
    return () => clearTimeout(timer)
  }, [saved, onDone])

  if (!saved) return null
  const targets = saved.writes.filter((w) => UNDOABLE_COLS.has(w.col) && (role === 'owner' || w.col === 'ops'))

  async function undo() {
    setBusy(true)
    try {
      for (const w of targets) await store.voidRecord(w.col, w.id, t('undo.reason'), 'undo')
      setUndone(true)
      setTimeout(onDone, 2500)
    } finally { setBusy(false) }
  }

  return (
    <div className="fixed bottom-20 inset-x-0 z-40 flex justify-center px-3 pointer-events-none">
      <div className="pointer-events-auto bg-ink text-white rounded-2xl shadow-xl px-4 py-2 flex items-center gap-3 max-w-md w-full" role="status">
        <CheckCircle2 className="w-5 h-5 text-leaf-300" />
        <span className="grow font-semibold">{undone ? t('undo.done') : t('common.saved')}</span>
        {!undone && targets.length > 0 && (
          <button type="button" onClick={undo} disabled={busy} className="min-h-tap px-3 rounded-xl bg-white/10 font-bold flex items-center gap-1">
            <Undo2 className="w-4 h-4" />{t('common.undo')}
          </button>
        )}
      </div>
      <span className="sr-only">{settings.undoMinutes}</span>
    </div>
  )
}
