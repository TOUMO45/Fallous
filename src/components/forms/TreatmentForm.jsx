import { useState } from 'react'
import { useI18n } from '../../i18n/I18nProvider.jsx'
import { Sheet, TextInput, AmountInput, DateInput, Choice, More, Select, Notice } from '../ui/index.jsx'
import { buildTreatment, newId } from '../../data/records.js'
import { todayAlgiers } from '../../engine/dates.js'
import { useFarm, live as notVoided } from '../../data/useFarm.jsx'
import { useSubmit, FormError, BatchSelect, PhotoField, photoWrites, SaveBar } from './common.jsx'

// A treatment actually given. The withdrawal period comes from the leaflet or
// the vet, typed here with its unit and source; left empty it stays unknown and
// the app says «يلزم التحقق». The app suggests no drug, dose or period.
export default function TreatmentForm({ open, onClose, onSave, ctx = {} }) {
  const { t, date } = useI18n()
  const { data, can } = useFarm()
  const [id] = useState(newId)
  const today = todayAlgiers()
  const [f, setF] = useState({ batchId: ctx.batchId || '', startDate: today, lastUseDate: today, withdrawalUnit: 'days' })
  const [photos, setPhotos] = useState([])
  const { busy, error, run } = useSubmit(onSave, onClose)
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }))
  const bills = can.seesMoney ? notVoided(data.money).filter((m) => m.type === 'expense' && m.category === 'medicine') : []

  return (
    <Sheet open={open} onClose={onClose} title={t('treatment.title')}
      footer={<SaveBar onClose={onClose} disabled={!f.batchId || !f.product?.trim() || busy}
        onSave={() => run(() => [...buildTreatment({ ...f, id, date: f.startDate }), ...photoWrites(id, photos, f.startDate)], { summaryKey: 'kind.treatment' })} />}>
      <div className="space-y-4">
        <BatchSelect value={f.batchId} onChange={set('batchId')} />
        <TextInput label={t('treatment.product')} value={f.product} onChange={set('product')} />
        <div className="grid grid-cols-2 gap-2">
          <DateInput label={t('treatment.start')} value={f.startDate} onChange={set('startDate')} />
          <DateInput label={t('treatment.lastUse')} value={f.lastUseDate} onChange={set('lastUseDate')} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <AmountInput label={t('treatment.withdrawal')} value={f.withdrawalValue} onChange={set('withdrawalValue')} />
          <Choice label={t('treatment.unit')} value={f.withdrawalUnit} onChange={set('withdrawalUnit')}
            options={[{ value: 'days', label: t('treatment.days') }, { value: 'hours', label: t('treatment.hours') }]} />
        </div>
        {f.withdrawalValue == null && <Notice tone="warn">{t('ready.checkWithdrawal')}</Notice>}
        <TextInput label={t('treatment.source')} value={f.withdrawalSource} onChange={set('withdrawalSource')} placeholder={t('treatment.sourceExample')} />
        <More>
          <TextInput label={t('treatment.lastUseTime')} type="time" value={f.lastUseTime} onChange={set('lastUseTime')} className="input num" />
          <TextInput label={t('treatment.reason')} value={f.reason} onChange={set('reason')} />
          <TextInput label={t('treatment.vet')} value={f.vet} onChange={set('vet')} />
          {bills.length > 0 && (
            <Select label={t('treatment.bill')} value={f.expenseId} onChange={set('expenseId')}
              options={[{ value: '', label: '—' }, ...bills.map((b) => ({ value: b.id, label: `${date(b.date)} · ${b.label || t('cat.medicine')}` }))]} />
          )}
          <PhotoField label={t('treatment.photo')} photos={photos} onChange={setPhotos} />
        </More>
        <p className="text-xs text-ink-faint">{t('treatment.noAdvice')}</p>
        <FormError error={error} />
      </div>
    </Sheet>
  )
}
