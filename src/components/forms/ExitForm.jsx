import { useState } from 'react'
import { useI18n } from '../../i18n/I18nProvider.jsx'
import { Sheet, TextInput, AmountInput, DateInput } from '../ui/index.jsx'
import { buildExit, newId } from '../../data/records.js'
import { todayAlgiers } from '../../engine/dates.js'
import { checkCount } from '../../engine/checks.js'
import { useFarm } from '../../data/useFarm.jsx'
import { useSubmit, FormError, BatchSelect, SaveBar } from './common.jsx'

// Birds that left without a sale (eaten at home, given away…). They take their
// share of the cost, so the cost of the birds left does not rise.
export default function ExitForm({ open, onClose, onSave, ctx = {} }) {
  const { t, num } = useI18n()
  const { engine } = useFarm()
  const [id] = useState(newId)
  const [f, setF] = useState({ batchId: ctx.batchId || '', date: todayAlgiers() })
  const { busy, error, run } = useSubmit(onSave, onClose)
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }))
  const live = f.batchId ? engine.batches[f.batchId]?.live ?? null : null
  const countErr = f.count != null ? checkCount({ count: f.count, live }) : null

  return (
    <Sheet open={open} onClose={onClose} title={t('exit.title')}
      footer={<SaveBar onClose={onClose} disabled={!f.batchId || !(f.count > 0) || countErr || !f.reason?.trim() || busy}
        onSave={() => run(() => buildExit({ ...f, id, live }), { summaryKey: 'kind.exit' })} />}>
      <div className="space-y-4">
        <BatchSelect value={f.batchId} onChange={set('batchId')} />
        {live != null && <p className="text-sm text-ink-soft">{t('common.liveCount', { n: num(live) })}</p>}
        <AmountInput label={t('exit.count')} value={f.count} onChange={set('count')} error={countErr ? t(countErr, { live }) : null} />
        <TextInput label={t('exit.reason')} value={f.reason} onChange={set('reason')} placeholder={t('exit.reasonExample')} />
        <DateInput label={t('common.date')} value={f.date} onChange={set('date')} />
        <p className="text-sm text-ink-faint">{t('exit.hint')}</p>
        <FormError error={error} />
      </div>
    </Sheet>
  )
}
