import { useState } from 'react'
import { vaccineLabel } from '../../lib/vaccineLabel.js'
import { useI18n } from '../../i18n/I18nProvider.jsx'
import { Sheet, TextInput, AmountInput, DateInput, Choice, More, Select } from '../ui/index.jsx'
import { buildVaccination, newId } from '../../data/records.js'
import { todayAlgiers, nowTimeAlgiers } from '../../engine/dates.js'
import { scheduleView } from '../../engine/vaccines.js'
import { checkCount } from '../../engine/checks.js'
import { useFarm, live as notVoided } from '../../data/useFarm.jsx'
import { useSubmit, FormError, BatchSelect, SaveBar } from './common.jsx'

// «تسجيل تلقيح»: done on which date and time, which vaccine (typed by the
// farmer — nothing is suggested), how many birds (defaults to those left).
export default function VaccinationForm({ open, onClose, onSave, ctx = {} }) {
  const { t, num, date } = useI18n()
  const { data, engine, asOf, can } = useFarm()
  const [id] = useState(newId)
  const [f, setF] = useState({ batchId: ctx.batchId || '', scheduleId: ctx.scheduleId || '', date: todayAlgiers(), time: nowTimeAlgiers(), costMode: 'none' })
  const { busy, error, run } = useSubmit(onSave, onClose)
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }))

  const batch = data.batches.find((b) => b.id === f.batchId)
  const live = f.batchId ? engine.batches[f.batchId]?.live ?? null : null
  const items = batch ? notVoided(data.schedule).filter((s) => s.batchId === batch.id)
    .map((s) => scheduleView(s, batch, data.ops, live, asOf)).filter((v) => !['done', 'cancelled'].includes(v.status)) : []
  const item = items.find((v) => v.id === f.scheduleId)
  const count = f.count ?? item?.remaining ?? live
  const countErr = count != null ? checkCount({ count, live }) : null
  const expenses = notVoided(data.money).filter((m) => m.type === 'expense' && m.category === 'vaccine' && (m.allocations || []).some((a) => a.batchId === f.batchId))

  const save = () => run(() => buildVaccination({
    ...f, id, count, live,
    cost: f.costMode === 'link' ? { mode: 'link', expenseId: f.expenseId } : f.costMode === 'new' ? { mode: 'new', amount: f.amount } : null,
  }), { summaryKey: 'kind.vaccination' })

  return (
    <Sheet open={open} onClose={onClose} title={t('actions.vaccination')}
      footer={<SaveBar onClose={onClose} onSave={save} disabled={!f.batchId || !(count > 0) || countErr || (f.costMode === 'link' && !f.expenseId) || busy} />}>
      <div className="space-y-4">
        <BatchSelect value={f.batchId} onChange={set('batchId')} />
        {items.length > 0 && (
          <Select label={t('vaccine.appointment')} value={f.scheduleId} onChange={set('scheduleId')}
            options={[{ value: '', label: t('vaccine.outsideProgramme') }, ...items.map((v) => ({ value: v.id, label: `${vaccineLabel(t, v)} · ${date(v.date)}` }))]} />
        )}
        {item?.status === 'partial' && <p className="text-sm text-warn-700">{t('vaccine.remaining', { n: num(item.remaining) })}</p>}
        <TextInput label={t('vaccine.name')} value={f.vaccineName ?? item?.vaccineName ?? ''} onChange={set('vaccineName')} hint={t('vaccine.nameHint')} />
        <AmountInput label={t('vaccine.count')} value={count} onChange={set('count')} unit={t('common.birds')} error={countErr ? t(countErr, { live }) : null} />
        <div className="grid grid-cols-2 gap-2">
          <DateInput label={t('common.date')} value={f.date} onChange={set('date')} />
          <TextInput label={t('common.time')} type="time" value={f.time} onChange={set('time')} className="input num" />
        </div>
        <More>
          <TextInput label={t('vaccine.by')} value={f.by} onChange={set('by')} />
          <TextInput label={t('vaccine.lot')} value={f.lotNo} onChange={set('lotNo')} />
          <TextInput label={t('common.notes')} value={f.notes} onChange={set('notes')} />
          {can.seesMoney && can.owner && (
            <>
              <Choice label={t('vaccine.cost')} value={f.costMode} onChange={set('costMode')} options={[
                { value: 'none', label: t('vaccine.costNone') }, { value: 'link', label: t('vaccine.costLink') }, { value: 'new', label: t('vaccine.costNew') },
              ]} />
              {f.costMode === 'link' && <Select label={t('vaccine.costLink')} value={f.expenseId} onChange={set('expenseId')}
                options={[{ value: '', label: '—' }, ...expenses.map((e) => ({ value: e.id, label: `${date(e.date)} · ${e.label || t('cat.vaccine')}` }))]} />}
              {f.costMode === 'new' && <AmountInput label={t('expense.amount')} value={f.amount} onChange={set('amount')} unit={t('common.dzd')} />}
            </>
          )}
        </More>
        <FormError error={error} />
      </div>
    </Sheet>
  )
}
