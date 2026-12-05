import { useState } from 'react'
import { Pencil, Archive, ArchiveRestore, Trash2 } from 'lucide-react'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { useFarm, live } from '../data/useFarm.jsx'
import { Sheet, TextInput, AmountInput, DateInput, Select, Confirm, Notice } from './ui/index.jsx'
import { SaveBar } from './forms/common.jsx'
import { batchRemovalPlan, batchEditPlan, batchReshares } from '../engine/batchRemoval.js'
import { validateBatchDates, todayAlgiers } from '../engine/dates.js'
import { breedLabel } from '../engine/breeds.js'
import { fromC } from '../engine/money.js'

// Under each batch (owner): «تعديل», «أرشفة» / «إرجاع», «حذف».
export default function BatchActions({ batch }) {
  const { t, num } = useI18n()
  const { data, store } = useFarm()
  const [mode, setMode] = useState(null) // 'edit' | 'archive' | 'delete'
  const plan = mode === 'delete' ? batchRemovalPlan(batch.id, data) : []
  const btn = 'grow min-h-[44px] rounded-xl inline-flex items-center justify-center gap-1.5 text-sm font-bold'

  async function remove(reason) {
    setMode(null)
    // shared bills first: this batch's part moves to the batches left
    for (const e of batchReshares(batch.id, data)) {
      try { await store.edit(e.col, e.id, e.patch, reason, e.prev) } catch { /* retried with the next delete */ }
    }
    for (const [col, id] of plan) {
      try { await store.voidRecord(col, id, reason) } catch { /* already cancelled */ }
    }
  }

  return (
    <>
      <div className="flex gap-2 px-1">
        <button type="button" className={`${btn} bg-white border border-cream-200 text-leaf-700`} onClick={() => setMode('edit')}><Pencil className="w-4 h-4" />{t('batchAct.edit')}</button>
        <button type="button" className={`${btn} bg-white border border-cream-200 text-leaf-700`} onClick={() => setMode('archive')}>
          {batch.archived ? <><ArchiveRestore className="w-4 h-4" />{t('batchAct.unarchive')}</> : <><Archive className="w-4 h-4" />{t('batchAct.archive')}</>}
        </button>
        <button type="button" className={`${btn} bg-alert-50 text-alert-700`} onClick={() => setMode('delete')}><Trash2 className="w-4 h-4" />{t('batchAct.delete')}</button>
      </div>

      {mode === 'edit' && <BatchEditSheet batch={batch} onClose={() => setMode(null)} />}

      <Confirm open={mode === 'archive'} title={batch.archived ? t('batchAct.unarchive') : t('batchAct.archive')}
        message={batch.archived ? t('batchAct.unarchiveMsg', { name: batch.name }) : t('batchAct.archiveMsg', { name: batch.name })}
        onCancel={() => setMode(null)}
        onConfirm={async () => {
          setMode(null)
          await store.edit('batches', batch.id, { archived: !batch.archived }, batch.archived ? t('batchAct.unarchive') : t('batchAct.archive'), { archived: Boolean(batch.archived) })
        }} />

      <Confirm open={mode === 'delete'} title={t('batchAct.deleteTitle', { name: batch.name })} tone="danger" needReason
        message={t('batchAct.deleteMsg', { n: num(Math.max(0, plan.length - 1)) })}
        confirmLabel={t('batchAct.delete')} onCancel={() => setMode(null)} onConfirm={remove} />
    </>
  )
}

function BatchEditSheet({ batch, onClose }) {
  const { t, lang } = useI18n()
  const { data, store, engine } = useFarm()
  const chicks = live(data.money).find((m) => m.type === 'chicks' && m.batchId === batch.id)
  const [f, setF] = useState({
    name: batch.name || '', number: batch.number ?? null, breedId: batch.breedId || '', supplier: batch.supplier || '', house: batch.house || '',
    received: batch.received ?? null, unitPrice: chicks ? fromC(chicks.unitPriceC) : null, receivedDate: batch.receivedDate,
    targetDay: batch.targetDay ?? null, targetWeightG: batch.targetWeightG ?? null, notes: batch.notes || '',
  })
  const [reason, setReason] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }))

  async function save() {
    setError(null)
    try {
      const form = { ...f, name: f.name.trim(), supplier: f.supplier.trim() || undefined, house: f.house.trim() || undefined, notes: f.notes.trim() || undefined }
      const plan = batchEditPlan(batch, form, { chicks, result: engine.batches[batch.id] })
      const dateErr = validateBatchDates({ ...batch, ...plan.batch }, todayAlgiers())
      if (dateErr) throw Object.assign(new Error(dateErr), { key: dateErr })
      setBusy(true)
      const why = reason.trim() || t('batchAct.edit')
      if (Object.keys(plan.batch).length) {
        const before = Object.fromEntries(Object.keys(plan.batch).map((k) => [k, batch[k] ?? null]))
        await store.edit('batches', batch.id, plan.batch, why, before)
      }
      if (plan.chicks) {
        const before = Object.fromEntries(Object.keys(plan.chicks).map((k) => [k, chicks[k] ?? null]))
        await store.edit('money', chicks.id, plan.chicks, why, before)
      }
      onClose()
    } catch (err) {
      setError({ key: err.key || 'common.saveFailed', params: err.params })
    } finally { setBusy(false) }
  }

  return (
    <Sheet open onClose={onClose} title={t('batchAct.editTitle', { name: batch.name })}
      footer={<SaveBar onClose={onClose} onSave={save} disabled={busy || !f.name.trim()} />}>
      <div className="space-y-3">
        <div className="grid grid-cols-3 gap-2">
          <div className="col-span-2"><TextInput label={t('batch.name')} value={f.name} onChange={set('name')} /></div>
          <AmountInput label={t('batch.number')} value={f.number} onChange={set('number')} />
        </div>
        <Select label={t('batch.breed')} value={f.breedId} onChange={set('breedId')}
          options={data.breeds.map((b) => ({ value: b.id, label: breedLabel(b, lang) }))} />
        <div className="grid grid-cols-2 gap-2">
          <AmountInput label={t('batch.received')} value={f.received} onChange={set('received')} />
          <AmountInput label={t('batch.unitPrice')} value={f.unitPrice} onChange={set('unitPrice')} unit={t('common.dzd')} />
        </div>
        <DateInput label={t('batch.receivedDate')} value={f.receivedDate} onChange={set('receivedDate')} />
        <div className="grid grid-cols-2 gap-2">
          <TextInput label={t('batch.supplier')} value={f.supplier} onChange={set('supplier')} />
          <TextInput label={t('batch.house')} value={f.house} onChange={set('house')} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <AmountInput label={t('batch.targetDay')} value={f.targetDay} onChange={set('targetDay')} />
          <AmountInput label={t('batch.targetWeight')} value={f.targetWeightG} onChange={set('targetWeightG')} />
        </div>
        <TextInput label={t('common.notes')} value={f.notes} onChange={set('notes')} />
        <TextInput label={t('common.reason')} value={reason} onChange={setReason} hint={t('batchAct.reasonHint')} />
        {error && <Notice tone="alert">{t(error.key, error.params)}</Notice>}
      </div>
    </Sheet>
  )
}
