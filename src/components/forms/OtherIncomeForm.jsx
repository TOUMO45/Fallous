import { useState } from 'react'
import { useI18n } from '../../i18n/I18nProvider.jsx'
import { Sheet, TextInput, AmountInput, DateInput, More } from '../ui/index.jsx'
import { buildOtherIncome, newId } from '../../data/records.js'
import { todayAlgiers } from '../../engine/dates.js'
import { useSubmit, FormError, BatchSelect, SaveBar } from './common.jsx'

// Income of the cycle that is not birds: used litter / manure, empty bags…
// It adds to the profit on its own line and changes no bird count.
export default function OtherIncomeForm({ open, onClose, onSave, ctx = {} }) {
  const { t } = useI18n()
  const [id] = useState(newId)
  const [f, setF] = useState({ batchId: ctx.batchId || '', date: todayAlgiers(), label: '' })
  const { busy, error, run } = useSubmit(onSave, onClose)
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }))
  return (
    <Sheet open={open} onClose={onClose} title={t('income.title')}
      footer={<SaveBar onClose={onClose} disabled={!f.batchId || !f.label.trim() || !(f.total > 0) || busy}
        onSave={() => run(() => buildOtherIncome({ ...f, id }), { summaryKey: 'kind.otherIncome' })} />}>
      <div className="space-y-4">
        <BatchSelect value={f.batchId} onChange={set('batchId')} includeClosed />
        <TextInput label={t('income.label')} value={f.label} onChange={set('label')} placeholder={t('income.example')} />
        <AmountInput label={t('expense.amount')} value={f.total} onChange={set('total')} unit={t('common.dzd')} />
        <DateInput label={t('common.date')} value={f.date} onChange={set('date')} />
        <More>
          <AmountInput label={t('sale.paidNow')} value={f.paidNow} onChange={set('paidNow')} unit={t('common.dzd')} />
          <TextInput label={t('sale.buyer')} value={f.buyer} onChange={set('buyer')} />
          <DateInput label={t('sale.dueDate')} value={f.dueDate} onChange={set('dueDate')} />
        </More>
        <FormError error={error} />
      </div>
    </Sheet>
  )
}
