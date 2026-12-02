import { useState } from 'react'
import { useI18n } from '../../i18n/I18nProvider.jsx'
import { Sheet, TextInput, DateInput } from '../ui/index.jsx'
import { buildHealthNote, newId } from '../../data/records.js'
import { todayAlgiers } from '../../engine/dates.js'
import { useSubmit, FormError, BatchSelect, SaveBar } from './common.jsx'

// A health observation (eating, drinking, behaviour…). «يحتاج مراجعة» keeps it
// open on the batch and in the readiness checks until it is marked resolved.
export default function HealthNoteForm({ open, onClose, onSave, ctx = {} }) {
  const { t } = useI18n()
  const [id] = useState(newId)
  const [f, setF] = useState({ batchId: ctx.batchId || '', date: todayAlgiers(), needsReview: true })
  const { busy, error, run } = useSubmit(onSave, onClose)
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }))
  return (
    <Sheet open={open} onClose={onClose} title={t('health.noteTitle')}
      footer={<SaveBar onClose={onClose} disabled={!f.batchId || !f.text?.trim() || busy}
        onSave={() => run(() => buildHealthNote({ ...f, id }), { summaryKey: 'kind.healthNote' })} />}>
      <div className="space-y-4">
        <BatchSelect value={f.batchId} onChange={set('batchId')} />
        <TextInput label={t('health.noteText')} value={f.text} onChange={set('text')} />
        <label className="flex items-center gap-2 min-h-tap">
          <input type="checkbox" className="w-5 h-5" checked={f.needsReview} onChange={(e) => set('needsReview')(e.target.checked)} />
          {t('health.needsReview')}
        </label>
        <DateInput label={t('common.date')} value={f.date} onChange={set('date')} />
        <FormError error={error} />
      </div>
    </Sheet>
  )
}
