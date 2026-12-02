import { useState } from 'react'
import { CheckCircle2, CircleAlert, HelpCircle, AlertTriangle } from 'lucide-react'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { useFarm, live } from '../data/useFarm.jsx'
import { Sheet, Button, TextInput, Notice } from './ui/index.jsx'
import { closingChecklist, closingWrites, canClose } from '../engine/closing.js'
import { formatDZD } from '../engine/money.js'

// «إغلاق الدورة»: the checklist, then the closing itself (an edit of the
// batch with a reason, kept in the audit). After closing: no new raising
// records, reminders stop; reports, collections and payments stay possible.
export default function ClosingSheet({ open, onClose, batch, result }) {
  const { t, lang, num } = useI18n()
  const { store, engine, data, asOf } = useFarm()
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const unallocatedCount = live(data.money).filter((m) => m.type === 'expense' && (m.allocations || []).some((a) => a.batchId == null)).length
  const list = closingChecklist({ result, batchId: batch.id, batchFeed: result.feed, debts: engine.debts, unallocatedCount })
  const ok = canClose(list)

  async function close() {
    setBusy(true)
    try {
      const w = closingWrites(batch, result, asOf)
      await store.commit([w.money]) // the figures first: a batch is never «closed» without them
      await store.edit('batches', batch.id, w.batchPatch, reason.trim() || t('closing.reason'), { status: batch.status })
      onClose()
    } finally { setBusy(false) }
  }

  const icon = (i) => (i.ok === true ? <CheckCircle2 className="w-5 h-5 text-leaf-600" /> : i.ok === null ? <HelpCircle className="w-5 h-5 text-info-500" />
    : i.blocking ? <CircleAlert className="w-5 h-5 text-alert-500" /> : <AlertTriangle className="w-5 h-5 text-warn-500" />)
  const params = (i) => ({ ...i.params, amount: i.params?.amountC != null ? formatDZD(i.params.amountC, { lang }) : undefined, n: i.params?.n != null ? num(i.params.n) : undefined })

  return (
    <Sheet open={open} onClose={onClose} title={t('closing.title')}
      footer={<>
        <Button variant="soft" block onClick={onClose}>{t('common.cancel')}</Button>
        <Button block disabled={!ok || busy} onClick={close}>{t('closing.confirm')}</Button>
      </>}>
      <div className="space-y-3">
        <ul className="space-y-2">
          {list.map((i) => (
            <li key={i.key} className="flex gap-2 bg-white rounded-xl p-2">
              {icon(i)}
              <div>
                <p className="font-semibold text-sm">{t(`closing.q.${i.key}`)}</p>
                <p className="text-xs text-ink-soft">{t(`closing.a.${i.key}.${i.ok === true ? 'ok' : i.ok === null ? 'ask' : 'no'}`, params(i))}</p>
              </div>
            </li>
          ))}
        </ul>
        {!ok && <Notice tone="alert">{t('closing.blocked')}</Notice>}
        {ok && <Notice tone="info">{t('closing.after')}</Notice>}
        <TextInput label={t('closing.note')} value={reason} onChange={setReason} />
      </div>
    </Sheet>
  )
}
