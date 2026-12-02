import { useMemo, useState } from 'react'
import { useI18n } from '../../i18n/I18nProvider.jsx'
import { Sheet, Button, TextInput, AmountInput, DateInput, Choice, More, Notice } from '../ui/index.jsx'
import { buildBatch, newId } from '../../data/records.js'
import { formatDZD, toC } from '../../engine/money.js'
import { hatchDateOf, todayAlgiers } from '../../engine/dates.js'
import { breedLabel, BUILTIN_BREEDS } from '../../engine/breeds.js'

// «كوطة جديدة». Required: number of chicks, price, breed, and the birds’ age
// (hatch date or age at reception). Everything else under «تفاصيل إضافية».
export default function BatchForm({ open, onClose, onSave, settings, breeds = BUILTIN_BREEDS, nextNumber = 1, today = todayAlgiers() }) {
  const { t, lang, date } = useI18n()
  const [id] = useState(newId)
  const [f, setF] = useState({
    name: '', number: nextNumber, breedId: '', breedVersion: '', breedOtherName: '',
    received: null, unitPrice: null, receivedDate: today, knowHatch: false, hatchDate: '', ageDayAtReception: null,
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }))

  const totalC = f.received && f.unitPrice != null ? toC(f.unitPrice) * f.received : null
  const ageOk = f.knowHatch ? Boolean(f.hatchDate) : Number.isInteger(f.ageDayAtReception) && f.ageDayAtReception >= 1
  const hatch = useMemo(() => hatchDateOf({
    receivedDate: f.receivedDate,
    hatchDate: f.knowHatch ? f.hatchDate : null,
    ageDayAtReception: f.knowHatch ? null : f.ageDayAtReception,
  }), [f])
  const breed = breeds.find((b) => b.id === f.breedId)
  const canSave = f.received > 0 && f.unitPrice != null && f.breedId && ageOk && (f.breedId !== 'other' || f.breedOtherName.trim()) && !busy

  async function save() {
    setError(null)
    try {
      const writes = buildBatch({
        ...f,
        id,
        name: f.name.trim() || t('batch.defaultName', { n: String(f.number).padStart(2, '0') }),
        hatchDate: f.knowHatch ? f.hatchDate : null,
        ageDayAtReception: f.knowHatch ? null : f.ageDayAtReception,
        today,
      }, settings)
      setBusy(true)
      await onSave(writes, { summaryKey: 'kind.batch' })
      onClose?.()
    } catch (err) {
      setError(err.key || 'common.saveFailed')
    } finally { setBusy(false) }
  }

  return (
    <Sheet open={open} onClose={onClose} title={t('actions.newBatch')}
      footer={<>
        <Button variant="soft" onClick={onClose} block>{t('common.cancel')}</Button>
        <Button onClick={save} disabled={!canSave} block>{t('common.save')}</Button>
      </>}>
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-2">
          <div className="col-span-2"><TextInput label={t('batch.name')} value={f.name} onChange={set('name')}
            placeholder={t('batch.defaultName', { n: String(f.number).padStart(2, '0') })} /></div>
          <AmountInput label={t('batch.number')} value={f.number} onChange={set('number')} />
        </div>

        <Choice label={t('batch.breed')} value={f.breedId} onChange={set('breedId')}
          options={breeds.map((b) => ({ value: b.id, label: breedLabel(b, lang) }))} />
        {breed?.versions?.length > 0 && (
          <label className="flex items-center gap-2 min-h-tap">
            <input type="checkbox" className="w-5 h-5" checked={f.breedVersion === breed.versions[0]}
              onChange={(e) => set('breedVersion')(e.target.checked ? breed.versions[0] : '')} />
            {t('batch.versionOnInvoice', { v: breed.versions[0] })}
          </label>
        )}
        {f.breedId === 'other' && <TextInput label={t('batch.breedOtherName')} value={f.breedOtherName} onChange={set('breedOtherName')} />}

        <div className="grid grid-cols-2 gap-2">
          <AmountInput label={t('batch.received')} value={f.received} onChange={(v) => set('received')(v == null ? null : Math.floor(v))} unit={t('common.birds')} />
          <AmountInput label={t('batch.unitPrice')} value={f.unitPrice} onChange={set('unitPrice')} unit={t('common.dzd')} />
        </div>
        <div className="flex items-center justify-between bg-corn-50 rounded-xl px-3 py-2">
          <span className="font-semibold">{t('batch.purchaseTotal')}</span>
          <span className="text-lg font-bold num" data-testid="batch-total">{totalC == null ? '—' : formatDZD(totalC, { lang })}</span>
        </div>

        <DateInput label={t('batch.receivedDate')} value={f.receivedDate} onChange={set('receivedDate')} />

        <label className="flex items-center gap-2 min-h-tap">
          <input type="checkbox" className="w-5 h-5" checked={f.knowHatch} onChange={(e) => set('knowHatch')(e.target.checked)} />
          {t('batch.knowHatch')}
        </label>
        {f.knowHatch
          ? <DateInput label={t('batch.hatchDate')} value={f.hatchDate} onChange={set('hatchDate')} />
          : <AmountInput label={t('batch.ageAtReception')} value={f.ageDayAtReception} hint={t('batch.ageHint')}
              onChange={(v) => set('ageDayAtReception')(v == null ? null : Math.floor(v))} />}
        {hatch && (
          <p className="text-sm text-ink-soft" data-testid="hatch-preview">
            {t('batch.hatchPreview', { date: date(hatch) })} · {t('batch.dayNumbering')}
          </p>
        )}

        <More>
          <TextInput label={t('batch.receivedTime')} type="time" value={f.receivedTime} onChange={set('receivedTime')} className="input num" />
          <TextInput label={t('batch.supplier')} value={f.supplier} onChange={set('supplier')} />
          <TextInput label={t('batch.supplierPhone')} value={f.supplierPhone} onChange={set('supplierPhone')} inputMode="tel" className="input num" />
          <TextInput label={t('batch.house')} value={f.house} onChange={set('house')} />
          <TextInput label={t('batch.workerName')} value={f.workerName} onChange={set('workerName')} />
          <AmountInput label={t('batch.avgWeightAtReception')} value={f.avgWeightAtReceptionG} onChange={set('avgWeightAtReceptionG')} unit={t('common.g')} />
          <div className="grid grid-cols-2 gap-2">
            <AmountInput label={t('batch.targetDay')} value={f.targetDay} onChange={set('targetDay')} />
            <AmountInput label={t('batch.targetWeight')} value={f.targetWeightG} onChange={set('targetWeightG')} unit={t('common.g')} />
          </div>
          <AmountInput label={t('batch.paidNow')} value={f.paidNow} onChange={set('paidNow')} unit={t('common.dzd')} />
          <TextInput label={t('common.notes')} value={f.notes} onChange={set('notes')} />
        </More>

        {error && <Notice tone="alert">{t(error)}</Notice>}
      </div>
    </Sheet>
  )
}
